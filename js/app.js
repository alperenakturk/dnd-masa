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
  const App = window.App = { $, $$, esc, uid, deep, NS, mounts: {}, int: {} };
  const S = App.S = {
    room: '', broker: 0, me: null,
    meta: { v: 0, map: null, grid: { on: true, size: 70, ox: 0, oy: 0 }, title: '' },
    toks: {}, chars: {}, init: { v: 0, list: [], turn: 0, round: 1 }, log: [], pres: {},
    imgs: {}, imgParts: {}, seen: {}, dead: {}, base: {}, pend: {}, scenes: [], asks: [], sent: [],
    ui: { tab: 'board', charId: null, adv: '', hidden: false, sec: 'attack', quick: '', rail: true, st: '' }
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
  App.save = function () { clearTimeout(saveT); saveT = setTimeout(App.save.now, 400); };
  App.save.now = function () {
    clearTimeout(saveT); saveT = 0; if (!S.room) return;
    if (App.Session) { if (S.me) App.Session.remember(); App.Session.keepMine(); }
    return IDB.set('room:' + S.room, { meta: S.meta, toks: S.toks, chars: S.chars, init: S.init, log: S.log.slice(-60), dead: S.dead, base: S.base, pend: S.pend });
  };
  // GM'in sahneleri ve notları ayrı kayıtta durur, yalnızca değişince yazılır: açık unutulmuş eski bir sekme yenilerini ezemesin.
  App.gmEdit = 0;
  App.saveGM = function () { if (!S.room) return; App.gmEdit++; return IDB.set('gm:' + S.room, { scenes: S.scenes, gnotes: S.gnotes || '' }).then(() => App.Session && App.Session.tell()); };

  // Sayfa kapanırken ya da telefon başka uygulamaya geçerken bekleyen kaydı hemen yaz.
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) App.save.now(); });
  addEventListener('pagehide', () => { if (saveT) App.save.now(); });

  const ID_RE = /^[a-z0-9_-]{1,40}$/i, IMG_RE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/;
  // ---------- Kimlik ----------
  App.isGM = () => S.me && S.me.role === 'gm';
  App.phone = () => innerWidth < 900;
  App.canEditChar = c => !!c && (App.isGM() || c.owner === S.me.pid);
  // Yapıyı değiştirme (sınıf, seviye, seçimler): GM kilitleyebilir. Can, büyü, çanta kilitlenmez.
  App.canBuild = c => App.isGM() || (!!App.opt('edit') && (!c || c.owner === S.me.pid));
  App.ownsTok = t => !!t && t.kind === 'pc' && !!S.chars[t.charId] && S.chars[t.charId].owner === S.me.pid;
  App.myTurn = () => { const e = S.init.started && S.init.list[S.init.turn]; return !!(e && e.charId && S.chars[e.charId] && S.chars[e.charId].owner === S.me.pid); };
  App.canMoveTok = t => {
    if (!t) return false; if (App.isGM()) return true;
    if (!App.ownsTok(t) || !App.opt('move')) return false;
    const cur = App.opt('turnMove') && S.init.started && S.init.list[S.init.turn];
    return !cur || cur.charId === t.charId;
  };
  App.myChars = () => (S.me ? Object.values(S.chars).filter(c => c.owner === S.me.pid) : []);
  // GM ayarları: masadaki herkes için ortak, haritayla birlikte gider.
  App.OPTS = { lvl: 1, wound: 1, monName: 1, monInit: 1, partyHp: 1, seeRolls: 1, move: 1, turnMove: 0, ping: 1, edit: 1, items: 1, autoPlace: 1, claim: 1 };
  App.opt = k => { const s = S.meta.set; return s && s[k] !== undefined ? s[k] : App.OPTS[k]; };
  App.setOpt = (k, v) => { const m = deep(S.meta); m.set = Object.assign({}, m.set, { [k]: v }); App.setMeta(m); };

  // ---------- GM şifresi ----------
  // Amaç yanlışlıkla GM olarak girilmesini önlemek. Şifrenin kendisi hiçbir yere yazılmaz; tuzlanmış özeti masayla saklanır.
  App.pwOK = !!(window.crypto && crypto.subtle && window.TextEncoder);
  const hex = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  const unhex = h => new Uint8Array((String(h).match(/[0-9a-f]{2}/gi) || []).map(x => parseInt(x, 16)));
  async function pwHash(pw, salt, it) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: it }, key, 256));
  }
  App.makeGk = async pw => { const s = hex(crypto.getRandomValues(new Uint8Array(16))), i = 200000; return { s, i, h: await pwHash(pw, s, i) }; };
  App.checkGk = async (pw, gk) => !!gk && typeof gk.h === 'string' && await pwHash(pw, gk.s, Math.max(1000, Math.min(600000, +gk.i || 200000))) === gk.h;
  App.askGmPassword = async function (title, text, ok) {
    const v = await App.dialog(`<form method="dialog" class="dlg"><h3>${esc(title)}</h3><p>${esc(text)}</p><label class="field">GM şifresi<input name="v" type="password" autocomplete="off" minlength="4" maxlength="60"></label><div class="btnrow end"><button value="no" class="btn" formnovalidate>Vazgeç</button><button value="yes" class="btn primary">${esc(ok || 'Tamam')}</button></div></form>`);
    return v === 'yes' ? $('#dialog input').value : null;
  };
  App.setGmPassword = async function () {
    if (!App.isGM()) return;
    if (!App.pwOK) return App.toast('Bu tarayıcı şifreyi güvenli saklayamıyor. Siteyi https ile aç.', 'err');
    const pw = await App.askGmPassword(S.meta.gk ? 'GM şifresini değiştir' : 'GM şifresi koy', 'Başka bir cihazdan GM olarak girerken bu şifre sorulur. En az 4 harf ya da rakam. Başka yerde kullandığın bir şifreyi yazma.', 'Kaydet');
    if (pw === null) return;
    if (pw.length < 4) return App.toast('Şifre en az 4 karakter olmalı.', 'err');
    const gk = await App.makeGk(pw), m = deep(S.meta); m.gk = gk; App.setMeta(m); App.toast('GM şifresi kaydedildi.');
  };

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
  // "Can tam" durumu boş (null) saklanır; biri sayıya çevirdiyse hepsini sayıya çevir ki iki hasar da sayılsın.
  function fullHp(l) {
    if (!l.some(c => c && c.hp && typeof c.hp.cur === 'number')) return l;
    return l.map(c => { if (!c || !c.hp || typeof c.hp.cur === 'number') return c; try { const x = deep(c); x.hp.cur = R.compute(x).maxHp; return x; } catch (e) { return c; } });
  }
  App._mergeVal = mergeVal;
  function onCharMsg(path, id, data) {
    const was = S.chars[id]; takeChar(path, id, data);
    const now = S.chars[id]; if (was && now && was !== now && (was.owner || '') !== (now.owner || '') && App.Session) App.Session.moved(was, now, data.by);
  }
  function takeChar(path, id, data) {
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
      const m = mergeVal(...fullHp([S.base[path] || data, local, data]));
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
    if (App.isGM() && App.Session) App.Session.toTrash(S.chars[id]);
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
    if (App.sceneImgs().has(id) || (App.Session && App.Session.keepsImg(id))) return;
    delete S.imgs[id]; IDB.del('img:' + id);
  };
  App.sceneImgs = () => new Set((S.scenes || []).map(x => x.map && x.map.img).filter(Boolean));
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
      delete S.imgParts[id]; needSent[id] = Date.now();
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
  let healT = 0, mAt = 0;
  function onMsg(path, data) {
    const seg = path.split('/');
    const vv = data && data.v ? data.v : 0;
    if (seg[0] !== 'e' && seg[0] !== 'i' && seg[0] !== 'p') {
      S.seen[path] = data ? vv : -1; if (path === 'm') mAt = Date.now();
      // Sunucuya bizdekinden eski bir hal yazıldıysa (ör. uzun süre kopuk kalmış bir telefon) birazdan yenisini yolla.
      const mine = seg[0] === 'm' ? S.meta : seg[0] === 'init' ? S.init : seg[0] === 'c' ? S.chars[seg[1]] : seg[0] === 't' ? S.toks[seg[1]] : null;
      if (App.synced && ((mine && (mine.v || 0) > vv) || (data && !data.del && S.dead[path] > vv))) { clearTimeout(healT); healT = setTimeout(() => { if (Net.status === 'online') keeperSync(); }, 2500); }
    }
    switch (seg[0]) {
      case 'm': if (data && accept(S.meta, data)) { S.meta = data; changed(); } break;
      case 't': case 'c': if (!ID_RE.test(seg[1] || '') || (data && !data.del && data.id !== seg[1])) break;
        if (data && data.del) { if (!(S.dead[path] >= vv)) S.dead[path] = vv; const box = seg[0] === 't' ? S.toks : S.chars; if (box[seg[1]] && (box[seg[1]].v || 0) <= vv) { delete box[seg[1]]; changed(); } break; }
        if (data && S.dead[path] >= vv) break;
        if (seg[0] === 'c') { if (!data) { if (S.chars[seg[1]]) { delete S.chars[seg[1]]; changed(); } } else onCharMsg(path, seg[1], data); break; }
        if (!data) { if (S.toks[seg[1]]) { delete S.toks[seg[1]]; changed(); } } else if (accept(S.toks[seg[1]], data)) { S.toks[seg[1]] = data; changed('board'); } break;
      case 'init': if (data && Array.isArray(data.list) && accept(S.init, data)) { data.list = data.list.filter(e => e && ID_RE.test(e.id || '')).map(e => Object.assign(e, { n: Math.round(+e.n) || 0, name: String(e.name || '?') })); data.turn = Math.max(0, Math.round(+data.turn) || 0); data.round = Math.max(1, Math.round(+data.round) || 1); S.init = data; changed(); } break;
      case 'log': if (data && Array.isArray(data.list)) { mergeLog(data.list); changed('log'); } break;
      case 'p': if (!data) { if (S.pres[seg[1]] && !(S.me && seg[1] === S.me.pid)) { delete S.pres[seg[1]]; changed('pres'); } break; }
        if (data && ID_RE.test(seg[1] || '')) { S.pres[seg[1]] = Object.assign({}, S.pres[seg[1]], data); changed('pres'); if (S.me && seg[1] === S.me.pid && !data.on && Net.status === 'online') setTimeout(announce, 300); } break;
      case 'i': if (!ID_RE.test(seg[1] || '')) break; onImgPart(seg[1], seg[2], data); if (seg[2] === 'm') S.seen['i/' + seg[1]] = data ? 1 : -1; break;
      case 'e':
        if (!data) break;
        if (seg[1] === 'roll') { if (Array.isArray(data.lines) && typeof data.id === 'string') App.receiveRoll(data); }
        if (seg[1] === 'init' && App.isGM() && typeof data.charId === 'string' && S.chars[data.charId] && isFinite(data.n)) {
          App.addInit({ name: String(data.name || '?').slice(0, 30), n: Math.round(+data.n), charId: data.charId, dex: Math.round(+data.dex) || 0 });
        }
        // Eksik görseli GM yollar; GM yoksa elinde olan bir başkası.
        if (seg[1] === 'need' && typeof data.img === 'string' && ID_RE.test(data.img)) loadRef(data.img).then(ok => {
          const late = () => Date.now() - (needSent[data.img] || 0) < 20000; if (!ok || late()) return;
          const send = () => { needSent[data.img] = Date.now(); App.publishImg(data.img); };
          if (App.isGM()) send(); else if (!gmOnline()) setTimeout(() => { if (!late()) send(); }, 1000 + R.rnd(4000));
        });
        if (seg[1] === 'need' && data.all) sendAll();
        if (seg[1] === 'ping') App.Board && App.Board.ping(data);
        if (seg[1] === 'ask' && App.receiveAsk) App.receiveAsk(data);
        if (seg[1] === 'next' && App.isGM() && S.init.started) { const cur = S.init.list[S.init.turn]; if (cur && cur.id === data.id) App.nextTurn(1); }
        break;
    }
  }
  // Ağdan gelen atışı temizle (sayılar sayı, sınıf adları yalnızca harf).
  function cleanRoll(r) {
    const word = x => (typeof x === 'string' && /^[a-z]{1,20}$/.test(x)) ? x : undefined;
    r.ask = typeof r.ask === 'string' && ID_RE.test(r.ask) ? r.ask : undefined; r.cid = typeof r.cid === 'string' && ID_RE.test(r.cid) ? r.cid : undefined;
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
    Object.values(S.toks).forEach(t => { if (gm || App.ownsTok(t)) parts.push(['t/' + t.id, t]); });
    Object.values(S.chars).forEach(c => { if (gm || c.owner === S.me.pid) parts.push(['c/' + c.id, c]); });
    parts.forEach(([p, o]) => { if (o && (o.v || 0) > 0 && !(S.seen[p] >= (o.v || 0))) Net.pub(p, o); });
    Object.entries(S.dead).forEach(([p, v]) => { if (!(S.seen[p] >= v)) Net.pub(p, { del: 1, v }); });
    const imgs = gm ? App.refImgs() : App.myChars().map(c => c.avatar && c.avatar.img).filter(Boolean);
    imgs.forEach(id => { if (!(S.seen['i/' + id] > 0)) loadRef(id).then(ok => { if (ok && Net.status === 'online' && !(S.seen['i/' + id] > 0)) App.publishImg(id); }); });
    if (gm) pubLog(); else if (!S.seen.m && S.meta.v && !gmOnline()) { clearTimeout(rescueT); rescueT = setTimeout(rescue, 4000 + R.rnd(5000)); }
  }
  // Masada kullanılan ama bu sayfada hiç gösterilmemiş görsel (ör. oyunculara gösterilen resim) yalnızca diskte olabilir.
  async function loadRef(id) { if (S.imgs[id]) return true; if (!App.refImgs().includes(id)) return false; const d = await IDB.get('img:' + id); if (d) S.imgs[id] = d; return !!d; }
  // Ücretsiz sunucu kayıtları silmiş olabilir. GM yoksa elinde masa olan ilk cihaz, sunucuda hiç izi olmayanları geri koyar.
  let rescueT = 0;
  function rescue() {
    if (Net.status !== 'online' || S.seen.m || gmOnline()) return;
    const none = p => S.seen[p] === undefined;
    if (none('m')) Net.pub('m', S.meta); if (none('init') && S.init.v) Net.pub('init', S.init);
    Object.values(S.toks).forEach(t => none('t/' + t.id) && Net.pub('t/' + t.id, t));
    Object.values(S.chars).forEach(c => none('c/' + c.id) && Net.pub('c/' + c.id, c));
    App.refImgs().forEach(id => { if (S.imgs[id] && !(S.seen['i/' + id] > 0)) App.publishImg(id); });
  }
  // Bağlandık ama sunucudan masa gelmedi: kayıtları saklamıyor olabilir. Masadakilerden iste.
  let askT = 0, sentAll = 0;
  App.askAll = function () { clearTimeout(askT); askT = setTimeout(() => { if (Net.status === 'online' && !S.seen.m && !(S.me && App.isGM())) Net.event('e/need', { all: 1 }); }, 2000); };
  function sendAll() {
    if (!S.me || !S.meta.v || Date.now() - sentAll < 8000) return; const t = sentAll = Date.now();
    setTimeout(announce, 200 + R.rnd(1200));
    if (App.isGM()) { S.seen = {}; keeperSync(); return; }
    setTimeout(() => { if (gmOnline() || mAt > t) return; S.seen = {}; rescue(); }, 1500 + R.rnd(4000));
  }
  const gmOnline = App.gmOnline = () => Object.values(S.pres).some(p => p.role === 'gm' && App.isOn(p));
  App.refImgs = function () {
    const s = new Set();
    if (S.meta.map && S.meta.map.img) s.add(S.meta.map.img);
    if (S.meta.hand && S.meta.hand.img) s.add(S.meta.hand.img);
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
    if (App.isGM()) { r.gm = 1; if (S.ui.hidden) r.hidden = 1; }
    Net.event('e/roll', r);
    App.receiveRoll(r);
  };
  App.receiveRoll = function (r) {
    if (!S.me) return; // henüz giriş ekranında; geçmiş zarlar girince "log" ile gelir
    cleanRoll(r);
    if (S.log.some(x => x.id === r.id)) return;
    S.log.push(r); if (S.log.length > 80) S.log.shift();
    App.save(); pubLog();
    if (!canSee(r)) { renderLog(); return; }
    renderLog();
    if (r.ask && App.isGM() && App.askResult) App.askResult(r);
    showRollCard(r);
    if (Date.now() - r.ts < 15000 && window.FX) {
      let kind = r.fx || 'slash';
      const big = r.lines && r.lines.some(l => l.crit);
      const miss = r.lines && r.lines.some(l => l.fumble);
      if (!miss) FX.play(kind, null, null, big);
    }
  };

  // GM gizli attıysa ya da "oyuncular birbirinin zarını görmesin" dediyse gösterme.
  const canSee = r => App.isGM() || (!r.hidden && (r.by === S.me.pid || r.gm || !!App.opt('seeRolls')));
  function showRollCard(r) {
    const box = $('#rollcards');
    const el = document.createElement('div');
    el.className = 'rollcard' + (r.lines.some(l => l.crit) ? ' crit' : '') + (r.lines.some(l => l.fumble) ? ' fumble' : '') + (r.hidden ? ' hidden' : '');
    el.innerHTML = App.rollHTML(r, true);
    box.prepend(el);
    while (box.children.length > (App.phone() ? 2 : 3)) box.lastChild.remove();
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
  // Zara dokununca hemen atılır; "kaç zar" ve "ekle" önceden ayarlanır.
  const tray = { n: 1, mod: 0 };
  App.diceHTML = function () {
    const dice = [20, 4, 6, 8, 10, 12, 100];
    return `<p class="muted small">Zara dokun, hemen atılır. Sonucu herkes görür.</p>
      <div class="dice-grid">${dice.map(d => `<button class="die-btn d${d}" data-act="die" data-d="${d}" aria-label="${tray.n}d${d} at">${dieSVG(d)}<span>${tray.n > 1 ? tray.n : ''}d${d}</span></button>`).join('')}</div>
      <div class="adv-row" data-advbox></div>
      <div class="tray-row">
        <div class="stepper"><span class="lbl">Kaç zar</span><button data-act="trayn" data-x="-1" aria-label="azalt">−</button><b>${tray.n}</b><button data-act="trayn" data-x="1" aria-label="artır">+</button></div>
        <div class="stepper"><span class="lbl">Sonuca ekle</span><button data-act="traym" data-x="-1" aria-label="azalt">−</button><b>${R.sign(tray.mod)}</b><button data-act="traym" data-x="1" aria-label="artır">+</button></div>
      </div>
      ${App.isGM() ? `<label class="check"><input type="checkbox" data-act="hidden" ${S.ui.hidden ? 'checked' : ''}> Gizli at (oyuncular görmez)</label>` : ''}
      <h3 class="sec">Atış geçmişi</h3><div class="loglist"></div>`;
  };
  function renderDice() {
    const el = $('#tab-dice'); if (el) el.innerHTML = `<div class="pane-pad">${App.diceHTML()}</div>`;
    if (S.ui.quick === 'dice') { const q = $('#quick .q-body'); if (q) q.innerHTML = App.diceHTML(); }
    renderAdv(); renderLog();
  }
  App.renderDice = renderDice;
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
    const list = S.log.filter(canSee).slice(-40).reverse();
    const html = list.length ? list.map(r => `<div class="logitem ${r.hidden ? 'hidden' : ''}">${App.rollHTML(r)}</div>`).join('') : '<p class="empty">Henüz zar atılmadı.</p>';
    $$('.loglist').forEach(el => { el.innerHTML = html; });
  }
  App.renderLog = renderLog;
  function trayRoll(d) {
    const n = tray.n, txt = n + 'd' + d + (tray.mod ? ' ' + R.sign(tray.mod) : '');
    const line = d === 20 && n === 1 ? App.d20Line('d20', tray.mod) : App.dmgLine(txt, n + 'd' + d + (tray.mod ? (tray.mod > 0 ? '+' : '') + tray.mod : ''), {});
    line.k = 'Toplam';
    const c = !App.isGM() && App.myChars()[0];
    App.roll({ who: c ? c.name : S.me.name, label: txt, lines: [line], fx: d === 20 ? 'force' : 'slash' });
  }

  // ---------- Sıra (inisiyatif) ----------
  function sortInit(l) { return l.sort((a, b) => b.n - a.n || (b.dex || 0) - (a.dex || 0) || a.name.localeCompare(b.name)); }
  App.addInit = function (entry, direct) {
    if (App.isGM() && entry.charId) { const q = S.sent.find(x => x.k === 'init' && x.to.includes(entry.charId)); if (q) q.res[entry.charId] = Math.round(+entry.n); } // istenen inisiyatif geldi
    // Oyuncular aynı anda atınca birbirinin kaydını ezmesin: sırayı yalnızca GM yazar.
    const gmOn = gmOnline();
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
  // Oyuncunun görmemesi gereken sıra kayıtları (gizli token ya da "canavarlar sırada görünmesin")
  App.initVisible = e => { if (App.isGM()) return true; const t = e.tokId && S.toks[e.tokId]; if (e.tokId && !App.opt('monInit')) return false; return !(t && (t.hid || (App.Board && App.Board.fogged && App.Board.fogged(t)))); };
  App.initName = e => (e.tokId && !App.isGM() && !App.opt('monName') ? 'Bilinmeyen yaratık' : e.name);
  App.nextTurn = function (dir) {
    const I = deep(S.init); if (!I.list.length) return;
    if (!I.started) { I.started = true; I.turn = 0; I.round = 1; App.setInit(I); return; }
    I.turn += dir;
    if (I.turn >= I.list.length) { I.turn = 0; I.round++; }
    if (I.turn < 0) { I.turn = I.list.length - 1; I.round = Math.max(1, I.round - 1); }
    App.setInit(I);
  };
  App.initHTML = function () {
    const I = S.init, gm = App.isGM(), cur = I.started && I.list[I.turn];
    const rows = I.list.map((e, i) => ({ e, i })).filter(x => App.initVisible(x.e));
    return `<div class="init-head"><h2>Savaş sırası</h2>${I.list.length && I.started ? `<span class="round">${I.round}. tur</span>` : ''}</div>
      ${rows.length ? `<ol class="initlist">${rows.map(({ e, i }) => {
        const c = e.charId && S.chars[e.charId], t = e.tokId && S.toks[e.tokId];
        let hp = '';
        if (c && (gm || c.owner === S.me.pid || App.opt('partyHp'))) { const o = R.compute(c); hp = hpBar(c.hp.cur == null ? o.maxHp : c.hp.cur, o.maxHp); }
        else if (t && (gm || !t.hideHp)) hp = hpBar(t.hp, t.maxHp);
        else if (t && App.opt('wound')) hp = `<span class="wound">${App.woundText(t.hp, t.maxHp)}</span>`;
        return `<li class="${I.started && i === I.turn ? 'now' : ''} ${t && t.hid ? 'hid' : ''}"><span class="ini-n">${e.n}</span><span class="ini-name">${esc(App.initName(e))}</span>${hp || '<span></span>'}
          ${gm ? `<span class="ini-ctl"><button class="icon" data-act="initset" data-id="${e.id}" title="Değeri değiştir" aria-label="Değeri değiştir">✎</button><button class="icon" data-act="initdel" data-id="${e.id}" title="Sıradan çıkar" aria-label="Sıradan çıkar">✕</button></span>` : ''}</li>`;
      }).join('')}</ol>` : `<p class="empty">${gm ? 'Savaş yok. Başlatmak için herkesten inisiyatif iste.' : 'Şu an savaş yok. Savaş başlayınca GM senden inisiyatif zarı ister.'}</p>`}
      ${cur && !App.initVisible(cur) ? '<p class="turn-now">Şimdi sırada: <b>GM</b></p>' : ''}`;
  };
  App.woundText = (hp, max) => { const r = max ? hp / max : 1; return hp <= 0 ? 'Düştü' : r >= 1 ? 'Sapasağlam' : r > .5 ? 'Yaralı' : r > .2 ? 'Ağır yaralı' : 'Zor ayakta'; };
  App.partyHTML = function () {
    const party = Object.values(S.chars).filter(c => !c.npc);
    return party.length ? party.map(c => {
      const o = R.compute(c), hp = c.hp.cur == null ? o.maxHp : c.hp.cur, see = App.isGM() || c.owner === S.me.pid || App.opt('partyHp');
      return `<div class="pm"><img src="${App.avatarURL(c)}" alt=""><div><b>${esc(c.name || 'İsimsiz')}</b><small>${esc(o.sp.n)} ${esc(o.cl.n)} ${o.lvl}${App.isOn(S.pres[c.owner]) ? '' : ' · çevrimdışı'}</small>${see ? hpBar(hp, o.maxHp) : ''}</div><span class="pm-ac" title="Zırh Sınıfı">AC ${o.ac}</span></div>`;
    }).join('') : '<p class="empty">Henüz karakter yok.</p>';
  };
  function renderInit() {
    const el = $('#tab-init'); if (!el) return;
    if (App.isGM()) { if (App.GM) App.GM.renderPlay(el); return; }
    const mine = App.myChars().filter(c => !S.init.list.some(e => e.charId === c.id));
    setHTML(el, `<div class="pane-pad">${App.initHTML()}
      <div class="btnrow">${mine.map(c => `<button class="btn" data-act="myinit" data-id="${c.id}">${esc(c.name)} için inisiyatif at</button>`).join('')}${App.myTurn() ? '<button class="btn primary" data-act="endturn">Sıramı bitir</button>' : ''}</div>
      <h3 class="sec">Grup</h3><div class="party">${App.partyHTML()}</div></div>`);
  }
  // Yalnızca değişen içerik yazılır; böylece ekran titremez, açık kutular kapanmaz.
  const lastHTML = new WeakMap();
  function setHTML(node, html) { if (node && lastHTML.get(node) !== html) { node.innerHTML = html; lastHTML.set(node, html); return true; } return false; }
  App.setHTML = setHTML;
  // Bölümlü panel: list = [{ id, html, card, once }]. Yazı yazılan bölüme dokunulmaz.
  App.sections = function (el, list) {
    const key = S.room + '|' + list.map(x => x.id).join(',');
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      el.innerHTML = `<div class="pane-pad">${list.map(x => `<section class="${x.card === false ? '' : 'card'}" data-sec="${x.id}"></section>`).join('')}</div>`;
    }
    list.forEach(x => {
      const n = $('[data-sec="' + x.id + '"]', el); if (!n) return;
      if (App.mounts[x.id]) { if (!n.dataset.mounted) { n.dataset.mounted = 1; App.mounts[x.id](n); } return; }
      if (x.once && n.dataset.mounted) return;
      if (n.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]):not([type=radio]),textarea,select')) return;
      n.dataset.mounted = 1; if (setHTML(n, x.html) && x.after) x.after(n);
    });
  };
  function hpBar(cur, max) {
    max = Math.max(1, +max || 1); cur = Math.max(0, +cur || 0);
    const p = Math.round(100 * Math.min(1, cur / max));
    return `<span class="hpbar ${p <= 25 ? 'low' : p <= 50 ? 'mid' : ''}" title="${cur}/${max} HP"><i style="width:${p}%"></i><em>${cur}/${max}</em></span>`;
  }
  App.hpBar = hpBar;

  App.avatarURL = function (c) {
    if (c && c.avatar && c.avatar.kind === 'img' && c.avatar.img) { const u = App.img(c.avatar.img); if (u) return u; }
    return Avatar.url(c && c.avatar, c && c.species, App.eqOf(c));
  };
  App.eqOf = c => (c ? { armor: c.armor, shield: c.shield, weapons: c.weapons, cls: c.cls } : {});
  App.fullURL = c => Avatar.fullUrl(c && c.avatar, c && c.species, App.eqOf(c));
  // Oyun ikonu (game-icons) satır içi; renk yazı renginden gelir.
  App.ic = (k, cls) => { const d = window.ICONS && Object.prototype.hasOwnProperty.call(ICONS, k) ? ICONS[k] : ''; return `<svg class="gi ${cls || ''}" viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`; };

  App.drawQR = function (el, text) {
    if (!el || !window.qrcode) return;
    try { const q = qrcode(0, 'M'); q.addData(text); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { el.textContent = ''; }
  };
  App.link = function () {
    const base = location.origin + location.pathname;
    return base + '#' + S.room + (S.broker ? '~' + S.broker : '');
  };

  App.exportJSON = exportJSON;
  async function exportJSON() {
    const imgs = {};
    for (const id of new Set([...App.refImgs(), ...App.sceneImgs()])) { const u = S.imgs[id] || await IDB.get('img:' + id); if (u) imgs[id] = u; }
    const meta = deep(S.meta); delete meta.gk; // şifre özeti yedeğe yazılmaz
    const data = { app: 'dnd-masa', version: 2, exportedAt: new Date().toISOString(), room: S.room, meta, gnotes: S.gnotes || '', scenes: S.scenes, toks: S.toks, chars: S.chars, init: S.init, log: S.log.slice(-60), imgs };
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
    App.Session.backup('dosyadan yüklemeden önce'); App.applyBackup(data);
  }
  App.applyBackup = function (data) {
    const okId = id => typeof id === 'string' && ID_RE.test(id);
    Object.keys(S.toks).forEach(id => { if (!data.toks || !data.toks[id]) kill('t/' + id, S.toks[id]); });
    // Otomatik yedekte (keep) sonradan eklenen karakterler kalır; dosyadan yüklemede silinenler "Silinen karakterler"e gider.
    const stay = {}; Object.keys(S.chars).forEach(id => { if (data.chars[id]) return; if (data.keep) { stay[id] = S.chars[id]; return; } if (App.Session) App.Session.toTrash(S.chars[id]); kill('c/' + id, S.chars[id]); });
    // Yeni sürüm numarası, masadaki her şeyden büyük olsun ki herkes yedeği kabul etsin.
    const bump = (o, path, cur) => { o.v = Math.max(o.v || 0, (cur && cur.v) || 0, S.dead[path] || 0, 1) + 1000; delete S.dead[path]; delete S.pend[path]; delete S.base[path]; if (S.me) o.by = S.me.pid; return o; };
    const used = new Set([data.meta && data.meta.map && data.meta.map.img, data.meta && data.meta.hand && data.meta.hand.img, ...Object.values(data.toks || {}).map(t => t && t.img), ...Object.values(data.chars || {}).map(c => c && c.avatar && c.avatar.img)]);
    Object.entries(data.imgs || {}).forEach(([id, u]) => { if (okId(id) && IMG_RE.test(u)) { S.imgs[id] = u; IDB.set('img:' + id, u); if (used.has(id)) App.publishImg(id); } });
    const oldT = S.toks, oldC = S.chars;
    S.toks = {}; Object.values(data.toks || {}).forEach(t => { if (t && okId(t.id)) { S.toks[t.id] = bump(t, 't/' + t.id, oldT[t.id]); Net.pub('t/' + t.id, t); } });
    // Karakterin kimde olduğu geri alınmaz: yedekten sonra telefon değiştiren oyuncu karakterini kaybetmesin.
    S.chars = stay; Object.values(data.chars || {}).forEach(c => { if (c && okId(c.id)) { const o = oldC[c.id]; if (o) { c.owner = o.owner; c.ownerName = o.ownerName; c.npc = o.npc; } S.chars[c.id] = bump(fixChar(c), 'c/' + c.id, oldC[c.id]); Net.pub('c/' + c.id, c); } });
    const gk = S.meta.gk;
    S.meta = bump(Object.assign({ grid: { on: true, size: 70, ox: 0, oy: 0 } }, data.meta || {}), 'm', S.meta); if (gk) S.meta.gk = gk; else delete S.meta.gk;
    if (typeof data.gnotes === 'string' && data.gnotes) S.gnotes = data.gnotes.slice(0, 60000);
    if (Array.isArray(data.scenes)) S.scenes = data.scenes.filter(x => x && okId(x.id) && Array.isArray(x.toks));
    App.saveGM();
    Net.pub('m', S.meta);
    S.init = bump(Object.assign({ list: [], turn: 0, round: 1 }, data.init || {}), 'init', S.init); if (!Array.isArray(S.init.list)) S.init.list = []; Net.pub('init', S.init);
    if (Array.isArray(data.log)) mergeLog(data.log);
    App.save(); App.render(); App.toast('Yedek geri yüklendi.');
  };
  function fixChar(c) { const b = R.blankChar(); for (const k in b) if (c[k] === undefined) c[k] = b[k]; c.level = Math.max(1, Math.min(D.MAX_LEVEL || 5, +c.level || 1)); if (!Array.isArray(c.inv)) c.inv = []; return c; }
  App.fixChar = fixChar;
  App.resetTable = () => resetTable();
  async function resetTable() {
    if (!await App.confirm('Masayı sıfırla?', 'Harita, tüm tokenlar, karakterler ve sıra silinecek. Silmeden önce otomatik yedek alınır; pişman olursan aynı bölümden geri dönebilirsin.', 'Her şeyi sil')) return;
    App.Session.backup('sıfırlamadan önce');
    Object.keys(S.toks).forEach(id => kill('t/' + id, S.toks[id]));
    Object.keys(S.chars).forEach(id => kill('c/' + id, S.chars[id]));
    if (S.meta.map && S.meta.map.img) App.deleteImg(S.meta.map.img);
    S.toks = {}; S.chars = {}; S.log = [];
    App.setMeta({ v: S.meta.v, map: null, grid: { on: true, size: 70, ox: 0, oy: 0 }, title: S.meta.title || '', gk: S.meta.gk, set: S.meta.set }, true);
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
  let dlgFin = null;
  App.closeDialog = () => { if (dlgFin) dlgFin(''); };
  App.dialog = function (html) {
    return new Promise(res => {
      const d = $('#dialog'); let done = false;
      if (d.open && dlgFin) dlgFin('');
      const fin = v => { if (done) return; done = true; if (dlgFin === fin) dlgFin = null; if (d.open) d.close(v); res(v); };
      dlgFin = fin;
      d.innerHTML = html; d.returnValue = ''; d.scrollTop = 0;
      d.onclose = () => { if (!d.open) fin(d.returnValue); }; // önceki pencerenin geç gelen kapanışı yenisini kapatmasın
      d.onclick = e => { if (e.target === d) fin(''); };
      d.oncancel = e => { e.preventDefault(); fin(''); };
      const f = $('form', d);
      if (f) f.addEventListener('submit', e => { e.preventDefault(); fin(e.submitter ? e.submitter.value : ''); });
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

  // ---------- Gezinme ----------
  const TABS = {
    gm: [['init', 'Oyun', 'u-turn'], ['scene', 'Sahne', 'u-map'], ['mon', 'Canavar', 'u-monster'], ['sheet', 'Karakter', 'u-party'], ['dice', 'Zar', 'u-dice'], ['guide', 'Rehber', 'u-guide'], ['gm', 'Ayarlar', 'u-gear']],
    player: [['sheet', 'Karakter', 'u-party'], ['dice', 'Zar', 'u-dice'], ['init', 'Sıra', 'u-turn'], ['guide', 'Rehber', 'u-guide']]
  };
  const tabsOf = () => TABS[App.isGM() ? 'gm' : 'player'];
  App.showTab = function (t) {
    const list = tabsOf().map(x => x[0]);
    if (t !== 'board' && !list.includes(t)) t = list[0];
    S.ui.tab = t;
    if (t !== 'board') S.ui.sideTab = t;
    const side = S.ui.sideTab && list.includes(S.ui.sideTab) ? S.ui.sideTab : list[0];
    document.body.dataset.tab = t;
    if (t !== 'board') App.closeQuick();
    $$('.tabbtn').forEach(b => { const on = b.dataset.tab === (b.closest('.bottomtabs') ? t : side); b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
    $$('.side .tabpane').forEach(p => p.classList.toggle('on', p.id === 'tab-' + side));
    $('#side-title').textContent = (tabsOf().find(x => x[0] === side) || ['', ''])[1];
    if (t === 'guide' || side === 'guide') App.Guide && App.Guide.mount($('#tab-guide'));
    if (t === 'board' && App.Board) App.Board.resize();
  };
  function buildNav() {
    const btn = x => `<button class="tabbtn" data-act="tab" data-tab="${x[0]}">${App.ic(x[2])}<span>${x[1]}</span></button>`;
    $('.sidetabs').innerHTML = tabsOf().map(btn).join('');
    $('.bottomtabs').innerHTML = App.isGM() ? btn(['board', 'Harita', 'u-map']) + ['init', 'mon', 'dice'].map(k => btn(TABS.gm.find(x => x[0] === k))).join('') + `<button class="tabbtn" data-act="menu">${App.ic('u-gear')}<span>Menü</span></button>` : '';
  }

  // ---------- Telefon: ikon şeridi, alt kart, hızlı panel ----------
  const RAIL = [['dice', 'Zar', 'u-dice'], ['attack', 'Saldır', 'u-attack'], ['spells', 'Büyü', 'u-spell'], ['skills', 'Beceri', 'u-skill'], ['bag', 'Çanta', 'u-bag'], ['hp', 'Can', 'u-heart']];
  App.quick = function (k) {
    if (!App.phone() && k !== 'dice') { S.ui.sec = k; App.showTab('sheet'); App.Sheet.render(); return; }
    S.ui.quick = S.ui.quick === k ? '' : k;
    if (S.ui.tab !== 'board') { S.ui.quick = k; App.showTab('board'); S.ui.quick = k; }
    if (App.Board) { App.Board.deselect(); if (App.phone()) App.Board.peek(!!S.ui.quick); }
    renderQuick(); renderHud();
  };
  App.closeQuick = function () { if (!S.ui.quick) return; S.ui.quick = ''; if (App.Board && App.Board.peek) App.Board.peek(false); renderQuick(); renderHud(); };
  let quickKey = '';
  function renderQuick() {
    const q = $('#quick'), k = S.ui.quick;
    if (!k || App.isGM()) { q.hidden = true; quickKey = ''; return; }
    const c = App.Sheet && App.Sheet.current();
    const name = (RAIL.find(x => x[0] === k) || ['', 'Zar', 'u-dice']);
    if (quickKey !== k) {
      q.innerHTML = `<header class="q-head">${App.ic(name[2])}<b>${name[1]}</b>${k !== 'dice' && c ? `<small>${esc(c.name || '')}</small>` : ''}<button class="icon" data-act="qclose" aria-label="Kapat">✕</button></header><div class="q-body"></div>`;
      quickKey = k; q.hidden = false; q.classList.remove('in'); void q.offsetWidth; q.classList.add('in');
      if (k === 'dice') { renderDice(); return; }
    }
    if (k !== 'dice' && App.Sheet) App.Sheet.renderQuick($('.q-body', q), k);
  }
  App.renderQuick = renderQuick;
  // Başlıktan aşağı çekince kapanır.
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest && e.target.closest('.q-head'); if (!h || e.target.closest('button')) return;
    const y0 = e.clientY, q = $('#quick');
    const mv = ev => { q.style.transform = `translateY(${Math.max(0, ev.clientY - y0)}px)`; };
    const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); q.style.transform = ''; if (ev.clientY - y0 > 60) App.closeQuick(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  let wasMyTurn = false;
  function renderHud() {
    const gm = App.isGM(), I = S.init, cur = I.started && I.list[I.turn];
    // Sıra göstergesi
    const tb = $('#turnbar'), mine = App.myTurn();
    tb.hidden = !cur;
    if (cur) {
      tb.className = mine ? 'mine' : '';
      setHTML(tb, `<span><small>${I.round}. tur</small> ${mine ? '<b>Senin sıran!</b>' : 'Sıra: <b>' + esc(App.initVisible(cur) ? App.initName(cur) : 'GM') + '</b>'}</span>${gm ? '<button class="btn small" data-act="initnext">Sıradaki ›</button>' : mine ? '<button class="btn small" data-act="endturn">Bitir</button>' : ''}`);
    }
    if (mine && !wasMyTurn) { App.toast('Senin sıran! Hareket et ve bir aksiyon yap.'); try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (e) { } }
    wasMyTurn = mine;
    // Oyuncu şeridi
    const rail = $('#rail'), strip = $('#strip');
    rail.hidden = gm; strip.hidden = gm; $('.bottomtabs').hidden = !gm;
    if (gm) return;
    const c = App.Sheet && App.Sheet.current();
    if (!c) {
      setHTML(rail, `<button class="rl-b ${S.ui.quick === 'dice' ? 'on' : ''}" data-act="q" data-q="dice">${App.ic('u-dice')}<span>Zar</span></button>`);
      setHTML(strip, `<button class="btn primary st-new" data-sh="new">Karakterini oluştur</button><button class="st-menu" data-act="menu" aria-label="Menü">${App.ic('u-gear')}<span>Menü</span></button>`);
      return;
    }
    const o = R.compute(c), hp = c.hp.cur == null ? o.maxHp : c.hp.cur;
    const items = RAIL.filter(x => x[0] !== 'spells' || App.Sheet.hasSpells(c, o));
    rail.classList.toggle('shut', !S.ui.rail);
    setHTML(rail, (S.ui.rail ? items.map(x => `<button class="rl-b ${S.ui.quick === x[0] ? 'on' : ''}" data-act="q" data-q="${x[0]}" aria-pressed="${S.ui.quick === x[0]}">${App.ic(x[2])}<span>${x[1]}</span></button>`).join('') : '')
      + `<button class="rl-t" data-act="rail" aria-label="${S.ui.rail ? 'Kısayolları gizle' : 'Kısayolları aç'}">${S.ui.rail ? '›' : App.ic('u-dice')}</button>`);
    setHTML(strip, `<button class="st-me" data-act="tab" data-tab="sheet" aria-label="Karakter kağıdı"><img src="${App.avatarURL(c)}" alt=""><span><b>${esc(c.name || 'İsimsiz')}</b>${hpBar(hp, o.maxHp)}</span></button>
      <span class="st-ac" title="Zırh Sınıfı"><small>AC</small><b>${o.ac}</b></span>
      <button class="st-menu" data-act="menu" aria-label="Menü">${App.ic('u-guide')}<span>Menü</span></button>`);
  }
  App.renderHud = renderHud;

  App.menu = async function () {
    const gm = App.isGM(), phone = App.phone();
    const row = (v, ic, t, d) => `<button value="${v}" class="mrow">${App.ic(ic)}<span><b>${t}</b><small>${d}</small></span></button>`;
    const v = await App.dialog(`<form method="dialog" class="dlg menu"><h3>${esc(S.me.name)} <small class="muted">${gm ? 'GM' : 'oyuncu'} · ${esc(S.meta.title || S.room)}</small></h3>
      ${gm ? (phone ? row('t:scene', 'u-map', 'Sahne', 'Harita, sis, müzik') + row('t:sheet', 'u-party', 'Karakterler', 'Oyuncuların kağıtları') + row('t:guide', 'u-guide', 'Rehber', 'Kural, eşya ve büyü ara') + row('t:gm', 'u-gear', 'Ayarlar', 'Davet linki, şifre, izinler, yedek') : row('t:gm', 'u-gear', 'Ayarlar', 'Davet linki, şifre, izinler, yedek'))
        : row('t:sheet', 'u-party', 'Karakter kağıdı', 'Bütün bilgilerin') + row('t:init', 'u-turn', 'Sıra ve grup', 'Kim ne zaman oynuyor, kim ne durumda') + row('t:guide', 'u-guide', 'Rehber', 'Kural, eşya, büyü ve ırkları ara') + (phone ? row('t:dice', 'u-dice', 'Zar geçmişi', 'Atılan bütün zarlar') : '') + row('help', 'u-feather', 'Nasıl oynanır?', 'İlk kez oynayanlar için kısa anlatım')}
      ${!gm && App.handForMe && App.handForMe() ? row('hand', 'u-feather', 'GM\'in gösterdiği', 'Son gösterilen yazı ya da resmi yeniden aç') : ''}${gm ? row('hand', 'u-feather', 'Oyunculara göster', 'Mektup, ipucu ya da resim') : ''}
      ${row('find', 'u-eye', 'Ara', gm ? 'Kural, canavar, harita, ses, eşya, büyü: hepsinde' : 'Kural, büyü, eşya, sınıf: hepsinde')}
      ${row('me', 'u-crown', gm ? 'Adım ve çıkış' : 'Karakter değiştir, çıkış', gm ? 'Adını değiştir, oyuncu olarak gir, masadan çık' : 'Başka karaktere geç, adını düzelt, masadan çık')}
      <div class="btnrow end"><button value="" class="btn">Kapat</button></div></form>`);
    if (v.startsWith('t:')) { App.showTab(v.slice(2)); if (v === 't:sheet' && !gm) App.Sheet.render(); }
    if (v === 'help') App.tour(true);
    if (v === 'find') App.find && App.find();
    if (v === 'hand') gm ? App.GMT.handout() : App.renderHand(true);
    if (v === 'me') App.Session.menu();
  };
  App.tour = async function (force) {
    const k = App.isGM() ? 'gm' : 'player', key = NS + 'dm.tour.' + k;
    if (!D.TOUR || (!force && localStorage.getItem(key))) return;
    localStorage.setItem(key, '1');
    await App.dialog(`<form method="dialog" class="dlg tour"><h3>${k === 'gm' ? 'GM ekranı kısaca' : 'Nasıl oynanır?'}</h3><ol>${D.TOUR[k].map(x => `<li><b>${esc(x.t)}</b><p>${esc(x.d)}</p></li>`).join('')}</ol>
      ${k === 'player' && D.CHEAT ? `<h4>Sıran gelince</h4><ul class="cheat">${D.CHEAT.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="btnrow end"><button value="" class="btn primary">Anladım</button></div></form>`);
  };

  // parts: null = hepsi; ya da changed() türlerinden oluşan küme.
  App.render = function (parts) {
    if (!S.me) { if (App.Session) App.Session.refresh(); return; }
    const all = !(parts instanceof Set), has = k => all || parts.has(k);
    renderHeader(); App.renderHand && App.renderHand();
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
    if (all || has('board') || has('pres')) { renderInit(); if (App.isGM() && App.GM) App.GM.render(); }
    if (all || has('board')) { renderHud(); if (S.ui.quick && S.ui.quick !== 'dice') renderQuick(); }
    if (!$('#tab-dice').innerHTML) renderDice(); else if (all || has('log')) renderLog();
  };
  function renderHeader() {
    const gmOn = gmOnline();
    setHTML($('#hdr-me'), `<span class="role ${App.isGM() ? 'gm' : ''}">${App.isGM() ? 'GM' : 'Oyuncu'}</span> ${esc(S.me.name)}`);
    $('#hdr-gm').textContent = App.isGM() ? '' : (gmOn ? 'GM masada' : 'GM bağlı değil');
    $('#hdr-gm').className = 'gmstate ' + (gmOn ? 'on' : '');
    $('#hdr-title').textContent = S.meta.title || 'Masa';
    $('#hdr-room').textContent = S.room;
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
      case 'menu': App.menu(); break;
      case 'q': App.quick(b.dataset.q); break;
      case 'qclose': App.closeQuick(); break;
      case 'rail': S.ui.rail = !S.ui.rail; if (!S.ui.rail) App.closeQuick(); renderHud(); break;
      case 'endturn': { const cur = S.init.list[S.init.turn]; if (!cur || !App.myTurn()) break; const gmOn = gmOnline(); if (gmOn && Net.status === 'online') Net.event('e/next', { id: cur.id }); else App.nextTurn(1); break; }
      case 'die': trayRoll(+b.dataset.d); break;
      case 'trayn': tray.n = Math.max(1, Math.min(20, tray.n + +b.dataset.x)); renderDice(); break;
      case 'traym': tray.mod = Math.max(-20, Math.min(30, tray.mod + +b.dataset.x)); renderDice(); break;
      case 'adv': S.ui.adv = b.dataset.v; renderAdv(); break;
      case 'myinit': { const c = S.chars[b.dataset.id]; if (c) App.rollInitFor(c); break; }
      case 'initnext': App.nextTurn(1); break;
      case 'initprev': App.nextTurn(-1); break;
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
      case 'initclear': if (await App.confirm('Savaşı bitir?', 'Savaş sırası boşaltılacak.', 'Bitir')) App.setInit({ v: S.init.v, list: [], turn: 0, round: 1 }); break;
      case 'copylink': copyText(App.link()); break;
      case 'mapdel': {
        if (!await App.confirm('Haritayı kaldır?', 'Harita herkesin ekranından kalkar. Tokenlar yerinde kalır.', 'Kaldır')) break;
        const m = deep(S.meta); const old = m.map && m.map.img; m.map = null; App.setMeta(m); if (old) App.deleteImg(old); break;
      }
      case 'npcadd': addNPC(); break;
      case 'gmpw': App.setGmPassword(); break;
      case 'export': exportJSON(); break;
      case 'reset': resetTable(); break;
      case 'switchbroker': {
        if (!await App.confirm('Diğer sunucuya geç?', 'Masa ikinci ücretsiz sunucuya taşınır, her şey olduğu gibi gelir. Sayfası açık olan oyuncular yarım dakika içinde peşinden gelir; gelmeyen olursa yeni linki gönder.', 'Geç')) break;
        S.broker = (S.broker + 1) % Net.BROKERS.length;
        S.broker = (S.broker + Net.BROKERS.length - 1) % Net.BROKERS.length; App.Session.toOther(); break;
      }
    }
  });
  document.addEventListener('change', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'hidden') { S.ui.hidden = b.checked; }
    if (a === 'opt') { App.setOpt(b.dataset.k, b.type === 'checkbox' ? (b.checked ? 1 : 0) : b.value); }
    if (a === 'title') { const m = deep(S.meta); m.title = b.value.trim().slice(0, 40); App.setMeta(m); }
    if (a === 'gridon') { const m = deep(S.meta); m.grid = Object.assign({}, m.grid, { on: b.checked }); App.setMeta(m); }
    if (a === 'mapfile' && b.files[0]) {
      const f = b.files[0]; b.value = '';
      App.toast('Harita hazırlanıyor…');
      try {
        const r = await App.processImage(f, 2600, false, 0.8);
        const m = deep(S.meta); const old = m.map && m.map.img;
        m.map = { img: App.addImg(r.url), w: r.w, h: r.h, name: (f.name || 'Harita').replace(/\.[a-z0-9]+$/i, '').slice(0, 40) }; delete m.fog;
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

  // ---------- Kim masada ----------
  function announce() { if (S.me) Net.pub('p/' + S.me.pid, { name: S.me.name, role: S.me.role, on: 1, pid: S.me.pid, t: Date.now(), st: S.ui.st || '' }); }
  App.setStatus = st => { if (S.ui.st !== st) { S.ui.st = st; if (Net.status === 'online') announce(); } };
  // Çevrimiçi sayılmak için son 3 dakikada ses vermiş olmak gerekir (sayfa düzgün kapanınca sunucu "çıktı" demez).
  App.isOn = p => !!(p && p.on && (!p.t || Math.abs(Date.now() - p.t) < 180000));
  setInterval(() => { if (Net.status === 'online') announce(); }, 60000);
  function off() { if (S.me) Net.pub('p/' + S.me.pid, { name: S.me.name, role: S.me.role, on: 0, pid: S.me.pid, t: Date.now() }); }
  addEventListener('pagehide', off);
  // Telefon sayfayı bellekten geri açarsa (geri tuşu, uygulama değiştirme) hemen "buradayım" de.
  addEventListener('pageshow', e => { if (e.persisted && S.me && Net.status === 'online') announce(); });
  // Aynı kişi birkaç cihazdan girmiş olabilir: her addan bir tane, bağlı olan önce.
  App.players = function () {
    const m = new Map();
    Object.entries(S.pres).forEach(([pid, p]) => {
      if (!p.name) return; const k = p.role + '|' + p.name.toLocaleLowerCase('tr'), o = m.get(k), on = App.isOn(p), has = Object.values(S.chars).some(c => c.owner === pid);
      const w = (on ? 4 : 0) + (has ? 2 : 0) + (p.t || 0) / 1e14; if (!o || w > o.w) m.set(k, { pid, p, w });
    });
    return [...m.values()].sort((a, b) => b.w - a.w).map(x => [x.pid, x.p]);
  };

  App.logo = () => `<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><polygon points="24,3 43,14 43,34 24,45 5,34 5,14" fill="none" stroke="currentColor" stroke-width="2.5"/><polygon points="24,12 35,31 13,31" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 3 L24 12 M43 14 L35 31 M5 14 L13 31 M24 45 L13 31 M24 45 L35 31" stroke="currentColor" stroke-width="1.5"/><text x="24" y="28" text-anchor="middle" font-size="9" font-family="Alegreya, serif" font-weight="700" fill="currentColor">20</text></svg>`;
  App.footer = () => `<details class="attrib"><summary>Kaynaklar ve lisans (SRD 5.2, CC BY 4.0)</summary><p>This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">dndbeyond.com/srd</a>. The SRD 5.2 is licensed under the <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener">Creative Commons Attribution 4.0 International License</a>. Kural açıklamaları SRD 5.2'den kısaltılıp Türkçeleştirildi; hazır canavarlar SRD 5.1 ve 5.2'den (ikisi de CC BY 4.0) uyarlandı. Resmî bir Wizards of the Coast ürünü değildir. Canavar, eşya ve arayüz simgeleri: <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a> (${(window.ICON_AUTHORS || []).join(', ')}), <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. Elle çizilmiş haritalar: <a href="https://elven-tower.itch.io" target="_blank" rel="noopener">Elven Tower Cartography</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, kırpıldı ve küçültüldü), Dyson Logos, Kevin Crawford ve Ferrin (OpenGameArt, CC0). Ayrıntısı: <a href="https://github.com/alperenakturk/dnd-masa/blob/main/img/maps/KAYNAKLAR.md" target="_blank" rel="noopener">harita kaynakları</a>.</p>${App.Music && App.Music.creditsHTML ? App.Music.creditsHTML() : ''}</details>`;

  Object.assign(App.int, { onMsg, setConn, announce, off, keeperSync, buildNav });
})();
