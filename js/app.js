/* Ana uygulama: durum, eşitleme, kayıt, sekmeler, zar paneli, sıra, GM masası. */
(function () {
  const D = window.D, R = window.R;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const uid = p => (p || '') + Math.random().toString(36).slice(2, 10);
  const deep = o => JSON.parse(JSON.stringify(o));

  // Test için: ?ns=x ile aynı tarayıcıda ayrı bir kişi gibi davranılır.
  const NS = (new URLSearchParams(location.search).get('ns') || '').replace(/[^a-z0-9]/gi, '').slice(0, 12);
  const App = window.App = { $, $$, esc, uid, deep, mounts: {} };
  const S = App.S = {
    room: '', broker: 0, me: null,
    meta: { v: 0, map: null, grid: { on: true, size: 70, ox: 0, oy: 0 }, title: '' },
    toks: {}, chars: {}, init: { v: 0, list: [], turn: 0, round: 1 }, log: [], pres: {},
    imgs: {}, imgParts: {}, seen: {}, dead: {}, base: {}, pend: {}, ui: { tab: 'sheet', charId: null, adv: '', hidden: false }
  };

  // ---------- IndexedDB (kalıcı kayıt) ----------
  const IDB = {
    db: null,
    open() {
      return new Promise(res => {
        try {
          const r = indexedDB.open('dnd-masa' + NS, 1);
          r.onupgradeneeded = () => r.result.createObjectStore('kv');
          r.onsuccess = () => { IDB.db = r.result; res(); };
          r.onerror = () => res();
        } catch (e) { res(); }
      });
    },
    get(k) { return new Promise(res => { if (!IDB.db) return res(null); const t = IDB.db.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => res(t.result || null); t.onerror = () => res(null); }); },
    set(k, v) { return new Promise(res => { if (!IDB.db) return res(); try { const t = IDB.db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); } catch (e) { res(); } }); },
    del(k) { return new Promise(res => { if (!IDB.db) return res(); const t = IDB.db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = () => res(); t.onerror = () => res(); }); }
  };
  App.IDB = IDB;
  let saveT = 0;
  App.save = function () {
    clearTimeout(saveT);
    saveT = setTimeout(() => IDB.set('room:' + S.room, { meta: S.meta, toks: S.toks, chars: S.chars, init: S.init, log: S.log.slice(-60), dead: S.dead, base: S.base, pend: S.pend }), 400);
  };

  const ID_RE = /^[a-z0-9_-]{1,40}$/i, IMG_RE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/;
  // ---------- Kimlik ----------
  App.isGM = () => S.me && S.me.role === 'gm';
  App.canEditChar = c => !!c && (App.isGM() || c.owner === S.me.pid);
  App.canMoveTok = t => !!t && (App.isGM() || (t.kind === 'pc' && S.chars[t.charId] && S.chars[t.charId].owner === S.me.pid));
  App.myChars = () => Object.values(S.chars).filter(c => c.owner === S.me.pid);

  // ---------- Yazma (yerel + yayın) ----------
  App.setChar = function (c, quiet) {
    c.v = (c.v || 0) + 1; c.by = S.me.pid; S.chars[c.id] = c; S.pend['c/' + c.id] = c.v;
    Net.pub('c/' + c.id, c); App.save(); if (!quiet) App.render();
  };
  // Aynı karakteri iki kişi aynı anda değiştirirse (ör. GM hasar verirken oyuncu büyü yapar)
  // ikisini birleştir: ortak eski halden (base) bu yana kim neyi değiştirdiyse ikisi de kalsın.
  // Sayılarda (HP, harcanan slot) iki değişiklik toplanır: 27 → GM -5, oyuncu +3 = 25.
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  function mergeVal(b, l, r) {
    const J = JSON.stringify;
    if (J(l) === J(r)) return l;
    if (J(l) === J(b)) return r;
    if (J(r) === J(b)) return l;
    if (typeof b === 'number' && typeof l === 'number' && typeof r === 'number') { const v = b + (l - b) + (r - b); return b >= 0 && l >= 0 && r >= 0 ? Math.max(0, v) : v; }
    if (isObj(l) && isObj(r)) {
      const o = {};
      new Set([...Object.keys(l), ...Object.keys(r)]).forEach(k => { const v = mergeVal(isObj(b) ? b[k] : undefined, l[k], r[k]); if (v !== undefined) o[k] = v; });
      return o;
    }
    return l; // ikisi de aynı yazıyı farklı değiştirdi: bu cihazdakini tut
  }
  App._mergeVal = mergeVal;
  function onCharMsg(path, id, data) {
    const local = S.chars[id], pend = S.pend[path], me = S.me && S.me.pid;
    if (pend && local) {
      const bv = (S.base[path] && S.base[path].v) || 0, v = data.v || 0;
      if (data.by === me && v <= pend) {
        // Kendi gönderdiğimizin yankısı. Ara sürümler de tabanı ilerletir; yoksa sonraki
        // birleştirmede o ara değişiklik iki kez sayılır (ör. art arda iki hasar).
        if (v > bv) S.base[path] = data;
        if (v === pend) delete S.pend[path];
        return;
      }
      // Tabandan eski ya da aynı sürüm: geç gelmiş eski mesaj, birleştirme.
      if (S.base[path] && v <= bv) return;
      // Bizim onaylanmamış değişikliğimiz varken başkasınınki geldi: birleştir ve yeniden yolla.
      const m = mergeVal(S.base[path] || data, local, data);
      m.id = id; m.v = Math.max(local.v || 0, data.v || 0) + 1; m.by = me;
      S.base[path] = data; S.chars[id] = m; S.pend[path] = m.v; Net.pub(path, m); changed(); return;
    }
    if (accept(local, data)) { S.chars[id] = data; S.base[path] = data; changed(); }
  }
  // Silme: boş mesaj yerine "silindi" işareti bırak. Böylece o an çevrimdışı olan
  // telefon geri gelince de silindiğini öğrenir ve eski kopya geri dönmez.
  function kill(path, local) {
    const v = Math.max((local && local.v) || 0, S.dead[path] || 0) + 1;
    S.dead[path] = v; delete S.pend[path]; delete S.base[path]; Net.pub(path, { del: 1, v });
  }
  App.delChar = function (id) {
    kill('c/' + id, S.chars[id]); delete S.chars[id];
    Object.values(S.toks).forEach(t => { if (t.charId === id) App.delTok(t.id, true); });
    S.init.list = S.init.list.filter(e => e.charId !== id); App.setInit(S.init, true);
    App.save(); App.render();
  };
  App.setTok = function (t, quiet) { t.v = (t.v || 0) + 1; S.toks[t.id] = t; Net.pub('t/' + t.id, t); App.save(); if (!quiet) App.render(); };
  App.delTok = function (id, quiet) { kill('t/' + id, S.toks[id]); delete S.toks[id]; App.save(); if (!quiet) App.render(); };
  App.setMeta = function (m, quiet) { m.v = (m.v || 0) + 1; S.meta = m; Net.pub('m', m); App.save(); if (!quiet) App.render(); };
  App.setInit = function (i, quiet) { i.v = (i.v || 0) + 1; S.init = i; Net.pub('init', i); App.save(); if (!quiet) App.render(); };

  // ---------- Görseller ----------
  const CHUNK = 40000;
  App.publishImg = function (id) {
    const d = S.imgs[id]; if (!d) return;
    const n = Math.ceil(d.length / CHUNK);
    for (let k = 0; k < n; k++) Net.pub('i/' + id + '/' + k, { d: d.slice(k * CHUNK, (k + 1) * CHUNK) });
    Net.pub('i/' + id + '/m', { n, len: d.length });
  };
  App.deleteImg = function (id) {
    const d = S.imgs[id]; const n = d ? Math.ceil(d.length / CHUNK) : (S.imgParts[id] && S.imgParts[id].n) || 0;
    Net.del('i/' + id + '/m'); for (let k = 0; k < n; k++) Net.del('i/' + id + '/' + k);
    delete S.imgs[id]; IDB.del('img:' + id);
  };
  App.addImg = function (dataUrl) {
    const id = uid('i'); S.imgs[id] = dataUrl; IDB.set('img:' + id, dataUrl); App.publishImg(id); return id;
  };
  const needT = {}, needSent = {};
  App.img = function (id) {
    if (!id) return null;
    if (S.imgs[id]) return S.imgs[id];
    if (!needT[id]) {
      needT[id] = 1;
      IDB.get('img:' + id).then(d => {
        if (d) { S.imgs[id] = d; App.render(); return; }
        setTimeout(() => { if (!S.imgs[id] && Net.status === 'online') Net.event('e/need', { img: id }); delete needT[id]; }, 5000);
      });
    }
    return null;
  };
  function onImgPart(id, k, data) {
    const P = S.imgParts[id] || (S.imgParts[id] = { n: 0, parts: {} });
    if (k === 'm') { if (!data) return; P.n = data.n; }
    else if (data && typeof data.d === 'string') P.parts[k] = data.d;
    if (P.n && Object.keys(P.parts).length >= P.n) {
      let s = ''; for (let i = 0; i < P.n; i++) { if (P.parts[i] == null) return; s += P.parts[i]; }
      if (IMG_RE.test(s) && S.imgs[id] !== s) { S.imgs[id] = s; IDB.set('img:' + id, s); App.render(); }
      delete S.imgParts[id];
    }
  }
  App.processImage = async function (file, maxSide, square, quality) {
    if (!file) throw new Error('Bu bir görsel dosyası değil.');
    if (file.type && !/^image\//.test(file.type) && !/\.(jpe?g|png|gif|webp|bmp|heic|heif|avif)$/i.test(file.name || '')) throw new Error('Bu bir görsel dosyası değil.');
    if (file.size > 60 * 1024 * 1024) throw new Error('Görsel çok büyük (60 MB üstü). Daha küçük bir dosya seç.');
    let bmp;
    try { bmp = await createImageBitmap(file); } catch (e) {
      bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Bu görsel açılamadı. JPG veya PNG dene.')); im.src = URL.createObjectURL(file); });
    }
    let sw = bmp.width, sh = bmp.height, sx = 0, sy = 0;
    if (square) { const m = Math.min(sw, sh); sx = (sw - m) / 2; sy = (sh - m) / 2; sw = sh = m; }
    const sc = Math.min(1, maxSide / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * sc)), h = Math.max(1, Math.round(sh * sc));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'); cx.fillStyle = '#2a2a2a'; cx.fillRect(0, 0, w, h);
    cx.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
    let q = quality || 0.82, out = cv.toDataURL('image/jpeg', q);
    while (out.length > 900000 && q > 0.45) { q -= 0.1; out = cv.toDataURL('image/jpeg', q); }
    return { url: out, w, h };
  };

  // ---------- Mesaj alma ----------
  function accept(local, inc) { return !local || (inc.v || 0) >= (local.v || 0); }
  function onMsg(path, data) {
    const seg = path.split('/');
    const vv = data && data.v ? data.v : 0;
    if (seg[0] !== 'e' && seg[0] !== 'i' && seg[0] !== 'p') S.seen[path] = data ? vv : -1;
    switch (seg[0]) {
      case 'm': if (data && accept(S.meta, data)) { S.meta = data; changed(); } break;
      case 't': case 'c': if (!ID_RE.test(seg[1] || '') || (data && !data.del && data.id !== seg[1])) break;
        if (data && data.del) { if (!(S.dead[path] >= vv)) S.dead[path] = vv; const box = seg[0] === 't' ? S.toks : S.chars; if (box[seg[1]] && (box[seg[1]].v || 0) <= vv) { delete box[seg[1]]; changed(); } break; }
        if (data && S.dead[path] >= vv) break;
        if (seg[0] === 'c') { if (!data) { if (S.chars[seg[1]]) { delete S.chars[seg[1]]; changed(); } } else onCharMsg(path, seg[1], data); break; }
        if (!data) { if (S.toks[seg[1]]) { delete S.toks[seg[1]]; changed(); } } else if (accept(S.toks[seg[1]], data)) { S.toks[seg[1]] = data; changed('board'); } break;
      case 'init': if (data && Array.isArray(data.list) && accept(S.init, data)) { data.list = data.list.filter(e => e && ID_RE.test(e.id || '')).map(e => Object.assign(e, { n: Math.round(+e.n) || 0, name: String(e.name || '?') })); data.turn = Math.max(0, Math.round(+data.turn) || 0); data.round = Math.max(1, Math.round(+data.round) || 1); S.init = data; changed(); } break;
      case 'log': if (data && Array.isArray(data.list)) { mergeLog(data.list); changed('log'); } break;
      case 'p': if (data && ID_RE.test(seg[1] || '')) { S.pres[seg[1]] = Object.assign({}, S.pres[seg[1]], data); changed('pres'); if (S.me && seg[1] === S.me.pid && !data.on && Net.status === 'online') setTimeout(announce, 300); } break;
      case 'i': if (!ID_RE.test(seg[1] || '')) break; onImgPart(seg[1], seg[2], data); if (seg[2] === 'm') S.seen['i/' + seg[1]] = data ? 1 : -1; break;
      case 'e':
        if (!data) break;
        if (seg[1] === 'roll') { if (Array.isArray(data.lines) && typeof data.id === 'string') App.receiveRoll(data); }
        if (seg[1] === 'init' && App.isGM() && typeof data.charId === 'string' && S.chars[data.charId] && isFinite(data.n)) {
          App.addInit({ name: String(data.name || '?').slice(0, 30), n: Math.round(+data.n), charId: data.charId, dex: Math.round(+data.dex) || 0 });
        }
        if (seg[1] === 'need' && App.isGM() && data.img && S.imgs[data.img] && !(Date.now() - (needSent[data.img] || 0) < 20000)) { needSent[data.img] = Date.now(); App.publishImg(data.img); }
        if (seg[1] === 'ping') App.Board && App.Board.ping(data);
        break;
    }
  }
  // Ağdan gelen atışı temizle (sayılar sayı, sınıf adları yalnızca harf).
  function cleanRoll(r) {
    const word = x => (typeof x === 'string' && /^[a-z]{1,20}$/.test(x)) ? x : undefined;
    r.fx = word(r.fx); r.lines = Array.isArray(r.lines) ? r.lines.filter(l => l && typeof l === 'object') : [];
    r.lines.forEach(l => { l.total = typeof l.total === 'string' && /^[✦–-]$/.test(l.total) ? l.total : Math.round(+l.total) || 0; l.dt = word(l.dt); });
    return r;
  }
  function mergeLog(list) {
    const ids = new Set(S.log.map(r => r.id));
    list.forEach(r => { if (r && typeof r.id === 'string' && !ids.has(r.id)) { cleanRoll(r); S.log.push(r); ids.add(r.id); } });
    S.log.sort((a, b) => a.ts - b.ts); if (S.log.length > 80) S.log = S.log.slice(-80);
  }
  // Gelen mesajdan sonra yalnızca etkilenen bölümleri yeniden çiz.
  //  board: token değişti (harita + sıra listesindeki HP), log: zar geçmişi, pres: kim bağlı.
  //  Etiketsiz değişiklik: her şey.
  let chT = 0, chKinds = new Set();
  function changed(kind) {
    App.save(); chKinds.add(kind || 'all'); clearTimeout(chT);
    chT = setTimeout(() => { const k = chKinds; chKinds = new Set(); App.render(k.has('all') ? null : k); }, 30);
  }
  // Parmak/fare basılıyken düğmeleri yeniden kurma: yoksa bırakınca dokunuş boşa gider.
  // Harita kendi sürüklemesini yönettiği için oradaki basışlar sayılmaz.
  // Her parmak ayrı sayılır: haritaya dokunan ikinci parmak, kağıttaki ilk parmağın beklemesini bozmasın.
  // Bırakma olayı hiç gelmezse (ör. açılan liste kutusu yutarsa) 3 sn sonra yine de çiz.
  const downs = new Set(); let pressAt = 0, pendParts = null, pressT = 0;
  let pressing = false;
  const updPressing = () => { pressing = downs.size > 0 && Date.now() - pressAt < 3000; };
  function flushPend() {
    updPressing(); if (pressing || !pendParts) return;
    const k = pendParts; pendParts = null; App.render(k === 'all' ? null : k);
  }
  document.addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest('.vp')) return;
    if (!downs.size) pressAt = Date.now();
    downs.add(e.pointerId); updPressing();
    clearTimeout(pressT); pressT = setTimeout(() => { downs.clear(); flushPend(); }, 3100);
  }, true);
  const release = e => { if (!downs.delete(e.pointerId)) return; updPressing(); if (!downs.size) setTimeout(flushPend, 60); };
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointercancel', release, true);
  const releaseAll = () => { downs.clear(); setTimeout(flushPend, 60); };
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  App._press = { downs, flush: flushPend, get pending() { return pendParts; } };

  // GM: sunucuda eksik olanı yeniden yayınla
  // Bağlanınca (ve yeniden bağlanınca): sunucunun görmediği yeni hallerimizi yeniden yolla.
  // GM her şeyi, oyuncu yalnızca kendi karakterini ve tokenını yollar (çevrimdışıyken yaptıkları kaybolmasın).
  function keeperSync() {
    if (!S.me) return;
    const gm = App.isGM();
    const parts = gm ? [['m', S.meta], ['init', S.init]] : [];
    Object.values(S.toks).forEach(t => { if (gm || (t.kind === 'pc' && App.canMoveTok(t))) parts.push(['t/' + t.id, t]); });
    Object.values(S.chars).forEach(c => { if (gm || c.owner === S.me.pid) parts.push(['c/' + c.id, c]); });
    parts.forEach(([p, o]) => { if (o && (o.v || 0) > 0 && !(S.seen[p] >= (o.v || 0))) Net.pub(p, o); });
    Object.entries(S.dead).forEach(([p, v]) => { if (!(S.seen[p] >= v)) Net.pub(p, { del: 1, v }); });
    const imgs = gm ? App.refImgs() : App.myChars().map(c => c.avatar && c.avatar.img).filter(Boolean);
    imgs.forEach(id => { if (S.imgs[id] && !(S.seen['i/' + id] > 0)) App.publishImg(id); });
    if (gm) pubLog();
  }
  App.refImgs = function () {
    const s = new Set();
    if (S.meta.map && S.meta.map.img) s.add(S.meta.map.img);
    Object.values(S.toks).forEach(t => t.img && s.add(t.img));
    Object.values(S.chars).forEach(c => c.avatar && c.avatar.img && s.add(c.avatar.img));
    return [...s];
  };
  let logT = 0;
  function pubLog() { clearTimeout(logT); logT = setTimeout(() => { if (App.isGM()) Net.pub('log', { list: S.log.slice(-40) }); }, 1200); }

  // ---------- Zar atışı ----------
  App.adv = function () { const a = S.ui.adv; return a; };
  App.consumeAdv = function () { if (S.ui.adv) { S.ui.adv = ''; renderAdv(); } };
  App.roll = function (r) {
    r.id = uid('r'); r.ts = Date.now(); r.by = S.me.pid; r.byName = S.me.name;
    if (App.isGM() && S.ui.hidden) r.hidden = 1;
    Net.event('e/roll', r);
    App.receiveRoll(r);
  };
  App.receiveRoll = function (r) {
    cleanRoll(r);
    if (S.log.some(x => x.id === r.id)) return;
    S.log.push(r); if (S.log.length > 80) S.log.shift();
    App.save(); pubLog();
    if (r.hidden && !App.isGM()) { renderLog(); return; }
    renderLog();
    showRollCard(r);
    if (Date.now() - r.ts < 15000 && window.FX) {
      let kind = r.fx || 'slash';
      const big = r.lines && r.lines.some(l => l.crit);
      const miss = r.lines && r.lines.some(l => l.fumble);
      if (!miss) FX.play(kind, null, null, big);
    }
  };

  const qCards = [];
  function showRollCard(r) {
    const box = $('#rollcards');
    const el = document.createElement('div');
    el.className = 'rollcard' + (r.lines.some(l => l.crit) ? ' crit' : '') + (r.lines.some(l => l.fumble) ? ' fumble' : '') + (r.hidden ? ' hidden' : '');
    el.innerHTML = App.rollHTML(r, true);
    box.prepend(el); qCards.push(el);
    while (box.children.length > 3) box.lastChild.remove();
    el.addEventListener('click', () => el.remove());
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 5200);
  }
  App.rollHTML = function (r, big) {
    const main = r.lines[0] || { total: 0 };
    const sub = r.lines.slice(1);
    const t = new Date(r.ts); const hm = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
    const lineHTML = l => {
      let tag = '';
      if (l.crit) tag = '<b class="tag crit">Kritik!</b>';
      if (l.fumble) tag = '<b class="tag fumble">Doğal 1</b>';
      if (l.adv) tag += `<b class="tag">${l.adv === 'adv' ? 'Avantaj' : 'Dezavantaj'}</b>`;
      return `<div class="rl"><span class="rk">${esc(l.k)}</span><span class="rt">${l.total}</span><span class="rd">${esc(l.detail || '')} ${l.dt ? '<i class="dt dt-' + l.dt + '">' + esc(D.DT[l.dt] || l.dt) + '</i>' : ''}</span>${tag}</div>`;
    };
    return `<div class="rc-head"><span class="rc-who">${esc(r.who || r.byName)}</span><span class="rc-time">${r.hidden ? 'gizli · ' : ''}${hm}</span></div>
      <div class="rc-body"><div class="seal ${main.crit ? 'crit' : ''} ${main.fumble ? 'fumble' : ''} ${r.fx ? 'fx-' + r.fx : ''}">${main.total}</div>
      <div class="rc-main"><div class="rc-label">${esc(r.label)}</div>${lineHTML(main)}${sub.map(lineHTML).join('')}${r.note ? `<div class="rc-note">${esc(r.note)}</div>` : ''}</div></div>`;
  };

  // Yardımcı: d20 satırı
  App.d20Line = function (k, bonus, critOn) {
    const d = R.d20(bonus, S.ui.adv, critOn);
    App.consumeAdv();
    const det = (d.rolls.length > 1 ? 'd20(' + d.rolls.join(', ') + ')' : 'd20(' + d.nat + ')') + (bonus ? ' ' + R.sign(bonus) : '');
    return { k, total: d.total, detail: det, crit: d.crit, fumble: d.fumble, adv: d.adv, nat: d.nat };
  };
  App.dmgLine = function (k, expr, ctx, dt, crit, gwf) {
    const x = R.rollDice(expr, ctx, { crit, gwf });
    const det = x.dice.map(d => d.r.length ? (d.neg ? '−' : '') + d.r.length + 'd' + d.d + '(' + d.r.join(',') + ')' : '').filter(Boolean).join(' + ') + (x.flat ? ' ' + R.sign(x.flat) : '');
    return { k, total: Math.max(0, x.total), detail: det, dt };
  };

  // ---------- Serbest zar paneli ----------
  const tray = { n: 1, mod: 0, die: 20 };
  function renderDice() {
    const el = $('#tab-dice'); if (!el) return;
    const dice = [4, 6, 8, 10, 12, 20, 100];
    el.innerHTML = `
      <div class="pane-pad">
        <div class="dice-grid">${dice.map(d => `<button class="die-btn ${tray.die === d ? 'on' : ''}" data-act="die" data-d="${d}" aria-label="d${d}">${dieSVG(d)}<span>d${d}</span></button>`).join('')}</div>
        <div class="tray-row">
          <div class="stepper"><span class="lbl">Kaç zar</span><button data-act="trayn" data-x="-1" aria-label="azalt">−</button><b>${tray.n}</b><button data-act="trayn" data-x="1" aria-label="artır">+</button></div>
          <div class="stepper"><span class="lbl">Ekle</span><button data-act="traym" data-x="-1" aria-label="azalt">−</button><b>${R.sign(tray.mod)}</b><button data-act="traym" data-x="1" aria-label="artır">+</button></div>
        </div>
        <div class="adv-row" data-advbox></div>
        ${App.isGM() ? `<label class="check"><input type="checkbox" data-act="hidden" ${S.ui.hidden ? 'checked' : ''}> Gizli at (oyuncular görmez)</label>` : ''}
        <button class="btn primary big" data-act="trayroll">${tray.n}d${tray.die}${tray.mod ? ' ' + R.sign(tray.mod) : ''} at</button>
        <h3 class="sec">Atış geçmişi</h3>
        <div id="loglist" class="loglist"></div>
      </div>`;
    renderAdv(); renderLog();
  }
  function dieSVG(d) {
    const shapes = {
      4: '<polygon points="20,4 37,34 3,34"/>', 6: '<rect x="6" y="6" width="28" height="28" rx="3"/>',
      8: '<polygon points="20,2 37,20 20,38 3,20"/>', 10: '<polygon points="20,2 36,16 20,38 4,16"/>',
      12: '<polygon points="20,2 37,14 31,35 9,35 3,14"/>', 20: '<polygon points="20,2 36,11 36,29 20,38 4,29 4,11"/>',
      100: '<circle cx="14" cy="20" r="11"/><circle cx="27" cy="20" r="11"/>'
    };
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${shapes[d]}</svg>`;
  }
  function renderAdv() {
    $$('[data-advbox]').forEach(b => {
      b.innerHTML = `<div class="seg" role="group" aria-label="Avantaj">
        <button data-act="adv" data-v="" class="${!S.ui.adv ? 'on' : ''}">Normal</button>
        <button data-act="adv" data-v="adv" class="${S.ui.adv === 'adv' ? 'on' : ''}">Avantaj</button>
        <button data-act="adv" data-v="dis" class="${S.ui.adv === 'dis' ? 'on' : ''}">Dezavantaj</button></div>`;
    });
  }
  App.renderAdv = renderAdv;
  function renderLog() {
    const el = $('#loglist'); if (!el) return;
    const list = S.log.filter(r => !r.hidden || App.isGM()).slice(-40).reverse();
    el.innerHTML = list.length ? list.map(r => `<div class="logitem ${r.hidden ? 'hidden' : ''}">${App.rollHTML(r)}</div>`).join('') : '<p class="empty">Henüz zar atılmadı. Yukarıdan bir zar seç ve at.</p>';
  }
  function trayRoll() {
    const d = tray.die, n = tray.n;
    let line;
    if (d === 20 && n === 1) {
      line = App.d20Line('d20', tray.mod);
    } else {
      line = App.dmgLine(n + 'd' + d, n + 'd' + d + (tray.mod ? (tray.mod > 0 ? '+' : '') + tray.mod : ''), {});
    }
    line.k = 'Toplam';
    App.roll({ who: S.me.name, label: n + 'd' + d + (tray.mod ? ' ' + R.sign(tray.mod) : ''), lines: [line], fx: d === 20 ? 'force' : 'slash' });
  }

  // ---------- Sıra (inisiyatif) ----------
  function sortInit(l) { return l.sort((a, b) => b.n - a.n || (b.dex || 0) - (a.dex || 0) || a.name.localeCompare(b.name)); }
  App.addInit = function (entry, direct) {
    // Oyuncular aynı anda atınca birbirinin kaydını ezmesin: sırayı yalnızca GM yazar.
    const gmOn = Object.values(S.pres).some(p => p.role === 'gm' && App.isOn(p));
    if (!direct && !App.isGM() && gmOn && Net.status === 'online') {
      Net.event('e/init', entry);
      const has = () => S.init.list.some(e => e.charId === entry.charId && e.n === entry.n);
      setTimeout(() => { if (!has()) App.addInit(entry, true); }, 3000);
      return;
    }
    const I = deep(S.init);
    const ix = I.list.findIndex(e => (entry.charId && e.charId === entry.charId) || (entry.tokId && e.tokId === entry.tokId));
    const cur = I.list[I.turn] && I.list[I.turn].id;
    if (ix >= 0) I.list[ix] = Object.assign(I.list[ix], entry); else I.list.push(Object.assign({ id: uid('e') }, entry));
    sortInit(I.list);
    I.turn = cur && I.started ? Math.max(0, I.list.findIndex(e => e.id === cur)) : 0;
    App.setInit(I);
  };
  App.rollInitFor = function (c, silent) {
    const o = R.compute(c);
    const save = S.ui.adv; if (o.initAdv && !S.ui.adv) S.ui.adv = 'adv';
    const line = App.d20Line('İnisiyatif', o.init);
    if (!save && o.initAdv) S.ui.adv = '';
    App.roll({ who: c.name, label: 'İnisiyatif', lines: [line], fx: 'force' });
    App.addInit({ name: c.name, n: line.total, charId: c.id, dex: o.mod.dex });
  };
  function renderInit() {
    const el = $('#tab-init'); if (!el) return;
    const I = S.init, gm = App.isGM();
    const cur = I.list[I.turn];
    const party = Object.values(S.chars).filter(c => !c.npc);
    el.innerHTML = `<div class="pane-pad">
      <div class="init-head"><h2>Savaş sırası</h2>${I.list.length ? `<span class="round">${I.round}. tur</span>` : ''}</div>
      ${I.list.length ? `<ol class="initlist">${I.list.map((e, i) => {
        const c = e.charId && S.chars[e.charId]; const t = e.tokId && S.toks[e.tokId];
        let hp = '';
        if (c) { const o = R.compute(c); const cur = c.hp.cur == null ? o.maxHp : c.hp.cur; hp = hpBar(cur, o.maxHp); }
        else if (t && (gm || !t.hideHp)) hp = hpBar(t.hp, t.maxHp);
        return `<li class="${i === I.turn ? 'now' : ''}"><span class="ini-n">${e.n}</span><span class="ini-name">${esc(e.name)}</span>${hp}
          ${gm ? `<span class="ini-ctl"><button class="icon" data-act="initset" data-id="${e.id}" title="Değeri değiştir" aria-label="Değeri değiştir">✎</button><button class="icon" data-act="initdel" data-id="${e.id}" title="Sıradan çıkar" aria-label="Sıradan çıkar">✕</button></span>` : ''}</li>`;
      }).join('')}</ol>` : '<p class="empty">Sıra boş. Savaş başlayınca herkes "İnisiyatif at" der; GM haritadakiler için tek tuşla atabilir.</p>'}
      ${cur ? `<p class="turn-now">Şimdi sırada: <b>${esc(cur.name)}</b></p>` : ''}
      <div class="btnrow">
        ${App.myChars().length ? App.myChars().map(c => `<button class="btn" data-act="myinit" data-id="${c.id}">${esc(c.name)} için inisiyatif at</button>`).join('') : ''}
        ${gm ? `<button class="btn primary" data-act="initnext">Sıradaki</button><button class="btn" data-act="initprev">Geri</button>
        <button class="btn" data-act="initall">Haritadakiler için at</button><button class="btn danger-q" data-act="initclear">Sırayı temizle</button>` : ''}
      </div>
      <h3 class="sec">Grup</h3>
      <div class="party">${party.length ? party.map(c => { const o = R.compute(c); const cur = c.hp.cur == null ? o.maxHp : c.hp.cur; return `<div class="pm"><img src="${App.avatarURL(c)}" alt=""><div><b>${esc(c.name || 'İsimsiz')}</b><small>${esc(o.sp.n)} ${esc(o.cl.n)} ${o.lvl}${S.pres[c.owner] && S.pres[c.owner].on ? '' : ' · çevrimdışı'}</small>${hpBar(cur, o.maxHp)}</div><span class="pm-ac" title="Zırh Sınıfı">AC ${o.ac}</span></div>`; }).join('') : '<p class="empty">Henüz karakter yok.</p>'}</div>
    </div>`;
  }
  function hpBar(cur, max) {
    max = Math.max(1, +max || 1); cur = Math.max(0, +cur || 0);
    const p = Math.round(100 * Math.min(1, cur / max));
    return `<span class="hpbar ${p <= 25 ? 'low' : p <= 50 ? 'mid' : ''}" title="${cur}/${max} HP"><i style="width:${p}%"></i><em>${cur}/${max}</em></span>`;
  }
  App.hpBar = hpBar;

  App.avatarURL = function (c) {
    if (c && c.avatar && c.avatar.kind === 'img' && c.avatar.img) { const u = App.img(c.avatar.img); if (u) return u; }
    return Avatar.url(c && c.avatar, c && c.species);
  };

  // ---------- GM masası ----------
  function renderGM() {
    const el = $('#tab-gm'); if (!el) return;
    if (!App.isGM()) { el.innerHTML = ''; delete el.dataset.gmFor; return; }
    const m = S.meta, g = m.grid || {};
    const link = App.link();
    const players = Object.entries(S.pres).filter(([, p]) => p.name);
    const html = `<div class="pane-pad">
      <h2>Masa ayarları</h2>
      <section class="card" data-sec="invite">
        <h3>Oyuncuları davet et</h3>
        <p class="muted">Bu linki oyunculara gönder ya da telefonlarıyla karekodu okutsunlar.</p>
        <div class="linkbox"><input readonly value="${esc(link)}" aria-label="Masa linki"><button class="btn" data-act="copylink">Kopyala</button></div>
        <div id="qr" class="qr"></div>
      </section>
      <section class="card" data-sec="map">
        <h3>Harita</h3>
        ${m.map && m.map.img ? `<p class="muted">Harita yüklü (${+m.map.w || 0}×${+m.map.h || 0} piksel).</p>` : '<p class="muted">Harita yok; tokenlar düz bir masa üstünde durur.</p>'}
        <div class="btnrow"><label class="btn primary file">Harita yükle<input type="file" accept="image/*" data-act="mapfile" hidden></label>
        ${m.map && m.map.img ? '<button class="btn danger-q" data-act="mapdel">Haritayı kaldır</button>' : ''}</div>
        <label class="check"><input type="checkbox" data-act="gridon" ${g.on ? 'checked' : ''}> Kareleri göster</label>
        <label class="range">Kare boyu <input type="range" min="20" max="200" value="${g.size || 70}" data-act="gridsize"><b>${g.size || 70}px</b></label>
        <label class="range">Kaydır (yatay) <input type="range" min="0" max="${g.size || 70}" value="${g.ox || 0}" data-act="gridox"><b>${g.ox || 0}</b></label>
        <label class="range">Kaydır (dikey) <input type="range" min="0" max="${g.size || 70}" value="${g.oy || 0}" data-act="gridoy"><b>${g.oy || 0}</b></label>
        <p class="muted small">İpucu: Haritadaki kareler çizgilerle örtüşsün diye kare boyunu ve kaydırmayı ayarla.</p>
      </section>
      <section class="card" data-sec="music"></section>
      <section class="card" data-sec="maps"></section>
      <section class="card" data-sec="bestiary"></section>
      <section class="card" data-sec="npc">
        <details class="npc-own"><summary><b>Kendi canavarını yaz</b> <span class="muted small">(listede olmayan bir NPC için)</span></summary>
        <div class="form2">
          <label>Ad<input data-f="npcname" value="Goblin" maxlength="30"></label>
          <label>HP<input data-f="npchp" type="number" value="7" min="1" max="999"></label>
          <label>AC<input data-f="npcac" type="number" value="15" min="1" max="40"></label>
          <label>İnisiyatif<input data-f="npcinit" type="number" value="2" min="-5" max="15"></label>
          <label>Saldırı bonusu<input data-f="npcatk" type="number" value="4" min="-5" max="20"></label>
          <label>Hasar<input data-f="npcdmg" value="1d6+2" maxlength="20"></label>
          <label>Boyut<select data-f="npcsize"><option value="1">Orta/Küçük (1 kare)</option><option value="2">Büyük (2×2)</option><option value="3">Dev (3×3)</option></select></label>
          <label>Kaç tane<input data-f="npccount" type="number" value="1" min="1" max="12"></label>
        </div>
        <label class="check"><input type="checkbox" data-f="npchide" checked> HP'yi oyunculardan gizle</label>
        <div class="btnrow"><button class="btn primary" data-act="npcadd">Haritaya ekle</button><label class="btn file">Resimle ekle<input type="file" accept="image/*" data-act="npcimg" hidden></label></div></details>
      </section>
      <section class="card" data-sec="players">
        <h3>Masadakiler</h3>
        ${players.length ? `<ul class="plist">${players.map(([pid, p]) => `<li><i class="dot ${App.isOn(p) ? 'on' : ''}"></i>${esc(p.name)} <small>${p.role === 'gm' ? 'GM' : 'oyuncu'}${App.isOn(p) ? '' : ' · çevrimdışı'}</small></li>`).join('')}</ul>` : '<p class="muted">Henüz kimse bağlanmadı.</p>'}
      </section>
      <section class="card" data-sec="save">
        <h3>Kaydet ve geri yükle</h3>
        <p class="muted">Her şey bu tarayıcıda otomatik kaydedilir. Oturum sonunda yedek dosyasını indir; başka gün aynı yerden devam etmek için geri yükle.</p>
        <div class="btnrow"><button class="btn primary" data-act="export">Yedeği indir (JSON)</button>
        <label class="btn file">Yedeği geri yükle<input type="file" accept=".json,application/json" data-act="import" hidden></label></div>
        <button class="btn danger" data-act="reset">Masayı sıfırla…</button>
      </section>
      <p class="muted small" data-sec="broker">Bağlantı: ${esc(Net.BROKERS[S.broker].n)} (ücretsiz, herkese açık sunucu). Çalışmazsa: <button class="linkbtn" data-act="switchbroker">diğer sunucuya geç</button> (yeni link oluşur).</p>
      ${App.footer()}
    </div>`;
    // Sadece değişen bölümü yeniden çiz: yazılan NPC bilgisi ya da açık dosya seçici kaybolmasın.
    const tmp = document.createElement('div'); tmp.innerHTML = html;
    const fresh = $$('[data-sec]', tmp);
    const old = $$('[data-sec]', el);
    if (old.length !== fresh.length || el.dataset.gmFor !== S.room) {
      el.innerHTML = html; el.dataset.gmFor = S.room;
      $$('[data-sec]', el).forEach((o, i) => { o.dataset.html = fresh[i].innerHTML; if (App.mounts[o.dataset.sec]) App.mounts[o.dataset.sec](o); });
      App.drawQR($('#qr'), link); return;
    }
    fresh.forEach((n, i) => {
      const o = old[i];
      if (o.dataset.sec === 'npc' || o.dataset.sec === 'save' || App.mounts[o.dataset.sec]) return;
      if (o.dataset.html === n.innerHTML) return;
      o.innerHTML = n.innerHTML; o.dataset.html = n.innerHTML;
      if (o.dataset.sec === 'invite') App.drawQR($('#qr'), link);
    });
  }
  App.drawQR = function (el, text) {
    if (!el || !window.qrcode) return;
    try { const q = qrcode(0, 'M'); q.addData(text); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { el.textContent = ''; }
  };
  App.link = function () {
    const base = location.origin + location.pathname;
    return base + '#' + S.room + (S.broker ? '~' + S.broker : '');
  };

  function exportJSON() {
    const imgs = {}; App.refImgs().forEach(id => { if (S.imgs[id]) imgs[id] = S.imgs[id]; });
    const data = { app: 'dnd-masa', version: 1, exportedAt: new Date().toISOString(), room: S.room, meta: S.meta, toks: S.toks, chars: S.chars, init: S.init, log: S.log.slice(-60), imgs };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    const d = new Date(); a.download = `masa-${S.room}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    App.toast('Yedek indirildi.');
  }
  async function importJSON(file) {
    let data;
    try { data = JSON.parse(await file.text()); } catch (e) { return App.toast('Bu dosya okunamadı. Masa yedeği (JSON) seçtiğinden emin ol.', 'err'); }
    if (!data || data.app !== 'dnd-masa' || typeof data.chars !== 'object') return App.toast('Bu dosya bir masa yedeği değil.', 'err');
    if (!await App.confirm('Yedeği geri yükle?', 'Masadaki harita, karakterler ve tokenlar bu dosyadakilerle değiştirilecek. Herkes yeni hali görecek.', 'Geri yükle')) return;
    const okId = id => typeof id === 'string' && ID_RE.test(id);
    Object.keys(S.toks).forEach(id => { if (!data.toks || !data.toks[id]) kill('t/' + id, S.toks[id]); });
    Object.keys(S.chars).forEach(id => { if (!data.chars[id]) kill('c/' + id, S.chars[id]); });
    // Yeni sürüm numarası, masadaki her şeyden büyük olsun ki herkes yedeği kabul etsin.
    const bump = (o, path, cur) => { o.v = Math.max(o.v || 0, (cur && cur.v) || 0, S.dead[path] || 0, 1) + 1000; delete S.dead[path]; delete S.pend[path]; delete S.base[path]; if (S.me) o.by = S.me.pid; return o; };
    Object.entries(data.imgs || {}).forEach(([id, u]) => { if (okId(id) && IMG_RE.test(u)) { S.imgs[id] = u; IDB.set('img:' + id, u); App.publishImg(id); } });
    const oldT = S.toks, oldC = S.chars;
    S.toks = {}; Object.values(data.toks || {}).forEach(t => { if (t && okId(t.id)) { S.toks[t.id] = bump(t, 't/' + t.id, oldT[t.id]); Net.pub('t/' + t.id, t); } });
    S.chars = {}; Object.values(data.chars || {}).forEach(c => { if (c && okId(c.id)) { S.chars[c.id] = bump(fixChar(c), 'c/' + c.id, oldC[c.id]); Net.pub('c/' + c.id, c); } });
    S.meta = bump(Object.assign({ grid: { on: true, size: 70, ox: 0, oy: 0 } }, data.meta || {}), 'm', S.meta); Net.pub('m', S.meta);
    S.init = bump(Object.assign({ list: [], turn: 0, round: 1 }, data.init || {}), 'init', S.init); if (!Array.isArray(S.init.list)) S.init.list = []; Net.pub('init', S.init);
    if (Array.isArray(data.log)) mergeLog(data.log);
    App.save(); App.render(); App.toast('Yedek geri yüklendi.');
  }
  function fixChar(c) { const b = R.blankChar(); for (const k in b) if (c[k] === undefined) c[k] = b[k]; c.level = Math.max(1, Math.min(3, +c.level || 1)); return c; }
  App.fixChar = fixChar;
  async function resetTable() {
    if (!await App.confirm('Masayı sıfırla?', 'Harita, tüm tokenlar, karakterler ve sıra silinecek. Geri almak için önce "Yedeği indir" ile yedek al.', 'Her şeyi sil')) return;
    Object.keys(S.toks).forEach(id => kill('t/' + id, S.toks[id]));
    Object.keys(S.chars).forEach(id => kill('c/' + id, S.chars[id]));
    if (S.meta.map && S.meta.map.img) App.deleteImg(S.meta.map.img);
    S.toks = {}; S.chars = {}; S.log = [];
    App.setMeta({ v: S.meta.v, map: null, grid: { on: true, size: 70, ox: 0, oy: 0 }, title: '' }, true);
    App.setInit({ v: S.init.v, list: [], turn: 0, round: 1 }, true);
    Net.pub('log', { list: [] });
    App.save(); App.render(); App.toast('Masa sıfırlandı.');
  }

  async function addNPC(file) {
    const f = k => $('[data-f="' + k + '"]');
    const name = (f('npcname').value || '').trim() || 'Canavar';
    const hp = Math.max(1, Math.min(999, +f('npchp').value || 1));
    const n = Math.max(1, Math.min(12, +f('npccount').value || 1));
    let img = null;
    if (file) { try { img = App.addImg((await App.processImage(file, 256, true)).url); } catch (e) { return App.toast(e.message, 'err'); } }
    const c = App.Board ? App.Board.viewCenterCell() : { x: 2, y: 2 };
    const size = +f('npcsize').value || 1;
    for (let i = 0; i < n; i++) {
      const at = App.Board ? App.Board.freeCell(Math.round(c.x), Math.round(c.y), size) : { x: c.x + i, y: c.y };
      const t = {
        id: uid('t'), kind: 'npc', name: n > 1 ? name + ' ' + (i + 1) : name, x: at.x, y: at.y, size,
        hp, maxHp: hp, ac: +f('npcac').value || 10, init: +f('npcinit').value || 0, hideHp: f('npchide').checked,
        atk: { b: +f('npcatk').value || 0, dmg: (f('npcdmg').value || '1d6').trim() }, img, color: '#7a2a24', cond: []
      };
      App.setTok(t, true);
    }
    App.render(); App.toast(n > 1 ? n + ' ' + name + ' haritaya eklendi.' : name + ' haritaya eklendi.');
    App.showTab('board');
  }

  // ---------- Diyaloglar, bildirimler ----------
  App.toast = function (msg, kind) {
    const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = msg;
    el.setAttribute('role', kind === 'err' ? 'alert' : 'status');
    $('#toasts').appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, kind === 'err' ? 5000 : 2600);
  };
  // Ortak pencere: düğmeye basılınca değeri döndürür. Yalnızca "close" olayına
  // güvenmiyoruz; bazı tarayıcılar arka plandaki sekmede bu olayı geciktiriyor.
  App.dialog = function (html) {
    return new Promise(res => {
      const d = $('#dialog'); let done = false;
      const fin = v => { if (done) return; done = true; if (d.open) d.close(v); res(v); };
      d.innerHTML = html; d.returnValue = '';
      d.onclose = () => fin(d.returnValue);
      d.oncancel = e => { e.preventDefault(); fin(''); };
      const f = $('form', d);
      f.addEventListener('submit', e => { e.preventDefault(); fin(e.submitter ? e.submitter.value : ''); });
      const inp = $('input', d);
      if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fin('yes'); } });
      d.showModal();
    });
  };
  App.confirm = async function (title, body, ok) {
    const v = await App.dialog(`<form method="dialog" class="dlg"><h3>${esc(title)}</h3><p>${esc(body)}</p><div class="btnrow end"><button value="no" class="btn">Vazgeç</button><button value="yes" class="btn danger">${esc(ok || 'Tamam')}</button></div></form>`);
    return v === 'yes';
  };
  App.prompt = function (title, label, val, type) {
    const p = App.dialog(`<form method="dialog" class="dlg"><h3>${esc(title)}</h3><label class="field">${esc(label)}<input name="v" type="${type || 'text'}" value="${esc(val)}"></label><div class="btnrow end"><button value="no" class="btn" formnovalidate>Vazgeç</button><button value="yes" class="btn primary">Tamam</button></div></form>`);
    setTimeout(() => { const i = $('#dialog input'); if (i) i.select(); }, 30);
    return p.then(v => v === 'yes' ? $('#dialog input').value : null);
  };

  // ---------- Sekmeler ----------
  App.showTab = function (t) {
    if (t === 'gm' && !App.isGM()) t = 'sheet';
    S.ui.tab = t;
    if (t !== 'board') S.ui.sideTab = t;
    const side = S.ui.sideTab || 'sheet';
    document.body.dataset.tab = t;
    $$('.bottomtabs .tabbtn').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    $$('.sidetabs .tabbtn').forEach(b => b.classList.toggle('on', b.dataset.tab === side));
    $$('.side .tabpane').forEach(p => p.classList.toggle('on', p.id === 'tab-' + side));
    if (t === 'board' && App.Board) App.Board.resize();
  };

  // parts: null = hepsi; ya da changed() türlerinden oluşan küme.
  App.render = function (parts) {
    if (!S.me) return;
    const all = !(parts instanceof Set), has = k => all || parts.has(k);
    renderHeader();
    if (all || has('board')) App.Board && App.Board.render();
    updPressing();
    if (pressing) {
      // Basılı tutulan düğme kaybolmasın: listeleri bırakınca çiz.
      if (all || pendParts === 'all') pendParts = 'all';
      else { pendParts = pendParts || new Set(); parts.forEach(k => pendParts.add(k)); }
      return;
    }
    // Token/bağlantı mesajı: kağıttaki "haritada mı" ve sahip adı değiştiyse kağıdı da çiz.
    if (all || ((has('board') || has('pres')) && App.Sheet && App.Sheet.stale())) App.Sheet && App.Sheet.render();
    if (all || has('board') || has('pres')) renderInit();
    const gmEl = $('#tab-gm');
    if ((all || has('pres') || has('board')) && gmEl && !gmEl.contains(document.activeElement)) renderGM();
    if (!$('#tab-dice').innerHTML) renderDice(); else if (all || has('log')) renderLog();
  };
  function renderHeader() {
    const gmOn = Object.values(S.pres).some(p => p.role === 'gm' && App.isOn(p));
    $('#hdr-me').innerHTML = `<span class="role ${App.isGM() ? 'gm' : ''}">${App.isGM() ? 'GM' : 'Oyuncu'}</span> ${esc(S.me.name)}`;
    $('#hdr-gm').textContent = App.isGM() ? '' : (gmOn ? 'GM masada' : 'GM bağlı değil');
    $('#hdr-gm').className = 'gmstate ' + (gmOn ? 'on' : '');
    $('#hdr-room').textContent = S.room;
    $$('.gm-only').forEach(e => e.hidden = !App.isGM());
  }
  function setConn(s) {
    const el = $('#conn'); if (!el) return;
    el.className = 'conn ' + s;
    el.textContent = s === 'online' ? 'Bağlı' : s === 'connecting' ? 'Bağlanıyor…' : 'Bağlantı yok';
    el.title = s === 'online' ? 'Masaya bağlısın; değişiklikler anında herkese gider.' : 'Bağlantı yok: değişiklikler bağlanınca gönderilecek.';
  }

  // ---------- Olaylar ----------
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (b.tagName === 'INPUT' && (b.type === 'file' || b.type === 'checkbox' || b.type === 'range')) return;
    switch (a) {
      case 'tab': App.showTab(b.dataset.tab); break;
      case 'die': tray.die = +b.dataset.d; renderDice(); break;
      case 'trayn': tray.n = Math.max(1, Math.min(20, tray.n + +b.dataset.x)); renderDice(); break;
      case 'traym': tray.mod = Math.max(-20, Math.min(30, tray.mod + +b.dataset.x)); renderDice(); break;
      case 'trayroll': trayRoll(); break;
      case 'adv': S.ui.adv = b.dataset.v; renderAdv(); break;
      case 'myinit': { const c = S.chars[b.dataset.id]; if (c) App.rollInitFor(c); break; }
      case 'initnext': case 'initprev': {
        const I = deep(S.init); if (!I.list.length) break;
        I.started = true; I.turn += a === 'initnext' ? 1 : -1;
        if (I.turn >= I.list.length) { I.turn = 0; I.round++; }
        if (I.turn < 0) { I.turn = I.list.length - 1; I.round = Math.max(1, I.round - 1); }
        App.setInit(I); break;
      }
      case 'initdel': { const I = deep(S.init); const ix = I.list.findIndex(x => x.id === b.dataset.id); if (ix >= 0) { I.list.splice(ix, 1); if (I.turn > ix) I.turn--; if (I.turn >= I.list.length) I.turn = 0; } App.setInit(I); break; }
      case 'initset': {
        const e2 = S.init.list.find(x => x.id === b.dataset.id); if (!e2) break;
        const v = await App.prompt('İnisiyatif değeri', e2.name, e2.n, 'number'); if (v === null || v === '') break;
        const I = deep(S.init); const cur = I.list[I.turn] && I.list[I.turn].id;
        I.list.find(x => x.id === e2.id).n = +v; sortInit(I.list); I.turn = Math.max(0, I.list.findIndex(x => x.id === cur)); App.setInit(I); break;
      }
      case 'initall': {
        Object.values(S.toks).forEach(t => {
          if (S.init.list.some(x => (t.charId && x.charId === t.charId) || x.tokId === t.id)) return;
          if (t.kind === 'pc') { const c = S.chars[t.charId]; if (c) App.rollInitFor(c); }
          else { const line = App.d20Line('İnisiyatif', t.init || 0); App.roll({ who: t.name, label: 'İnisiyatif', lines: [line], fx: 'force' }); App.addInit({ name: t.name, n: line.total, tokId: t.id, dex: t.init || 0 }); }
        });
        break;
      }
      case 'initclear': if (await App.confirm('Sırayı temizle?', 'Savaş sırası boşaltılacak.', 'Temizle')) App.setInit({ v: S.init.v, list: [], turn: 0, round: 1 }); break;
      case 'copylink': copyText(App.link()); break;
      case 'mapdel': {
        if (!await App.confirm('Haritayı kaldır?', 'Harita herkesin ekranından kalkar. Tokenlar yerinde kalır.', 'Kaldır')) break;
        const m = deep(S.meta); const old = m.map && m.map.img; m.map = null; App.setMeta(m); if (old) App.deleteImg(old); break;
      }
      case 'npcadd': addNPC(); break;
      case 'export': exportJSON(); break;
      case 'reset': resetTable(); break;
      case 'switchbroker': {
        if (!await App.confirm('Diğer sunucuya geç?', 'Masa ikinci ücretsiz sunucuya taşınır ve yeni bir link oluşur. Oyunculara yeni linki göndermen gerekir.', 'Geç')) break;
        S.broker = (S.broker + 1) % Net.BROKERS.length;
        localStorage.setItem(NS + 'dm.me.' + S.room, JSON.stringify(S.me));
        location.hash = S.room + (S.broker ? '~' + S.broker : ''); break;
      }
      case 'whoami': {
        if (!await App.confirm('Masadan çık?', 'Bu cihazdaki adın ve rolün unutulur; yeniden giriş ekranı açılır. Karakterin silinmez.', 'Çık')) break;
        localStorage.removeItem(NS + 'dm.me.' + S.room); location.reload(); break;
      }
    }
  });
  document.addEventListener('change', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'hidden') { S.ui.hidden = b.checked; }
    if (a === 'gridon') { const m = deep(S.meta); m.grid = Object.assign({}, m.grid, { on: b.checked }); App.setMeta(m); }
    if (a === 'mapfile' && b.files[0]) {
      const f = b.files[0]; b.value = '';
      App.toast('Harita hazırlanıyor…');
      try {
        const r = await App.processImage(f, 2600, false, 0.8);
        const m = deep(S.meta); const old = m.map && m.map.img;
        m.map = { img: App.addImg(r.url), w: r.w, h: r.h };
        App.setMeta(m); if (old) App.deleteImg(old);
        App.toast('Harita yüklendi; herkes görüyor.'); App.showTab('board'); App.Board && App.Board.fit();
      } catch (err) { App.toast(err.message || 'Harita yüklenemedi.', 'err'); }
    }
    if (a === 'npcimg' && b.files[0]) { const f = b.files[0]; b.value = ''; addNPC(f); }
    if (a === 'import' && b.files[0]) { const f = b.files[0]; b.value = ''; importJSON(f); }
  });
  let gridT = 0;
  document.addEventListener('input', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'gridsize' || a === 'gridox' || a === 'gridoy') {
      const k = { gridsize: 'size', gridox: 'ox', gridoy: 'oy' }[a];
      const m = deep(S.meta); m.grid = Object.assign({ on: true, size: 70, ox: 0, oy: 0 }, m.grid); m.grid[k] = +b.value;
      if (b.nextElementSibling) b.nextElementSibling.textContent = k === 'size' ? b.value + 'px' : b.value;
      S.meta = Object.assign(m, { v: S.meta.v }); App.Board && App.Board.render();
      clearTimeout(gridT); gridT = setTimeout(() => App.setMeta(deep(S.meta), true), 250);
    }
  });
  function copyText(t) {
    const done = () => App.toast('Link kopyalandı.');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
    function fallback() { const i = document.createElement('textarea'); i.value = t; document.body.appendChild(i); i.select(); try { document.execCommand('copy'); done(); } catch (e) { App.toast('Kopyalanamadı; linki elle seç.', 'err'); } i.remove(); }
  }

  // ---------- Başlangıç ----------
  function randomRoom() {
    const w = ['ejder', 'zindan', 'kale', 'orman', 'magara', 'kule', 'tapinak', 'taverna', 'liman', 'harabe', 'golge', 'yildiz'];
    const ch = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
    for (let i = 0; i < 5; i++) s += ch[R.rnd(ch.length) - 1];
    return w[R.rnd(w.length) - 1] + '-' + s;
  }
  function parseHash() {
    const h = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase();
    if (!h) return null;
    const [room, b] = h.split('~');
    if (!/^[a-z0-9-]{3,40}$/.test(room)) return null;
    return { room, broker: Math.min(Net.BROKERS.length - 1, Math.max(0, +b || 0)) };
  }
  function pidGet() {
    let p = localStorage.getItem(NS + 'dm.pid');
    if (!p) { p = uid('p') + uid(); localStorage.setItem(NS + 'dm.pid', p); }
    return p;
  }

  async function boot() {
    FX.init();
    await IDB.open();
    const h = parseHash();
    if (!h) return showLanding();
    S.room = h.room; S.broker = h.broker;
    const cached = await IDB.get('room:' + S.room);
    if (cached) { Object.assign(S, { meta: cached.meta || S.meta, toks: cached.toks || {}, chars: cached.chars || {}, init: cached.init || S.init, log: cached.log || [], dead: cached.dead || {}, base: cached.base || {}, pend: cached.pend || {} }); }
    const pid = pidGet();
    let me = null; try { me = JSON.parse(localStorage.getItem(NS + 'dm.me.' + S.room) || 'null'); } catch (e) { }
    Net.connect(S.room, S.broker, pid, {
      onMsg, onStatus: setConn,
      onOnline: first => {
        App.synced = true;
        if (App.whenSynced) { const w = App.whenSynced; App.whenSynced = null; setTimeout(w, 0); }
        if (S.me) announce();
        setTimeout(keeperSync, 200);
      }
    });
    if (me && me.name && me.pid) enter(me); else showJoin(pid);
  }
  function announce() { if (S.me) Net.pub('p/' + S.me.pid, { name: S.me.name, role: S.me.role, on: 1, pid: S.me.pid, t: Date.now() }); }
  // Çevrimiçi sayılmak için son 3 dakikada ses vermiş olmak gerekir (sayfa düzgün kapanınca sunucu "çıktı" demez).
  App.isOn = p => !!(p && p.on && (!p.t || Math.abs(Date.now() - p.t) < 180000));
  setInterval(() => { if (Net.status === 'online') announce(); }, 60000);
  addEventListener('pagehide', () => { if (S.me) Net.pub('p/' + S.me.pid, { name: S.me.name, role: S.me.role, on: 0, pid: S.me.pid, t: Date.now() }); });

  function showLanding() {
    $('#gate').hidden = false; $('#app').hidden = true;
    $('#gate').innerHTML = `<div class="gate-card">
      <div class="brand big">${App.logo()}<div><h1>Masa</h1><p>Arkadaşlarınla D&D oynamak için ortak harita, karakter kağıdı ve zar.</p></div></div>
      <button class="btn primary big" data-gate="new">Yeni masa kur (GM)</button>
      <p class="or">ya da</p>
      <form data-gate="joinform" class="joinrow"><input name="code" placeholder="Masa kodu (ör. ejder-ab12c)" aria-label="Masa kodu" autocomplete="off"><button class="btn">Katıl</button></form>
      <p class="muted small">Oyuncuysan GM'in gönderdiği linke tıklaman yeterli.</p>
      ${App.footer()}
    </div>`;
  }
  function showJoin(pid) {
    $('#gate').hidden = false; $('#app').hidden = true;
    const last = localStorage.getItem(NS + 'dm.lastName') || '';
    const wantGM = sessionStorage.getItem('dm.newgm') === S.room;
    $('#gate').innerHTML = `<form class="gate-card" data-gate="join" novalidate>
      <div class="brand">${App.logo()}<div><h1>Masaya katıl</h1><p>Masa: <b>${esc(S.room)}</b></p></div></div>
      <label class="field">Adın<input name="name" maxlength="24" value="${esc(last)}" placeholder="ör. Ayşe" autocomplete="nickname" required></label>
      <p class="err" data-err hidden>Önce adını yaz.</p>
      <div class="role-pick">
        <button class="btn primary big" value="player" ${wantGM ? 'hidden' : ''}>Oyuncuyum</button>
        <button class="btn ${wantGM ? 'primary big' : ''}" value="gm">GM'im (oyunu ben yönetiyorum)</button>
      </div>
      <p class="muted small">Giriş ya da şifre yok. Aynı adla tekrar girersen karakterin seni bulur.</p>
      ${App.footer()}
    </form>`;
    setTimeout(() => $('#gate input[name=name]').focus(), 50);
  }
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-gate]'); if (!f) return;
    e.preventDefault();
    if (f.dataset.gate === 'joinform') {
      const code = (f.code.value || '').trim().toLowerCase().replace(/^.*#/, '');
      if (!/^[a-z0-9-]{3,40}(~\d)?$/.test(code)) { App.toast('Masa kodu geçersiz.', 'err'); return; }
      if (location.hash.slice(1) === code) location.reload(); else location.hash = code; return;
    }
    if (f.dataset.gate === 'join') {
      const role = e.submitter && e.submitter.value === 'gm' ? 'gm' : 'player';
      const name = (f.name.value || '').trim().replace(/\s+/g, ' ').slice(0, 24);
      if (!name) { const er = $('[data-err]', f); er.textContent = 'Önce adını yaz.'; er.hidden = false; f.name.focus(); return; }
      // Masadaki karakterler henüz gelmediyse kısa bekle; yoksa aynı adla dönen oyuncu karakterini bulamaz.
      if (role === 'player' && !App.synced && !f.dataset.waited) {
        const er = $('[data-err]', f), btns = $$('button', f), sub = e.submitter;
        er.textContent = 'Masaya bağlanılıyor…'; er.hidden = false; btns.forEach(b => b.disabled = true);
        let done = false;
        const go = () => { if (done) return; done = true; btns.forEach(b => b.disabled = false); er.hidden = true; f.dataset.waited = '1'; f.requestSubmit(sub); };
        App.whenSynced = go; setTimeout(go, 6000);
        return;
      }
      let pid = pidGet();
      const devicePid = pid;
      // Başka cihazdan aynı adla girildiyse karakteri sahiplen
      if (role === 'player') {
        const mine = Object.values(S.chars).some(c => c.owner === pid);
        if (!mine) {
          const match = Object.values(S.chars).find(c => (c.ownerName || '').toLowerCase() === name.toLowerCase());
          if (match && match.owner) {
            const p = S.pres[match.owner];
            // Bu adla biri şu an masadaysa, büyük ihtimalle başka biri: karakterini elinden alma.
            if (App.isOn(p) && match.owner !== devicePid) {
              const er = $('[data-err]', f); er.textContent = '"' + name + '" adıyla biri şu an masada. Farklı bir ad yaz (ör. ' + name + ' K.).'; er.hidden = false; f.name.focus(); return;
            }
            pid = match.owner;
          }
        }
      }
      localStorage.setItem(NS + 'dm.lastName', name);
      const me = { pid, name, role };
      localStorage.setItem(NS + 'dm.me.' + S.room, JSON.stringify(me));
      sessionStorage.removeItem('dm.newgm');
      if (pid !== devicePid) {
        // Bu cihaz artık o oyuncunun kimliğini kullanır; bağlantıyı bu kimlikle yeniden kur.
        localStorage.setItem(NS + 'dm.pid', pid); location.reload(); return;
      }
      enter(me);
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gate="new"]'); if (!b) return;
    const r = randomRoom(); sessionStorage.setItem('dm.newgm', r);
    location.hash = r;
  });

  function enter(me) {
    S.me = me;
    $('#gate').hidden = true; $('#app').hidden = false;
    document.body.classList.toggle('is-gm', me.role === 'gm');
    if (Net.status === 'online') { announce(); setTimeout(keeperSync, 1500); }
    App.Board.init();
    App.showTab(me.role === 'player' && !App.myChars().length ? 'sheet' : (innerWidth < 900 ? 'board' : 'sheet'));
    App.render();
    if (me.role === 'gm' && !S.meta.v) App.setMeta(deep(S.meta), true);
  }

  App.logo = () => `<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><polygon points="24,3 43,14 43,34 24,45 5,34 5,14" fill="none" stroke="currentColor" stroke-width="2.5"/><polygon points="24,12 35,31 13,31" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 3 L24 12 M43 14 L35 31 M5 14 L13 31 M24 45 L13 31 M24 45 L35 31" stroke="currentColor" stroke-width="1.5"/><text x="24" y="28" text-anchor="middle" font-size="9" font-family="Alegreya, serif" font-weight="700" fill="currentColor">20</text></svg>`;
  App.footer = () => `<p class="attrib">This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">dndbeyond.com/srd</a>. The SRD 5.2 is licensed under the <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener">Creative Commons Attribution 4.0 International License</a>. Kural açıklamaları SRD 5.2'den kısaltılıp Türkçeleştirildi; hazır canavarlar SRD 5.1 ve 5.2'den (ikisi de CC BY 4.0) uyarlandı. Resmî bir Wizards of the Coast ürünü değildir. Canavar ikonları: <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a> (${(window.ICON_AUTHORS || []).join(', ')}), <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. Göllü mağara haritası: Ferrin, <a href="https://opengameart.org/content/cavern-battlemap" target="_blank" rel="noopener">OpenGameArt</a> (CC0).</p>`;

  addEventListener('hashchange', () => location.reload());
  addEventListener('DOMContentLoaded', boot);
})();
