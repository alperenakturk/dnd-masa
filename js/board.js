/* Harita: kaydırma, yakınlaştırma, kareler, tokenlar, işaret (ping). */
(function () {
  const App = window.App, D = window.D, R = window.R;
  const { $, esc, deep } = App;
  const S = App.S;
  const B = App.Board = {};
  const view = { x: 0, y: 0, z: 1, fitted: false };
  let vp, world, mapImg, grid, toksEl, pingsEl, panel, fogEl, ruleEl, curtainEl, panelPending = false;
  B.tool = 'hand'; B.brush = 3;
  let selected = null, lastMap = undefined;

  function G() { return Object.assign({ on: true, size: 70, ox: 0, oy: 0 }, S.meta.grid || {}); }
  function worldSize() {
    const m = S.meta.map; const g = G();
    if (m && m.img && m.w) return { w: m.w, h: m.h };
    let cols = 12, rows = 8;
    Object.values(S.toks).forEach(t => { cols = Math.max(cols, Math.ceil(t.x + (t.size || 1)) + 1); rows = Math.max(rows, Math.ceil(t.y + (t.size || 1)) + 1); });
    return { w: g.size * Math.min(cols, 60) + g.ox, h: g.size * Math.min(rows, 60) + g.oy };
  }

  B.init = function () {
    if (vp) return;
    const host = $('#tab-board');
    host.innerHTML = `<div class="vp" tabindex="0" aria-label="Harita. Sürükleyerek kaydır, tekerlek ya da iki parmakla yakınlaştır, çift tıklayarak işaret koy.">
        <div class="world"><img class="mapimg" alt="" draggable="false"><div class="gridlay"></div><canvas class="foglay" hidden></canvas><div class="toks"></div><svg class="ruler" hidden><line class="r0"/><line class="r1"/></svg><div class="rlabel" hidden></div><div class="pings"></div></div>
      </div>
      <div class="curtain" hidden></div>
      <div class="map-empty" hidden></div>
      <div class="zoomctl"><button class="icon" data-z="in" aria-label="Yakınlaştır">+</button><button class="icon" data-z="out" aria-label="Uzaklaştır">−</button><button class="icon" data-z="fit" aria-label="Haritayı sığdır">⤢</button><button class="icon" data-z="rule" aria-label="Mesafe ölç" aria-pressed="false" title="Mesafe ölç: aç, sonra haritada sürükle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16L16 3l5 5L8 21z M7 12l2 2 M10 9l3 3 M13 6l2 2"/></svg></button></div>
      <div class="tokpanel" hidden></div>`;
    vp = $('.vp', host); world = $('.world', host); mapImg = $('.mapimg', host); grid = $('.gridlay', host);
    fogEl = $('.foglay', host); ruleEl = $('.ruler', host); curtainEl = $('.curtain', host);
    toksEl = $('.toks', host); pingsEl = $('.pings', host); panel = $('.tokpanel', host);
    host.querySelector('.zoomctl').addEventListener('click', e => {
      const z = e.target.closest('[data-z]'); if (!z) return;
      if (z.dataset.z === 'fit') return B.fit(true);
      if (z.dataset.z === 'rule') { B.tool = B.tool === 'ruler' ? 'hand' : 'ruler'; if (B.tool === 'ruler') App.toast('Haritada sürükle: mesafeyi gösterir.'); B.render(); App.GM && App.GM.renderTools(); return; }
      zoomAt(vp.clientWidth / 2, vp.clientHeight / 2, z.dataset.z === 'in' ? 1.3 : 0.77);
    });
    bindPointer();
    addEventListener('resize', () => B.resize());
    if (window.ResizeObserver) new ResizeObserver(() => B.resize()).observe(vp);
    panel.addEventListener('click', onPanelClick);
    panel.addEventListener('focusout', () => setTimeout(() => { if (panelPending && !panel.contains(document.activeElement)) renderPanel(); }, 50));
  };
  // Telefon döndürülünce / pencere boyu değişince ortadaki nokta ortada kalsın (kendi tokenın kaybolmasın).
  let lastW = 0, lastH = 0;
  B.resize = function () {
    if (!vp || !vp.clientWidth) return;
    const w = vp.clientWidth, h = vp.clientHeight;
    if (!view.fitted) B.fit();
    else if (lastW && (w !== lastW || h !== lastH)) { view.x += (w - lastW) / 2; view.y += (h - lastH) / 2; }
    lastW = w; lastH = h; apply();
  };
  // whole: tüm haritayı göster. Aksi halde telefonda kareler çok küçük kalmasın diye kendi tokenına yakınlaş.
  let mineSeen = null;
  const ownTok = () => Object.values(S.toks).find(t => t.kind === 'pc' && App.ownsTok(t));
  B.fit = function (whole) {
    if (!vp || !vp.clientWidth) return;
    const ws = worldSize(), g = G();
    let z = Math.min(vp.clientWidth / ws.w, vp.clientHeight / ws.h) * 0.95;
    const minZ = 46 / g.size;
    if (!whole && z < minZ && !App.isGM()) {
      z = Math.min(2, minZ);
      const mine = ownTok() || Object.values(S.toks).find(t => t.kind === 'pc'); // canavara ortalama: gizli olabilir
      const cx = mine ? g.ox + (mine.x + (mine.size || 1) / 2) * g.size : ws.w / 2, cy = mine ? g.oy + (mine.y + (mine.size || 1) / 2) * g.size : ws.h / 2;
      view.z = z; view.x = vp.clientWidth / 2 - cx * z; view.y = vp.clientHeight / 2 - cy * z;
    } else {
      view.z = Math.max(0.05, Math.min(3, z));
      view.x = (vp.clientWidth - ws.w * view.z) / 2; view.y = (vp.clientHeight - ws.h * view.z) / 2;
    }
    view.fitted = true; lastW = vp.clientWidth; lastH = vp.clientHeight; apply();
  };
  function apply() { if (world) { world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})`; world.style.setProperty("--gl", Math.max(1, 1.2 / view.z).toFixed(2) + "px"); } }
  function zoomAt(cx, cy, f) {
    const nz = Math.max(0.05, Math.min(4, view.z * f)); f = nz / view.z;
    view.x = cx - (cx - view.x) * f; view.y = cy - (cy - view.y) * f; view.z = nz; apply();
  }
  B.viewCenterCell = function () {
    const g = G();
    const wx = (vp.clientWidth / 2 - view.x) / view.z, wy = (vp.clientHeight / 2 - view.y) / view.z;
    return { x: Math.max(0, Math.floor((wx - g.ox) / g.size)), y: Math.max(0, Math.floor((wy - g.oy) / g.size)) };
  };
  // (x, y) yakınında boş bir kare bul; tokenlar üst üste binmesin.
  // spread: aynı anda yerleştiren oyuncular çakışmasın diye en yakın 3×3 alandan rastgele seç.
  B.freeCell = function (x, y, size, spread) {
    size = size || 1;
    const toks = Object.values(S.toks || {});
    const free = (cx, cy) => cx >= 0 && cy >= 0 && !toks.some(t => { const s = t.size || 1; return cx < t.x + s && t.x < cx + size && cy < t.y + s && t.y < cy + size; });
    for (let r = spread ? 1 : 0; r < 20; r++) {
      const ring = [];
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (!spread && Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (free(x + dx, y + dy)) ring.push({ x: x + dx, y: y + dy });
      }
      if (ring.length) return spread ? ring[Math.floor(Math.random() * ring.length)] : ring[0];
    }
    return { x, y };
  };

  B.deselect = function () { if (selected) { selected = null; B.render(); } };
  // Telefonda hızlı panel açılınca haritanın yalnızca üst kısmı görünür: kendi tokenını oraya kaydır, kapanınca geri dön.
  let peekWas = null;
  B.peek = function (on) {
    if (!vp) return;
    if (!on) { if (peekWas && peekWas.to === view.x + ',' + view.y) { view.x = peekWas.x; view.y = peekWas.y; glide(); } peekWas = null; return; }
    const c = App.Sheet && App.Sheet.current(), t = c && Object.values(S.toks).find(x => x.charId === c.id); if (!t || peekWas) return;
    const g = G(), h = (t.size || 1) / 2, sx = (g.ox + (t.x + h) * g.size) * view.z + view.x, sy = (g.oy + (t.y + h) * g.size) * view.z + view.y, H = vp.clientHeight;
    if (sx > 40 && sx < vp.clientWidth - 40 && sy > 70 && sy < H * .42 - 70) return;
    peekWas = { x: view.x, y: view.y }; view.x += vp.clientWidth / 2 - sx; view.y += H * .2 - sy; peekWas.to = view.x + ',' + view.y; glide();
  };
  function glide() { world.classList.add('glide'); apply(); setTimeout(() => world.classList.remove('glide'), 260); }
  // Bir tokenı ortaya getir ve seç (GM listesinden).
  B.focusTok = function (id) {
    const t = S.toks[id]; if (!t || !vp) return; const g = G(), c = (t.size || 1) / 2;
    if (view.z * g.size < 34) view.z = 34 / g.size;
    view.x = vp.clientWidth / 2 - (g.ox + (t.x + c) * g.size) * view.z; view.y = vp.clientHeight / 2 - (g.oy + (t.y + c) * g.size) * view.z; view.fitted = true;
    selected = id; apply(); B.render();
  };

  // ---------- Savaş sisi ----------
  // Her kare 1 bit: 1 = açık. Harita bilgisiyle birlikte (meta.fog) gider. Kareler kaydırılmışsa
  // soldaki/üstteki yarım kare de kapansın diye dizi bir kare dışarıdan başlar.
  let fogBits = null, fogKey = '', fogDims = { w: 0, h: 0 }, fogDrawn = '';
  const fogOn = () => !!(S.meta.fog && S.meta.fog.on && S.meta.map && S.meta.map.img);
  function fogLoad() {
    const f = S.meta.fog || {}, ws = worldSize(), g = G();
    const w = Math.min(200, Math.ceil((ws.w - g.ox) / g.size) + 1), h = Math.min(200, Math.ceil((ws.h - g.oy) / g.size) + 1);
    const key = w + 'x' + h + ':' + (f.d || '');
    if (key === fogKey) return;
    fogKey = key; fogDims = { w, h }; fogBits = new Uint8Array(Math.ceil(w * h / 8));
    if (f.w === w && f.h === h && typeof f.d === 'string') { try { const b = atob(f.d); for (let i = 0; i < Math.min(b.length, fogBits.length); i++) fogBits[i] = b.charCodeAt(i); } catch (e) { } }
  }
  const fogGet = (x, y) => { x += 1; y += 1; if (x < 0 || y < 0 || x >= fogDims.w || y >= fogDims.h) return 0; const i = y * fogDims.w + x; return (fogBits[i >> 3] >> (i & 7)) & 1; };
  const fogSet = (x, y, v) => { x += 1; y += 1; if (x < 0 || y < 0 || x >= fogDims.w || y >= fogDims.h) return false; const i = y * fogDims.w + x, m = 1 << (i & 7), old = fogBits[i >> 3] & m; if (!!old === !!v) return false; if (v) fogBits[i >> 3] |= m; else fogBits[i >> 3] &= ~m; return true; };
  let fogT = 0;
  function fogSave(delay) {
    const d = btoa(String.fromCharCode(...fogBits)); fogKey = fogDims.w + 'x' + fogDims.h + ':' + d;
    S.meta = Object.assign({}, S.meta, { fog: Object.assign({}, S.meta.fog, { w: fogDims.w, h: fogDims.h, d }) });
    clearTimeout(fogT); fogT = setTimeout(() => App.setMeta(deep(S.meta), true), delay || 0);
  }
  B.fogAll = function (open) { fogLoad(); fogBits.fill(open ? 255 : 0); fogSave(); fogDrawn = ''; B.render(); };
  B.fogged = function (t) {
    if (!fogOn()) return false; fogLoad();
    const n = Math.max(1, Math.round(t.size || 1)), x0 = Math.round(t.x), y0 = Math.round(t.y);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (fogGet(x0 + x, y0 + y)) return false;
    return true;
  };
  function fogReveal() { // GM'in tarayıcısı: karakterlerin çevresini aç
    const r = +S.meta.fog.auto || 0; if (!r || !App.isGM()) return;
    let ch = false;
    Object.values(S.toks).forEach(t => { if (t.kind !== 'pc') return; const cx = Math.round(t.x), cy = Math.round(t.y); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1 && fogSet(cx + x, cy + y, 1)) ch = true; });
    if (ch) fogSave(400);
  }
  function fogDraw() {
    const on = fogOn(); fogEl.hidden = !on; if (!on) { fogDrawn = ''; return; }
    fogLoad(); fogReveal();
    const g = G(), gm = App.isGM(), key = fogKey + gm + g.size + g.ox + g.oy; if (key === fogDrawn) return; fogDrawn = key;
    const K = 8, w = fogDims.w, h = fogDims.h;
    fogEl.width = w * K; fogEl.height = h * K;
    fogEl.style.left = (g.ox - g.size) + 'px'; fogEl.style.top = (g.oy - g.size) + 'px'; fogEl.style.width = w * g.size + 'px'; fogEl.style.height = h * g.size + 'px';
    const ws = worldSize(), L = g.size - g.ox, T = g.size - g.oy; fogEl.style.clipPath = `inset(${T}px ${Math.max(0, w * g.size - L - ws.w)}px ${Math.max(0, h * g.size - T - ws.h)}px ${L}px)`; // haritanın dışına taşmasın
    const c = fogEl.getContext('2d'); c.fillStyle = gm ? 'rgba(12,8,14,.58)' : '#0f0b0d';
    for (let y = 0; y < h; y++) { let x0 = -1; for (let x = 0; x <= w; x++) { const closed = x < w && !fogGet(x - 1, y - 1); if (closed && x0 < 0) x0 = x; if (!closed && x0 >= 0) { c.fillRect(x0 * K, y * K, (x - x0) * K, K); x0 = -1; } } }
  }
  function fogPaint(e) {
    const g = G(), r = vp.getBoundingClientRect(), n = B.brush, k = (n - 1) / 2;
    const cx = Math.floor(((e.clientX - r.left - view.x) / view.z - g.ox) / g.size), cy = Math.floor(((e.clientY - r.top - view.y) / view.z - g.oy) / g.size);
    let ch = false; for (let y = -k; y <= k; y++) for (let x = -k; x <= k; x++) if (fogSet(cx + x, cy + y, B.tool === 'open' ? 1 : 0)) ch = true;
    if (ch) { fogSave(350); fogDrawn = ''; fogDraw(); }
  }

  // ---------- Mesafe ----------
  const metres = n => String(Math.round(n * 1.5 * 10) / 10).replace('.', ',') + ' m';
  // D&D 5e: çapraz kare de 1 kare sayılır.
  const cells = (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy));
  function showRule(x1, y1, x2, y2, text, bad) {
    const set = (l, a) => Object.entries(a).forEach(([k, v]) => l.setAttribute(k, v));
    const w = Math.max(2, 3.5 / view.z); ruleEl.hidden = false; ruleEl.removeAttribute('hidden');
    ruleEl.querySelectorAll('line').forEach((l, i) => set(l, { x1, y1, x2, y2, 'stroke-width': i ? w : w * 2.2 }));
    const lb = $('.rlabel', vp); lb.hidden = false; lb.textContent = text; lb.className = 'rlabel' + (bad ? ' bad' : '');
    lb.style.left = x2 + 'px'; lb.style.top = y2 + 'px'; lb.style.transform = `translate(-50%,-190%) scale(${1 / view.z})`;
  }
  function hideRule() { if (!ruleEl) return; ruleEl.setAttribute('hidden', ''); $('.rlabel', vp).hidden = true; }

  B.render = function () {
    if (!vp) return;
    vp.dataset.tool = B.tool; const rb = $('[data-z=rule]', vp.parentNode); rb.classList.toggle('on', B.tool === 'ruler'); rb.setAttribute('aria-pressed', B.tool === 'ruler');
    const ws = worldSize(), g = G(), m = S.meta.map;
    world.style.width = ws.w + 'px'; world.style.height = ws.h + 'px';
    const url = m && m.img ? App.img(m.img) : null;
    if (url) { if (mapImg.getAttribute('src') !== url) mapImg.src = url; mapImg.hidden = false; world.classList.remove('nomap'); }
    else { mapImg.removeAttribute('src'); mapImg.hidden = true; world.classList.add('nomap'); }
    const waiting = m && m.img && !url;
    const empty = $('.map-empty', vp.parentNode);
    empty.hidden = !(waiting || (!m && !Object.keys(S.toks).length));
    empty.innerHTML = waiting ? '<p>Harita yükleniyor…</p>' : (App.isGM() ? '<p><b>Masa boş.</b> "Sahne" sekmesinden hazır bir harita seç, "Canavar" sekmesinden düşman ekle.</p>' : '<p><b>Henüz harita yok.</b> GM harita açınca burada görünecek.</p>' + (D.TIPS ? '<p class="small tip">' + esc(D.TIPS[new Date().getMinutes() % D.TIPS.length]) + '</p>' : ''));
    // Perde: oyuncu haritayı hiç görmez, GM üstte uyarı görür.
    const cur0 = S.meta.curtain || {}, shut = !!cur0.on && !App.isGM(); curtainEl.hidden = !shut; vp.classList.toggle('shut', shut);
    if (shut) App.setHTML(curtainEl, `<div>${App.logo()}<b>${esc(cur0.msg || 'GM sahneyi hazırlıyor')}</b>${cur0.msg ? '' : '<p>Birazdan başlıyoruz.</p>'}</div>`);
    grid.hidden = !g.on;
    grid.style.backgroundSize = `${g.size}px ${g.size}px`;
    grid.style.backgroundPosition = `${g.ox}px ${g.oy}px`;
    const mid = (m && m.img) || null; if (mid !== lastMap) { lastMap = mid; view.fitted = false; }
    // Oyuncunun karakteri haritaya yeni konduysa telefonda ona yakınlaş.
    const own = !App.isGM() && ownTok(); if (own && mineSeen !== own.id) { mineSeen = own.id; view.fitted = false; }
    if (!view.fitted) B.fit();
    fogDraw();
    // tokenlar
    const gmView = App.isGM(), cur = S.init.started ? S.init.list[S.init.turn] : null;
    const have = new Set();
    Object.values(S.toks).forEach(t => {
      // Gizli ya da sisin içindeki canavarı oyuncunun sayfasına hiç koyma.
      if (!gmView && t.kind === 'npc' && (t.hid || B.fogged(t))) { if (selected === t.id) selected = null; return; }
      have.add(t.id);
      let el = toksEl.querySelector(`[data-id="${t.id}"]`);
      if (!el) { el = document.createElement('div'); el.className = 'tok'; el.dataset.id = t.id; el.innerHTML = '<img alt="" draggable="false"><span class="tname"></span><span class="thp"></span><span class="tcond"></span>'; toksEl.appendChild(el); }
      const info = tokInfo(t);
      const sz = (t.size || 1) * g.size;
      if (!el.classList.contains('drag')) { el.style.left = (g.ox + t.x * g.size) + 'px'; el.style.top = (g.oy + t.y * g.size) + 'px'; }
      el.style.width = el.style.height = sz + 'px';
      el.style.setProperty('--ring', info.color);
      el.style.fontSize = Math.max(10, Math.min(16, g.size / 5)) + 'px';
      const img = el.querySelector('img'); if (img.getAttribute('src') !== info.img) img.src = info.img;
      el.querySelector('.tname').textContent = info.name;
      el.querySelector('.thp').innerHTML = info.showHp ? `<i style="width:${Math.round(100 * Math.max(0, Math.min(1, info.hp / Math.max(1, info.max))))}%"></i>` : '';
      el.querySelector('.thp').className = 'thp' + (info.showHp ? '' : ' none') + (info.hp <= 0 ? ' down' : info.hp / info.max <= 0.25 ? ' low' : '');
      el.querySelector('.tcond').textContent = (info.cond || []).map(k => (D.CONDITIONS[k] || [k])[0].slice(0, 1)).join('');
      el.querySelector('.tcond').title = (info.cond || []).map(k => (D.CONDITIONS[k] || [k])[0]).join(', ');
      el.classList.toggle('mine', App.canMoveTok(t)); el.classList.toggle('hid', !!t.hid && gmView);
      el.classList.toggle('sel', selected === t.id);
      el.classList.toggle('down', info.hp <= 0 && info.showHp);
      el.classList.toggle('turn', !!cur && ((cur.charId && cur.charId === t.charId) || cur.tokId === t.id));
    });
    toksEl.querySelectorAll('.tok').forEach(el => { if (!have.has(el.dataset.id)) el.remove(); });
    if (selected && !S.toks[selected]) selected = null;
    renderPanel();
  };

  function tokInfo(t) {
    if (t.kind === 'pc') {
      const c = S.chars[t.charId];
      if (!c) return { name: '?', img: Avatar.url({}, 'human'), color: '#888', showHp: false, hp: 1, max: 1 };
      const o = R.compute(c); const cur = c.hp.cur == null ? o.maxHp : c.hp.cur;
      return { name: c.name || 'İsimsiz', img: App.avatarURL(c), color: App.ownsTok(t) ? '#e2bf6e' : '#c89b3c', showHp: App.isGM() || App.ownsTok(t) || !!App.opt('partyHp'), hp: cur, max: o.maxHp, cond: c.cond, c, o };
    }
    const img = t.img ? App.img(t.img) : null;
    return { name: App.isGM() || App.opt('monName') ? t.name : '?', img: img || (t.icon && App.monIcon && App.monIcon(t.icon, t.color)) || npcSVG(t), color: t.color || '#7a2a24', showHp: App.isGM() || !t.hideHp, hp: t.hp, max: t.maxHp, cond: t.cond };
  }
  function npcSVG(t) {
    const L = (t.name || '?').trim().slice(0, 1).toLocaleUpperCase('tr');
    const n = (t.name || '').match(/\d+$/); const sub = n ? n[0] : '';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${t.color || '#7a2a24'}"/><circle cx="50" cy="50" r="44" fill="none" stroke="#f1e6cc" stroke-opacity=".35" stroke-width="2"/><text x="50" y="${sub ? 60 : 66}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${sub ? 40 : 48}" fill="#f1e6cc">${esc(L)}</text>${sub ? `<text x="50" y="84" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="#f1e6cc">${sub}</text>` : ''}</svg>`);
  }

  // ---------- İşaretçi (fare/dokunma) ----------
  function bindPointer() {
    const pts = new Map(); let mode = null, drag = null, pinch = null, lastTap = 0, lastTapPos = null, pubT = 0;
    vp.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      if (e.isPrimary) pts.clear(); // kaybolmuş eski dokunuşları unut
      vp.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: view.z, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, vx: view.x, vy: view.y };
        if (drag && drag.el) cancelDrag();
        mode = 'pinch'; return;
      }
      if (B.tool === 'open' || B.tool === 'close') { if (App.isGM() && fogOn()) { mode = 'fog'; drag = null; fogPaint(e); return; } B.tool = 'hand'; }
      if (B.tool === 'ruler') { const r = vp.getBoundingClientRect(); mode = 'ruler'; drag = { rx: (e.clientX - r.left - view.x) / view.z, ry: (e.clientY - r.top - view.y) / view.z }; return; }
      let tokEl = e.target.closest('.tok');
      // Üst üste binen tokenlarda kendi tokenını tercih et.
      if (tokEl && !App.canMoveTok(S.toks[tokEl.dataset.id] || {})) {
        const alt = document.elementsFromPoint(e.clientX, e.clientY).map(n => n.closest && n.closest('.tok')).find(n => n && S.toks[n.dataset.id] && App.canMoveTok(S.toks[n.dataset.id]));
        if (alt) tokEl = alt;
      }
      if (tokEl && !S.toks[tokEl.dataset.id]) tokEl = null;
      if (tokEl) {
        const t = S.toks[tokEl.dataset.id];
        drag = { id: t.id, el: tokEl, sx: e.clientX, sy: e.clientY, ox: parseFloat(tokEl.style.left), oy: parseFloat(tokEl.style.top), moved: false, can: App.canMoveTok(t), vx: view.x, vy: view.y };
        mode = 'tok';
      } else {
        mode = 'pan'; drag = { sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
      }
    });
    vp.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === 'pinch' && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const nz = Math.max(0.05, Math.min(4, pinch.z * d / pinch.d));
        const r = vp.getBoundingClientRect();
        const cx = pinch.cx - r.left, cy = pinch.cy - r.top;
        const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
        view.z = nz; view.x = mx - (cx - pinch.vx) * (nz / pinch.z); view.y = my - (cy - pinch.vy) * (nz / pinch.z); apply();
        return;
      }
      if (mode === 'fog') { fogPaint(e); return; }
      if (mode === 'ruler' && drag) {
        const r = vp.getBoundingClientRect(), g = G(), x = (e.clientX - r.left - view.x) / view.z, y = (e.clientY - r.top - view.y) / view.z;
        const n = Math.round(cells((x - drag.rx) / g.size, (y - drag.ry) / g.size)); showRule(drag.rx, drag.ry, x, y, metres(n) + ' · ' + n + ' kare'); return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      if (mode === 'pan') { view.x = drag.vx + dx; view.y = drag.vy + dy; apply(); }
      if (mode === 'tok' && !drag.can && drag.moved) { view.x = drag.vx + dx; view.y = drag.vy + dy; apply(); }
      if (mode === 'tok' && drag.can && drag.moved) {
        drag.el.classList.add('drag');
        const nx = drag.ox + dx / view.z, ny = drag.oy + dy / view.z;
        drag.el.style.left = nx + 'px'; drag.el.style.top = ny + 'px';
        const now = Date.now();
        // Ne kadar yürüdüğünü ve hızını aşıp aşmadığını göster.
        const g = G(), t = S.toks[drag.id];
        if (t) {
          if (drag.t0x === undefined) { drag.t0x = (drag.ox - g.ox) / g.size; drag.t0y = (drag.oy - g.oy) / g.size; }
          const n = Math.round(cells((nx - g.ox) / g.size - drag.t0x, (ny - g.oy) / g.size - drag.t0y)), half = (t.size || 1) * g.size / 2;
          const c = t.kind === 'pc' && S.chars[t.charId], sp = c ? R.compute(c).speed : 0, over = sp && n * 1.5 > sp;
          showRule(drag.ox + half, drag.oy + half, nx + half, ny + half, metres(n) + (c ? ' / ' + String(sp).replace('.', ',') + ' m' : '') + (over ? ' · koşman gerek' : ''), over);
        }
        if (now - pubT > 300) { pubT = now; publishPos(drag, nx, ny, false); }
      }
    });
    const end = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (mode === 'pinch') { if (pts.size === 0) mode = null; drag = null; hideRule(); return; }
      if (mode === 'fog') { mode = null; return; }
      if (mode === 'ruler') { mode = null; drag = null; setTimeout(() => { if (mode !== 'ruler') hideRule(); }, 1500); return; }
      hideRule();
      if (mode === 'tok' && drag) {
        if (drag.moved && drag.can) {
          publishPos(drag, parseFloat(drag.el.style.left), parseFloat(drag.el.style.top), true);
          drag.el.classList.remove('drag');
        } else if (!drag.moved) { select(drag.id); }
      } else if (mode === 'pan' && drag && !drag.moved) {
        const now = Date.now();
        const p = { x: e.clientX, y: e.clientY };
        if (now - lastTap < 350 && lastTapPos && Math.hypot(p.x - lastTapPos.x, p.y - lastTapPos.y) < 30) { sendPing(e); lastTap = 0; }
        else { lastTap = now; lastTapPos = p; App.closeQuick(); if (selected) { selected = null; B.render(); } }
      }
      mode = null; drag = null;
    };
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', e => { if (drag && drag.el) cancelDrag(); end(e); });
    vp.addEventListener('wheel', e => {
      e.preventDefault();
      const r = vp.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 0.89);
    }, { passive: false });
    // Sürükleme yarıda kesilirse token yarım karede kalmasın: bulunduğu yere oturt.
    function cancelDrag() { if (drag && drag.el) { drag.el.classList.remove('drag'); if (drag.can && drag.moved) publishPos(drag, parseFloat(drag.el.style.left), parseFloat(drag.el.style.top), true); B.render(); } }
  }
  function publishPos(drag, px, py, final) {
    const g = G(); const t = S.toks[drag.id]; if (!t) return;
    let x = (px - g.ox) / g.size, y = (py - g.oy) / g.size;
    if (final && g.on) { x = Math.round(x); y = Math.round(y); }
    if (final) {
      const ws = worldSize(), sz = t.size || 1;
      const maxX = S.meta.map && S.meta.map.img ? (ws.w - g.ox) / g.size - sz : 58, maxY = S.meta.map && S.meta.map.img ? (ws.h - g.oy) / g.size - sz : 58;
      x = Math.max(0, Math.min(maxX, Math.round(x * 100) / 100)); y = Math.max(0, Math.min(maxY, Math.round(y * 100) / 100));
    }
    const nt = Object.assign({}, t, { x, y });
    if (final) { drag.el.style.left = (g.ox + x * g.size) + 'px'; drag.el.style.top = (g.oy + y * g.size) + 'px'; }
    App.setTok(nt, true);
    if (final) B.render();
  }
  function sendPing(e) {
    if (!App.isGM() && !App.opt('ping')) return;
    const r = vp.getBoundingClientRect();
    const wx = (e.clientX - r.left - view.x) / view.z, wy = (e.clientY - r.top - view.y) / view.z;
    const p = { x: wx, y: wy, n: S.me.name, gm: App.isGM() ? 1 : 0 };
    Net.event('e/ping', p); B.ping(p, true);
  }
  B.ping = function (p, self) {
    if (!pingsEl) return;
    if (!self && p.n === S.me.name && p._local) return;
    const el = document.createElement('div'); el.className = 'ping' + (p.gm ? ' gm' : '');
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    el.style.transform = `translate(-50%,-50%) scale(${1 / Math.max(0.3, view.z)})`;
    el.innerHTML = `<i></i><i></i><span>${esc(p.n || '')}</span>`;
    pingsEl.appendChild(el); setTimeout(() => el.remove(), 2600);
  };
  // Kendi işaretimizi iki kez göstermemek için yankıyı süz
  const seenPing = new Set();
  const origPing = B.ping;
  B.ping = function (p, self) {
    const key = Math.round(p.x) + ':' + Math.round(p.y) + ':' + p.n;
    if (seenPing.has(key)) return; seenPing.add(key); setTimeout(() => seenPing.delete(key), 3000);
    origPing(p, self);
  };

  // ---------- Token paneli ----------
  function select(id) { selected = selected === id ? null : id; if (selected) App.closeQuick(); B.render(); }
  let panelHTML = '';
  function renderPanel() {
    if (!panel) return;
    const t = selected && S.toks[selected];
    if (!t) { panel.hidden = true; panel.dataset.tok = ''; panelHTML = ''; return; }
    // Miktar yazılırken gelen mesajlar kutuyu silmesin ve klavyeyi kapatmasın.
    if (panel.dataset.tok === t.id && panel.contains(document.activeElement) && document.activeElement.matches('input')) { panelPending = true; return; }
    panelPending = false;
    const info = tokInfo(t);
    const gm = App.isGM();
    const canEdit = t.kind === 'pc' ? App.canEditChar(info.c) : gm;
    const cond = info.cond || [];
    const sub = t.kind === 'pc' && info.o ? esc(info.o.sp.n + ' ' + info.o.cl.n + ' ' + info.o.lvl) + ' · AC ' + info.o.ac
      : (gm ? 'AC ' + (+t.ac || 0) + (t.cr != null && App.crText ? ' · Zorluk ' + esc(App.crText(+t.cr)) : '') : (!info.showHp && App.opt('wound') ? 'Durumu: ' + App.woundText(t.hp, t.maxHp) : 'Canavar / NPC'));
    // Durumlar her zaman aynı sırada, tek satırda: birine basınca ne panel büyür ne de yazılar yer değiştirir.
    const conds = Object.keys(D.CONDITIONS).map(k => `<button class="chip ${cond.includes(k) ? 'on' : ''}" data-tp="cond" data-k="${k}" aria-pressed="${cond.includes(k)}" title="${esc(D.CONDITIONS[k][1])}">${esc(D.CONDITIONS[k][0])}</button>`).join('');
    const html = `<div class="tp-head"><img src="${info.img}" alt=""><div><b>${esc(info.name)}</b><small>${sub}</small></div>
        <button class="icon" data-tp="close" aria-label="Kapat">✕</button></div>
      ${info.showHp ? `<div class="tp-hp">${App.hpBar(info.hp, info.max)}</div>` : ''}
      ${canEdit ? `<div class="tp-row tp-amt"><input type="number" inputmode="numeric" min="0" max="999" value="" placeholder="Miktar" data-tp="amt" aria-label="Miktar">
        <button class="btn dmg" data-tp="dmg">Hasar</button><button class="btn heal" data-tp="heal">İyileş</button></div>
        <div class="tp-conds" role="group" aria-label="Durumlar">${conds}</div>`
        : (cond.length ? `<p class="small muted tp-condtext">${cond.map(k => esc((D.CONDITIONS[k] || [k])[0])).join(', ')}</p>` : '')}
      ${t.kind === 'npc' && gm && App.getMon && App.getMon(t.mon) ? `<div class="tp-acts">${(App.monsterActions ? App.monsterActions(t) : '')}</div>` : ''}
      <div class="tp-row tp-foot">
        ${t.kind === 'npc' && gm && !(App.getMon && App.getMon(t.mon)) ? `<button class="btn" data-tp="npcatk">Saldır (+${t.atk ? +t.atk.b || 0 : 0}, ${esc(t.atk ? t.atk.dmg : '')})</button>` : ''}
        ${t.kind === 'npc' && gm && App.getMon && App.getMon(t.mon) ? `<button class="btn" data-tp="stat">Özellikleri</button>` : ''}
        ${t.kind === 'pc' && canEdit ? `<button class="btn" data-tp="sheet">Karakter kağıdı</button>` : ''}
        ${t.kind === 'npc' && gm ? `<button class="chip ${t.hideHp ? 'on' : ''}" data-tp="hide" aria-pressed="${!!t.hideHp}" title="Açıkken oyuncular bu canavarın HP'sini görmez">HP gizli</button><button class="chip ${t.hid ? 'on' : ''}" data-tp="hid" aria-pressed="${!!t.hid}" title="Açıkken oyuncular bu canavarı haritada hiç görmez">Gizli</button>` : ''}
        ${gm ? `<button class="btn" data-tp="size">Boyut: ${+t.size || 1}×</button><button class="btn danger-q" data-tp="del">Kaldır</button>` : ''}
      </div>`;
    const same = panel.dataset.tok === t.id;
    if (same && html === panelHTML) return;
    const keepAmt = same ? (($('[data-tp="amt"]', panel) || {}).value || '') : '';
    const keepX = same ? (($('.tp-conds', panel) || {}).scrollLeft || 0) : 0, keepY = same ? panel.scrollTop : 0;
    const opening = panel.hidden || !same;
    panel.hidden = false;
    panel.innerHTML = html; panelHTML = html;
    panel.dataset.tok = t.id;
    if (keepAmt) { const a = $('[data-tp="amt"]', panel); if (a) a.value = keepAmt; }
    const cr = $('.tp-conds', panel); if (cr) cr.scrollLeft = keepX;
    panel.scrollTop = keepY;
    if (opening) { panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in'); }
  }
  async function onPanelClick(e) {
    const b = e.target.closest('[data-tp]'); if (!b) return;
    const t = S.toks[selected]; if (!t) return;
    const a = b.dataset.tp;
    if (a === 'close') { selected = null; B.render(); return; }
    if (a === 'dmg' || a === 'heal') {
      const amt = Math.abs(parseInt($('[data-tp="amt"]', panel).value, 10) || 0);
      if (!amt) { App.toast('Önce miktarı yaz.', 'err'); return; }
      $('[data-tp="amt"]', panel).value = '';
      const d = a === 'dmg' ? -amt : amt;
      if (t.kind === 'pc') { const c = deep(S.chars[t.charId]); App.Sheet.applyHp(c, d); App.setChar(c); }
      else { const nt = deep(t); nt.hp = Math.max(0, Math.min(nt.maxHp, nt.hp + d)); App.setTok(nt); if (nt.hp === 0) App.toast(nt.name + ' düştü.'); }
      return;
    }
    if (a === 'npcatk') {
      const atk = t.atk || {};
      const line = App.d20Line('Saldırı', +atk.b || 0);
      const dmg = App.dmgLine('Hasar', atk.dmg || '1d4', {}, null, line.crit);
      App.roll({ who: t.name, label: 'Saldırı', lines: [line, dmg], fx: 'slash' }); return;
    }
    if (a === 'cond') {
      const k = b.dataset.k;
      if (t.kind === 'pc') { const c = deep(S.chars[t.charId]); c.cond = c.cond.includes(k) ? c.cond.filter(x => x !== k) : c.cond.concat(k); App.setChar(c); }
      else { const nt = deep(t); nt.cond = (nt.cond || []).includes(k) ? nt.cond.filter(x => x !== k) : (nt.cond || []).concat(k); App.setTok(nt); }
      return;
    }
    if (a === 'sheet') { S.ui.charId = t.charId; selected = null; App.showTab('sheet'); App.render(); return; }
    if (a === 'hid') { App.setTok(Object.assign(deep(t), { hid: t.hid ? 0 : 1 })); return; }
    if (a === 'hide') { const nt = deep(t); nt.hideHp = !nt.hideHp; App.setTok(nt); return; }
    if (a === 'stat') { App.showMonster && App.showMonster(t.mon); return; }
    if (a === 'mact') { App.monsterRoll && App.monsterRoll(t, +b.dataset.i); return; }
    if (a === 'size') { const nt = deep(t); nt.size = ((nt.size || 1) % 3) + 1; App.setTok(nt); return; }
    if (a === 'del') { selected = null; App.delTok(t.id); return; }
  }
})();
