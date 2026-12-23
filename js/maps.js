/* Hazır haritalar: tarayıcıda çizilen, karelere oturan savaş haritaları. Her tür bir "tohum" sayıyla
   çizilir; aynı tohum hep aynı haritayı verir, "Başka çeşit" yeni tohum seçer. Çizimler kare biriminde
   yapılır (1 = bir kare = 1,5 m), sonra istenen piksel boyuna ölçeklenir. */
(function () {
  const App = window.App;
  const { $, $$, esc } = App;
  const S = App.S;
  const Maps = App.Maps = {};
  const TAU = Math.PI * 2;

  // ---------- Yardımcılar ----------
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const between = (r, a, b) => a + r() * (b - a);
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
  function blobPath(c, x, y, rx, ry, r, n) {
    n = n || 9; c.beginPath();
    const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = between(r, .78, 1.12); pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (i === 0) c.moveTo(mx, my); else c.quadraticCurveTo(p[0], p[1], mx, my); }
    const p = pts[0], q = pts[1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.closePath();
  }
  // Doku: küçük benekli bir karo, piksel boyunda tekrar eder (ölçekten etkilenmez).
  const texCache = {};
  function texture(c, cell, base, specks, density, key) {
    const k = key + base + specks.join('') + density + '@' + cell; // benekler de anahtarda: çizim sırası dokuyu değiştirmesin
    let tile = texCache[k];
    if (!tile) {
      const r = rng(key.length * 977 + base.length), sz = 128; tile = document.createElement('canvas'); tile.width = tile.height = sz;
      const t = tile.getContext('2d'); t.fillStyle = base; t.fillRect(0, 0, sz, sz);
      for (let i = 0; i < sz * sz * density; i++) { t.fillStyle = pick(r, specks); t.globalAlpha = between(r, .15, .5); const s = between(r, 1, 3.2); t.fillRect(r() * sz, r() * sz, s, s); }
      texCache[k] = tile;
    }
    const p = c.createPattern(tile, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix().scale(1 / cell)); return p;
  }
  function fillAll(c, W, H, cell, base, specks, dens, key) { c.fillStyle = texture(c, cell, base, specks, dens || .08, key || 'g'); c.fillRect(0, 0, W, H); }
  function shadowed(c, blur, dx, dy, col, fn) { c.save(); c.shadowColor = col || 'rgba(0,0,0,.45)'; c.shadowBlur = blur; c.shadowOffsetX = dx; c.shadowOffsetY = dy; fn(); c.restore(); }
  // Gölge bulanıklığı piksel cinsinden; kare boyuyla orantılı olsun.
  let PX = 64;
  const sb = v => v * PX;

  // ---------- Nesneler (kare biriminde) ----------
  function tree(c, x, y, rad, r, pal) {
    pal = pal || ['#2f5a2a', '#3c6e33', '#4f8540', '#6a9e52'];
    c.save(); c.fillStyle = 'rgba(0,0,0,.32)'; blobPath(c, x + rad * .25, y + rad * .3, rad, rad * .92, r); c.fill(); c.restore();
    c.fillStyle = pal[0]; blobPath(c, x, y, rad, rad, r, 11); c.fill();
    c.fillStyle = pal[1]; blobPath(c, x - rad * .12, y - rad * .12, rad * .78, rad * .78, r, 10); c.fill();
    c.fillStyle = pal[2]; blobPath(c, x - rad * .25, y - rad * .25, rad * .5, rad * .5, r, 8); c.fill();
    c.fillStyle = pal[3]; c.globalAlpha = .55; blobPath(c, x - rad * .35, y - rad * .35, rad * .22, rad * .22, r, 7); c.fill(); c.globalAlpha = 1;
  }
  function pine(c, x, y, rad, r, snow) {
    c.save(); c.fillStyle = snow ? 'rgba(70,95,130,.24)' : 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(x + rad * .3, y + rad * .3, rad * (snow ? .86 : 1), 0, TAU); c.fill(); c.restore();
    const n = 9; for (let k = 3; k >= 1; k--) {
      const rr = rad * k / 3; c.fillStyle = shade(snow ? '#3f5f4a' : '#24452e', (3 - k) * .12); c.beginPath();
      for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU + k; const q = i % 2 ? rr * .55 : rr; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      c.closePath(); c.fill();
    }
    if (snow) { c.fillStyle = 'rgba(245,250,255,.75)'; blobPath(c, x - rad * .2, y - rad * .2, rad * .45, rad * .35, r, 7); c.fill(); }
  }
  function deadTree(c, x, y, rad, r) {
    c.strokeStyle = '#3a2e24'; c.lineCap = 'round';
    // Dallar derinliğe göre tek yolda toplanır: gölge her dal için değil, her kalınlık için bir kez çizilir (hızlı).
    const lv = [[], [], [], []];
    const branch = (bx, by, a, len, d) => { if (d > 3 || len < .08) return; const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len; lv[d].push(bx, by, ex, ey); for (let i = 0; i < 2; i++) branch(ex, ey, a + between(r, -.8, .8), len * .62, d + 1); };
    for (let i = 0; i < 5; i++) branch(x, y, i / 5 * TAU + r(), rad * .55, 0);
    shadowed(c, sb(.08), sb(.08), sb(.1), 'rgba(0,0,0,.45)', () => lv.forEach((seg, d) => { c.lineWidth = .14 * Math.pow(.6, d); c.beginPath(); for (let k = 0; k < seg.length; k += 4) { c.moveTo(seg[k], seg[k + 1]); c.lineTo(seg[k + 2], seg[k + 3]); } c.stroke(); }));
    c.fillStyle = '#4a3b2e'; c.beginPath(); c.arc(x, y, .16, 0, TAU); c.fill();
  }
  function rock(c, x, y, rad, r, col) {
    col = col || '#8a8578';
    shadowed(c, sb(.12), sb(.08), sb(.12), 'rgba(0,0,0,.5)', () => { c.fillStyle = shade(col, -.25); blobPath(c, x, y, rad, rad * .85, r, 7); c.fill(); });
    c.fillStyle = col; blobPath(c, x - rad * .1, y - rad * .12, rad * .8, rad * .65, r, 7); c.fill();
    c.fillStyle = shade(col, .25); blobPath(c, x - rad * .3, y - rad * .3, rad * .3, rad * .22, r, 6); c.fill();
  }
  function bush(c, x, y, rad, r, col) { col = col || '#4c7a3a'; for (let i = 0; i < 4; i++) { c.fillStyle = shade(col, i * .07 - .1); blobPath(c, x + between(r, -rad, rad) * .4, y + between(r, -rad, rad) * .4, rad * .6, rad * .6, r, 7); c.fill(); } }
  function barrel(c, x, y, rad) {
    shadowed(c, sb(.08), sb(.05), sb(.08), null, () => { c.fillStyle = '#6b4a2c'; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); });
    c.strokeStyle = '#3a2818'; c.lineWidth = .05; c.beginPath(); c.arc(x, y, rad * .95, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y, rad * .6, 0, TAU); c.stroke();
    c.fillStyle = '#7d5a37'; c.beginPath(); c.arc(x, y, rad * .55, 0, TAU); c.fill();
  }
  function crate(c, x, y, s, a) {
    c.save(); c.translate(x, y); c.rotate(a || 0);
    shadowed(c, sb(.08), sb(.05), sb(.08), null, () => { c.fillStyle = '#8a6a40'; c.fillRect(-s / 2, -s / 2, s, s); });
    c.strokeStyle = '#4e3a22'; c.lineWidth = .05; c.strokeRect(-s / 2 + .03, -s / 2 + .03, s - .06, s - .06);
    c.beginPath(); c.moveTo(-s / 2, -s / 2); c.lineTo(s / 2, s / 2); c.moveTo(s / 2, -s / 2); c.lineTo(-s / 2, s / 2); c.stroke(); c.restore();
  }
  function chest(c, x, y, a) {
    c.save(); c.translate(x, y); c.rotate(a || 0);
    shadowed(c, sb(.08), sb(.05), sb(.08), null, () => { c.fillStyle = '#7a4a22'; c.fillRect(-.35, -.22, .7, .44); });
    c.fillStyle = '#c69a3e'; c.fillRect(-.35, -.03, .7, .06); c.fillRect(-.05, -.08, .1, .16); c.restore();
  }
  function table(c, x, y, w, h, round) {
    shadowed(c, sb(.12), sb(.06), sb(.1), null, () => { c.fillStyle = '#7b5631'; c.beginPath(); if (round) c.ellipse(x, y, w / 2, h / 2, 0, 0, TAU); else c.rect(x - w / 2, y - h / 2, w, h); c.fill(); });
    c.strokeStyle = 'rgba(40,25,10,.5)'; c.lineWidth = .03; if (!round) for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x - w / 2, y - h / 2 + h * i / 3); c.lineTo(x + w / 2, y - h / 2 + h * i / 3); c.stroke(); }
    c.fillStyle = 'rgba(255,240,200,.18)'; c.beginPath(); if (round) c.ellipse(x - w * .1, y - h * .1, w * .3, h * .25, 0, 0, TAU); else c.rect(x - w / 2 + .05, y - h / 2 + .05, w * .4, h * .3); c.fill();
  }
  function chair(c, x, y) { shadowed(c, sb(.05), sb(.03), sb(.05), null, () => { c.fillStyle = '#5e4026'; c.fillRect(x - .17, y - .17, .34, .34); }); }
  function torch(c, x, y, rad) {
    const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(255,190,90,.55)'); g.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill();
    c.fillStyle = '#ffcf6a'; c.beginPath(); c.arc(x, y, .1, 0, TAU); c.fill();
  }
  function campfire(c, x, y) {
    torch(c, x, y, 2.6);
    c.strokeStyle = '#4a3524'; c.lineWidth = .14; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * .45, y + Math.sin(a) * .45); c.lineTo(x + Math.cos(a) * .08, y + Math.sin(a) * .08); c.stroke(); }
    c.fillStyle = '#ff9a3a'; c.beginPath(); c.arc(x, y, .22, 0, TAU); c.fill(); c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(x, y, .1, 0, TAU); c.fill();
    c.fillStyle = '#777'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * .55, y + Math.sin(a) * .55, .1, 0, TAU); c.fill(); }
  }
  function tent(c, x, y, w, h, col) {
    shadowed(c, sb(.15), sb(.12), sb(.15), null, () => { c.fillStyle = col; c.fillRect(x - w / 2, y - h / 2, w, h); });
    c.fillStyle = shade(col, -.18); c.fillRect(x - w / 2, y - h / 2, w / 2, h);
    c.strokeStyle = shade(col, -.4); c.lineWidth = .05; c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x, y + h / 2); c.stroke();
  }
  function gravestone(c, x, y, a, r) {
    c.save(); c.translate(x, y); c.rotate(a);
    shadowed(c, sb(.08), sb(.06), sb(.1), null, () => { c.fillStyle = pick(r, ['#8d8a83', '#7c7a74', '#9a968c']); c.beginPath(); c.moveTo(-.25, .14); c.lineTo(-.25, -.05); c.arc(0, -.05, .25, Math.PI, 0); c.lineTo(.25, .14); c.closePath(); c.fill(); });
    c.fillStyle = 'rgba(70,90,50,.35)'; c.fillRect(-.3, .14, .6, .5); c.restore();
  }
  function pillar(c, x, y, rad, col) {
    shadowed(c, sb(.15), sb(.1), sb(.14), null, () => { c.fillStyle = col || '#bdb6a6'; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); });
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .04; c.beginPath(); c.arc(x, y, rad * .7, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(x - rad * .3, y - rad * .3, rad * .3, 0, TAU); c.fill();
  }
  function roofHouse(c, x, y, w, h, col, r) {
    shadowed(c, sb(.25), sb(.2), sb(.25), 'rgba(0,0,0,.5)', () => { c.fillStyle = col; c.fillRect(x, y, w, h); });
    const along = w >= h;
    c.fillStyle = shade(col, -.22); if (along) c.fillRect(x, y + h / 2, w, h / 2); else c.fillRect(x + w / 2, y, w / 2, h);
    c.strokeStyle = shade(col, -.35); c.lineWidth = .04;
    const n = Math.round((along ? w : h) * 2.5); for (let i = 1; i < n; i++) { c.beginPath(); if (along) { c.moveTo(x + w * i / n, y); c.lineTo(x + w * i / n, y + h); } else { c.moveTo(x, y + h * i / n); c.lineTo(x + w, y + h * i / n); } c.stroke(); }
    c.strokeStyle = shade(col, -.5); c.lineWidth = .08; c.beginPath(); if (along) { c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); } else { c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); } c.stroke();
    if (r() < .6) { c.fillStyle = '#5a4a40'; c.fillRect(x + w * between(r, .2, .7), y + h * between(r, .15, .3), .35, .35); }
  }
  function planks(c, x, y, w, h, base, r, vertical) {
    c.fillStyle = base; c.fillRect(x, y, w, h);
    c.strokeStyle = shade(base, -.35); c.lineWidth = .025;
    const pw = .33;
    if (!vertical) for (let yy = y; yy < y + h; yy += pw) { c.fillStyle = shade(base, between(r, -.08, .08)); c.fillRect(x, yy, w, pw); c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); for (let xx = x + between(r, 0, 2); xx < x + w; xx += between(r, 1.5, 3)) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + pw); c.stroke(); } }
    else for (let xx = x; xx < x + w; xx += pw) { c.fillStyle = shade(base, between(r, -.08, .08)); c.fillRect(xx, y, pw, h); c.beginPath(); c.moveTo(xx, y); c.lineTo(xx, y + h); c.stroke(); for (let yy = y + between(r, 0, 2); yy < y + h; yy += between(r, 1.5, 3)) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + pw, yy); c.stroke(); } }
  }
  function flagstones(c, x0, y0, w, h, base, r, cellsPer) {
    const s = 1 / (cellsPer || 1);
    for (let y = y0; y < y0 + h - 1e-6; y += s) for (let x = x0; x < x0 + w - 1e-6; x += s) { c.fillStyle = shade(base, between(r, -.1, .08)); c.fillRect(x + .02, y + .02, s - .04, s - .04); }
  }
  function water(c, path, W, H, cell, deep) {
    c.save(); path(); c.clip();
    c.fillStyle = deep || '#2f5d73'; c.fillRect(0, 0, W, H);
    c.fillStyle = texture(c, cell, deep || '#2f5d73', ['#3f7790', '#24485a', '#5b93a8'], .05, 'w'); c.fillRect(0, 0, W, H);
    c.restore();
    c.save(); path(); c.strokeStyle = 'rgba(200,230,240,.35)'; c.lineWidth = .12; c.stroke(); c.restore();
  }
  // Izgara tabanlı yerler (zindan, tapınak, kale): 1 = zemin, 0 = kaya.
  function drawRooms(c, g, W, H, cell, floorFn, wallCol) {
    c.fillStyle = texture(c, cell, wallCol || '#2b2622', ['#3a342e', '#1d1916', '#4a423a'], .12, 'rock'); c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x]) c.rect(x, y, 1, 1); c.clip(); floorFn(); c.restore();
    // duvar kenarı: zemine düşen gölge + açık renkli kenar
    c.save(); c.lineCap = 'square';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!g[y][x]) continue;
      const e = [[0, -1, x, y, x + 1, y], [0, 1, x, y + 1, x + 1, y + 1], [-1, 0, x, y, x, y + 1], [1, 0, x + 1, y, x + 1, y + 1]];
      e.forEach(([dx, dy, ax, ay, bx, by]) => {
        const nx = x + dx, ny = y + dy; if (ny >= 0 && ny < H && nx >= 0 && nx < W && g[ny][nx]) return;
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .45; c.beginPath(); c.moveTo(ax - dx * .22, ay - dy * .22); c.lineTo(bx - dx * .22, by - dy * .22); c.stroke();
        c.strokeStyle = '#5c544a'; c.lineWidth = .14; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      });
    }
    c.restore();
  }
  function carve(g, x, y, w, h, v) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < g[0].length) g[j][i] = v == null ? 1 : v; }
  function grid0(W, H) { return Array.from({ length: H }, () => new Array(W).fill(0)); }
  function makeRooms(r, W, H, n, minS, maxS) {
    const rooms = [];
    for (let t = 0; t < 300 && rooms.length < n; t++) {
      const w = Math.floor(between(r, minS, maxS)), h = Math.floor(between(r, minS, maxS * .8));
      const x = Math.floor(between(r, 1, W - w - 1)), y = Math.floor(between(r, 1, H - h - 1));
      if (rooms.some(o => x < o.x + o.w + 2 && o.x < x + w + 2 && y < o.y + o.h + 2 && o.y < y + h + 2)) continue;
      rooms.push({ x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) });
    }
    rooms.sort((a, b) => a.cx - b.cx);
    return rooms;
  }
  function corridor(g, a, b, r, wide) {
    const w = wide ? 2 : 1, cells = [];
    const hfirst = r() < .5;
    const hseg = (y, x1, x2) => { for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) for (let k = 0; k < w; k++) if (g[y + k] && g[y + k][x] === 0) { g[y + k][x] = 2; cells.push([x, y + k]); } };
    const vseg = (x, y1, y2) => { for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) for (let k = 0; k < w; k++) if (g[y] && g[y][x + k] === 0) { g[y][x + k] = 2; cells.push([x + k, y]); } };
    if (hfirst) { hseg(a.cy, a.cx, b.cx); vseg(b.cx, a.cy, b.cy); } else { vseg(a.cx, a.cy, b.cy); hseg(b.cy, a.cx, b.cx); }
    return cells;
  }

  // ---------- Harita türleri ----------
  const T = {};
  T.dungeon = { n: 'Zindan', w: 28, h: 20, draw(c, r, W, H, cell, v) {
    const g = grid0(W, H), rooms = makeRooms(r, W, H, v === 'crypt' ? 5 : 7, 4, 8);
    rooms.forEach(o => carve(g, o.x, o.y, o.w, o.h));
    const corr = []; for (let i = 1; i < rooms.length; i++) corr.push(...corridor(g, rooms[i - 1], rooms[i], r, v === 'sewer'));
    if (rooms.length > 3 && r() < .7) corr.push(...corridor(g, rooms[0], rooms[rooms.length - 1], r, v === 'sewer'));
    const base = v === 'crypt' ? '#7d786d' : v === 'sewer' ? '#6d6a5c' : '#8a8274';
    drawRooms(c, g.map(row => row.map(Boolean)), W, H, cell, () => {
      flagstones(c, 0, 0, W, H, base, r, v === 'crypt' ? 1 : 2);
      c.fillStyle = texture(c, cell, 'rgba(0,0,0,0)', ['#3d382f', '#a59c8a'], .06, 'dirt'); c.fillRect(0, 0, W, H);
    });
    if (v === 'sewer') corr.forEach(([x, y]) => { c.fillStyle = 'rgba(60,90,70,.85)'; c.fillRect(x + .22, y + .22, .56, .56); });
    rooms.forEach((o, i) => {
      const at = () => [o.x + .5 + Math.floor(r() * o.w), o.y + .5 + Math.floor(r() * o.h)];
      const kind = i === rooms.length - 1 ? 'boss' : pick(r, ['store', 'pillars', 'bare', 'camp', 'store']);
      if (v === 'crypt') { for (let k = 0; k < Math.floor(o.w * o.h / 8); k++) { const [x, y] = at(); c.fillStyle = '#5f5a52'; shadowed(c, sb(.1), sb(.06), sb(.1), null, () => c.fillRect(x - .45, y - .25, .9, .5)); c.fillStyle = '#77726a'; c.fillRect(x - .38, y - .18, .76, .36); } }
      else if (kind === 'store') { for (let k = 0; k < 4; k++) { const [x, y] = at(); r() < .5 ? barrel(c, x, y, .3) : crate(c, x, y, .6, between(r, -.3, .3)); } }
      else if (kind === 'pillars' && o.w > 4 && o.h > 4) { [[1.5, 1.5], [o.w - 1.5, 1.5], [1.5, o.h - 1.5], [o.w - 1.5, o.h - 1.5]].forEach(([x, y]) => pillar(c, o.x + x, o.y + y, .35, '#9c9585')); }
      else if (kind === 'camp') { campfire(c, o.cx + .5, o.cy + .5); }
      else if (kind === 'boss') { chest(c, o.cx + .5, o.y + 1, 0); torch(c, o.x + .5, o.y + .5, 2); torch(c, o.x + o.w - .5, o.y + .5, 2); }
      if (r() < .5) torch(c, o.x + .5, o.cy + .5, 1.8);
      for (let k = 0; k < 3; k++) { const [x, y] = at(); c.fillStyle = 'rgba(110,100,85,.7)'; blobPath(c, x, y, .18, .14, r, 6); c.fill(); }
    });
  } };
  T.cave = { n: 'Mağara', w: 28, h: 20, draw(c, r, W, H, cell, v) {
    let g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => x < 1 || y < 1 || x >= W - 1 || y >= H - 1 ? 0 : r() < .61 ? 1 : 0));
    for (let it = 0; it < 5; it++) g = g.map((row, y) => row.map((v0, x) => { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += (g[y + j] && g[y + j][x + i]) ? 1 : 0; return x < 1 || y < 1 || x >= W - 1 || y >= H - 1 ? 0 : n >= 5 ? 1 : 0; }));
    // en büyük bölgeyi tut
    const seen = grid0(W, H); let best = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] && !seen[y][x]) { const reg = [], st = [[x, y]]; seen[y][x] = 1; while (st.length) { const [a, b] = st.pop(); reg.push([a, b]); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const p = a + dx, q = b + dy; if (g[q] && g[q][p] && !seen[q][p]) { seen[q][p] = 1; st.push([p, q]); } }); } if (reg.length > best.length) best = reg; }
    const keep = grid0(W, H); best.forEach(([x, y]) => keep[y][x] = 1);
    const rockCol = v === 'ice' ? '#5c6f7d' : '#2e2924';
    c.fillStyle = texture(c, cell, rockCol, ['#40382f', '#1b1714', '#57493b'], .12, 'rock' + (v || '')); c.fillRect(0, 0, W, H);
    const floor = () => { c.beginPath(); best.forEach(([x, y]) => { c.rect(x - .02, y - .02, 1.04, 1.04); const rr = .6 + ((x * 7 + y * 13) % 5) * .04; c.moveTo(x + .5 + rr, y + .5); c.arc(x + .5, y + .5, rr, 0, TAU); }); };
    shadowed(c, sb(.6), 0, 0, 'rgba(0,0,0,.9)', () => { floor(); c.fillStyle = v === 'ice' ? '#b9c9d3' : '#6e6253'; c.fill(); });
    c.save(); floor(); c.clip(); c.fillStyle = texture(c, cell, v === 'ice' ? '#b9c9d3' : '#6e6253', v === 'ice' ? ['#e6f0f5', '#93a9b6'] : ['#857561', '#544a3e', '#9a8a72'], .1, 'cavefloor' + (v || '')); c.fillRect(0, 0, W, H);
    if (v === 'lake' || r() < .5) { const [x, y] = pick(r, best); water(c, () => blobPath(c, x + .5, y + .5, between(r, 2, 3.6), between(r, 1.6, 3), r, 10), W, H, cell, '#264d5e'); }
    c.restore();
    for (let k = 0; k < best.length / 18; k++) { const [x, y] = pick(r, best); rock(c, x + .5, y + .5, between(r, .2, .45), r, v === 'ice' ? '#a6b8c4' : '#7a6e60'); }
    for (let k = 0; k < 3; k++) { const [x, y] = pick(r, best); c.fillStyle = 'rgba(160,140,110,.35)'; blobPath(c, x + .5, y + .5, .6, .4, r, 7); c.fill(); }
    if (v !== 'ice') { const [x, y] = pick(r, best); campfire(c, x + .5, y + .5); for (let k = 0; k < 3; k++) { const [a, b] = pick(r, best); r() < .5 ? crate(c, a + .5, b + .5, .55, r()) : barrel(c, a + .5, b + .5, .28); } }
    // mantar ışıkları
    for (let k = 0; k < 6; k++) { const [x, y] = pick(r, best); c.fillStyle = v === 'ice' ? 'rgba(170,220,255,.5)' : 'rgba(140,220,170,.35)'; c.beginPath(); c.arc(x + .5, y + .5, .12, 0, TAU); c.fill(); }
  } };
  function outdoor(c, W, H, cell, base, specks, key) { fillAll(c, W, H, cell, base, specks, .1, key); }
  function path(c, pts, w, col) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    const line = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); const l = pts[pts.length - 1]; c.lineTo(l[0], l[1]); };
    c.strokeStyle = shade(col, -.15); c.lineWidth = w + .3; line(); c.stroke();
    c.strokeStyle = col; c.lineWidth = w; line(); c.stroke();
    c.strokeStyle = shade(col, .12); c.lineWidth = w * .35; c.globalAlpha = .5; line(); c.stroke(); c.globalAlpha = 1;
  }
  function wander(r, x0, y0, x1, y1, n, amp) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + (i && i < n ? between(r, -amp, amp) : 0), y0 + (y1 - y0) * t + (i && i < n ? between(r, -amp, amp) : 0)]); } return pts; }
  function scatterTrees(c, r, W, H, n, avoid, kind, edge) {
    const placed = [];
    for (let k = 0, t = 0; k < n && t < n * 20; t++) {
      const x = between(r, -.5, W + .5), y = between(r, -.5, H + .5);
      if (edge) { const d = Math.min(x, y, W - x, H - y); if (r() < d / edge) continue; }
      if (avoid && avoid(x, y)) continue;
      const rad = kind === 'pine' ? between(r, .7, 1.2) : between(r, .9, 1.6);
      if (placed.some(([a, b, q]) => Math.hypot(a - x, b - y) < (q + rad) * .62)) continue;
      placed.push([x, y, rad]); k++;
    }
    placed.sort((a, b) => a[1] - b[1]).forEach(([x, y, rad]) => kind === 'pine' ? pine(c, x, y, rad, r, kind === 'snow') : kind === 'snow' ? pine(c, x, y, rad, r, true) : kind === 'dead' ? deadTree(c, x, y, rad, r) : tree(c, x, y, rad, r));
  }
  const distToPts = (pts, x, y) => Math.min(...pts.map(p => Math.hypot(p[0] - x, p[1] - y)));
  T.forest = { n: 'Orman', w: 28, h: 20, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow', swamp = v === 'swamp';
    outdoor(c, W, H, cell, snow ? '#e4eaee' : swamp ? '#4d5a36' : '#5f7d3a', snow ? ['#ffffff', '#c9d4dc', '#b4c2cc'] : swamp ? ['#3e4a2a', '#66704a', '#2f3a22'] : ['#6f8f45', '#4d6a2e', '#86a352', '#3e5a26'], 'grass' + (v || ''));
    const road = v === 'road';
    const pts = road ? wander(r, -1, between(r, 6, H - 6), W + 1, between(r, 6, H - 6), 6, 2.2) : wander(r, between(r, 4, W - 4), -1, between(r, 4, W - 4), H + 1, 5, 2.5);
    if (swamp) { for (let k = 0; k < 9; k++) { const x = between(r, 2, W - 2), y = between(r, 2, H - 2); water(c, () => blobPath(c, x, y, between(r, 1.5, 3.5), between(r, 1.2, 2.6), r, 11), W, H, cell, '#3a4a3a'); } for (let k = 0; k < 70; k++) { c.strokeStyle = '#7a8a4a'; c.lineWidth = .04; const x = between(r, 0, W), y = between(r, 0, H); c.beginPath(); c.moveTo(x, y); c.lineTo(x + between(r, -.15, .15), y - .35); c.stroke(); } }
    else if (!snow && r() < .5 && !road) { const sp = wander(r, -1, between(r, 3, H - 3), W + 1, between(r, 3, H - 3), 6, 1.5); c.save(); path(c, sp, 1.4, '#3d6f86'); c.restore(); }
    path(c, pts, road ? 2.6 : 1.6, snow ? '#cfd8de' : swamp ? '#6b6044' : '#9a7d55');
    if (road) { c.strokeStyle = 'rgba(70,50,30,.35)'; c.lineWidth = .1; [-.6, .6].forEach(o => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y + o) : c.moveTo(x, y + o)); c.stroke(); }); }
    const clearing = [W / 2 + between(r, -3, 3), H / 2 + between(r, -2, 2)];
    for (let k = 0; k < 25; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (distToPts(pts, x, y) < 1.8) continue; bush(c, x, y, between(r, .3, .55), r, snow ? '#7f9a86' : swamp ? '#5a6a3a' : '#4c7a3a'); }
    for (let k = 0; k < 12; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (distToPts(pts, x, y) < 2) continue; rock(c, x, y, between(r, .25, .6), r, snow ? '#9aa4aa' : '#8a8578'); }
    if (!snow && !swamp) for (let k = 0; k < 40; k++) { c.fillStyle = pick(r, ['#e8d46a', '#d9e3f0', '#c97ab0', '#f0f0e0']); c.beginPath(); c.arc(between(r, 0, W), between(r, 0, H), .05, 0, TAU); c.fill(); }
    if (road && r() < .8) { const p = pts[3]; c.save(); c.translate(p[0], p[1]); c.rotate(between(r, -.4, .4)); shadowed(c, sb(.2), sb(.15), sb(.2), null, () => { c.fillStyle = '#7a5a36'; c.fillRect(-1.2, -.6, 2.4, 1.2); }); planks(c, -1.1, -.5, 2.2, 1, '#8a6a42', r, true); c.restore(); crate(c, p[0] + 1.8, p[1] + .9, .6, .3); barrel(c, p[0] - 1.9, p[1] + .8, .3); }
    scatterTrees(c, r, W, H, road ? 70 : 85, (x, y) => distToPts(pts, x, y) < (road ? 2.6 : 2) || Math.hypot(x - clearing[0], y - clearing[1]) < 4.2, snow ? 'snow' : swamp ? 'dead' : (v === 'pine' ? 'pine' : 'tree'), road ? null : 9);
    if (swamp) scatterTrees(c, r, W, H, 18, (x, y) => distToPts(pts, x, y) < 2, 'tree');
    if (snow) { c.fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 400; k++) { c.beginPath(); c.arc(between(r, 0, W), between(r, 0, H), .03, 0, TAU); c.fill(); } }
  } };
  T.tavern = { n: 'Taverna', w: 26, h: 20, draw(c, r, W, H, cell) {
    outdoor(c, W, H, cell, '#5f7d3a', ['#6f8f45', '#4d6a2e', '#86a352'], 'grass');
    const bx = 2, by = 2, bw = W - 4, bh = H - 5;
    path(c, [[bx + bw * .4, by + bh], [bx + bw * .42, H + 1]], 2.2, '#9a7d55');
    shadowed(c, sb(.4), sb(.25), sb(.3), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#4a3a2c'; c.fillRect(bx - .3, by - .3, bw + .6, bh + .6); });
    planks(c, bx, by, bw, bh, '#9a7246', r);
    const kx = bx + bw - 7;
    planks(c, kx, by, 7, 6, '#7f6a52', r, true); // mutfak
    flagstones(c, kx, by, 7, 6, '#8a7f70', r, 2);
    const wall = (x1, y1, x2, y2) => { c.strokeStyle = '#3b2c20'; c.lineWidth = .3; c.lineCap = 'square'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    wall(bx, by, bx + bw, by); wall(bx, by, bx, by + bh); wall(bx + bw, by, bx + bw, by + bh);
    wall(bx, by + bh, bx + bw * .4 - 1, by + bh); wall(bx + bw * .4 + 1, by + bh, bx + bw, by + bh);
    wall(kx, by, kx, by + 2.5); wall(kx, by + 4, kx, by + 6); wall(kx, by + 6, bx + bw, by + 6);
    // ocak
    c.fillStyle = '#5a5048'; c.fillRect(bx + .2, by + bh / 2 - 1, .8, 2); torch(c, bx + .9, by + bh / 2, 2.8); c.fillStyle = '#ff9a3a'; c.fillRect(bx + .4, by + bh / 2 - .5, .4, 1);
    // tezgâh
    shadowed(c, sb(.15), sb(.08), sb(.12), null, () => { c.fillStyle = '#5c3e22'; c.fillRect(kx - 3.6, by + 1, .8, 6); c.fillRect(kx - 3.6, by + 7, 3.6, .8); });
    for (let i = 0; i < 4; i++) barrel(c, kx - 1.5, by + 1.6 + i * 1.1, .32);
    for (let i = 0; i < 5; i++) chair(c, kx - 4.3, by + 1.6 + i * 1.1);
    // mutfak eşyaları
    table(c, kx + 3.5, by + 3, 2.5, 1, false); for (let i = 0; i < 3; i++) barrel(c, kx + 6.3, by + 1 + i * 1.2, .3); torch(c, kx + 1.2, by + 1.2, 1.6);
    // masalar
    const spots = []; for (let y = by + 2; y < by + bh - 1.5; y += 3.2) for (let x = bx + 3; x < kx - 5; x += 3.6) spots.push([x + between(r, -.3, .3), y + between(r, -.3, .3)]);
    spots.forEach(([x, y]) => { const round = r() < .5; table(c, x, y, round ? 1.4 : 2, round ? 1.4 : 1.1, round); const n = round ? 4 : 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + .4; chair(c, x + Math.cos(a) * (round ? 1 : 1.25), y + Math.sin(a) * (round ? 1 : .85)); } if (r() < .5) { c.fillStyle = '#d9c9a0'; c.beginPath(); c.arc(x + .2, y, .1, 0, TAU); c.fill(); } });
    // merdiven
    for (let i = 0; i < 5; i++) { c.fillStyle = shade('#6a4a2a', i * .06); c.fillRect(bx + .4 + i * .45, by + .4, .45, 1.6); }
    // dış
    scatterTrees(c, r, W, H, 14, (x, y) => x > bx - 1.5 && x < bx + bw + 1.5 && y > by - 1.5 && y < by + bh + 1.5 || Math.abs(x - (bx + bw * .41)) < 2, 'tree');
    for (let i = 0; i < 3; i++) barrel(c, bx + bw + .7, by + bh - 1 - i * .8, .3);
  } };
  T.village = { n: 'Köy', w: 30, h: 22, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow'; if (snow) outdoor(c, W, H, cell, '#e4eaee', ['#ffffff', '#c9d4dc', '#b4c2cc'], 'snowtop'); else outdoor(c, W, H, cell, '#5f7d3a', ['#6f8f45', '#4d6a2e', '#86a352'], 'grass');
    const cx = W / 2 + between(r, -2, 2), cy = H / 2 + between(r, -1.5, 1.5);
    const roads = [wander(r, -1, cy, W + 1, cy + between(r, -2, 2), 5, 1), wander(r, cx, -1, cx + between(r, -2, 2), H + 1, 5, 1)];
    roads.forEach(p => path(c, p, 2.4, snow ? '#cbd4da' : '#a08560'));
    c.fillStyle = snow ? texture(c, cell, '#b9c3ca', ['#d6dee3', '#98a4ac'], .1, 'snowplaza') : texture(c, cell, '#9a8a6a', ['#b4a27e', '#7d6e52'], .1, 'plaza'); c.beginPath(); c.arc(cx, cy, 4.2, 0, TAU); c.fill();
    // kuyu
    shadowed(c, sb(.2), sb(.1), sb(.15), null, () => { c.fillStyle = '#8d867a'; c.beginPath(); c.arc(cx, cy, .9, 0, TAU); c.fill(); }); c.fillStyle = '#20343c'; c.beginPath(); c.arc(cx, cy, .55, 0, TAU); c.fill();
    // tezgâhlar
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .8, x = cx + Math.cos(a) * 3, y = cy + Math.sin(a) * 3; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); const col = pick(r, ['#a33a2a', '#2f5d8a', '#c9a13a', '#3a7a4a']); shadowed(c, sb(.15), sb(.1), sb(.12), null, () => { c.fillStyle = col; c.fillRect(-1, -.6, 2, 1.2); }); c.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 4; k++) c.fillRect(-1 + k * .5, -.6, .25, 1.2); c.restore(); }
    // evler
    const houses = [];
    for (let t = 0; t < 400 && houses.length < 12; t++) {
      const w = Math.round(between(r, 3, 5)), h = Math.round(between(r, 3, 4.5)), x = Math.round(between(r, .5, W - w - .5)), y = Math.round(between(r, .5, H - h - .5));
      if (Math.hypot(x + w / 2 - cx, y + h / 2 - cy) < 6.5) continue;
      if (roads.some(p => [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2]].some(([a, b]) => distToPts(p, a, b) < 2))) continue;
      if (houses.some(o => x < o.x + o.w + 1 && o.x < x + w + 1 && y < o.y + o.h + 1 && o.y < y + h + 1)) continue;
      houses.push({ x, y, w, h });
    }
    houses.forEach(o => roofHouse(c, o.x, o.y, o.w, o.h, pick(r, ['#8a4a32', '#7a5a3a', '#6a6a72', '#9a6a3a']), r));
    if (snow) houses.forEach(o => snowRoof(c, o, r));
    // çitler, ağaçlar
    for (let k = 0; k < 3; k++) { const x = between(r, 1, W - 6), y = between(r, 1, H - 1); if (houses.some(o => x > o.x - 6 && x < o.x + o.w && Math.abs(y - o.y) < o.h + 1)) continue; c.strokeStyle = '#6a4e30'; c.lineWidth = .08; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y); c.stroke(); }
    scatterTrees(c, r, W, H, 16, (x, y) => houses.some(o => x > o.x - 1 && x < o.x + o.w + 1 && y > o.y - 1 && y < o.y + o.h + 1) || roads.some(p => distToPts(p, x, y) < 2.2) || Math.hypot(x - cx, y - cy) < 5, snow ? 'snow' : 'tree', 5);
    for (let k = 0; k < 6; k++) { const x = between(r, 1, W - 1), y = between(r, 1, H - 1); if (roads.some(p => distToPts(p, x, y) < 1.5)) r() < .5 ? barrel(c, x + 1.6, y, .28) : crate(c, x + 1.6, y, .55, r()); }
    if (v === 'night') { campfire(c, cx, cy + 2.6); night(c, W, H, [[cx, cy + 2.6, 7.5], ...houses.map(o => [o.x + o.w / 2, o.y + o.h + .2, 3.4])]); }
  } };
  T.graveyard = { n: 'Mezarlık', w: 26, h: 20, draw(c, r, W, H, cell) {
    outdoor(c, W, H, cell, '#3f5233', ['#4a5f3a', '#33442a', '#5a6e44'], 'darkgrass');
    const pts = wander(r, W / 2, H + 1, W / 2 + between(r, -2, 2), 4, 4, 1.2);
    path(c, pts, 1.6, '#6e6450');
    // mahzen
    const kx = W / 2 - 3, ky = 1;
    shadowed(c, sb(.3), sb(.2), sb(.25), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#6a665e'; c.fillRect(kx, ky, 6, 4); });
    flagstones(c, kx, ky, 6, 4, '#7c776d', r, 2); c.fillStyle = '#2a2622'; c.fillRect(kx + 2.3, ky + 3.4, 1.4, .6);
    pillar(c, kx + .5, ky + 3.6, .3, '#8a857a'); pillar(c, kx + 5.5, ky + 3.6, .3, '#8a857a');
    // mezarlar
    for (let y = 6; y < H - 1; y += 2) for (let x = 1.5; x < W - 1; x += 1.6) { if (distToPts(pts, x, y) < 1.6 || r() < .22) continue; gravestone(c, x + between(r, -.15, .15), y + between(r, -.2, .2), between(r, -.25, .25), r); }
    // çit
    c.strokeStyle = '#2a2420'; c.lineWidth = .1; c.strokeRect(.4, .4, W - .8, H - .8); for (let x = .4; x < W; x += .5) { c.fillStyle = '#2a2420'; c.fillRect(x - .04, .3, .08, .25); c.fillRect(x - .04, H - .55, .08, .25); }
    c.fillStyle = texture(c, cell, '#3f5233', ['#4a5f3a', '#33442a', '#5a6e44'], .1, 'darkgrass'); c.fillRect(W / 2 - 1.2, H - .75, 2.4, .7);
    scatterTrees(c, r, W, H, 8, (x, y) => distToPts(pts, x, y) < 2.2 || (x > kx - 1 && x < kx + 7 && y < 6), 'dead', 3);
    torch(c, kx + 1.2, ky + 4.4, 1.4); torch(c, kx + 4.8, ky + 4.4, 1.4);
    for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(220,230,235,.07)'; blobPath(c, between(r, 0, W), between(r, 0, H), between(r, 2, 4), between(r, 1, 2), r, 9); c.fill(); }
  } };
  T.castle = { n: 'Kale avlusu', w: 28, h: 22, draw(c, r, W, H, cell) {
    outdoor(c, W, H, cell, '#5f7d3a', ['#6f8f45', '#4d6a2e'], 'grass');
    const x0 = 2, y0 = 2, x1 = W - 2, y1 = H - 3;
    c.fillStyle = texture(c, cell, '#8f887a', ['#a59d8c', '#6e685c', '#7d766a'], .12, 'cobble'); c.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let y = y0; y < y1; y += .5) for (let x = x0 + ((y * 2) % 2 ? .25 : 0); x < x1; x += .5) { c.strokeStyle = 'rgba(60,55,48,.25)'; c.lineWidth = .02; c.strokeRect(x, y, .5, .5); }
    const wallT = .9;
    shadowed(c, sb(.35), sb(.2), sb(.3), 'rgba(0,0,0,.6)', () => { c.strokeStyle = '#6d675c'; c.lineWidth = wallT; c.strokeRect(x0, y0, x1 - x0, y1 - y0); });
    c.strokeStyle = '#857e70'; c.lineWidth = wallT * .55; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.fillStyle = '#5b554b'; for (let x = x0; x < x1; x += .7) { c.fillRect(x, y0 - wallT / 2, .35, .2); c.fillRect(x, y1 + wallT / 2 - .2, .35, .2); }
    [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].forEach(([x, y]) => { shadowed(c, sb(.4), sb(.25), sb(.3), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#6d675c'; c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill(); }); c.fillStyle = '#7d766a'; c.beginPath(); c.arc(x, y, 1.2, 0, TAU); c.fill(); c.strokeStyle = '#5b554b'; c.lineWidth = .08; c.beginPath(); c.arc(x, y, .8, 0, TAU); c.stroke(); });
    // kapı
    const gx = (x0 + x1) / 2; c.fillStyle = '#4a3624'; c.fillRect(gx - 1.2, y1 - .5, 2.4, 1); planks(c, gx - 1, y1 - .4, 2, .8, '#6a4a2a', r, true);
    path(c, [[gx, y1 + .5], [gx, H + 1]], 2.2, '#9a8462');
    // kule binası
    const kw = 9, kh = 6, kx = gx - kw / 2, ky = y0 + 1.2;
    shadowed(c, sb(.4), sb(.25), sb(.3), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#7a7366'; c.fillRect(kx, ky, kw, kh); });
    flagstones(c, kx + .3, ky + .3, kw - .6, kh - .6, '#8e8676', r, 1); c.fillStyle = '#3a2c20'; c.fillRect(gx - .7, ky + kh - .3, 1.4, .5);
    pillar(c, kx + 1.5, ky + kh - 1.5, .4, '#a39b8a'); pillar(c, kx + kw - 1.5, ky + kh - 1.5, .4, '#a39b8a');
    // avlu eşyaları
    shadowed(c, sb(.2), sb(.1), sb(.15), null, () => { c.fillStyle = '#8d867a'; c.beginPath(); c.arc(x0 + 5, y1 - 4, .9, 0, TAU); c.fill(); }); c.fillStyle = '#20343c'; c.beginPath(); c.arc(x0 + 5, y1 - 4, .55, 0, TAU); c.fill();
    for (let i = 0; i < 3; i++) { const x = x1 - 4 + i * 1.2, y = y1 - 3.5; c.fillStyle = '#6a4a2a'; c.fillRect(x - .08, y - .4, .16, .8); c.fillStyle = '#c9b07a'; c.beginPath(); c.arc(x, y - .5, .25, 0, TAU); c.fill(); }
    for (let i = 0; i < 4; i++) { c.fillStyle = '#c9a85a'; shadowed(c, sb(.1), sb(.05), sb(.08), null, () => c.fillRect(x1 - 4 + i * .8, y0 + 2, .7, .5)); }
    for (let i = 0; i < 5; i++) barrel(c, x0 + 1.4, y0 + 2 + i * .9, .3);
    for (let i = 0; i < 3; i++) crate(c, x0 + 2.4, y0 + 2.4 + i * 1, .6, between(r, -.2, .2));
    torch(c, gx - 1.6, y1 - 1, 1.5); torch(c, gx + 1.6, y1 - 1, 1.5);
  } };
  T.ship = { n: 'Gemi güvertesi', w: 30, h: 18, draw(c, r, W, H, cell) {
    c.fillStyle = texture(c, cell, '#22526b', ['#2d6582', '#1a4053', '#3d7a95'], .07, 'sea'); c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(220,240,250,.22)'; c.lineWidth = .06; for (let k = 0; k < 60; k++) { const x = between(r, 0, W), y = between(r, 0, H); c.beginPath(); c.arc(x, y, between(r, .3, .8), Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    const cy = H / 2, x0 = 2.5, x1 = W - 3, hw = 4.6;
    const hull = () => { c.beginPath(); c.moveTo(x0, cy - hw + .8); c.quadraticCurveTo(x0, cy - hw, x0 + 1.5, cy - hw); c.lineTo(x1 - 5, cy - hw); c.quadraticCurveTo(x1 - 1, cy - hw + .5, x1 + 1.5, cy); c.quadraticCurveTo(x1 - 1, cy + hw - .5, x1 - 5, cy + hw); c.lineTo(x0 + 1.5, cy + hw); c.quadraticCurveTo(x0, cy + hw, x0, cy + hw - .8); c.closePath(); };
    shadowed(c, sb(.8), sb(.4), sb(.5), 'rgba(0,10,20,.7)', () => { hull(); c.fillStyle = '#4a3020'; c.fill(); });
    c.save(); hull(); c.clip(); planks(c, 0, 0, W, H, '#9a7246', r); c.restore();
    hull(); c.strokeStyle = '#5a3a22'; c.lineWidth = .35; c.stroke();
    [[x0 + 6, .9], [W / 2 + 1, 1.1], [x1 - 6, .8]].forEach(([x, rr]) => { shadowed(c, sb(.25), sb(.2), sb(.25), 'rgba(0,0,0,.5)', () => { c.fillStyle = '#5a3a22'; c.beginPath(); c.arc(x, cy, rr * .4, 0, TAU); c.fill(); }); c.strokeStyle = 'rgba(240,230,210,.55)'; c.lineWidth = .06; c.beginPath(); c.moveTo(x, cy - hw + .6); c.lineTo(x, cy + hw - .6); c.stroke(); });
    // güverte kapağı
    c.fillStyle = '#5a3e24'; c.fillRect(W / 2 - 3.5, cy - 1, 2, 2); c.strokeStyle = '#3a2816'; c.lineWidth = .05; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(W / 2 - 3.5 + i * .5, cy - 1); c.lineTo(W / 2 - 3.5 + i * .5, cy + 1); c.stroke(); c.beginPath(); c.moveTo(W / 2 - 3.5, cy - 1 + i * .5); c.lineTo(W / 2 - 1.5, cy - 1 + i * .5); c.stroke(); }
    // kıç kasarası
    c.fillStyle = 'rgba(60,40,20,.35)'; c.fillRect(x0 + .3, cy - hw + .5, 3.4, hw * 2 - 1); planks(c, x0 + .4, cy - hw + .6, 3.2, hw * 2 - 1.2, '#8a6440', r, true);
    c.fillStyle = '#4a3020'; c.beginPath(); c.arc(x0 + 1.6, cy, .45, 0, TAU); c.fill();
    for (let i = 0; i < 4; i++) { c.fillStyle = '#2a2a2a'; c.fillRect(x0 + 6 + i * 3.2, cy - hw + .25, .9, .4); c.fillRect(x0 + 6 + i * 3.2, cy + hw - .65, .9, .4); }
    for (let i = 0; i < 5; i++) r() < .5 ? barrel(c, between(r, x0 + 5, x1 - 4), cy + pick(r, [-1, 1]) * between(r, 2.2, 3.4), .32) : crate(c, between(r, x0 + 5, x1 - 4), cy + pick(r, [-1, 1]) * between(r, 2.2, 3.2), .65, between(r, -.3, .3));
    c.strokeStyle = 'rgba(200,180,140,.7)'; c.lineWidth = .06; c.beginPath(); for (let a = 0; a < TAU; a += .2) c.lineTo(x1 - 7 + Math.cos(a) * (.3 + a * .05), cy + 2 + Math.sin(a) * (.3 + a * .05)); c.stroke();
  } };
  T.river = { n: 'Nehir geçidi', w: 28, h: 20, draw(c, r, W, H, cell) {
    outdoor(c, W, H, cell, '#5f7d3a', ['#6f8f45', '#4d6a2e', '#86a352'], 'grass');
    const rv = wander(r, between(r, 8, W - 8), -1, between(r, 8, W - 8), H + 1, 6, 2);
    const by = Math.floor(H / 2 + between(r, -2, 2)); const rx = rv.reduce((a, p) => Math.abs(p[1] - by) < Math.abs(a[1] - by) ? p : a)[0];
    const road = wander(r, -1, by, W + 1, by + between(r, -1, 1), 5, .6);
    path(c, road, 2, '#9a7d55');
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#8a7a52'; c.lineWidth = 5.6; c.beginPath(); rv.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore();
    water(c, () => { c.beginPath(); const pts = rv; for (let i = 0; i < pts.length; i++) c.lineTo(pts[i][0] - 2.4, pts[i][1]); for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i][0] + 2.4, pts[i][1]); c.closePath(); }, W, H, cell, '#2f6178');
    for (let k = 0; k < 10; k++) { const p = pick(r, rv); rock(c, p[0] + between(r, -2, 2), p[1] + between(r, -1, 1), between(r, .2, .4), r, '#7d7a70'); }
    // köprü
    c.save(); c.translate(rx, by); shadowed(c, sb(.4), sb(.25), sb(.35), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#5a3e24'; c.fillRect(-4, -1.2, 8, 2.4); }); planks(c, -3.9, -1.05, 7.8, 2.1, '#8a6440', r, true);
    c.fillStyle = '#4a3020'; for (let x = -4; x <= 4; x += 1.3) { c.fillRect(x - .12, -1.3, .24, .24); c.fillRect(x - .12, 1.06, .24, .24); } c.restore();
    for (let k = 0; k < 40; k++) { const p = pick(r, rv); const x = p[0] + pick(r, [-1, 1]) * between(r, 2.3, 3), y = p[1] + between(r, -1, 1); c.strokeStyle = '#7a8a4a'; c.lineWidth = .05; c.beginPath(); c.moveTo(x, y); c.lineTo(x + between(r, -.2, .2), y - .4); c.stroke(); }
    scatterTrees(c, r, W, H, 34, (x, y) => distToPts(rv, x, y) < 3.6 || distToPts(road, x, y) < 2.2, 'tree');
    for (let k = 0; k < 8; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (distToPts(rv, x, y) > 3.5 && distToPts(road, x, y) > 2) rock(c, x, y, between(r, .3, .6), r); }
  } };
  T.temple = { n: 'Tapınak', w: 24, h: 22, draw(c, r, W, H, cell, v) {
    const ruin = v === 'desert';
    if (ruin) fillAll(c, W, H, cell, '#d6b77e', ['#e4c88e', '#c4a46a', '#b8955c'], .1, 'sand'); else { c.fillStyle = texture(c, cell, '#2b2622', ['#3a342e', '#1d1916'], .12, 'rock'); c.fillRect(0, 0, W, H); }
    const x0 = 3, y0 = 2, w = W - 6, h = H - 4;
    shadowed(c, sb(.5), 0, 0, 'rgba(0,0,0,.8)', () => { c.fillStyle = '#cfc8b8'; c.fillRect(x0, y0, w, h); });
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { c.fillStyle = ((x + y) % 2) ? '#d8d2c2' : '#bdb5a2'; c.fillRect(x, y, 1, 1); }
    if (!ruin) { c.fillStyle = 'rgba(140,40,40,.85)'; c.fillRect(W / 2 - 1.5, y0 + 4, 3, h - 4); c.fillStyle = 'rgba(200,160,60,.8)'; c.fillRect(W / 2 - 1.5, y0 + 4, .15, h - 4); c.fillRect(W / 2 + 1.35, y0 + 4, .15, h - 4); }
    c.fillStyle = '#a89f8c'; c.fillRect(x0 + 2, y0 + .5, w - 4, 3.2);
    shadowed(c, sb(.2), sb(.1), sb(.15), null, () => { c.fillStyle = '#efe7d4'; c.fillRect(W / 2 - 2, y0 + 1, 4, 1.6); });
    c.fillStyle = '#c69a3e'; c.beginPath(); c.arc(W / 2, y0 + 1.8, .35, 0, TAU); c.fill();
    for (let y = y0 + 5; y < y0 + h - 1; y += 3) { pillar(c, x0 + 2.5, y, .55); pillar(c, x0 + w - 2.5, y, .55); }
    torch(c, W / 2 - 3, y0 + 2, 2.2); torch(c, W / 2 + 3, y0 + 2, 2.2);
    if (ruin) {
      for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(214,183,126,.9)'; blobPath(c, between(r, x0, x0 + w), between(r, y0, y0 + h), between(r, .8, 2.4), between(r, .6, 1.6), r, 9); c.fill(); }
      for (let k = 0; k < 10; k++) rock(c, between(r, 0, W), between(r, 0, H), between(r, .3, .7), r, '#b8a57e');
    } else { c.strokeStyle = '#3b332b'; c.lineWidth = .4; c.strokeRect(x0, y0, w, h); c.fillStyle = '#cfc8b8'; c.fillRect(W / 2 - 1.5, y0 + h - .3, 3, .6); }
  } };
  T.camp = { n: 'Kamp', w: 26, h: 20, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow'; if (snow) outdoor(c, W, H, cell, '#e4eaee', ['#ffffff', '#c9d4dc', '#b4c2cc'], 'snowtop'); else outdoor(c, W, H, cell, '#5f7d3a', ['#6f8f45', '#4d6a2e', '#86a352'], 'grass');
    const cx = W / 2 + between(r, -2, 2), cy = H / 2 + between(r, -1, 1);
    c.fillStyle = snow ? texture(c, cell, '#c3cdd4', ['#dbe3e8', '#a5b1b9'], .1, 'snowplaza') : texture(c, cell, '#8a7550', ['#9a8560', '#6e5c3e'], .1, 'dirt2'); blobPath(c, cx, cy, 6.5, 5, r, 12); c.fill();
    const road = wander(r, -1, between(r, 3, H - 3), cx - 4, cy, 3, 1); path(c, road, 1.6, snow ? '#cbd4da' : '#9a7d55');
    campfire(c, cx, cy);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .3; c.save(); c.translate(cx + Math.cos(a) * 1.6, cy + Math.sin(a) * 1.6); c.rotate(a + Math.PI / 2); shadowed(c, sb(.1), sb(.05), sb(.08), null, () => { c.fillStyle = '#5a3e24'; c.fillRect(-.8, -.18, 1.6, .36); }); c.restore(); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + between(r, -.2, .2), d = between(r, 3.6, 4.6); tent(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 1.6, pick(r, ['#c9b48a', '#8a6a4a', '#7a7a5a', '#a6533a'])); }
    for (let i = 0; i < 6; i++) { const a = between(r, 0, TAU), d = between(r, 2.4, 5.5); r() < .5 ? crate(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, .6, r()) : barrel(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, .3); }
    c.fillStyle = '#6a4a2a'; for (let i = 0; i < 3; i++) c.fillRect(cx + 5.8, cy - 2 + i * .02, .1, .1);
    scatterTrees(c, r, W, H, 50, (x, y) => Math.hypot(x - cx, y - cy) < 7.2 || distToPts(road, x, y) < 2, snow ? 'snow' : 'tree', 7);
    if (v === 'night') night(c, W, H, [[cx, cy, 9]]);
  } };

  // ---------- Ek yardımcılar (yeni türler için) ----------
  function glow(c, x, y, rad, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); }
  function snowRoof(c, o, r) { c.fillStyle = 'rgba(243,248,252,.5)'; c.fillRect(o.x, o.y, o.w, o.h); clipRect(c, o.x, o.y, o.w, o.h, () => { c.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 6; k++) { blobPath(c, o.x + between(r, 0, o.w), o.y + between(r, 0, o.h), between(r, .8, 1.5), between(r, .4, .8), r, 9); c.fill(); } }); c.strokeStyle = 'rgba(120,140,158,.5)'; c.lineWidth = .06; c.strokeRect(o.x, o.y, o.w, o.h); c.beginPath(); if (o.w >= o.h) { c.moveTo(o.x, o.y + o.h / 2); c.lineTo(o.x + o.w, o.y + o.h / 2); } else { c.moveTo(o.x + o.w / 2, o.y); c.lineTo(o.x + o.w / 2, o.y + o.h); } c.stroke(); }
  // Gece: tüm haritaya mavi bir örtü; ışıkların çevresi açık kalır. lights: [x, y, yarıçap]
  function night(c, W, H, lights, dark) {
    const k = 12, o = document.createElement('canvas'); o.width = W * k; o.height = H * k;
    const t = o.getContext('2d'); t.scale(k, k); t.fillStyle = dark || 'rgba(14,22,60,.5)'; t.fillRect(0, 0, W, H);
    t.globalCompositeOperation = 'destination-out';
    lights.forEach(([x, y, rad]) => { const g = t.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.45, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = g; t.beginPath(); t.arc(x, y, rad, 0, TAU); t.fill(); });
    c.drawImage(o, 0, 0, W, H);
    lights.forEach(([x, y, rad]) => glow(c, x, y, rad * .8, '255,178,84', .26));
  }
  function lamp(c, x, y) { shadowed(c, sb(.08), sb(.06), sb(.08), null, () => { c.fillStyle = '#2e2a26'; c.fillRect(x - .16, y - .16, .32, .32); }); c.fillStyle = '#ffdf8e'; c.fillRect(x - .09, y - .09, .18, .18); }
  function clipRect(c, x, y, w, h, fn) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore(); }
  function cobble(c, x0, y0, w, h, base, r) {
    c.fillStyle = shade(base, -.32); c.fillRect(x0, y0, w, h);
    clipRect(c, x0, y0, w, h, () => { let row = 0; for (let y = y0; y < y0 + h; y += .4, row++) for (let x = x0 - (row % 2) * .27; x < x0 + w; x += .54) { c.fillStyle = shade(base, between(r, -.13, .1)); c.fillRect(x + .025, y + .025, .49, .35); } });
  }
  function checker(c, x0, y0, w, h, a, b) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { c.fillStyle = ((x + y) % 2) ? a : b; c.fillRect(x, y, 1, 1); } c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = .03; for (let x = x0; x <= x0 + w; x++) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + h); c.stroke(); } }
  function floorOf(c, q, r) {
    const f = q.f || 'wood';
    clipRect(c, q.x, q.y, q.w, q.h, () => {
      if (f === 'wood') planks(c, q.x, q.y, q.w, q.h, '#9c7548', r);
      else if (f === 'dark') planks(c, q.x, q.y, q.w, q.h, '#7d5a38', r, true);
      else if (f === 'marble') checker(c, q.x, q.y, q.w, q.h, '#dcd6c6', '#b9b19f');
      else if (f === 'tile') checker(c, q.x, q.y, q.w, q.h, '#c9b79a', '#a8906f');
      else { c.fillStyle = '#5d574c'; c.fillRect(q.x, q.y, q.w, q.h); flagstones(c, q.x, q.y, q.w, q.h, '#918a7b', r, 1); }
    });
  }
  // Kapı: kare çizgisinin üstünde durur. dir 'h' yatay duvarda (sağa doğru n kare), 'v' dikey duvarda (aşağı doğru n kare).
  function door(c, x, y, dir, n) {
    n = n || 1; c.save(); c.translate(x, y); if (dir === 'v') c.rotate(Math.PI / 2);
    c.fillStyle = '#2b2018'; c.fillRect(.04, -.2, n - .08, .4); c.fillStyle = '#a4713c'; c.fillRect(.1, -.13, n - .2, .26);
    c.fillStyle = '#5c3b1c'; for (let i = 0; i < n * 3; i++) c.fillRect(.1 + (i + .5) * (n - .2) / (n * 3), -.13, .03, .26); if (n > 1) { c.fillStyle = '#2b2018'; c.fillRect(n / 2 - .03, -.15, .06, .3); }
    c.restore();
  }
  // Ev planı: duvarlar kare çizgileri üstünde.
  function plan(c, rooms, doors, r, o) {
    o = Object.assign({ wall: '#3d2f24', top: '#75604a', t: .34 }, o);
    shadowed(c, sb(.45), sb(.2), sb(.28), 'rgba(0,0,0,.55)', () => { c.fillStyle = o.wall; c.beginPath(); rooms.forEach(q => c.rect(q.x - o.t / 2, q.y - o.t / 2, q.w + o.t, q.h + o.t)); c.fill(); });
    rooms.forEach(q => floorOf(c, q, r));
    rooms.forEach(q => { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(q.x, q.y, q.w, .42); c.fillRect(q.x, q.y, .34, q.h); });
    c.lineJoin = 'miter'; c.strokeStyle = o.wall; c.lineWidth = o.t; rooms.forEach(q => c.strokeRect(q.x, q.y, q.w, q.h));
    c.strokeStyle = o.top; c.lineWidth = o.t * .5; rooms.forEach(q => c.strokeRect(q.x, q.y, q.w, q.h));
    doors.forEach(d => door(c, d[0], d[1], d[2], d[3]));
  }
  const BOOKS = ['#8d3b32', '#355f86', '#3f7348', '#b08a35', '#6a4a7e', '#c9b48a', '#7a4a2a', '#2f6b66'];
  function shelf(c, x, y, w, h, r) {
    shadowed(c, sb(.14), sb(.08), sb(.12), null, () => { c.fillStyle = '#4a3019'; c.fillRect(x, y, w, h); });
    const along = w >= h, L = along ? w : h, D = along ? h : w, rows = D >= .9 ? 2 : 1, d = (D - .12 * (rows + 1)) / rows;
    for (let k = 0; k < rows; k++) { const o = .12 + k * (d + .12); let p = .1; while (p < L - .16) { const s = Math.min(between(r, .09, .17), L - .1 - p); if (r() < .93) { c.fillStyle = shade(pick(r, BOOKS), between(r, -.15, .15)); const q = between(r, 0, d * .25); if (along) c.fillRect(x + p, y + o + q, s - .02, d - q); else c.fillRect(x + o + q, y + p, d - q, s - .02); } p += s; } }
  }
  function bed(c, x, y, w, h, col) { // yastık üst kenarda (h uzun) ya da solda (w uzun)
    shadowed(c, sb(.12), sb(.08), sb(.1), null, () => { c.fillStyle = '#5a3c20'; c.fillRect(x, y, w, h); });
    c.fillStyle = '#e9e1cd'; c.fillRect(x + .07, y + .07, w - .14, h - .14); c.fillStyle = col;
    if (h >= w) { c.fillRect(x + .07, y + h * .36, w - .14, h * .64 - .07); c.fillStyle = shade(col, .2); c.fillRect(x + .07, y + h * .36, w - .14, .14); c.fillStyle = '#fffaf0'; c.fillRect(x + .16, y + .14, w - .32, h * .16); }
    else { c.fillRect(x + w * .36, y + .07, w * .64 - .07, h - .14); c.fillStyle = shade(col, .2); c.fillRect(x + w * .36, y + .07, .14, h - .14); c.fillStyle = '#fffaf0'; c.fillRect(x + .14, y + .16, w * .16, h - .32); }
  }
  function rug(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); c.strokeStyle = '#d9b75e'; c.lineWidth = .08; c.strokeRect(x + .18, y + .18, w - .36, h - .36); c.strokeStyle = 'rgba(255,240,200,.25)'; c.lineWidth = .05; c.strokeRect(x + .38, y + .38, w - .76, h - .76); }
  function brazier(c, x, y, rgb) { glow(c, x, y, 2.2, rgb || '255,175,80', .5); shadowed(c, sb(.1), sb(.08), sb(.1), null, () => { c.fillStyle = '#3a3532'; c.beginPath(); c.arc(x, y, .32, 0, TAU); c.fill(); }); c.fillStyle = `rgb(${rgb || '255,150,56'})`; c.beginPath(); c.arc(x, y, .22, 0, TAU); c.fill(); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x, y, .1, 0, TAU); c.fill(); }
  function statue(c, x, y, col) { col = col || '#a8a294'; shadowed(c, sb(.18), sb(.14), sb(.18), null, () => { c.fillStyle = shade(col, -.25); c.fillRect(x - .42, y - .42, .84, .84); }); c.fillStyle = shade(col, -.08); c.fillRect(x - .34, y - .34, .68, .68); c.fillStyle = col; c.beginPath(); c.ellipse(x, y + .04, .28, .18, 0, 0, TAU); c.fill(); c.fillStyle = shade(col, .3); c.beginPath(); c.arc(x, y - .02, .13, 0, TAU); c.fill(); }
  function well(c, x, y) { shadowed(c, sb(.2), sb(.1), sb(.15), null, () => { c.fillStyle = '#8d867a'; c.beginPath(); c.arc(x, y, .9, 0, TAU); c.fill(); }); c.fillStyle = '#20343c'; c.beginPath(); c.arc(x, y, .55, 0, TAU); c.fill(); }
  function fountain(c, x, y, rad) { shadowed(c, sb(.25), sb(.12), sb(.18), null, () => { c.fillStyle = '#a49c8c'; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); }); c.fillStyle = '#4f8ba3'; c.beginPath(); c.arc(x, y, rad * .82, 0, TAU); c.fill(); c.strokeStyle = 'rgba(230,245,250,.5)'; c.lineWidth = .05; [.65, .48].forEach(k => { c.beginPath(); c.arc(x, y, rad * k, 0, TAU); c.stroke(); }); c.fillStyle = '#b9b1a0'; c.beginPath(); c.arc(x, y, rad * .28, 0, TAU); c.fill(); c.fillStyle = '#e3f2f6'; c.beginPath(); c.arc(x, y, rad * .13, 0, TAU); c.fill(); }
  function cart(c, x, y, a, r) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#3a2a1a'; [[-.75, -.68], [.45, -.68], [-.75, .52], [.45, .52]].forEach(([p, q]) => c.fillRect(p, q, .42, .16)); shadowed(c, sb(.15), sb(.1), sb(.14), null, () => { c.fillStyle = '#6b4a2a'; c.fillRect(-1, -.52, 2, 1.04); }); planks(c, -.94, -.46, 1.88, .92, '#96703f', r, true); c.strokeStyle = '#5a3e22'; c.lineWidth = .08; c.beginPath(); c.moveTo(1, -.25); c.lineTo(1.8, -.12); c.moveTo(1, .25); c.lineTo(1.8, .12); c.stroke(); c.restore(); }
  function stall(c, x, y, w, h, col) { shadowed(c, sb(.18), sb(.12), sb(.16), null, () => { c.fillStyle = col; c.fillRect(x, y, w, h); }); c.fillStyle = 'rgba(255,248,230,.75)'; const n = Math.round(w * 2); for (let k = 0; k < n; k += 2) c.fillRect(x + k * w / n, y, w / n, h); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, y + h * .5, w, h * .5); }
  function fence(c, x0, y0, x1, y1) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L)); c.strokeStyle = '#7a5a36'; c.lineWidth = .09; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.fillStyle = '#52391f'; for (let i = 0; i <= n; i++) c.fillRect(x0 + (x1 - x0) * i / n - .09, y0 + (y1 - y0) * i / n - .09, .18, .18); }
  function hay(c, x, y, rad, r) { shadowed(c, sb(.15), sb(.12), sb(.15), null, () => { c.fillStyle = '#c49a3c'; blobPath(c, x, y, rad, rad * .9, r, 9); c.fill(); }); c.strokeStyle = 'rgba(255,232,150,.6)'; c.lineWidth = .04; for (let i = 0; i < 16; i++) { const a = r() * TAU, d = rad * between(r, .1, .75); c.beginPath(); c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); c.lineTo(x + Math.cos(a) * (d + .2), y + Math.sin(a + .4) * (d + .2)); c.stroke(); } }
  function palm(c, x, y, rad, r) {
    const n = 8, off = r() * TAU, leaf = (dx, dy, col, k) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const a = off + i / n * TAU, L = rad * (i % 2 ? .82 : 1) * k, ex = x + dx + Math.cos(a) * L, ey = y + dy + Math.sin(a) * L, px = Math.cos(a + 1.57) * rad * .2, py = Math.sin(a + 1.57) * rad * .2, mx = x + dx + Math.cos(a) * L * .5, my = y + dy + Math.sin(a) * L * .5; c.beginPath(); c.moveTo(x + dx, y + dy); c.quadraticCurveTo(mx + px, my + py, ex, ey); c.quadraticCurveTo(mx - px, my - py, x + dx, y + dy); c.fill(); } };
    leaf(rad * .28, rad * .32, 'rgba(0,0,0,.28)', 1); leaf(0, 0, '#3f7a3a', 1); leaf(0, 0, '#5b9a48', .72);
    c.fillStyle = '#6a4a2a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + Math.cos(i * 2.1) * .13, y + Math.sin(i * 2.1) * .13, .11, 0, TAU); c.fill(); }
  }
  function boat(c, x, y, len, wid, a) {
    c.save(); c.translate(x, y); c.rotate(a);
    const hull = k => { c.beginPath(); c.moveTo(-len / 2 * k, -wid * .32 * k); c.quadraticCurveTo(0, -wid * .66 * k, len / 2 * k, 0); c.quadraticCurveTo(0, wid * .66 * k, -len / 2 * k, wid * .32 * k); c.closePath(); };
    shadowed(c, sb(.25), sb(.15), sb(.2), 'rgba(0,15,25,.55)', () => { hull(1); c.fillStyle = '#5a3b20'; c.fill(); }); hull(.86); c.fillStyle = '#a07a48'; c.fill();
    c.fillStyle = '#6e4c2a'; [-.28, 0, .24].forEach(k => c.fillRect(len * k - .1, -wid * .36, .2, wid * .72)); c.restore();
  }
  // Büyük gemi güvertesi: merkez (x, y), boy len, yarı en hw, açı a. Çizim yatay yapılır, sonra döner.
  function deck(c, x, y, len, hw, a, r, o) {
    o = o || {}; const x0 = -len / 2, x1 = len / 2, nose = hw * 1.25;
    c.save(); c.translate(x, y); c.rotate(a || 0);
    const hull = () => { c.beginPath(); c.moveTo(x0, -hw + .6); c.quadraticCurveTo(x0, -hw, x0 + 1, -hw); c.lineTo(x1 - nose, -hw); c.quadraticCurveTo(x1 - nose * .3, -hw * .8, x1, 0); c.quadraticCurveTo(x1 - nose * .3, hw * .8, x1 - nose, hw); c.lineTo(x0 + 1, hw); c.quadraticCurveTo(x0, hw, x0, hw - .6); c.closePath(); };
    shadowed(c, sb(.7), sb(.3), sb(.4), 'rgba(0,10,20,.65)', () => { hull(); c.fillStyle = '#4a3020'; c.fill(); });
    c.save(); hull(); c.clip(); planks(c, x0, -hw, len, hw * 2, o.col || '#a07a4a', r); c.fillStyle = 'rgba(40,24,10,.22)'; c.fillRect(x0, -hw, 3, hw * 2); c.restore();
    hull(); c.strokeStyle = '#573820'; c.lineWidth = .32; c.stroke(); hull(); c.strokeStyle = '#8a6238'; c.lineWidth = .1; c.stroke();
    (o.masts || [-.12, .2]).forEach(k => { const mx = len * k; c.strokeStyle = 'rgba(240,230,210,.6)'; c.lineWidth = .06; c.beginPath(); c.moveTo(mx, -hw + .4); c.lineTo(mx, hw - .4); c.stroke(); shadowed(c, sb(.2), sb(.15), sb(.2), null, () => { c.fillStyle = '#5a3a22'; c.beginPath(); c.arc(mx, 0, .38, 0, TAU); c.fill(); }); c.fillStyle = '#80583a'; c.beginPath(); c.arc(mx - .08, -.08, .2, 0, TAU); c.fill(); });
    if (hw > 2.5) { const hx = len * .04; c.fillStyle = '#4a321c'; c.fillRect(hx - 1, -1, 2, 2); c.strokeStyle = '#8a6440'; c.lineWidth = .07; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(hx - 1 + i * .5, -1); c.lineTo(hx - 1 + i * .5, 1); c.moveTo(hx - 1, -1 + i * .5); c.lineTo(hx + 1, -1 + i * .5); c.stroke(); } }
    c.strokeStyle = '#4a3020'; c.lineWidth = .1; c.beginPath(); c.arc(x0 + 1.4, 0, .42, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) { const q = i * TAU / 8; c.beginPath(); c.moveTo(x0 + 1.4 + Math.cos(q) * .55, Math.sin(q) * .55); c.lineTo(x0 + 1.4 - Math.cos(q) * .55, -Math.sin(q) * .55); c.stroke(); }
    if (o.guns) for (let i = 0; i < o.guns; i++) { const gx = x0 + 4.5 + i * (len - nose - 5.5) / o.guns; [-1, 1].forEach(s => { c.fillStyle = '#6a4626'; c.fillRect(gx - .28, s * (hw - .75) - .22, .56, .44); c.fillStyle = '#26282b'; c.fillRect(gx - .14, s > 0 ? hw - .95 : -hw - .1, .28, 1.05); }); }
    c.restore();
  }
  function crystal(c, x, y, s, r, col) {
    glow(c, x, y, s * 2.4, [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)).join(','), .35);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + between(r, -.4, .4), L = s * between(r, .6, 1.1), px = Math.cos(a + 1.57) * s * .2, py = Math.sin(a + 1.57) * s * .2, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; c.fillStyle = shade(col, -.15); c.beginPath(); c.moveTo(x + px, y + py); c.lineTo(ex, ey); c.lineTo(x - px, y - py); c.fill(); c.fillStyle = shade(col, .35); c.beginPath(); c.moveTo(x + px, y + py); c.lineTo(ex, ey); c.lineTo(x, y); c.fill(); }
  }
  function sigil(c, x, y, rad, col, n) {
    c.save(); c.shadowColor = col; c.shadowBlur = sb(.35); c.strokeStyle = col; c.lineWidth = .09;
    [1, .86, .42].forEach(k => { c.beginPath(); c.arc(x, y, rad * k, 0, TAU); c.stroke(); });
    n = n || 5; const st = n % 2 ? 2 : 3; if (n === 6) { [0, 1].forEach(o => { c.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * 2 + o) / 6 * TAU; c.lineTo(x + Math.cos(a) * rad * .86, y + Math.sin(a) * rad * .86); } c.closePath(); c.stroke(); }); }
    else { c.beginPath(); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i * st % n) / n * TAU; c.lineTo(x + Math.cos(a) * rad * .86, y + Math.sin(a) * rad * .86); } c.closePath(); c.stroke(); }
    c.lineWidth = .06; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * rad * .9, y + Math.sin(a) * rad * .9); c.lineTo(x + Math.cos(a + (i % 3 ? 0 : .06)) * rad * .97, y + Math.sin(a + (i % 3 ? 0 : .06)) * rad * .97); c.stroke(); }
    c.restore();
  }
  function candle(c, x, y) { glow(c, x, y, .8, '255,200,110', .45); c.fillStyle = '#f3ead2'; c.beginPath(); c.arc(x, y, .1, 0, TAU); c.fill(); c.fillStyle = '#ffb84a'; c.beginPath(); c.arc(x, y, .05, 0, TAU); c.fill(); }
  function stairs(c, x, y, w, h, along, base) { const L = along ? w : h, n = Math.round(L * 2); for (let i = 0; i < n; i++) { c.fillStyle = shade(base || '#8f8778', -.4 + .55 * i / n); if (along) c.fillRect(x + i * L / n, y, L / n - .03, h); else c.fillRect(x, y + i * L / n, w, L / n - .03); } }
  function spiral(c, x, y, rad) { shadowed(c, sb(.2), sb(.1), sb(.15), null, () => { c.fillStyle = '#4f4538'; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); }); const n = 12; for (let i = 0; i < n; i++) { c.fillStyle = shade('#8f8068', -.45 + .6 * i / n); c.beginPath(); c.moveTo(x, y); c.arc(x, y, rad * .93, i / n * TAU, (i + .9) / n * TAU); c.closePath(); c.fill(); } c.fillStyle = '#3a3128'; c.beginPath(); c.arc(x, y, rad * .2, 0, TAU); c.fill(); }
  function bones(c, x, y, r) { c.strokeStyle = '#e6dfca'; c.lineWidth = .06; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = r() * TAU, p = x + between(r, -.2, .2), q = y + between(r, -.15, .15); c.beginPath(); c.moveTo(p, q); c.lineTo(p + Math.cos(a) * .28, q + Math.sin(a) * .28); c.stroke(); } c.fillStyle = '#efe9d6'; c.beginPath(); c.arc(x + .2, y - .14, .12, 0, TAU); c.fill(); }
  function straw(c, x, y, w, h, r) { c.strokeStyle = 'rgba(205,170,90,.8)'; c.lineWidth = .04; for (let i = 0; i < w * h * 16; i++) { const p = between(r, x, x + w), q = between(r, y, y + h), a = r() * TAU; c.beginPath(); c.moveTo(p, q); c.lineTo(p + Math.cos(a) * .24, q + Math.sin(a) * .24); c.stroke(); } }
  function rack(c, x, y, w, r) { shadowed(c, sb(.08), sb(.05), sb(.08), null, () => { c.fillStyle = '#5a3e22'; c.fillRect(x, y, w, .24); }); for (let i = 0; i < w * 3; i++) { const p = x + .15 + i / 3; c.fillStyle = '#b9bec2'; c.fillRect(p, y - .06, .06, .5); c.fillStyle = '#7a5a2a'; c.fillRect(p - .03, y + .34, .12, .16); } }
  // Yolun üstünde eşit aralıklı noktalar: [x, y, açı]
  function along(pts, step) {
    const raw = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 16; k++) { const t = k / 16, t2 = t * t, t3 = t2 * t; raw.push([0, 1].map(d => .5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3))); } } raw.push(pts[pts.length - 1].slice());
    const out = []; let acc = 0; for (let i = 1; i < raw.length; i++) { const [ax, ay] = raw[i - 1], [bx, by] = raw[i], L = Math.hypot(bx - ax, by - ay) || 1e-6, a = Math.atan2(by - ay, bx - ax); while (acc <= L) { out.push([ax + (bx - ax) * acc / L, ay + (by - ay) * acc / L, a]); acc += step; } acc -= L; } return out;
  }
  const trace = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
  function mirror(c, r, W) { if (r() < .5) { c.translate(W, 0); c.scale(-1, 1); return true; } return false; }
  // Mağara boşluğu: rastgele başlar, komşu sayısıyla yumuşar, en büyük parça kalır.
  function caveRegion(r, W, H, p) {
    const edge = (x, y) => x < 1 || y < 1 || x >= W - 1 || y >= H - 1;
    let g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => edge(x, y) ? 0 : r() < p ? 1 : 0));
    for (let it = 0; it < 5; it++) g = g.map((row, y) => row.map((_, x) => { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += (g[y + j] && g[y + j][x + i]) ? 1 : 0; return edge(x, y) ? 0 : n >= 5 ? 1 : 0; }));
    const seen = grid0(W, H); let best = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] && !seen[y][x]) { const reg = [], st = [[x, y]]; seen[y][x] = 1; while (st.length) { const [a, b] = st.pop(); reg.push([a, b]); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const q = a + dx, s = b + dy; if (g[s] && g[s][q] && !seen[s][q]) { seen[s][q] = 1; st.push([q, s]); } }); } if (reg.length > best.length) best = reg; }
    return best;
  }
  const GRASS = ['#6f8f45', '#4d6a2e', '#86a352', '#3e5a26'];

  // ---------- Yeni türler ----------
  T.arena = { n: 'Arena', w: 30, h: 24, draw(c, r, W, H, cell, v) {
    const pit = v === 'pit', cx = W / 2, cy = H / 2, ell = (rx, ry) => { c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); };
    if (pit) { c.fillStyle = texture(c, cell, '#4a4038', ['#5a4e44', '#352d27', '#6a5c4e'], .12, 'pitrock'); c.fillRect(0, 0, W, H); } else cobble(c, 0, 0, W, H, '#978f80', r);
    shadowed(c, sb(.8), sb(.2), sb(.3), 'rgba(0,0,0,.6)', () => { ell(14.7, 11.7); c.fillStyle = '#6f685c'; c.fill(); });
    const st = pit ? ['#8a6a45', '#7a5c3a'] : ['#c0b7a3', '#a89f8c'];
    for (let i = 0; i < 5; i++) { ell(14.4 - i * .82, 11.4 - i * .82); c.fillStyle = st[i % 2]; c.fill(); c.strokeStyle = 'rgba(40,32,24,.35)'; c.lineWidth = .05; c.stroke(); }
    const aisles = Array.from({ length: 10 }, (_, i) => i / 10 * TAU + .31);
    const near = a => aisles.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < .05);
    c.strokeStyle = shade(st[1], -.18); c.lineWidth = .7; aisles.forEach(a => { c.beginPath(); c.moveTo(cx + Math.cos(a) * 10.4, cy + Math.sin(a) * 7.4); c.lineTo(cx + Math.cos(a) * 14.3, cy + Math.sin(a) * 11.3); c.stroke(); });
    const crowd = ['#b5483a', '#3b6a94', '#d0a340', '#4e8450', '#e7dcc2', '#7a4f8a', '#8a5a34', '#c97a4a'];
    for (let i = 0; i < 5; i++) { const rx = 13.98 - i * .82, ry = 10.98 - i * .82, n = Math.round(rx * 13); for (let k = 0; k < n; k++) { const a = k / n * TAU; if (near(a) || r() < .38) continue; const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x + .05, y + .07, .19, 0, TAU); c.fill(); c.fillStyle = pick(r, crowd); c.beginPath(); c.arc(x, y, .18, 0, TAU); c.fill(); c.fillStyle = pick(r, ['#e2b48c', '#c48f64', '#8a5c3c', '#f0cba8']); c.beginPath(); c.arc(x, y - .02, .09, 0, TAU); c.fill(); } }
    // saha
    shadowed(c, sb(.3), 0, 0, 'rgba(0,0,0,.6)', () => { ell(10.6, 7.6); c.fillStyle = '#5b5145'; c.fill(); }); ell(10.45, 7.45); c.strokeStyle = '#8b7f6c'; c.lineWidth = .16; c.stroke();
    ell(10, 7); c.fillStyle = pit ? texture(c, cell, '#a08560', ['#b39a74', '#866d4c', '#77603f'], .14, 'pitdirt') : texture(c, cell, '#d9bd86', ['#e8d09c', '#c4a56e', '#b7965e'], .12, 'arenasand'); c.fill();
    c.save(); ell(10, 7); c.clip(); c.strokeStyle = 'rgba(70,45,20,.3)'; c.lineWidth = .9; ell(10.1, 7.1); c.stroke(); c.strokeStyle = 'rgba(150,115,65,.35)'; c.lineWidth = .05; for (let k = 1; k < 9; k++) { ell(k * 1.1, k * .76); c.stroke(); }
    for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(126,44,28,.28)'; blobPath(c, cx + between(r, -7, 7), cy + between(r, -4.5, 4.5), between(r, .3, .9), between(r, .2, .6), r, 9); c.fill(); } c.restore();
    // kapılar (3 kare geniş)
    [-1, 1].forEach(s => { const x = s < 0 ? 0 : W - 5, y = Math.round(cy) - 1.5; c.fillStyle = '#4d453b'; c.fillRect(x, y - .4, 5, 3.8); clipRect(c, x, y, 5, 3, () => flagstones(c, x, Math.floor(y), 5, 4, '#a0967f', r, 1)); const gx = s < 0 ? 5 : W - 5; c.fillStyle = '#2c2824'; c.fillRect(gx - .14, y, .28, 3); for (let k = 0; k < 7; k++) { c.fillStyle = '#8b8f92'; c.beginPath(); c.arc(gx, y + .25 + k * .42, .1, 0, TAU); c.fill(); } torch(c, gx + s * .1, y - .5, 1.5); torch(c, gx + s * .1, y + 3.5, 1.5); });
    if (pit) { // kazıklar, meşaleler, canavar kafesleri
      for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; if (Math.abs(Math.sin(a)) < .3) continue; c.save(); c.translate(cx + Math.cos(a) * 9.9, cy + Math.sin(a) * 6.9); c.rotate(Math.atan2(Math.sin(a) * 1.3, Math.cos(a))); c.fillStyle = '#4e351c'; c.beginPath(); c.moveTo(.2, -.13); c.lineTo(-.55, 0); c.lineTo(.2, .13); c.fill(); c.fillStyle = '#d8c7a0'; c.beginPath(); c.moveTo(-.3, -.045); c.lineTo(-.55, 0); c.lineTo(-.3, .045); c.fill(); c.restore(); }
      for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; torch(c, cx + Math.cos(a) * 10.5, cy + Math.sin(a) * 7.5, 2.2); }
      [[cx - 2, 1], [cx - 2, H - 4]].forEach(([x, y]) => { shadowed(c, sb(.25), sb(.12), sb(.18), null, () => { c.fillStyle = '#2f2a26'; c.fillRect(x, y, 4, 3); }); straw(c, x + .2, y + .2, 3.6, 2.6, r); bones(c, x + between(r, 1, 3), y + 1.5, r); c.fillStyle = '#7f868b'; for (let k = 0; k <= 8; k++) c.fillRect(x + k * .5 - .04, y, .08, 3); [y, y + 2.9].forEach(q => c.fillRect(x - .04, q, 4.08, .1)); });
    } else { // loca
    shadowed(c, sb(.25), sb(.12), sb(.18), null, () => { c.fillStyle = '#6a4a2c'; c.fillRect(cx - 3, 1, 6, 3); }); planks(c, cx - 2.9, 1.1, 5.8, 2.8, '#a07a4a', r, true); rug(c, cx - 2, 1.6, 4, 2.2, '#7a2f4a'); shadowed(c, sb(.1), sb(.05), sb(.08), null, () => { c.fillStyle = '#d3a93f'; c.fillRect(cx - .45, 1.7, .9, .8); }); [cx - 3, cx + 2.6].forEach(x => { c.fillStyle = '#9c2f2a'; c.fillRect(x, 3.7, .4, 1); }); }
    // engeller
    const kind = pick(r, ['pillars', 'barricade', 'rocks']), spots = [[-5, -3], [4, -3], [-5, 2], [4, 2]];
    spots.forEach(([dx, dy]) => { const x = cx + dx + .5, y = cy + dy + .5; if (kind === 'pillars') pillar(c, x, y, .45, '#b9ae98'); else if (kind === 'rocks') rock(c, x, y, .62, r, '#9a8c74'); else { c.strokeStyle = '#5a3c20'; c.lineWidth = .16; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - .9, y); c.lineTo(x + .9, y); c.stroke(); for (let k = -2; k <= 2; k++) { c.strokeStyle = '#8a6236'; c.lineWidth = .1; c.beginPath(); c.moveTo(x + k * .38 - .16, y + .42); c.lineTo(x + k * .38 + .16, y - .42); c.stroke(); } } });
    if (!pit) { rack(c, cx - 2.5, H - 5.6, 1.6, r); rack(c, cx + 1, H - 5.6, 1.6, r); }
  } };

  T.library = { n: 'Kütüphane', w: 26, h: 22, draw(c, r, W, H, cell, v) {
    if (v === 'tower') {
      outdoor(c, W, H, cell, '#56733a', GRASS, 'grass'); const cx = W / 2, cy = H / 2, R0 = 9;
      scatterTrees(c, r, W, H, 18, (x, y) => Math.hypot(x - cx, y - cy) < 11.4, 'tree');
      for (let k = 0; k < 8; k++) { const a = r() * TAU; rock(c, cx + Math.cos(a) * between(r, 10.8, 11.5), cy + Math.sin(a) * between(r, 10.4, 10.9), between(r, .3, .5), r); }
      shadowed(c, sb(.7), sb(.35), sb(.45), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#5a5349'; c.beginPath(); c.arc(cx, cy, R0 + 1, 0, TAU); c.fill(); });
      c.fillStyle = '#8b8375'; c.beginPath(); c.arc(cx, cy, R0 + .8, 0, TAU); c.fill(); c.strokeStyle = '#5a5349'; c.lineWidth = .05; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; c.beginPath(); c.moveTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); c.lineTo(cx + Math.cos(a) * (R0 + .8), cy + Math.sin(a) * (R0 + .8)); c.stroke(); }
      c.save(); c.beginPath(); c.arc(cx, cy, R0, 0, TAU); c.clip(); planks(c, cx - R0, cy - R0, R0 * 2, R0 * 2, '#a37c4e', r); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .8; c.beginPath(); c.arc(cx, cy, R0, 0, TAU); c.stroke(); c.restore();
      const turn = r() * .5; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + turn; if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < .33 || i % 5 === 4) continue; c.save(); c.translate(cx + Math.cos(a) * (R0 - .5), cy + Math.sin(a) * (R0 - .5)); c.rotate(a + Math.PI / 2); shelf(c, -1.35, -.4, 2.7, .8, r); c.restore(); }
      c.fillStyle = '#4b5a86'; c.globalAlpha = .9; c.beginPath(); c.arc(cx, cy, 3.7, 0, TAU); c.fill(); c.globalAlpha = 1; c.strokeStyle = '#d9b75e'; c.lineWidth = .1; c.beginPath(); c.arc(cx, cy, 3.55, 0, TAU); c.stroke();
      sigil(c, cx, cy, 3.1, '#a9e4ff', pick(r, [5, 6, 7])); for (let i = 0; i < 6; i++) candle(c, cx + Math.cos(i / 6 * TAU + .5) * 3.1, cy + Math.sin(i / 6 * TAU + .5) * 3.1);
      door(c, cx - 1, cy + R0 + .4, 'h', 2); path(c, [[cx, cy + R0 + 1], [cx, H + 1]], 1.6, '#a08560');
      table(c, cx - 5.5, cy + 2.5, 2, 1); chair(c, cx - 5.5, cy + 3.5); for (let i = 0; i < 5; i++) { c.fillStyle = pick(r, ['#6fd1a0', '#d46a8a', '#7aa6e0', '#e3c04e']); c.beginPath(); c.arc(cx - 6.2 + i * .35, cy + 2.4 + (i % 2) * .2, .11, 0, TAU); c.fill(); }
      spiral(c, cx + 5.5, cy - 2.5, 1.2); table(c, cx + 5.5, cy + 2.5, 1.6, 1.6, true); c.fillStyle = '#3f7f9a'; c.beginPath(); c.arc(cx + 5.5, cy + 2.5, .42, 0, TAU); c.fill(); c.strokeStyle = '#d9b75e'; c.lineWidth = .07; c.beginPath(); c.arc(cx + 5.5, cy + 2.5, .52, 0, TAU); c.stroke();
      crystal(c, cx - 5.5, cy - 2.5, .5, r, '#9a7ae0'); chest(c, cx - .5, cy - 6.5, 0);
      return;
    }
    c.fillStyle = texture(c, cell, '#39322b', ['#4a4138', '#2a241f'], .12, 'libwall'); c.fillRect(0, 0, W, H);
    plan(c, [{ x: 2, y: 2, w: 22, h: 18, f: 'wood' }], [[12, 20, 'h', 2]], r);
    for (let x = 3; x < 23; x += 3) if (x !== 12) shelf(c, x, 2.2, 2.8, .8, r);
    c.fillStyle = '#6a6156'; c.fillRect(12, 2.1, 2, .9); c.fillStyle = '#ff9a3a'; c.fillRect(12.45, 2.4, 1.1, .5); glow(c, 13, 3, 2.6, '255,170,80', .5);
    rug(c, 11, 5, 4, 7, pick(r, ['#7a2f2a', '#2f4f6e', '#3f5f43'])); table(c, 13, 7, 2, 1); table(c, 13, 10, 2, 1); [6, 8, 9, 11].forEach(y => { chair(c, 12.5, y); chair(c, 13.5, y); }); candle(c, 13, 7); candle(c, 13.2, 10);
    [[4, 5], [7, 5], [16, 5], [19, 5]].forEach(([x, y]) => [0, 1].forEach(k => { const w = 2; if (r() < .12) { const ty = y + 1.5 + k * 4; table(c, x + 1, ty, 1.6, 1.6, true); [[-1.1, 0], [1.1, 0], [0, -1.1], [0, 1.1]].forEach(([p, q]) => chair(c, x + 1 + p, ty + q)); candle(c, x + 1, ty); return; } shelf(c, x, y + k * 4, w, 1, r); shelf(c, x, y + 2 + k * 4, w, 1, r); }));
    [[4.5, 15.5], [8.5, 15.5], [17.5, 15.5]].forEach(([x, y]) => { table(c, x + .5, y + .5, 2.2, 1.2); [-.6, .6].forEach(k => { chair(c, x + .5 + k, y - .5); chair(c, x + .5 + k, y + 1.5); }); candle(c, x + .7, y + .4); c.fillStyle = '#efe6cd'; c.fillRect(x - .3, y + .3, .5, .35); });
    spiral(c, 22, 18, 1.3); statue(c, 10.5, 18.5); statue(c, 15.5, 18.5); for (let k = 0; k < 7; k++) { c.fillStyle = pick(r, BOOKS); c.save(); c.translate(between(r, 3, 23), between(r, 13, 14.6)); c.rotate(r() * 3); c.fillRect(-.12, -.09, .24, .18); c.restore(); }
  } };

  T.prison = { n: 'Hapishane', w: 28, h: 18, draw(c, r, W, H, cell) {
    mirror(c, r, W);
    const g = grid0(W, H); carve(g, 1, 7, 26, 4); const cells = []; [1, 6, 11, 16].forEach(x => { cells.push({ x, y: 2, w: 4, h: 5, top: 1 }, { x, y: 11, w: 4, h: 5 }); }); const guard = { x: 21, y: 2, w: 6, h: 5 }, store = { x: 21, y: 11, w: 6, h: 5 }; cells.concat(guard, store).forEach(o => carve(g, o.x, o.y, o.w, o.h));
    drawRooms(c, g.map(q => q.map(Boolean)), W, H, cell, () => { flagstones(c, 0, 0, W, H, '#8d8779', r, 1); c.fillStyle = texture(c, cell, 'rgba(0,0,0,0)', ['#4a453b', '#aaa290'], .05, 'pdirt'); c.fillRect(0, 0, W, H); }, '#3b3732');
    const bars = (x0, x1, y, gap) => { c.fillStyle = '#26262a'; c.fillRect(x0, y - .07, x1 - x0, .14); for (let x = x0 + .12; x < x1; x += .25) { c.fillStyle = '#9ba1a6'; c.beginPath(); c.arc(x, y, .075, 0, TAU); c.fill(); } if (gap != null) { c.fillStyle = '#5a5e63'; c.fillRect(gap, y - .12, 1, .24); c.fillStyle = '#d3a93f'; c.fillRect(gap + .8, y - .09, .12, .18); } };
    const open = Math.floor(r() * cells.length);
    cells.forEach((o, i) => { const y = o.top ? 7 : 11, wy = o.top ? o.y : o.y + o.h - 1; bed(c, o.x + .1, o.top ? o.y + .15 : o.y + 2.85, .9, 1.9, pick(r, ['#7a7466', '#6a5f52', '#5f6a6e'])); straw(c, o.x + 2, wy, 1.8, 1, r); c.fillStyle = '#5a4630'; c.beginPath(); c.arc(o.x + 3.5, wy + .5, .2, 0, TAU); c.fill(); if (r() < .4) bones(c, o.x + 2.4, o.y + 2.5, r);
      if (i === open) { bars(o.x, o.x + 2, y); bars(o.x + 3, o.x + 4, y); c.save(); c.translate(o.x + 2, y); c.rotate(o.top ? 1.1 : -1.1); bars(0, 1, 0); c.restore(); } else bars(o.x, o.x + 4, y, o.x + 2);
      c.strokeStyle = '#6b7075'; c.lineWidth = .05; [1.6, 2.4].forEach(k => { c.beginPath(); c.arc(o.x + k, o.top ? o.y + .15 : o.y + o.h - .15, .16, 0, TAU); c.stroke(); }); });
    [[guard, 7], [store, 11]].forEach(([o, y]) => { c.fillStyle = '#5c544a'; c.fillRect(o.x, y - .16, o.w, .32); door(c, 23, y, 'h', 2); });
    table(c, 24, 4.5, 2, 1.2); [[23.5, 3.5], [24.5, 3.5], [23.5, 5.5], [24.5, 5.5]].forEach(p => chair(c, p[0], p[1])); rack(c, 21.6, 2.3, 1.8, r); chest(c, 26.4, 2.6, 0); torch(c, 26.5, 5.5, 1.8);
    crate(c, 21.7, 15.4, .7, .1); crate(c, 22.6, 15.3, .6, .4); barrel(c, 26.4, 15.4, .32); barrel(c, 26.4, 14.6, .32); table(c, 24.5, 13.5, 1.8, 1); c.fillStyle = '#7e2c1c'; c.globalAlpha = .4; blobPath(c, 24.3, 13.6, .5, .3, r, 8); c.fill(); c.globalAlpha = 1;
    stairs(c, 1, 8, 2, 2, true, '#a39a88'); for (let x = 5.5; x < 21; x += 5) { torch(c, x, 7.3, 2); torch(c, x, 10.7, 2); } c.fillStyle = 'rgba(40,60,60,.35)'; blobPath(c, between(r, 8, 18), 9, 1, .5, r, 9); c.fill();
  } };

  T.mine = { n: 'Maden', w: 30, h: 20, draw(c, r, W, H, cell) {
    c.fillStyle = texture(c, cell, '#4a3f35', ['#5c4e41', '#362d25', '#6d5c4b', '#2c241e'], .14, 'minerock'); c.fillRect(0, 0, W, H);
    for (let k = 0; k < 34; k++) { c.fillStyle = shade('#4a3f35', between(r, -.18, .12)); blobPath(c, between(r, 0, W), between(r, 0, H), between(r, .8, 2), between(r, .6, 1.4), r, 7); c.fill(); }
    const yA = between(r, 7, 12), main = wander(r, -1, yA, W + 1, between(r, 7, 12), 5, 1.8), P = along(main, .25), at = t => P[Math.floor(t * (P.length - 1))];
    const up = at(between(r, .2, .32)), dn = at(between(r, .45, .58)), up2 = at(between(r, .72, .82));
    const ch = [[up[0] + between(r, -2, 1), 3.6, 3.4, 2.6], [dn[0] + between(r, -2, 2), H - 3.6, 4.2, 2.6], [up2[0] + between(r, -1, 2), 3.6, 3.6, 2.6]].map(q => { q[0] = Math.max(4.2, Math.min(W - 4.2, q[0])); return q; });
    const br = [[up, ch[0]], [dn, ch[1]], [up2, ch[2]]].map(([a, b]) => along([[a[0], a[1]], [(a[0] + b[0]) / 2 + between(r, -.6, .6), (a[1] + b[1]) / 2], [b[0], b[1]]], .3));
    const seeds = ch.map(() => Math.floor(r() * 1e6)), edge = Array.from({ length: 60 }, () => [Math.floor(r() * P.length), pick(r, [-1, 1]) * between(r, 1.5, 1.9), between(r, .4, .8)]);
    const floor = (grow, fill) => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = fill; c.lineWidth = 3.8 + grow; trace(c, P); c.stroke(); c.lineWidth = 2.8 + grow; br.forEach(b => { trace(c, b); c.stroke(); }); ch.forEach((q, i) => { blobPath(c, q[0], q[1], q[2] + grow / 2, q[3] + grow / 2, rng(seeds[i]), 11); c.fill(); }); edge.forEach(([i, d, s]) => { const p = P[i]; c.beginPath(); c.arc(p[0] - Math.sin(p[2]) * d, p[1] + Math.cos(p[2]) * d, s + grow / 2, 0, TAU); c.fill(); }); };
    shadowed(c, sb(.5), 0, 0, 'rgba(0,0,0,.8)', () => floor(.5, '#241d17')); floor(0, texture(c, cell, '#8d7a62', ['#a08c72', '#74634e', '#b39d80'], .12, 'minefloor'));
    // raylar
    const rail = (pts) => { c.fillStyle = '#5e4226'; for (let i = 0; i < pts.length; i += 2) { const p = pts[i]; c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); c.fillRect(-.08, -.52, .17, 1.04); c.restore(); } [-.34, .34].forEach(o => { c.strokeStyle = '#4a4d50'; c.lineWidth = .11; trace(c, pts.map(p => [p[0] - Math.sin(p[2]) * o, p[1] + Math.cos(p[2]) * o])); c.stroke(); c.strokeStyle = '#a9aeb2'; c.lineWidth = .045; c.stroke(); }); };
    rail(P); rail(br[1].filter((p, i) => i < br[1].length - 2));
    // destekler
    const beam = (p, hw) => { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); shadowed(c, sb(.18), sb(.12), sb(.16), null, () => { c.fillStyle = '#7a5630'; c.fillRect(-.14, -hw, .28, hw * 2); c.fillStyle = '#5a3e22'; c.fillRect(-.24, -hw - .15, .48, .42); c.fillRect(-.24, hw - .27, .48, .42); }); c.restore(); };
    for (let t = .07; t < 1; t += .145) beam(at(t), 2); br.forEach(b => beam(b[Math.floor(b.length * .5)], 1.5));
    // vagonlar
    const wagon = (p, full) => { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); shadowed(c, sb(.16), sb(.1), sb(.14), null, () => { c.fillStyle = '#4c5257'; c.fillRect(-.72, -.46, 1.44, .92); }); c.fillStyle = '#2f3337'; c.fillRect(-.6, -.35, 1.2, .7); c.restore(); if (full) for (let i = 0; i < 9; i++) { c.fillStyle = pick(r, ['#d9b04a', '#8a7a68', '#b5894a', '#6f6256']); c.beginPath(); c.arc(p[0] + between(r, -.38, .38), p[1] + between(r, -.26, .26), .13, 0, TAU); c.fill(); } };
    wagon(at(between(r, .35, .42)), true); wagon(at(between(r, .62, .68)), r() < .5);
    // cevher
    for (let k = 0; k < 16; k++) { const p = pick(r, P), s = pick(r, [-1, 1]), d = between(r, 2.6, 3.4), x = p[0] - Math.sin(p[2]) * d * s, y = p[1] + Math.cos(p[2]) * d * s, col = pick(r, ['#e0b84c', '#e0b84c', '#6fc3d8', '#c98a5a']); if (ch.some(q => Math.hypot(q[0] - x, q[1] - y) < 4)) continue; for (let i = 0; i < 5; i++) { c.fillStyle = shade(col, between(r, -.2, .3)); blobPath(c, x + between(r, -.4, .4), y + between(r, -.3, .3), .15, .12, r, 5); c.fill(); } }
    ch.forEach((q, i) => { torch(c, q[0] + (i % 2 ? 1.6 : -1.6), q[1] - 1, 2.4); for (let k = 0; k < 3; k++) { const x = q[0] + between(r, -2, 2), y = q[1] + between(r, -1, 1.2); k === 0 ? crate(c, x, y, .6, r()) : k === 1 ? barrel(c, x, y, .3) : rock(c, x, y, .35, r, '#8f7d68'); } }); crystal(c, ch[1][0] - 2.6, ch[1][1] + .6, .5, r, '#6fc3d8');
    for (let t = .14; t < 1; t += .29) { const p = at(t); torch(c, p[0] - Math.sin(p[2]) * -1.8, p[1] + Math.cos(p[2]) * -1.8, 2); }
  } };

  T.harbor = { n: 'Liman', w: 30, h: 22, draw(c, r, W, H, cell, v) {
    mirror(c, r, W); const Q = 9, lights = [];
    c.fillStyle = texture(c, cell, '#2c637c', ['#377590', '#235066', '#4a8ba5'], .07, 'sea2'); c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(220,240,250,.22)'; c.lineWidth = .06; for (let k = 0; k < 50; k++) { c.beginPath(); c.arc(between(r, 0, W), between(r, Q + 1, H), between(r, .3, .8), Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    shadowed(c, sb(.6), 0, sb(.4), 'rgba(0,10,20,.7)', () => { c.fillStyle = '#6e675b'; c.fillRect(-1, -1, W + 2, Q + 1.5); }); cobble(c, 0, 0, W, Q, '#a39a88', r); for (let x = 0; x < W; x++) { c.fillStyle = shade('#8f8778', between(r, -.1, .1)); c.fillRect(x + .02, Q, .96, .46); }
    // depolar
    let x = Math.floor(between(r, 0, 2)); while (x < W - 5) { const w = Math.round(between(r, 5, 8)); if (x + w > W) break; roofHouse(c, x, -1, w, 5, pick(r, ['#8a4a32', '#6a6a72', '#7a5a3a', '#96603a']), r); c.fillStyle = '#4a321c'; c.fillRect(x + Math.floor(w / 2), 3.85, 2, .3); lights.push([x + Math.floor(w / 2) - .5, 4.4, 3]); x += w + 2; }
    // iskeleler
    const piers = [[5, 9], [15, 11], [25, 8]].map(([a, l]) => [a - 1, l + Math.floor(r() * 2)]);
    piers.forEach(([px, L]) => { shadowed(c, sb(.4), sb(.25), sb(.35), 'rgba(0,10,20,.6)', () => { c.fillStyle = '#5a3e24'; c.fillRect(px, Q - .1, 3, L); }); clipRect(c, px, Q - .1, 3, L, () => planks(c, px, Q - .1, 3, L, '#a5804f', r)); c.fillStyle = '#4a3020'; for (let y = Q + 1; y < Q + L; y += 2) { [px, px + 3].forEach(q => { c.beginPath(); c.arc(q, y, .17, 0, TAU); c.fill(); }); } lights.push([px + 2.7, Q + L - 1, 3.4], [px + .3, Q + 1, 2.6]); });
    deck(c, 10.5, 16, 11, 2.3, Math.PI / 2, r, { masts: [-.15, .18] }); c.fillStyle = '#8a6440'; c.fillRect(7, 14, 1.4, .8);
    boat(c, 19.6, 12.6, 3, 1.3, 1.5); boat(c, 21.5, 16.5, 3.2, 1.3, between(r, -.4, .4)); boat(c, 28.8, 13.5, 2.8, 1.2, 1.6); boat(c, 2.2, 13, 3, 1.3, 1.6);
    // yükler
    const kx = between(r, 11, 13); for (let k = 0; k < 18; k++) { const a = Math.floor(between(r, 1, W - 1)) + .5, b = pick(r, [5.5, 6.5, 8.4]); if (piers.some(p => a > p[0] - .5 && a < p[0] + 3.5) && b > 7 || b < 8 && (Math.abs(a - kx) < 2.4 || a > 19 && a < 23.5)) continue; r() < .5 ? crate(c, a, b, .7, between(r, -.2, .2)) : barrel(c, a, b, .32); }
    piers.forEach(([px, L]) => { if (r() < .8) crate(c, px + .6, Q + Math.floor(L / 2) + .5, .7, .1); barrel(c, px + 2.5, Q + Math.floor(L / 2) + 1.5, .3); });
    c.strokeStyle = 'rgba(220,205,165,.75)'; c.lineWidth = .04; const nx = 20, ny = 6; for (let i = 0; i <= 6; i++) { c.beginPath(); c.moveTo(nx + i * .4, ny); c.lineTo(nx + i * .4 + .3, ny + 1.6); c.moveTo(nx, ny + i * .27); c.lineTo(nx + 2.6, ny + i * .27); c.stroke(); }
    cart(c, kx, 5.9, .1, r); lights.slice().forEach(l => lamp(c, l[0], l[1]));
    if (v === 'night') night(c, W, H, lights);
  } };

  T.bridge = { n: 'Uçurum köprüsü', w: 30, h: 20, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow', lava = v === 'lava', stone = v === 'stone' || lava;
    const deep = lava ? '#6a2415' : '#4b5866'; c.fillStyle = texture(c, cell, deep, lava ? ['#a83a16', '#8a2e14', '#4a1a12'] : ['#566473', '#3f4a57', '#64727f'], .09, 'abyss' + (v || '')); c.fillRect(0, 0, W, H);
    // dipteki akarsu ya da lav
    const bot = along(wander(r, W / 2 + between(r, -1.5, 1.5), -1, W / 2 + between(r, -1.5, 1.5), H + 1, 5, 1), .3); c.lineCap = c.lineJoin = 'round'; if (lava) { c.save(); c.shadowColor = '#ff7a2a'; c.shadowBlur = sb(1); c.strokeStyle = '#ff7a2a'; c.lineWidth = 2.4; trace(c, bot); c.stroke(); c.restore(); c.strokeStyle = '#ffc75a'; c.lineWidth = 1; trace(c, bot); c.stroke(); } else { c.strokeStyle = '#6f9db3'; c.lineWidth = 1.2; trace(c, bot); c.stroke(); c.strokeStyle = 'rgba(225,240,247,.6)'; c.lineWidth = .3; c.stroke(); }
    const jag = (x, s) => { const p = []; for (let y = -1; y <= H + 1; y += 1) p.push([x + between(r, -.7, .7) + Math.sin(y * .45 + s) * 1.1, y]); return p; };
    const Lx = jag(8.6, r() * 6), Rx = jag(21.4, r() * 6), side = (pts, d, o) => { c.beginPath(); c.moveTo(d < 0 ? -2 : W + 2, -2); pts.forEach(([x, y]) => c.lineTo(x - d * o, y)); c.lineTo(d < 0 ? -2 : W + 2, H + 2); c.closePath(); };
    const rockC = lava ? '#5b4740' : snow ? '#8593a0' : '#7d705f', top = lava ? ['#7a6258', ['#8d7368', '#62493f', '#a08478'], 'ashtop'] : snow ? ['#e4eaee', ['#ffffff', '#c9d4dc', '#b4c2cc'], 'snowtop'] : v === 'stone' ? ['#9a8f7a', ['#aca18a', '#837862', '#bdb29b'], 'rocktop'] : ['#5f7d3a', GRASS, 'grass'];
    [4, 3, 2, 1].forEach(k => [[Lx, -1], [Rx, 1]].forEach(([p, d]) => { side(p, d, k * .42); c.fillStyle = shade(rockC, -.15 * k + .02); c.fill(); }));
    [[Lx, -1], [Rx, 1]].forEach(([p, d]) => { shadowed(c, sb(.3), 0, 0, 'rgba(0,0,0,.5)', () => { side(p, d, 0); c.fillStyle = top[0]; c.fill(); }); side(p, d, 0); c.fillStyle = texture(c, cell, top[0], top[1], .11, top[2]); c.fill(); c.strokeStyle = shade(top[0], -.3); c.lineWidth = .12; side(p, d, 0); c.stroke(); });
    if (!lava) for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(235,242,247,.12)'; blobPath(c, W / 2 + between(r, -3, 3), between(r, 0, H), between(r, 1.5, 3), between(r, .7, 1.4), r, 9); c.fill(); }
    const by = Math.floor(between(r, 6, 11)), wide = stone ? 4 : 2, x0 = 7, x1 = 23, col = snow ? '#cfd8de' : lava ? '#8f7a6e' : '#a08560';
    const midY = by + wide / 2; path(c, wander(r, -1, midY + between(r, -3, 3), x0 + 1, midY, 3, .6), 1.8, col); path(c, wander(r, x1 - 1, midY, W + 1, midY + between(r, -3, 3), 3, .6), 1.8, col);
    if (stone) { shadowed(c, sb(.6), sb(.4), sb(.6), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#5f574b'; c.fillRect(x0, by - .3, x1 - x0, wide + .6); }); clipRect(c, x0, by, x1 - x0, wide, () => flagstones(c, x0, by, x1 - x0, wide, '#a79d8a', r, 1)); [by - .3, by + wide].forEach(y => { for (let x = x0; x < x1; x += 1) { c.fillStyle = shade('#8a8171', between(r, -.1, .1)); c.fillRect(x + .02, y, .96, .3); } }); for (let x = x0 + 1; x < x1; x += 5) { [by - .15, by + wide + .15].forEach(y => { pillar(c, x + .5, y, .36, '#b0a692'); if (x > x0 + 2) torch(c, x + .5, y, 1.7); }); } if (r() < .6) { const hx = Math.floor(between(r, 11, 18)); c.fillStyle = deep; blobPath(c, hx + .5, by + (r() < .5 ? .5 : wide - .5), .8, .55, r, 8); c.fill(); } }
    else { shadowed(c, sb(.6), sb(.4), sb(.7), 'rgba(0,0,0,.55)', () => { c.fillStyle = '#4e341c'; c.fillRect(x0, by, x1 - x0, wide); }); for (let x = x0; x < x1 - .05; x += .4) { if (x > 9 && x < 21 && r() < .06) { c.fillStyle = deep; c.fillRect(x, by, .4, wide); continue; } c.fillStyle = shade('#a27a48', between(r, -.16, .1)); c.fillRect(x + .025, by + between(r, .02, .1), .35, wide - .14); } c.strokeStyle = '#d8c391'; c.lineWidth = .09; [by - .02, by + wide + .02].forEach(y => { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }); c.fillStyle = '#4a3020'; [x0, x1 - .3].forEach(x => [by - .3, by + wide].forEach(y => c.fillRect(x, y, .35, .35))); if (snow) for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(248,252,255,.7)'; blobPath(c, between(r, x0, x1), by + between(r, .1, wide - .1), .35, .16, r, 7); c.fill(); } }
    // ikinci geçit: devrilmiş ağaç
    const ly = by > 8 ? Math.floor(between(r, 1, 3)) + .5 : H - Math.floor(between(r, 2, 4)) + .5; if (!lava) { c.save(); c.translate(W / 2, ly); c.rotate(between(r, -.05, .05)); shadowed(c, sb(.4), sb(.3), sb(.5), 'rgba(0,0,0,.5)', () => { c.fillStyle = '#5f4527'; c.fillRect(-8, -.42, 16, .84); }); c.strokeStyle = 'rgba(40,25,10,.4)'; c.lineWidth = .05; [-.2, .05, .25].forEach(y => { c.beginPath(); c.moveTo(-8, y); c.lineTo(8, y); c.stroke(); }); c.fillStyle = 'rgba(255,225,170,.18)'; c.fillRect(-8, -.36, 16, .2); c.fillStyle = '#c9a06a'; c.beginPath(); c.ellipse(8, 0, .16, .42, 0, 0, TAU); c.fill(); c.restore(); }
    const land = (x, y, p) => { const q = Math.max(0, Math.min(H + 2, Math.round(y) + 1)); return x < Lx[q][0] - p || x > Rx[q][0] + p; }, ok = (x, y) => land(x, y, 1.2) && Math.abs(y - midY) > 2.4 && Math.abs(y - ly) > 1.2;
    if (!lava && v !== 'stone') scatterTrees(c, r, W, H, 26, (x, y) => !ok(x, y), snow ? 'snow' : 'tree'); for (let k = 0; k < 26; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (land(x, y, .7) && Math.abs(y - midY) > 1.8) rock(c, x, y, between(r, .22, .55), r, lava ? '#7d665c' : snow ? '#a7b2ba' : '#948a78'); }
    if (stone) [[3, 1], [26, -1]].forEach(([x, s]) => { const y = midY + s * 5; if (y > 2 && y < H - 2) { campfire(c, x, y); tent(c, x + s * 2.4, y, 2, 1.6, '#8a6a4a'); } });
  } };

  T.throne = { n: 'Taht salonu', w: 24, h: 26, draw(c, r, W, H, cell, v) {
    const dk = v === 'dark'; c.fillStyle = texture(c, cell, dk ? '#2c2833' : '#4a4238', dk ? ['#3b3645', '#221f29'] : ['#5a5145', '#3a332b'], .12, 'thronewall' + (v || '')); c.fillRect(0, 0, W, H);
    const x0 = 2, y0 = 2, w = 20, h = 22, cx = 12, col = dk ? pick(r, ['#5a3a78', '#7a2434']) : pick(r, ['#9c2f2a', '#2f4f86', '#2f6a4a']), fire = dk ? '140,230,150' : null;
    shadowed(c, sb(.5), 0, 0, 'rgba(0,0,0,.8)', () => { c.fillStyle = '#777'; c.fillRect(x0, y0, w, h); }); dk ? checker(c, x0, y0, w, h, '#77728a', '#625d74') : checker(c, x0, y0, w, h, '#ddd6c5', '#bcb4a1');
    // pencere ışığı
    if (!dk) for (let y = 7; y < 22; y += 4) { c.fillStyle = 'rgba(255,240,190,.2)'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 5.5, y + 1.6); c.lineTo(x0 + 5.5, y + 3.1); c.lineTo(x0, y + 1.5); c.fill(); }
    c.strokeStyle = dk ? '#4a4557' : '#7a705f'; c.lineWidth = .5; c.strokeRect(x0 - .1, y0 - .1, w + .2, h + .2); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x0, y0, w, .5); c.fillRect(x0, y0, .4, h);
    // platform
    [[6, 6, 12, 0], [7, 5, 10, .12], [8, 4, 8, .24]].forEach(([x, d, ww, l]) => shadowed(c, sb(.2), 0, sb(.12), null, () => { c.fillStyle = shade(dk ? '#6e6880' : '#b5ab96', l); c.fillRect(x, y0, ww, d); }));
    c.fillStyle = col; c.fillRect(cx - 1.5, y0 + 2, 3, h - 2); c.fillStyle = '#d9b75e'; c.fillRect(cx - 1.5, y0 + 2, .14, h - 2); c.fillRect(cx + 1.36, y0 + 2, .14, h - 2); c.fillStyle = 'rgba(255,235,180,.18)'; for (let y = 6; y < 24; y += 2) { c.beginPath(); c.moveTo(cx, y - .5); c.lineTo(cx + .5, y); c.lineTo(cx, y + .5); c.lineTo(cx - .5, y); c.fill(); }
    // taht
    shadowed(c, sb(.25), sb(.1), sb(.18), null, () => { c.fillStyle = dk ? '#2f2b38' : '#c39a35'; c.fillRect(cx - 1, y0 + .6, 2, 1.7); }); c.fillStyle = col; c.fillRect(cx - .62, y0 + 1.05, 1.24, 1.1); c.fillStyle = dk ? '#8b84a3' : '#f0d27a'; c.fillRect(cx - 1, y0 + .6, 2, .32); c.fillRect(cx - 1, y0 + .6, .26, 1.7); c.fillRect(cx + .74, y0 + .6, .26, 1.7); c.fillStyle = dk ? '#7ce08a' : '#c23b3b'; c.beginPath(); c.arc(cx, y0 + .76, .12, 0, TAU); c.fill();
    [9.5, 14.5].forEach(x => statue(c, x, y0 + 1.5, dk ? '#6d677d' : '#b7ae9b')); [7.5, 16.5].forEach(x => brazier(c, x, y0 + 4.5, fire));
    for (let y = 9.5; y < 23; y += 4) { [5.5, 18.5].forEach(x => { shadowed(c, sb(.2), sb(.12), sb(.16), null, () => { c.fillStyle = dk ? '#565066' : '#a39a86'; c.fillRect(x - .7, y - .7, 1.4, 1.4); }); pillar(c, x, y, .56, dk ? '#8a849c' : '#d3cab6'); }); }
    for (let y = 7.5; y < 22; y += 4) [[x0, 1], [x0 + w - .5, -1]].forEach(([x]) => { c.fillStyle = col; c.fillRect(x, y - .6, .5, 1.6); c.fillStyle = '#d9b75e'; c.fillRect(x, y - .6, .5, .12); c.fillRect(x + .18, y, .14, .5); });
    [[7.5, 11.5], [16.5, 11.5], [7.5, 19.5], [16.5, 19.5]].forEach(([x, y]) => brazier(c, x, y, fire)); door(c, cx - 1.5, y0 + h, 'h', 3); door(c, x0, 5, 'v', 1); door(c, x0 + w, 5, 'v', 1);
    if (dk) { c.strokeStyle = 'rgba(20,16,28,.6)'; c.lineWidth = .06; for (let k = 0; k < 7; k++) { let x = between(r, 3, 21), y = between(r, 9, 23); c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 4; i++) { x += between(r, -.8, .8); y += between(r, -.6, .6); c.lineTo(x, y); } c.stroke(); } bones(c, 4.5, 21.5, r); bones(c, 19.5, 14.5, r); } else { [[3.5, 14], [20.5, 14]].forEach(([x, y]) => { table(c, x, y, 1.2, 3); }); }
  } };

  T.street = { n: 'Şehir sokağı', w: 30, h: 22, draw(c, r, W, H, cell, v) {
    const sx = Math.floor(between(r, 11, 15)), lights = []; cobble(c, 0, 0, W, H, '#9b9282', r);
    // kaldırım
    const walk = (x, y, w, h) => { shadowed(c, sb(.08), 0, sb(.05), null, () => { c.fillStyle = '#a79f8f'; c.fillRect(x, y, w, h); }); flagstones(c, x, y, w, h, '#bab2a1', r, 1); };
    const blocks = [{ x: 0, y: 0, w: sx, h: 8 }, { x: sx + 5, y: 0, w: W - sx - 5, h: 8 }, { x: 0, y: 14, w: sx, h: 8 }, { x: sx + 5, y: 14, w: W - sx - 5, h: 8 }];
    blocks.forEach((b, i) => { walk(b.x, b.y, b.w, b.h); const top = i < 2, right = i % 2; let x = right ? b.x + 1 : b.x, end = right ? b.x + b.w : b.x + b.w - 1; const list = [];
      while (end - x >= 3) { let w = Math.round(between(r, 4, 6)); if (end - x - w < 3) w = end - x; list.push([x, w]); x += w; if (r() < .35 && end - x > 5) x += 1; }
      list.forEach(([hx, w]) => { const d = pick(r, [6, 7, 7, 8]), y = top ? 7 - d : 15; roofHouse(c, hx, y, w, d, pick(r, ['#8a4a32', '#7a5a3a', '#6a6a72', '#9a6a3a', '#5f6f7a', '#a0563c']), r); const dx = hx + Math.floor(w / 2), ey = top ? 7 : 15; c.fillStyle = '#4a321c'; c.fillRect(dx - .02, ey - .14, 1.04, .28); c.fillStyle = 'rgba(255,215,120,.95)'; [hx + .6, hx + w - 1].forEach(q => { if (Math.abs(q - dx) > .7) c.fillRect(q, ey - .1, .5, .2); }); if (r() < .6) { const col = pick(r, ['#a33a2a', '#2f5d8a', '#c9a13a', '#3a7a4a']); shadowed(c, sb(.1), sb(.06), sb(.1), null, () => { c.fillStyle = col; c.fillRect(dx - .2, top ? ey + .1 : ey - .65, 1.4, .55); }); } lights.push([dx + .5, ey + (top ? .5 : -.5), 2.6]); }); });
    const mx = sx + 2.5, my = 11; fountain(c, mx, my, 1.5);
    const free = []; for (let x = 1; x < W - 3; x += 4) if (Math.abs(x + 1 - mx) > 4.5) free.push(x); free.forEach(x => { if (r() < (v === 'market' ? 1 : .5)) stall(c, x, 8.2, 2, 1.2, pick(r, ['#a33a2a', '#2f5d8a', '#c9a13a', '#3a7a4a', '#7a4f8a'])); if (r() < (v === 'market' ? .9 : .35)) stall(c, x + .5, 12.6, 2, 1.2, pick(r, ['#a33a2a', '#2f5d8a', '#c9a13a', '#3a7a4a', '#7a4f8a'])); });
    [[sx - .5, 7.5], [sx + 5.5, 7.5], [sx - .5, 14.5], [sx + 5.5, 14.5], [3.5, 7.5], [W - 3.5, 14.5]].forEach(([x, y]) => { lamp(c, x, y); lights.push([x, y, 4]); });
    cart(c, sx + 2.5, between(r, 3, 5), Math.PI / 2, r); cart(c, pick(r, [4, W - 5]), 11, .05, r); for (let k = 0; k < 9; k++) { const x = Math.floor(between(r, 0, W)) + .5, y = pick(r, [7.5, 14.5]); if (x > sx - 1 && x < sx + 6) continue; r() < .5 ? barrel(c, x, y, .28) : crate(c, x, y, .55, between(r, -.3, .3)); }
    c.fillStyle = '#3c3a36'; [[sx + 1.6, 18.2], [6.5, 11.4]].forEach(([x, y]) => { c.fillRect(x, y, .8, .8); c.fillStyle = '#7d7a72'; for (let i = 0; i < 4; i++) c.fillRect(x + .1 + i * .18, y + .08, .07, .64); c.fillStyle = '#3c3a36'; });
    if (v === 'night') night(c, W, H, lights);
  } };

  T.farm = { n: 'Çiftlik', w: 30, h: 22, draw(c, r, W, H, cell, v) {
    mirror(c, r, W); outdoor(c, W, H, cell, '#6b8a41', ['#7b9c4c', '#587633', '#93b05a', '#4a662b'], 'farmgrass');
    const road = wander(r, -1, 11, W + 1, 11, 5, .35); path(c, road, 2, '#a88b60'); path(c, [[7, 11], [7, 7]], 1.4, '#a88b60'); path(c, [[23, 11], [23, 8]], 1.6, '#a88b60');
    const field = (x, y, w, h, kind) => { c.fillStyle = texture(c, cell, '#7a5a3a', ['#8c6a46', '#64482d'], .12, 'soil'); c.fillRect(x, y, w, h); for (let j = 0; j < h * 2; j++) { const yy = y + .25 + j * .5; c.fillStyle = 'rgba(50,32,18,.35)'; c.fillRect(x, yy + .12, w, .1); for (let i = 0; i < w * 3; i++) { const xx = x + .17 + i / 3 + between(r, -.04, .04); if (kind === 'wheat') { c.fillStyle = shade('#d9b34c', between(r, -.15, .2)); c.fillRect(xx - .05, yy - .2, .1, .36); } else { c.fillStyle = shade(kind === 'cabbage' ? '#7fae5a' : '#5e8c3c', between(r, -.15, .2)); c.beginPath(); c.arc(xx, yy, .13, 0, TAU); c.fill(); if (kind === 'pump' && r() < .22) { c.fillStyle = '#dd7f2e'; c.beginPath(); c.arc(xx, yy, .15, 0, TAU); c.fill(); } } } } c.strokeStyle = '#5a4028'; c.lineWidth = .06; c.strokeRect(x, y, w, h); };
    const ks = pick(r, [['wheat', 'cabbage'], ['pump', 'wheat'], ['wheat', 'pump']]); field(1, 14, 10, 7, ks[0]); field(12, 14, 7, 7, ks[1]);
    // çiftlik evi ve ahır
    roofHouse(c, 4, 2, 6, 4, '#7a5a3a', r); roofHouse(c, 9, 4, 3, 3, '#8a6a46', r); c.fillStyle = '#4a321c'; c.fillRect(6.5, 5.86, 1, .28); roofHouse(c, 19, 1, 8, 6, '#9a3e30', r); c.fillStyle = '#e9dfc8'; c.fillRect(22, 6.85, 2, .3); c.fillStyle = '#5a3a22'; c.fillRect(22.1, 6.9, 1.8, .2);
    // otlak
    fence(c, 20, 13, 29, 13); fence(c, 20, 21, 29, 21); fence(c, 20, 13, 20, 16); fence(c, 20, 18, 20, 21); fence(c, 29, 13, 29, 21); const pond = Math.floor(r() * 1e6); water(c, () => blobPath(c, 26.6, 18.8, 1.7, 1.2, rng(pond), 10), W, H, cell, '#3f7a92');
    for (let k = 0; k < 6; k++) { const x = between(r, 21, 26), y = between(r, 14, 17.4), a = r() * TAU, sheep = r() < .7; c.save(); c.translate(x, y); c.rotate(a); shadowed(c, sb(.08), sb(.05), sb(.08), null, () => { c.fillStyle = sheep ? '#f1ece0' : '#8a5a3a'; c.beginPath(); c.ellipse(0, 0, sheep ? .32 : .5, sheep ? .22 : .28, 0, 0, TAU); c.fill(); }); c.fillStyle = sheep ? '#4a4038' : '#f1ece0'; c.beginPath(); c.arc(sheep ? .34 : .52, 0, .12, 0, TAU); c.fill(); c.restore(); }
    hay(c, 17.5, 3, .9, r); hay(c, 16.4, 5, .75, r); hay(c, 28.4, 8.5, .8, r); cart(c, 16, 8.3, .2, r); well(c, 13, 8.5); [[8.3, 6.5], [24.6, 7.5], [19.5, 15.4]].forEach(p => lamp(c, p[0], p[1])); for (let k = 0; k < 4; k++) k % 2 ? barrel(c, 18.4, 7 + k * .5, .28) : crate(c, 27.6, 2 + k, .6, .1);
    c.strokeStyle = '#5a3e22'; c.lineWidth = .12; c.beginPath(); c.moveTo(6, 18); c.lineTo(6, 16.8); c.moveTo(5.4, 17.2); c.lineTo(6.6, 17.2); c.stroke(); c.fillStyle = '#d9b34c'; c.beginPath(); c.arc(6, 16.7, .24, 0, TAU); c.fill();
    for (let i = 0; i < 4; i++) tree(c, 1.6, 1.6 + i * 2.2, .85, r, ['#386b2f', '#467f3a', '#5c9a49', '#7cb563']); scatterTrees(c, r, W, H, 7, (x, y) => !(y < 1 && x > 11 && x < 18) && !(x > 29.2 && y < 11) && !(x > 12 && x < 17 && y < 2.4), 'tree');
    if (v === 'night') night(c, W, H, [[8.3, 6.5, 4.6], [24.6, 7.5, 5], [19.5, 15.4, 4.4]]);
  } };

  T.lava = { n: 'Volkan mağarası', w: 28, h: 20, draw(c, r, W, H, cell) {
    const best = caveRegion(r, W, H, .64), rv = along(wander(r, between(r, 9, 18), -1, between(r, 9, 18), H + 1, 5, 2.4), .3), have = new Set(best.map(q => q.join()));
    const ys = [Math.floor(between(r, 4, 7)), Math.floor(between(r, 11, 15))].map(y => { const p = rv.reduce((a, b) => Math.abs(b[1] - y - 1) < Math.abs(a[1] - y - 1) ? b : a); return [Math.round(p[0]) - 3, y]; });
    ys.forEach(([x, y]) => [-1, 1].forEach(s => { for (let i = 0, a = s < 0 ? x : x + 5; i < 9 && a > 0 && a < W - 1; i++, a += s) { const done = i > 1 && have.has(a + ',' + y) && have.has(a + ',' + (y + 1)); [y, y + 1].forEach(b => { if (!have.has(a + ',' + b)) { have.add(a + ',' + b); best.push([a, b]); } }); if (done) break; } }));
    c.fillStyle = texture(c, cell, '#40302b', ['#54403a', '#2c201d', '#6a4a3e'], .13, 'lavarock'); c.fillRect(0, 0, W, H);
    const floor = () => { c.beginPath(); best.forEach(([x, y]) => { c.rect(x - .02, y - .02, 1.04, 1.04); const rr = .6 + ((x * 7 + y * 13) % 5) * .04; c.moveTo(x + .5 + rr, y + .5); c.arc(x + .5, y + .5, rr, 0, TAU); }); };
    shadowed(c, sb(.6), 0, 0, 'rgba(0,0,0,.85)', () => { floor(); c.fillStyle = '#81706a'; c.fill(); });
    const calm = best.filter(([x, y]) => ys.every(([a, b]) => x < a - 4 || x > a + 9 || y < b - 3 || y > b + 4)), pools = Array.from({ length: 3 }, () => { const p = pick(r, calm.length ? calm : best); return [p[0] + .5, p[1] + .5, between(r, 1, 1.9), between(r, .8, 1.4), Math.floor(r() * 1e6)]; });
    const lavaShape = g => { c.lineCap = c.lineJoin = 'round'; c.lineWidth = 2.6 + g; trace(c, rv); c.stroke(); pools.forEach(p => { blobPath(c, p[0], p[1], p[2] + g / 2, p[3] + g / 2, rng(p[4]), 10); c.fill(); }); };
    c.save(); floor(); c.clip(); c.fillStyle = texture(c, cell, '#81706a', ['#958279', '#6a5a55', '#a8948a'], .12, 'ash'); c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = .4; c.strokeStyle = c.fillStyle = '#ff7a30'; lavaShape(2.4); c.globalAlpha = 1; c.restore(); c.strokeStyle = c.fillStyle = '#3a2620'; lavaShape(.7); c.strokeStyle = c.fillStyle = texture(c, cell, '#e8541c', ['#ff8a2e', '#ffc04a', '#c03a12'], .12, 'lava'); lavaShape(0);
    c.strokeStyle = 'rgba(255,214,110,.85)'; c.lineWidth = .28; [-.5, .45].forEach(o => { trace(c, rv.map((p, i) => [p[0] - Math.sin(p[2]) * (o + Math.sin(i * .35) * .25), p[1] + Math.cos(p[2]) * o])); c.stroke(); }); for (let k = 0; k < 26; k++) { const p = pick(r, rv); c.fillStyle = 'rgba(70,30,20,.8)'; blobPath(c, p[0] + between(r, -.9, .9), p[1], between(r, .15, .35), between(r, .1, .24), r, 6); c.fill(); }
    // çatlaklar
    for (let k = 0; k < 14; k++) { const q = pick(r, best); let x = q[0] + .5, y = q[1] + .5; c.strokeStyle = '#ff8a3a'; c.lineWidth = .07; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 4; i++) { x += between(r, -.6, .6); y += between(r, -.5, .5); c.lineTo(x, y); } c.stroke(); } c.restore();
    // taş geçitler (2 kare geniş)
    ys.forEach(([x, y]) => { shadowed(c, sb(.35), 0, sb(.25), 'rgba(40,5,0,.8)', () => { c.fillStyle = '#4c4038'; c.fillRect(x, y, 6, 2); }); flagstones(c, x, y, 6, 2, '#a3938a', r, 1); });
    const dry = best.filter(([x, y]) => distToPts(rv, x + .5, y + .5) > 2.4 && pools.every(p => Math.hypot(p[0] - x - .5, p[1] - y - .5) > p[2] + 1) && ys.every(([, q]) => y < q - 1 || y > q + 2 || distToPts(rv, x + .5, y + .5) > 4.5)); if (dry.length) { for (let k = 0; k < 16; k++) { const q = pick(r, dry); rock(c, q[0] + .5, q[1] + .5, between(r, .22, .5), r, pick(r, ['#5d4f4a', '#77655d'])); } for (let k = 0; k < 3; k++) { const q = pick(r, dry); crystal(c, q[0] + .5, q[1] + .5, .45, r, '#ff9a4a'); } bones(c, dry[0][0] + .5, dry[0][1] + .5, r); const q = pick(r, dry); bones(c, q[0] + .5, q[1] + .5, r); }
  } };

  T.beach = { n: 'Sahil', w: 30, h: 20, draw(c, r, W, H, cell, v) {
    const isle = v === 'island'; c.fillStyle = texture(c, cell, '#2f7f98', ['#3b93ac', '#27697f', '#54a9bf'], .07, 'lagoon'); c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(235,250,252,.25)'; c.lineWidth = .06; for (let k = 0; k < 60; k++) { c.beginPath(); c.arc(between(r, 0, W), between(r, 0, H), between(r, .3, .8), Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    const ph = r() * 6, cx = W / 2, cy = H / 2, line = Array.from({ length: 32 }, (_, i) => [i - 1, 12.4 + Math.sin(i * .35 + ph) * 1.1 + Math.sin(i * .9 + ph * 2) * .4]);
    const rad = Array.from({ length: 26 }, (_, i) => 1 + Math.sin(i / 26 * TAU * 2 + ph) * .07 + Math.sin(i / 26 * TAU * 3 + ph * 2) * .06);
    const land = g => { c.beginPath(); if (isle) { for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, k = rad[i % 26]; c.lineTo(cx + Math.cos(a) * (11.4 * k + g), cy + Math.sin(a) * (7.2 * k + g)); } } else { c.moveTo(-1, -1); line.forEach(p => c.lineTo(p[0], p[1] + g)); c.lineTo(W + 1, -1); } c.closePath(); };
    const inside = (x, y, g) => isle ? (() => { const a = (Math.atan2((y - cy) / 7.2, (x - cx) / 11.4) + TAU) % TAU, k = rad[Math.floor(a / TAU * 26) % 26]; return Math.hypot((x - cx) / (11.4 * k + g), (y - cy) / (7.2 * k + g)) < 1; })() : y < line[Math.max(0, Math.min(31, Math.round(x) + 1))][1] + g;
    c.lineJoin = 'round'; [[1.6, 'rgba(110,200,210,.35)'], [.9, 'rgba(160,225,228,.45)'], [.45, 'rgba(245,252,252,.85)']].forEach(([g, col]) => { land(g); c.fillStyle = col; c.fill(); }); land(.2); c.fillStyle = '#c2a472'; c.fill(); land(-.55); c.fillStyle = texture(c, cell, '#e6cd98', ['#f3e0b2', '#d4b67c', '#c7a76c'], .1, 'beachsand'); c.fill();
    // yeşillik
    if (isle) { c.save(); land(-2.6); c.clip(); c.fillStyle = texture(c, cell, '#7d9a4a', ['#8dab56', '#66823a', '#a3bd6a'], .11, 'isle'); c.fillRect(0, 0, W, H); c.restore(); } else { c.fillStyle = texture(c, cell, '#7d9a4a', ['#8dab56', '#66823a', '#a3bd6a'], .11, 'isle'); c.beginPath(); c.moveTo(-1, -1); line.forEach(p => c.lineTo(p[0], 3 + Math.sin(p[0] * .5 + ph) * .7)); c.lineTo(W + 1, -1); c.closePath(); c.fill(); }
    // gemi enkazı
    const wx = isle ? cx + 7 : between(r, 7, 11), wy = isle ? cy + 5 : 12; c.save(); c.translate(wx, wy); c.rotate(between(r, .15, .4)); shadowed(c, sb(.35), sb(.2), sb(.3), null, () => { c.fillStyle = '#5c4027'; c.beginPath(); c.moveTo(-4.2, -1.3); c.quadraticCurveTo(0, -2.3, 2.6, -1.6); c.lineTo(1.9, -.8); c.lineTo(2.9, -.2); c.lineTo(1.8, .5); c.lineTo(2.5, 1.5); c.quadraticCurveTo(-.5, 2.2, -4.2, 1.2); c.quadraticCurveTo(-5.4, 0, -4.2, -1.3); c.fill(); }); clipRect(c, -4.2, -1.2, 5.8, 2.4, () => planks(c, -4.2, -1.2, 5.8, 2.4, '#96754a', r)); c.fillStyle = '#3a2a1a'; blobPath(c, -.4, .1, .9, .6, r, 8); c.fill(); c.strokeStyle = '#5c4027'; c.lineWidth = .16; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(2.8 + i * .7, -1.6 + i * .15); c.quadraticCurveTo(3.3 + i * .7, 0, 2.8 + i * .7, 1.5 - i * .15); c.stroke(); } c.lineWidth = .3; c.strokeStyle = '#6e4d2e'; c.beginPath(); c.moveTo(-2.4, 0); c.lineTo(-1.4, -4.4); c.stroke(); c.restore();
    for (let k = 0; k < 9; k++) { const x = between(r, 1, W - 1), y = between(r, 1, H - 1); if (!inside(x, y, 1)) rock(c, x, y, between(r, .35, .75), r, '#8d8a80'); }
    const placed = []; for (let t = 0; t < 400 && placed.length < (isle ? 14 : 13); t++) { const x = between(r, .5, W - .5), y = isle ? between(r, 3, H - 3) : between(r, 0, 6.5); if (!inside(x, y, -1.6) || Math.hypot(x - wx, y - wy) < 5.4 || Math.hypot(x - cx, y - cy) < 2.6 || (!isle && r() < y / 8) || placed.some(p => Math.hypot(p[0] - x, p[1] - y) < 2.3)) continue; placed.push([x, y]); }
    for (let k = 0; k < 12; k++) { const x = between(r, 0, W), y = isle ? between(r, 4, H - 4) : between(r, 0, 3.4); if (inside(x, y, -3) && Math.hypot(x - cx, y - cy) > 2.6) bush(c, x, y, between(r, .3, .5), r, '#5f8a3e'); } placed.sort((a, b) => a[1] - b[1]).forEach(p => palm(c, p[0], p[1], between(r, 1.2, 1.7), r));
    campfire(c, cx + (isle ? 0 : 5), isle ? cy : 8); [[1.6, .8], [-1.4, 1.2], [.4, -1.7]].forEach(([dx, dy], i) => { const x = cx + (isle ? 0 : 5) + dx, y = (isle ? cy : 8) + dy; i ? crate(c, x, y, .6, r()) : barrel(c, x, y, .3); }); for (let k = 0; k < 26; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (inside(x, y, -.8) && !inside(x, y, -3.4)) { c.fillStyle = pick(r, ['#f7efe2', '#e79a7a', '#d8c7e0']); c.beginPath(); c.arc(x, y, .08, 0, TAU); c.fill(); } }
    if (isle) { c.strokeStyle = '#a52f22'; c.lineWidth = .22; c.lineCap = 'round'; const x = cx - 7, y = cy - 1.5; c.beginPath(); c.moveTo(x - .4, y - .4); c.lineTo(x + .4, y + .4); c.moveTo(x + .4, y - .4); c.lineTo(x - .4, y + .4); c.stroke(); boat(c, cx - 8.6, cy + 6.4, 3, 1.3, -.4); }
  } };

  T.manor = { n: 'Malikâne', w: 30, h: 24, draw(c, r, W, H, cell, v) {
    outdoor(c, W, H, cell, '#5f7d3a', GRASS, 'grass'); mirror(c, r, W); path(c, [[14.5, 21], [14.5, H + 1]], 2.6, '#a59a84');
    for (let x = .5; x < W; x += .8) if (Math.abs(x - 14.5) > 2) [.4, H - .4].forEach(y => bush(c, x, y, .5, r, '#466f38')); for (let y = 1; y < H; y += .8) [.4, W - .4].forEach(x => bush(c, x, y, .5, r, '#466f38'));
    const kinds = pick(r, [['kitchen', 'library', 'bedroom', 'study'], ['library', 'kitchen', 'study', 'bedroom'], ['kitchen', 'bedroom', 'music', 'library'], ['bedroom', 'library', 'kitchen', 'music']]);
    const FL = { kitchen: 'tile', library: 'dark', bedroom: 'wood', study: 'dark', music: 'marble' };
    const R1 = { x: 2, y: 2, w: 7, h: 7, k: kinds[0] }, R2 = { x: 9, y: 2, w: 11, h: 7, k: 'dining', f: 'wood' }, R3 = { x: 20, y: 2, w: 8, h: 7, k: kinds[1] }, HL = { x: 2, y: 9, w: 26, h: 4, k: 'hall', f: 'dark' }, R4 = { x: 2, y: 13, w: 7, h: 8, k: kinds[2] }, EN = { x: 9, y: 13, w: 11, h: 8, k: 'entry', f: 'marble' }, R5 = { x: 20, y: 13, w: 8, h: 8, k: kinds[3] };
    [R1, R3, R4, R5].forEach(q => q.f = FL[q.k]);
    plan(c, [R1, R2, R3, HL, R4, EN, R5], [[5, 9, 'h', 1], [13, 9, 'h', 2], [23, 9, 'h', 1], [5, 13, 'h', 1], [13, 13, 'h', 3], [23, 13, 'h', 1], [13, 21, 'h', 3], [2, 10, 'v', 2], [9, 5, 'v', 1]], r, { wall: '#43362b', top: '#8a7760' });
    const col = pick(r, ['#7a2f2a', '#2f4f6e', '#3f5f43', '#6a3f6a']); rug(c, 4, 10, 22, 2, col); [8, 12, 17, 22].forEach(x => { torch(c, x + .5, 9.4, 1.6); });
    const F = {
      dining(q) { rug(c, q.x + 1.5, q.y + 1.5, q.w - 3, q.h - 3, col); table(c, q.x + q.w / 2, q.y + q.h / 2, q.w - 4.6, 1.6); for (let x = q.x + 3; x < q.x + q.w - 2.5; x += 1.2) { chair(c, x, q.y + q.h / 2 - 1.2); chair(c, x, q.y + q.h / 2 + 1.2); c.fillStyle = '#eee6d2'; c.beginPath(); c.arc(x, q.y + q.h / 2 - .45, .14, 0, TAU); c.arc(x, q.y + q.h / 2 + .45, .14, 0, TAU); c.fill(); } candle(c, q.x + q.w / 2 - 1.5, q.y + q.h / 2); candle(c, q.x + q.w / 2 + 1.5, q.y + q.h / 2); c.fillStyle = '#5a5048'; c.fillRect(q.x + q.w / 2 - 1, q.y + .2, 2, .6); c.fillStyle = '#ff9a3a'; c.fillRect(q.x + q.w / 2 - .5, q.y + .4, 1, .35); glow(c, q.x + q.w / 2, q.y + .8, 2, '255,170,80', .45); },
      kitchen(q) { shadowed(c, sb(.1), sb(.05), sb(.08), null, () => { c.fillStyle = '#6a4a2a'; c.fillRect(q.x + .25, q.y + .25, q.w - .5, .8); }); c.fillStyle = '#4a4540'; c.fillRect(q.x + 2, q.y + .3, 1.6, .7); c.fillStyle = '#ff9a3a'; [2.4, 3.2].forEach(k => { c.beginPath(); c.arc(q.x + k, q.y + .65, .18, 0, TAU); c.fill(); }); glow(c, q.x + 2.8, q.y + .7, 1.6, '255,170,80', .4); table(c, q.x + q.w / 2, q.y + 3.5, 2.6, 1.3); for (let i = 0; i < 6; i++) { c.fillStyle = pick(r, ['#c94a3a', '#7fae5a', '#e3b04e', '#e9dfc8']); c.beginPath(); c.arc(q.x + q.w / 2 - 1 + i * .38, q.y + 3.4 + (i % 2) * .25, .12, 0, TAU); c.fill(); } [1, 2, 3].forEach(k => barrel(c, q.x + q.w - .6, q.y + 1.2 + k * .8, .3)); crate(c, q.x + .7, q.y + q.h - .7, .7, 0); },
      library(q) { for (let x = q.x + .3; x < q.x + q.w - 2; x += 2.5) shelf(c, x, q.y + .25, 2.3, .7, r); shelf(c, q.x + q.w - .95, q.y + 1.5, .7, 3.4, r); rug(c, q.x + 1.6, q.y + 2, q.w - 3.6, 3, '#7a4a2a'); table(c, q.x + q.w / 2 - .2, q.y + 3.5, 1.5, 1.5, true); [[-1.3, 0], [1.3, 0]].forEach(([a, b]) => chair(c, q.x + q.w / 2 - .2 + a, q.y + 3.5 + b)); candle(c, q.x + q.w / 2, q.y + 3.4); },
      bedroom(q) { rug(c, q.x + 1.2, q.y + 1.4, q.w - 2.6, 3.4, '#5a6a8a'); bed(c, q.x + q.w / 2 - 1, q.y + .25, 2, 2.6, '#8a3a4a'); [-1.6, 1.25].forEach(k => { c.fillStyle = '#6a4a2a'; c.fillRect(q.x + q.w / 2 + k, q.y + .3, .6, .6); candle(c, q.x + q.w / 2 + k + .3, q.y + .6); }); chest(c, q.x + q.w / 2, q.y + 3.4, 0); shadowed(c, sb(.1), sb(.05), sb(.08), null, () => { c.fillStyle = '#5a3c20'; c.fillRect(q.x + .25, q.y + q.h - 2.6, .8, 2.2); }); },
      study(q) { rug(c, q.x + 1.5, q.y + 1.5, q.w - 3, q.h - 3.5, '#3f5f43'); table(c, q.x + q.w / 2, q.y + 3, 2.8, 1.3); chair(c, q.x + q.w / 2, q.y + 1.9); c.fillStyle = '#efe6cd'; c.fillRect(q.x + q.w / 2 - .8, q.y + 2.7, .5, .6); c.fillRect(q.x + q.w / 2 - .1, q.y + 2.8, .5, .6); candle(c, q.x + q.w / 2 + 1, q.y + 2.8); shelf(c, q.x + .25, q.y + 1, .7, 3, r); shelf(c, q.x + q.w - .95, q.y + 1, .7, 3, r); chest(c, q.x + q.w - 1, q.y + q.h - .8, 0); statue(c, q.x + .9, q.y + q.h - .9); },
      music(q) { shadowed(c, sb(.2), sb(.1), sb(.15), null, () => { c.fillStyle = '#2a2422'; c.beginPath(); c.moveTo(q.x + 2, q.y + 1.6); c.lineTo(q.x + 4, q.y + 1.6); c.quadraticCurveTo(q.x + 4.6, q.y + 3, q.x + 3.4, q.y + 3.2); c.quadraticCurveTo(q.x + 2.9, q.y + 4.2, q.x + 2, q.y + 4); c.fill(); }); c.fillStyle = '#f5efe0'; c.fillRect(q.x + 2, q.y + 1.6, 2, .28); chair(c, q.x + 3, q.y + 1.1); for (let i = 0; i < 6; i++) chair(c, q.x + 1.8 + (i % 3) * 1.4, q.y + 5.4 + Math.floor(i / 3) * 1); candle(c, q.x + 2.6, q.y + 2.6); statue(c, q.x + q.w - .9, q.y + .9); },
      entry(q) { c.fillStyle = col; c.fillRect(q.x + 4, q.y, 3, q.h); c.fillStyle = '#d9b75e'; c.fillRect(q.x + 4, q.y, .12, q.h); c.fillRect(q.x + 6.88, q.y, .12, q.h); stairs(c, q.x + .3, q.y + .3, 2, 4, false, '#a37c4e'); stairs(c, q.x + q.w - 2.3, q.y + .3, 2, 4, false, '#a37c4e'); statue(c, q.x + 3.2, q.y + q.h - 1.2); statue(c, q.x + q.w - 3.2, q.y + q.h - 1.2); pillar(c, q.x + 3.3, q.y + 1.5, .34); pillar(c, q.x + q.w - 3.3, q.y + 1.5, .34); }
    };
    [R1, R2, R3, R4, EN, R5].forEach(q => F[q.k](q));
    if (v === 'night') night(c, W, H, [[14.5, 5, 5], [6, 11, 3.6], [14.5, 11, 4], [23, 11, 3.6], [14.5, 17, 4.5], [5.5, 5, 3.4], [24, 5, 3.4], [5.5, 16, 3.2], [24, 16, 3.2]], 'rgba(12,16,48,.46)');
  } };

  T.stones = { n: 'Taş çember', w: 26, h: 22, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow', cx = W / 2, cy = H / 2; outdoor(c, W, H, cell, snow ? '#e4eaee' : '#5a7838', snow ? ['#ffffff', '#c9d4dc', '#b4c2cc'] : ['#69893f', '#48642b', '#7f9d4e'], snow ? 'snowtop' : 'stonegrass');
    const pts = wander(r, cx + between(r, -3, 3), H + 1, cx, cy + 7, 3, .8); path(c, pts, 1.8, snow ? '#cfd8de' : '#94805a'); c.fillStyle = texture(c, cell, snow ? '#c5cfd6' : '#7b8551', snow ? ['#dbe3e8', '#aebac2'] : ['#8b955f', '#667044'], .1, 'worn' + (v || '')); blobPath(c, cx, cy, 7.7, 7.7, r, 14); c.fill();
    c.fillStyle = 'rgba(120,110,95,.55)'; c.beginPath(); c.arc(cx, cy, 3.6, 0, TAU); c.fill(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; c.fillStyle = shade('#9c9484', between(r, -.12, .1)); c.save(); c.translate(cx + Math.cos(a) * 3.6, cy + Math.sin(a) * 3.6); c.rotate(a); c.fillRect(-.22, -.36, .44, .72); c.restore(); }
    const glowC = pick(r, ['#8fe6c4', '#9fc6ff', '#e0a2ff']); sigil(c, cx, cy, 3.1, glowC, pick(r, [5, 6, 7]));
    shadowed(c, sb(.25), sb(.15), sb(.2), null, () => { c.fillStyle = '#7e776b'; c.fillRect(cx - 1, cy - .55, 2, 1.1); }); c.fillStyle = '#a39b8c'; c.fillRect(cx - .88, cy - .43, 1.76, .8); c.fillStyle = 'rgba(130,40,30,.5)'; blobPath(c, cx + .2, cy, .4, .22, r, 8); c.fill(); candle(c, cx - .75, cy - .35); candle(c, cx + .75, cy - .35);
    const n = 11; for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.PI / 2 + Math.PI / n; const x = cx + Math.cos(a) * 6.5, y = cy + Math.sin(a) * 6.5, fallen = r() < .16; c.save(); c.translate(x, y); c.rotate(a + (fallen ? 1 : 0)); shadowed(c, sb(.35), sb(.35), sb(.45), 'rgba(0,0,0,.5)', () => { c.fillStyle = '#6d675c'; c.fillRect(fallen ? -1 : -.45, fallen ? -.45 : -.8, fallen ? 2 : .9, fallen ? .9 : 1.6); }); c.fillStyle = '#9b9384'; c.fillRect(fallen ? -.92 : -.38, fallen ? -.4 : -.72, fallen ? 1.7 : .66, fallen ? .66 : 1.3); if (!fallen) { c.save(); c.shadowColor = glowC; c.shadowBlur = sb(.25); c.strokeStyle = glowC; c.lineWidth = .08; c.beginPath(); c.moveTo(-.05, -.35); c.lineTo(-.05, .3); c.moveTo(-.2, -.1); c.lineTo(.12, .12); c.stroke(); c.restore(); } c.fillStyle = 'rgba(86,120,60,.6)'; if (!snow) { blobPath(c, .1, .5, .3, .18, r, 6); c.fill(); } c.restore(); }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => brazier(c, cx + a * 3.5, cy + b * 3.5)); scatterTrees(c, r, W, H, 40, (x, y) => Math.hypot(x - cx, y - cy) < 9.6 || distToPts(pts, x, y) < 2.2, snow ? 'snow' : 'tree'); for (let k = 0; k < 10; k++) { const a = r() * TAU, d = between(r, 7.8, 9.4); rock(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, between(r, .2, .4), r); }
    if (v === 'night') night(c, W, H, [[cx, cy, 6.5], [cx - 3.5, cy - 3.5, 4], [cx + 3.5, cy - 3.5, 4], [cx - 3.5, cy + 3.5, 4], [cx + 3.5, cy + 3.5, 4]]);
  } };

  T.labyrinth = { n: 'Labirent', w: 31, h: 22, draw(c, r, W, H, cell, v) {
    const nx = 10, ny = 7, g = grid0(W, H), seen = grid0(nx, ny), at = (i, j) => [1 + i * 3, 1 + j * 3], cv = (i, j) => { const [x, y] = at(i, j); carve(g, x, y, 2, 2); }, link = (i, j, a, b) => { const [x, y] = at(Math.min(i, a), Math.min(j, b)); if (i !== a) carve(g, x + 2, y, 1, 2); else carve(g, x, y + 2, 2, 1); };
    const st = [[0, Math.floor(r() * ny)]], start = st[0]; seen[start[1]][0] = 1; cv(start[0], start[1]); while (st.length) { const [i, j] = st[st.length - 1], nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < nx && b < ny && !seen[b][a]); if (!nb.length) { st.pop(); continue; } const q = pick(r, nb); seen[q[1]][q[0]] = 1; cv(q[0], q[1]); link(i, j, q[0], q[1]); st.push(q); }
    for (let k = 0; k < 14; k++) { const i = Math.floor(r() * (nx - 1)), j = Math.floor(r() * (ny - 1)); r() < .5 ? link(i, j, i + 1, j) : link(i, j, i, j + 1); }
    carve(g, 13, 7, 5, 8); const exit = Math.floor(r() * ny), sy = at(0, start[1])[1], ey = at(0, exit)[1]; carve(g, 0, sy, 1, 2); carve(g, W - 1, ey, 1, 2);
    const wall = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!g[y][x]) wall.push([x, y]);
    if (v === 'hedge') {
      c.fillStyle = texture(c, cell, '#cbb98f', ['#dccca6', '#b5a277', '#a89468'], .12, 'gravel'); c.fillRect(0, 0, W, H);
      shadowed(c, sb(.3), sb(.18), sb(.26), 'rgba(20,30,10,.6)', () => { c.fillStyle = '#34592c'; c.beginPath(); wall.forEach(([x, y]) => c.rect(x, y, 1.01, 1.01)); c.fill(); });
      c.fillStyle = texture(c, cell, '#457339', ['#568a46', '#335a2b', '#6b9f55'], .2, 'hedge'); c.beginPath(); wall.forEach(([x, y]) => c.rect(x + .04, y + .04, .94, .94)); c.fill(); wall.forEach(([x, y]) => { for (let k = 0; k < 3; k++) { c.fillStyle = shade('#4f8040', between(r, -.18, .22)); c.globalAlpha = .7; blobPath(c, x + between(r, .2, .8), y + between(r, .2, .8), .26, .22, r, 6); c.fill(); } c.globalAlpha = 1; if (r() < .08) { c.fillStyle = pick(r, ['#f0d6e0', '#e36a7a', '#f4e9b0']); c.beginPath(); c.arc(x + .5, y + .5, .12, 0, TAU); c.fill(); } });
      fountain(c, 15.5, 11, 1.4);
    } else {
      drawRooms(c, g.map(q => q.map(Boolean)), W, H, cell, () => { flagstones(c, 0, 0, W, H, '#a0957f', r, 1); c.fillStyle = texture(c, cell, 'rgba(0,0,0,0)', ['#5a5344', '#c0b59c'], .05, 'labdirt'); c.fillRect(0, 0, W, H); }, '#4b443b');
      wall.forEach(([x, y]) => { c.fillStyle = shade('#6b6356', between(r, -.1, .1)); c.fillRect(x + .08, y + .08, .84, .84); c.fillStyle = 'rgba(255,245,220,.1)'; c.fillRect(x + .08, y + .08, .84, .12); });
      rug(c, 14, 8, 3, 6, '#7a2f2a'); chest(c, 15.5, 11, 0); [[13.5, 7.5], [17.5, 7.5], [13.5, 14.5], [17.5, 14.5]].forEach(([x, y]) => brazier(c, x, y));
    }
    // çıkmaz sokaklar
    let k = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y] = at(i, j), open = [g[y][x + 2], g[y][x - 1], (g[y + 2] || [])[x], (g[y - 1] || [])[x]].filter(Boolean).length; if (open !== 1 || (x > 11 && x < 18 && y > 5 && y < 15)) continue; const q = k++ % 4; if (q === 0) chest(c, x + 1, y + 1, 0); else if (q === 1) statue(c, x + 1, y + 1); else if (q === 2) bones(c, x + 1, y + 1, r); else v === 'hedge' ? bush(c, x + 1, y + 1, .5, r, '#a85a7a') : torch(c, x + 1, y + .3, 1.8); }
    if (v !== 'hedge') for (let n = 0; n < 12; n++) { const [x, y] = at(Math.floor(r() * nx), Math.floor(r() * ny)); torch(c, x + 1, y + .15, 1.7); }
  } };

  T.boarding = { n: 'Gemi baskını', w: 30, h: 24, draw(c, r, W, H, cell, v) {
    c.fillStyle = texture(c, cell, '#22526b', ['#2d6582', '#1a4053', '#3d7a95'], .07, 'sea'); c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(220,240,250,.24)'; c.lineWidth = .06; for (let k = 0; k < 90; k++) { c.beginPath(); c.arc(between(r, 0, W), between(r, 0, H), between(r, .3, .8), Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    const y1 = 6, y2 = 18, x1 = W / 2 + between(r, -1, 1), x2 = W / 2 + between(r, -1, 1); deck(c, x1, y1, 26, 4, 0, r, { masts: [-.2, .2], guns: 4 }); deck(c, x2, y2, 26, 4, Math.PI, r, { masts: [-.2, .2], guns: 4, col: '#8a6a4c' });
    const xs = [6, 12, 19].map(x => x + Math.floor(r() * 3)); xs.forEach(x => { shadowed(c, sb(.4), sb(.2), sb(.35), 'rgba(0,10,20,.7)', () => { c.fillStyle = '#6b4a2a'; c.fillRect(x, 9, 1, 6); }); clipRect(c, x, 9, 1, 6, () => planks(c, x, 9, 1, 6, '#b58c57', r)); });
    c.strokeStyle = 'rgba(230,215,175,.8)'; c.lineWidth = .06; for (let k = 0; k < 5; k++) { const x = between(r, 5, 24); c.beginPath(); c.moveTo(x, 9.6); c.lineTo(x + between(r, -1.5, 1.5), 14.4); c.stroke(); }
    for (let k = 0; k < 14; k++) { const y = (k % 2 ? y1 : y2) + pick(r, [-1, 1]) * between(r, 1.6, 2.6), x = Math.floor(between(r, 6, 24)) + .5; if (xs.some(q => Math.abs(q + .5 - x) < 1.4)) continue; r() < .5 ? barrel(c, x, y, .32) : crate(c, x, y, .65, between(r, -.3, .3)); }
    for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(120,85,50,.9)'; c.save(); c.translate(between(r, 1, W - 1), between(r, 11, 13)); c.rotate(r() * 3); c.fillRect(-.5, -.1, 1, .2); c.restore(); }
    c.fillStyle = '#20201f'; c.fillRect(x1 - 13.3, y1 - .5, .5, 1); c.fillStyle = '#b8322a'; c.fillRect(x2 + 12.8, y2 - .5, .5, 1);
    if (v === 'night') night(c, W, H, [[x1 - 8, y1, 5], [x1 + 1, y1, 5], [x1 + 8, y1, 4.5], [x2 - 8, y2, 5], [x2, y2, 5], [x2 + 8, y2, 5]]);
  } };

  T.oasis = { n: 'Vaha', w: 30, h: 20, draw(c, r, W, H, cell, v) {
    fillAll(c, W, H, cell, '#ddbf87', ['#ead2a0', '#c9a970', '#bb985c'], .1, 'dune'); for (let k = 0; k < 16; k++) { const x = between(r, 0, W), y = between(r, 0, H), L = between(r, 3, 6); c.strokeStyle = 'rgba(160,120,65,.35)'; c.lineWidth = .16; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 1.1, x + L, y); c.stroke(); c.strokeStyle = 'rgba(255,240,205,.45)'; c.lineWidth = .1; c.beginPath(); c.moveTo(x, y - .14); c.quadraticCurveTo(x + L / 2, y - 1.24, x + L, y - .14); c.stroke(); }
    const cx = W / 2 + between(r, -2, 2), cy = H / 2 + between(r, -1, 1); c.fillStyle = texture(c, cell, '#8fa254', ['#a0b364', '#768a41', '#b4c479'], .12, 'oasisgrass'); blobPath(c, cx, cy, 7.6, 5.6, r, 14); c.fill(); c.fillStyle = '#c6ab72'; blobPath(c, cx, cy, 4.9, 3.4, r, 12); c.fill(); const pond = Math.floor(r() * 1e6); water(c, () => blobPath(c, cx, cy, 4.3, 2.8, rng(pond), 12), W, H, cell, '#2f8296');
    const spots = []; for (let t = 0; t < 300 && spots.length < 12; t++) { const a = r() * TAU, k = between(r, 1.15, 1.6), x = cx + Math.cos(a) * 5 * k, y = cy + Math.sin(a) * 3.5 * k; if (spots.some(p => Math.hypot(p[0] - x, p[1] - y) < 2)) continue; spots.push([x, y]); } for (let k = 0; k < 20; k++) { const a = r() * TAU; bush(c, cx + Math.cos(a) * between(r, 4.9, 6.8), cy + Math.sin(a) * between(r, 3.5, 5), between(r, .22, .42), r, '#6f8f3e'); }
    // kervan
    const side = r() < .5 ? -1 : 1, kx = cx + side * 10.2, ky = cy + between(r, -1, 1.5); campfire(c, kx, ky); [[-2.4, -2.4, '#a6533a'], [2, -2.6, '#c9b48a'], [-2.2, 2.6, '#4f6f86'], [2.2, 2.4, '#c9a13a']].forEach(([a, b, col]) => tent(c, kx + a, ky + b, 2, 1.8, col)); for (let k = 0; k < 4; k++) k % 2 ? barrel(c, kx + between(r, -1.6, 1.6), ky + 1.6, .28) : crate(c, kx + between(r, -1.4, 1.4), ky - 1.5, .55, r());
    for (let i = 0; i < 3; i++) { const x = kx + (i - 1) * 1.9, y = ky + 5 + (i % 2) * .7; c.save(); c.translate(x, y); c.rotate(between(r, -.35, .35)); shadowed(c, sb(.1), sb(.08), sb(.14), null, () => { c.fillStyle = '#a87a48'; [[-.3, -.24], [.26, -.24], [-.3, .24], [.26, .24]].forEach(([p, q]) => { c.beginPath(); c.arc(p, q, .1, 0, TAU); c.fill(); }); c.beginPath(); c.ellipse(0, 0, .52, .27, 0, 0, TAU); c.fill(); c.fillRect(.4, -.07, .45, .14); }); c.fillStyle = '#b3402e'; c.fillRect(-.22, -.27, .4, .54); c.fillStyle = '#e3bd86'; c.beginPath(); c.arc(-.02, 0, .17, 0, TAU); c.fill(); c.fillStyle = '#8f6538'; c.beginPath(); c.ellipse(.92, 0, .17, .1, 0, 0, TAU); c.fill(); c.restore(); }
    // yıkık sütunlar
    const ox = cx - side * 11; for (let i = 0; i < 6; i++) { const x = ox + (i % 2 ? 1.8 : -1.8), y = cy - 4 + Math.floor(i / 2) * 3.5; r() < .7 ? pillar(c, x, y, .45, '#cdbb93') : rock(c, x, y, .5, r, '#bba87e'); } for (let k = 0; k < 12; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (Math.hypot((x - cx) / 8, (y - cy) / 6) > 1.05 && Math.hypot(x - kx, y - ky) > 4.4) rock(c, x, y, between(r, .2, .5), r, '#b39c72'); } for (let k = 0; k < 4; k++) { const x = between(r, 1, W - 1), y = pick(r, [between(r, 1, 3), between(r, H - 3, H - 1)]); if (Math.hypot(x - kx, y - ky) < 5) continue; shadowed(c, sb(.12), sb(.1), sb(.14), null, () => { c.fillStyle = '#4f7f45'; c.fillRect(x - .12, y - .6, .24, 1.2); c.fillRect(x - .45, y - .2, .9, .2); c.fillRect(x - .45, y - .45, .18, .4); c.fillRect(x + .27, y - .5, .18, .45); }); }
    spots.sort((a, b) => a[1] - b[1]).forEach(p => palm(c, p[0], p[1], between(r, 1.1, 1.6), r));
    if (v === 'night') night(c, W, H, [[kx, ky, 7], [cx, cy, 5]]);
  } };

  T.icelake = { n: 'Donmuş göl', w: 28, h: 20, draw(c, r, W, H, cell) {
    outdoor(c, W, H, cell, '#e4eaee', ['#ffffff', '#c9d4dc', '#b4c2cc'], 'snowtop'); const cx = W / 2 + between(r, -1, 1), cy = H / 2 + between(r, -.6, .6), sd = Math.floor(r() * 1e6), lake = g => blobPath(c, cx, cy, 9.6 + g, 6.4 + g, rng(sd), 14);
    lake(.7); c.fillStyle = '#c3d0d9'; c.fill(); shadowed(c, sb(.3), 0, 0, 'rgba(30,60,90,.6)', () => { lake(0); c.fillStyle = '#9cc6da'; c.fill(); }); c.save(); lake(0); c.clip(); c.fillStyle = texture(c, cell, '#9cc6da', ['#b6d8e7', '#84b2c9', '#d2e8f1'], .09, 'ice2'); c.fillRect(0, 0, W, H);
    for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(255,255,255,.3)'; blobPath(c, cx + between(r, -9, 9), cy + between(r, -6, 6), between(r, .8, 2.2), between(r, .4, 1), r, 9); c.fill(); } c.lineCap = 'round'; for (let k = 0; k < 10; k++) { let x = cx + between(r, -7, 7), y = cy + between(r, -4.5, 4.5); const a0 = r() * TAU; for (let b = 0; b < 3; b++) { let p = x, q = y, a = a0 + b * 2.1; c.strokeStyle = 'rgba(245,252,255,.9)'; c.lineWidth = .07; c.beginPath(); c.moveTo(p, q); for (let i = 0; i < 5; i++) { a += between(r, -.5, .5); p += Math.cos(a) * .6; q += Math.sin(a) * .6; c.lineTo(p, q); } c.stroke(); } } c.restore();
    const hx = Math.round(cx + between(r, -3, 3)) + .5, hy = Math.round(cy + between(r, -2, 2)) + .5; c.fillStyle = '#d8ebf3'; blobPath(c, hx, hy, 1.9, 1.4, r, 9); c.fill(); c.fillStyle = '#1f4a63'; blobPath(c, hx, hy, 1.45, 1, r, 9); c.fill(); for (let k = 0; k < 5; k++) { c.fillStyle = '#cfe6f0'; blobPath(c, hx + between(r, -1, 1), hy + between(r, -.6, .6), .25, .18, r, 5); c.fill(); } [[-6, 2], [5, -3]].forEach(([a, b]) => { c.fillStyle = '#1f4a63'; c.beginPath(); c.arc(cx + a, cy + b, .3, 0, TAU); c.fill(); crate(c, cx + a + .9, cy + b, .5, .2); });
    c.save(); c.translate(cx + 5.4, cy + 2.4); c.rotate(-.5); boat(c, 0, 0, 3.4, 1.4, 0); c.restore(); for (let k = 0; k < 7; k++) { const a = r() * TAU; crystal(c, cx + Math.cos(a) * 9.9, cy + Math.sin(a) * 6.7, between(r, .35, .6), r, '#9fd8f0'); }
    const pts = wander(r, -1, H - 2.5, cx - 8, cy + 4, 3, .6); path(c, pts, 1.4, '#cfd8de'); tent(c, 3, 3, 2.4, 2, '#8a6a4a'); campfire(c, 5.4, 3.4); scatterTrees(c, r, W, H, 46, (x, y) => Math.hypot((x - cx) / 11.2, (y - cy) / 8) < 1 || distToPts(pts, x, y) < 1.8 || Math.hypot(x - 4, y - 3) < 3.4, 'snow'); for (let k = 0; k < 9; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (Math.hypot((x - cx) / 10.6, (y - cy) / 7.4) > 1 && Math.hypot(x - 4, y - 3) > 3) rock(c, x, y, between(r, .25, .5), r, '#a7b2ba'); }
  } };

  // ---------- Üçüncü bölüm: tek oyunluk maceralarda en çok gereken yerler ----------
  // Ortak küçük parçalar
  function waves(c, r, W, H, n, ok) { c.strokeStyle = 'rgba(220,240,250,.22)'; c.lineWidth = .06; for (let k = 0; k < n; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (ok && !ok(x, y)) continue; c.beginPath(); c.arc(x, y, between(r, .3, .8), Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
  function ribbon(c, P, hw) { c.beginPath(); P.forEach(p => c.lineTo(p[0] + Math.sin(p[2]) * hw, p[1] - Math.cos(p[2]) * hw)); for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; c.lineTo(p[0] - Math.sin(p[2]) * hw, p[1] + Math.cos(p[2]) * hw); } c.closePath(); }
  function windowBar(c, x, y, dir, n) { n = n || 1; c.fillStyle = '#2b2018'; dir === 'h' ? c.fillRect(x, y - .15, n, .3) : c.fillRect(x - .15, y, .3, n); c.fillStyle = '#a9d3e2'; dir === 'h' ? c.fillRect(x + .06, y - .07, n - .12, .14) : c.fillRect(x - .07, y + .06, .14, n - .12); }
  function coins(c, x, y, rx, ry, r, n) { c.fillStyle = 'rgba(0,0,0,.22)'; blobPath(c, x + .1, y + .14, rx, ry, r, 11); c.fill(); c.fillStyle = '#b98a26'; blobPath(c, x, y, rx, ry, r, 11); c.fill(); c.fillStyle = '#d8ac3a'; blobPath(c, x - rx * .1, y - ry * .12, rx * .72, ry * .7, r, 10); c.fill(); for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 1.08, p = x + Math.cos(a) * rx * d, q = y + Math.sin(a) * ry * d; c.fillStyle = pick(r, ['#f3d469', '#e5bb45', '#c5952c', '#ffe99a']); c.beginPath(); c.ellipse(p, q, .11, .08, a, 0, TAU); c.fill(); if (r() < .06) { c.fillStyle = pick(r, ['#c8414b', '#4a9ed0', '#58b06a', '#a870c9']); c.fillRect(p - .08, q - .08, .16, .16); } } }
  function mushroom(c, x, y, rad, col, glows) { if (glows) glow(c, x, y, rad * 2.4, [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)).join(','), .4); shadowed(c, sb(.12), sb(.08), sb(.12), null, () => { c.fillStyle = shade(col, -.28); c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); }); c.fillStyle = col; c.beginPath(); c.arc(x - rad * .06, y - rad * .06, rad * .84, 0, TAU); c.fill(); c.fillStyle = shade(col, .45); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rad, d = i % 2 ? .52 : .3; c.beginPath(); c.arc(x + Math.cos(a) * rad * d, y + Math.sin(a) * rad * d, rad * .11, 0, TAU); c.fill(); } }
  function web(c, x, y, rad, r, a0, span) { const n = Math.max(4, Math.round(span / .42)), al = i => a0 + span * i / n, L = Array.from({ length: n + 1 }, () => rad * between(r, .82, 1.1)); c.strokeStyle = 'rgba(238,240,240,.62)'; c.lineWidth = .045; c.beginPath(); for (let i = 0; i <= n; i++) { c.moveTo(x, y); c.lineTo(x + Math.cos(al(i)) * L[i], y + Math.sin(al(i)) * L[i]); } for (let k = 1; k <= 5; k++) for (let i = 0; i < n; i++) { const p = k / 5.4, m = (al(i) + al(i + 1)) / 2, q = p * .86; c.moveTo(x + Math.cos(al(i)) * L[i] * p, y + Math.sin(al(i)) * L[i] * p); c.quadraticCurveTo(x + Math.cos(m) * rad * q, y + Math.sin(m) * rad * q, x + Math.cos(al(i + 1)) * L[i + 1] * p, y + Math.sin(al(i + 1)) * L[i + 1] * p); } c.stroke(); c.fillStyle = 'rgba(240,242,242,.07)'; c.beginPath(); c.moveTo(x, y); for (let i = 0; i <= n; i++) c.lineTo(x + Math.cos(al(i)) * L[i], y + Math.sin(al(i)) * L[i]); c.fill(); }
  function coffin(c, x, y, w, h, col, gold) { shadowed(c, sb(.22), sb(.12), sb(.18), 'rgba(0,0,0,.55)', () => { c.fillStyle = shade(col, -.3); c.fillRect(x - w / 2, y - h / 2, w, h); }); c.fillStyle = col; c.fillRect(x - w / 2 + .1, y - h / 2 + .1, w - .2, h - .2); c.strokeStyle = gold ? '#d9b14a' : shade(col, -.25); c.lineWidth = .08; c.strokeRect(x - w / 2 + .24, y - h / 2 + .24, w - .48, h - .48); const v = h > w; c.fillStyle = gold ? '#e2bd58' : shade(col, .2); c.beginPath(); v ? c.ellipse(x, y + h * .06, w * .2, h * .3, 0, 0, TAU) : c.ellipse(x + w * .06, y, w * .3, h * .2, 0, 0, TAU); c.fill(); c.beginPath(); v ? c.arc(x, y - h * .29, w * .15, 0, TAU) : c.arc(x - w * .29, y, h * .15, 0, TAU); c.fill(); }
  function sacks(c, x, y, r, n) { for (let i = 0; i < n; i++) { const p = x + (i % 3) * .5 + between(r, -.06, .06), q = y + Math.floor(i / 3) * .5; shadowed(c, sb(.07), sb(.05), sb(.07), null, () => { c.fillStyle = '#a58a5c'; c.beginPath(); c.ellipse(p, q, .27, .22, between(r, -.5, .5), 0, TAU); c.fill(); }); c.fillStyle = '#c8b081'; c.beginPath(); c.ellipse(p - .05, q - .05, .16, .12, 0, 0, TAU); c.fill(); c.fillStyle = '#6f5a36'; c.fillRect(p - .04, q - .03, .08, .06); } }
  function horse(c, x, y, a, col) { c.save(); c.translate(x, y); c.rotate(a); shadowed(c, sb(.12), sb(.08), sb(.12), null, () => { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, .72, .3, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(.86, 0, .32, .15, 0, 0, TAU); c.fill(); }); c.strokeStyle = shade(col, -.45); c.lineWidth = .1; c.beginPath(); c.moveTo(-.7, 0); c.lineTo(-1.05, .1); c.moveTo(.45, 0); c.lineTo(.95, 0); c.stroke(); c.fillStyle = '#7a3a2a'; c.fillRect(-.2, -.3, .4, .6); c.restore(); }
  function gable(c, x, y, w, h, col, r, along) { shadowed(c, sb(.35), sb(.22), sb(.3), 'rgba(0,0,0,.6)', () => { c.fillStyle = col; c.fillRect(x, y, w, h); }); const dk = shade(col, -.2), ln = shade(col, -.34); c.fillStyle = dk; along ? c.fillRect(x, y + h / 2, w, h / 2) : c.fillRect(x + w / 2, y, w / 2, h); clipRect(c, x, y, w, h, () => { const L = along ? h : w; for (let k = 0; k < L; k += .36) { const lit = k < L / 2; for (let t = (Math.round(k / .36) % 2) * .22 - .22; t < (along ? w : h); t += .44) { c.fillStyle = shade(lit ? col : dk, between(r, -.09, .09)); along ? c.fillRect(x + t + .02, y + k + .02, .4, .32) : c.fillRect(x + k + .02, y + t + .02, .32, .4); } } }); c.strokeStyle = shade(col, -.5); c.lineWidth = .14; c.beginPath(); along ? (c.moveTo(x, y + h / 2), c.lineTo(x + w, y + h / 2)) : (c.moveTo(x + w / 2, y), c.lineTo(x + w / 2, y + h)); c.stroke(); c.lineWidth = .06; c.strokeStyle = ln; c.strokeRect(x, y, w, h); }
  function plankWay(c, x, y, w, h, r) { shadowed(c, sb(.3), sb(.15), sb(.25), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#5c4024'; c.fillRect(x, y, w, h); }); clipRect(c, x, y, w, h, () => planks(c, x, y, w, h, '#a97f4c', r, h > w)); }
  function merlons(c, x0, x1, y, h, col) { for (let x = x0; x < x1 - .3; x += 1) { shadowed(c, sb(.08), 0, sb(.06), null, () => { c.fillStyle = col; c.fillRect(x + .2, y, .6, h); }); c.fillStyle = shade(col, .18); c.fillRect(x + .26, y + .05, .48, h * .4); } }
  // Mağara boşluğu + istenen büyük salonlar + kenardan giriş. { cells: [[x, y]], has(x, y) }
  // Odacıklı mağara: girintili çıkıntılı salonlar (merkez, yarıçap), aralarında 2 kare geçitler, içeride kaya sütunlar.
  function caveSet(W, H, r, halls, links, cols, entry) {
    const S0 = new Set(), k = (x, y) => x + ',' + y, inside = (x, y) => x >= 1 && y >= 1 && x < W - 1 && y < H - 1, add = (x, y) => { if (x >= 0 && y >= 0 && x < W && y < H) S0.add(k(x, y)); }, has = (x, y) => S0.has(k(Math.floor(x), Math.floor(y)));
    halls.forEach(([cx, cy, rx, ry]) => { const a1 = r() * TAU, a2 = r() * TAU, a3 = r() * TAU; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, a = Math.atan2(dy, dx); if (Math.hypot(dx, dy) < 1 + .13 * Math.sin(a * 3 + a1) + .09 * Math.sin(a * 5 + a2) + .06 * Math.sin(a * 9 + a3)) add(x, y); } });
    const dig = (ax, ay, bx, by) => { let x = ax, y = ay; for (let g = 0; g < 90 && Math.hypot(bx - x, by - y) > .7; g++) { [0, 1].forEach(i => [0, 1].forEach(j => { if (inside(Math.floor(x) + i, Math.floor(y) + j)) add(Math.floor(x) + i, Math.floor(y) + j); })); const a = Math.atan2(by - y, bx - x) + Math.sin(g * .55 + ax) * .55; x += Math.cos(a) * .7; y += Math.sin(a) * .7; } };
    links.forEach(([a, b]) => dig(halls[a][0], halls[a][1], halls[b][0], halls[b][1])); cols.forEach(([x, y, w, h]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S0.delete(k(Math.round(x) + i, Math.round(y) + j)); }); if (entry != null) for (let x = 0; x < W / 2; x++) { const done = x > 1 && has(x, entry) && has(x, entry + 1); add(x, entry); add(x, entry + 1); if (done) break; }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!S0.has(k(x, y)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(d => S0.has(k(x + d[0], y + d[1])))) add(x, y);
    return { add, has, get cells() { return [...S0].map(q => q.split(',').map(Number)); } };
  }
  function caveFloor(c, W, H, cell, cells, rockC, rockS, floorC, floorS, key) {
    c.fillStyle = texture(c, cell, rockC, rockS, .13, key + 'r'); c.fillRect(0, 0, W, H);
    const floor = () => { c.beginPath(); cells.forEach(([x, y]) => { c.rect(x - .02, y - .02, 1.04, 1.04); const rr = .6 + ((x * 7 + y * 13) % 5) * .04; c.moveTo(x + .5 + rr, y + .5); c.arc(x + .5, y + .5, rr, 0, TAU); }); };
    c.strokeStyle = shade(rockC, -.45); c.lineWidth = .9; floor(); c.stroke(); shadowed(c, sb(.6), 0, 0, 'rgba(0,0,0,.9)', () => { floor(); c.fillStyle = floorC; c.fill(); });
    c.save(); floor(); c.clip(); c.fillStyle = texture(c, cell, floorC, floorS, .11, key + 'f'); c.fillRect(0, 0, W, H); c.restore(); return floor;
  }

  T.inn = { n: 'Han odaları', w: 26, h: 18, draw(c, r, W, H, cell, v) {
    outdoor(c, W, H, cell, '#5f7d3a', GRASS, 'grass'); mirror(c, r, W);
    gable(c, .7, .7, W - 1.4, H - 1.4, '#7c4a36', r, true);
    const top = [{ x: 2, y: 2, w: 5, h: 6, f: 'wood', k: 'single' }, { x: 7, y: 2, w: 5, h: 6, f: 'wood', k: 'twin' }, { x: 12, y: 2, w: 5, h: 6, f: 'wood', k: 'single' }, { x: 17, y: 2, w: 7, h: 6, f: 'dark', k: 'suite' }];
    const bot = [{ x: 2, y: 10, w: 7, h: 6, f: 'wood', k: 'stairs' }, { x: 9, y: 10, w: 7, h: 6, f: 'wood', k: 'dorm' }, { x: 16, y: 10, w: 4, h: 6, f: 'tile', k: 'bath' }, { x: 20, y: 10, w: 4, h: 6, f: 'wood', k: 'single' }], hall = { x: 2, y: 8, w: 22, h: 2, f: 'dark' };
    plan(c, [hall, ...top, ...bot], [[4, 8, 'h'], [9, 8, 'h'], [14, 8, 'h'], [20, 8, 'h'], [12, 10, 'h'], [17, 10, 'h'], [21, 10, 'h'], [24, 8.5, 'v']], r);
    planks(c, 3, 9.7, 5, .6, '#7d5a38', r, true); rug(c, 3, 8.25, 20, 1.5, pick(r, ['#7a2f2a', '#2f4f6e', '#3f5f43']));
    const cols = ['#8a3a4a', '#3f6a8a', '#4f7a4a', '#9a7a3a', '#6a4a7e'], desk = (x, y) => { table(c, x, y, 1.6, .9); chair(c, x, y + .8); candle(c, x + .5, y - .1); };
    const wardrobe = (x, y, w, h) => { shadowed(c, sb(.12), sb(.06), sb(.1), null, () => { c.fillStyle = '#5a3c20'; c.fillRect(x, y, w, h); }); c.strokeStyle = '#3a2612'; c.lineWidth = .05; c.strokeRect(x + .08, y + .08, w - .16, h - .16); c.beginPath(); w > h ? (c.moveTo(x + w / 2, y), c.lineTo(x + w / 2, y + h)) : (c.moveTo(x, y + h / 2), c.lineTo(x + w, y + h / 2)); c.stroke(); };
    [...top, ...bot].forEach(q => { const up = q.y < 8, X = q.x, Y = q.y, w = q.w, h = q.h, far = up ? Y : Y + h;
      const wy = far; if (q.k !== 'stairs') windowBar(c, X + Math.floor(w / 2) - .5, wy, 'h', 1.4);
      if (q.k === 'single') { rug(c, X + 1.5, Y + 2.4, w - 2.2, 1.8, pick(r, cols)); bed(c, X + .3, up ? Y + .3 : Y + h - 2.5, 1.2, 2.2, pick(r, cols)); chest(c, X + .8, up ? Y + 3 : Y + h - 3, 0); if (w > 4) desk(X + w - 1.2, Y + 1.1); else table(c, X + w - .8, Y + h - 1, 1, 1, true); r() < .5 && wardrobe(X + w - .8, up ? Y + h - 2.2 : Y + .4, .6, 1.6); }
      else if (q.k === 'twin') { bed(c, X + .3, Y + .3, 1.1, 2.1, pick(r, cols)); bed(c, X + w - 1.4, Y + .3, 1.1, 2.1, pick(r, cols)); table(c, X + w / 2, Y + .8, 1, .8); candle(c, X + w / 2, Y + .8); wardrobe(X + .25, Y + h - 2.2, .6, 1.7); chest(c, X + w - .8, Y + 3.1, 0); }
      else if (q.k === 'suite') { rug(c, X + 1.3, Y + 1.8, 4.4, 2.8, '#7a2f4a'); bed(c, X + 2.5, Y + .3, 2, 2.4, '#a8893a'); [X + 1.9, X + 4.7].forEach(p => { c.fillStyle = '#6a4a2a'; c.fillRect(p, Y + .3, .5, .5); candle(c, p + .25, Y + .55); }); table(c, X + 5.6, Y + 4.3, 1.3, 1.3, true); [[-1, 0], [0, .95]].forEach(d => chair(c, X + 5.6 + d[0], Y + 4.3 + d[1])); wardrobe(X + .25, Y + 1.2, .6, 2.2); chest(c, X + 3.5, Y + 3.2, 0); }
      else if (q.k === 'dorm') { for (let i = 0; i < 4; i++) bed(c, X + .4 + i * 1.65, Y + h - 2.4, 1.05, 2.1, pick(r, cols)); for (let i = 0; i < 4; i++) chest(c, X + .9 + i * 1.65, Y + h - 2.9, 0); table(c, X + 1.6, Y + 1, 1.6, .9); chair(c, X + 1.6, Y + 1.8); }
      else if (q.k === 'bath') { shadowed(c, sb(.15), sb(.08), sb(.12), null, () => { c.fillStyle = '#6b4a2c'; c.beginPath(); c.ellipse(X + 2, Y + 3.9, 1.25, .95, 0, 0, TAU); c.fill(); }); c.fillStyle = '#7fb6c8'; c.beginPath(); c.ellipse(X + 2, Y + 3.9, 1.05, .76, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(X + 2 + between(r, -.8, .8), Y + 3.9 + between(r, -.5, .5), .13, 0, TAU); c.fill(); } barrel(c, X + 3.5, Y + .6, .28); barrel(c, X + 3.5, Y + 1.3, .28); }
      else { stairs(c, X + .4, Y + 1.6, 2.2, 4, false, '#8a6440'); c.strokeStyle = '#4a321c'; c.lineWidth = .14; c.strokeRect(X + .35, Y + 1.5, 2.3, 4.2); rug(c, X + 3.4, Y + 1.5, 3, 2.6, '#3f5f43'); table(c, X + 4.9, Y + 2.8, 1.2, 1.2, true); [[-1, 0], [1, 0], [0, 1]].forEach(d => chair(c, X + 4.9 + d[0], Y + 2.8 + d[1])); shelf(c, X + 3.4, Y + h - .85, 3, .6, r); } });
    for (let x = 5.5; x < 23; x += 5) torch(c, x, 8.25, 1.5);
    if (v === 'night') night(c, W, H, [[5.5, 8.6, 3.2], [10.5, 8.6, 3.2], [15.5, 8.6, 3.2], [20.5, 8.6, 3.2], [20.5, 3.4, 3.4], [6.9, 12.8, 3]], 'rgba(12,16,48,.52)');
  } };

  T.house = { n: 'Ev içi', w: 20, h: 16, draw(c, r, W, H, cell, v) {
    if (v === 'cellar') {
      mirror(c, r, W); const g = grid0(W, H); carve(g, 2, 2, 11, 6); carve(g, 2, 10, 6, 4); carve(g, 4, 8, 2, 2); carve(g, 11, 10, 5, 4); carve(g, 12, 8, 1, 2); carve(g, 16, 11, 4, 2);
      drawRooms(c, g.map(q => q.map(Boolean)), W, H, cell, () => { flagstones(c, 0, 0, W, H, '#8a8171', r, 1); c.fillStyle = texture(c, cell, 'rgba(0,0,0,0)', ['#4a4336', '#a79c86'], .06, 'celdirt'); c.fillRect(0, 0, W, H); }, '#3a332c');
      stairs(c, 10, 2.2, 2.8, 1.8, true, '#9a7a50'); for (let i = 0; i < 5; i++) { const y = 2.5; shadowed(c, sb(.15), sb(.08), sb(.12), null, () => { c.fillStyle = '#6b4a2c'; c.beginPath(); c.ellipse(2.9 + i * 1.35, y + .35, .55, .72, 0, 0, TAU); c.fill(); }); c.strokeStyle = '#33241a'; c.lineWidth = .07; [-.32, .05, .4].forEach(k => { c.beginPath(); c.moveTo(2.9 + i * 1.35 - .5, y + .35 + k); c.lineTo(2.9 + i * 1.35 + .5, y + .35 + k); c.stroke(); }); }
      for (let i = 0; i < 6; i++) r() < .5 ? barrel(c, 2.5 + between(r, 0, .3), 4.6 + (i % 4) * .8, .32) : crate(c, 2.6, 4.6 + (i % 4) * .8, .65, between(r, -.2, .2)); table(c, 7.5, 5.6, 2.4, 1.2); chair(c, 7, 6.6); chair(c, 8, 4.6); candle(c, 7.9, 5.5); sacks(c, 10.4, 6.8, r, 6);
      for (let i = 0; i < 3; i++) { const x = 2.4 + i * 2; shadowed(c, sb(.12), sb(.06), sb(.1), null, () => { c.fillStyle = '#5a3c20'; c.fillRect(x, 12.9, 1.6, .9); }); for (let k = 0; k < 8; k++) { c.fillStyle = pick(r, ['#5a1f2a', '#2f4a2c', '#7a2a35']); c.beginPath(); c.arc(x + .25 + (k % 4) * .37, 13.15 + Math.floor(k / 4) * .38, .13, 0, TAU); c.fill(); } }
      door(c, 4, 8, 'h', 2); door(c, 12, 8, 'h', 1); torch(c, 7.5, 2.4, 2.6); torch(c, 2.4, 10.4, 2); torch(c, 11.4, 10.4, 2); chest(c, 11.9, 13.3, 0); chest(c, 13.3, 13.3, .2); crate(c, 14.9, 13.2, .7, .1); rock(c, 16.4, 11.3, .35, r, '#7d7365'); rock(c, 17.4, 12.7, .28, r, '#7d7365'); web(c, 15.9, 10.05, 1.3, r, Math.PI / 2, Math.PI / 2); web(c, 2.05, 7.9, 1.2, r, -Math.PI / 2, Math.PI / 2); bones(c, 18.4, 11.7, r);
      return;
    }
    outdoor(c, W, H, cell, '#5f7d3a', GRASS, 'grass'); mirror(c, r, W); path(c, [[4.5, 14], [4.7, H + 1]], 1.4, '#a08560');
    for (let k = 0; k < 9; k++) bush(c, pick(r, [between(r, 6, 18.4), between(r, 6, 18.4)]), 14.8, .42, r, pick(r, ['#4c7a3a', '#5a8a42'])); for (let k = 0; k < 16; k++) { c.fillStyle = pick(r, ['#e8d46a', '#e08aa8', '#f0f0e0', '#c97ab0']); c.beginPath(); c.arc(between(r, 6, 18), between(r, 14.5, 15.2), .09, 0, TAU); c.fill(); }
    const LV = { x: 2, y: 2, w: 9, h: 7, f: 'wood' }, KT = { x: 11, y: 2, w: 7, h: 5, f: 'tile' }, BD = { x: 11, y: 7, w: 7, h: 7, f: 'dark' }, EN = { x: 2, y: 9, w: 5, h: 5, f: 'stone' }, KL = { x: 7, y: 9, w: 4, h: 5, f: 'stone' };
    plan(c, [LV, KT, BD, EN, KL], [[4, 14, 'h'], [4, 9, 'h'], [11, 4, 'v'], [11, 8, 'v'], [8, 9, 'h'], [18, 4, 'v']], r); [[5, 2], [13, 2], [15.5, 2], [13.5, 14]].forEach(p => windowBar(c, p[0], p[1], 'h', 1.4)); [[2, 5], [18, 10]].forEach(p => windowBar(c, p[0], p[1], 'v', 1.4));
    c.fillStyle = '#5a5048'; c.fillRect(7.6, 2.15, 2, .75); c.fillStyle = '#ff9a3a'; c.fillRect(8.1, 2.4, 1, .4); glow(c, 8.6, 3, 2.8, '255,170,80', .5); rug(c, 5.8, 3.7, 4, 2.8, pick(r, ['#7a2f2a', '#2f4f6e', '#3f5f43'])); table(c, 4, 6.4, 2.4, 1.3); [[3.4, 5.3], [4.6, 5.3], [3.4, 7.5], [4.6, 7.5]].forEach(p => chair(c, p[0], p[1])); candle(c, 4, 6.4); [[6.6, 4.4], [9.4, 4.6]].forEach(p => { shadowed(c, sb(.1), sb(.05), sb(.08), null, () => { c.fillStyle = '#7f4a3a'; c.fillRect(p[0] - .4, p[1] - .4, .8, .8); }); c.fillStyle = '#a5644e'; c.fillRect(p[0] - .26, p[1] - .2, .52, .5); }); shelf(c, 2.25, 2.25, 2.4, .6, r);
    shadowed(c, sb(.1), sb(.05), sb(.08), null, () => { c.fillStyle = '#6a4a2a'; c.fillRect(11.25, 2.25, 5, .75); }); c.fillStyle = '#4a4540'; c.fillRect(13, 2.28, 1.3, .68); [13.35, 13.95].forEach(x => { c.fillStyle = '#ff9a3a'; c.beginPath(); c.arc(x, 2.62, .17, 0, TAU); c.fill(); }); table(c, 14.8, 5, 2, 1.1); for (let i = 0; i < 5; i++) { c.fillStyle = pick(r, ['#c94a3a', '#7fae5a', '#e3b04e', '#e9dfc8']); c.beginPath(); c.arc(14 + i * .38, 4.9 + (i % 2) * .22, .12, 0, TAU); c.fill(); } barrel(c, 17.4, 2.6, .3); barrel(c, 17.4, 6.3, .3);
    rug(c, 12.4, 9.2, 4.4, 3, '#5a6a8a'); bed(c, 13.6, 7.3, 2, 2.4, '#8a3a4a'); bed(c, 11.3, 11.6, 1, 2.1, '#4f7a4a'); chest(c, 14.6, 10.3, 0); shelf(c, 17.1, 11.6, .7, 2, r); [13, 16.1].forEach(x => { c.fillStyle = '#6a4a2a'; c.fillRect(x - .05, 7.35, .5, .5); candle(c, x + .2, 7.6); });
    crate(c, 2.6, 13.4, .6, .1); c.fillStyle = '#6a4a2a'; c.fillRect(2.2, 9.6, .3, 2); for (let i = 0; i < 4; i++) { c.fillStyle = pick(r, BOOKS); c.fillRect(2.45, 9.75 + i * .45, .3, .32); } for (let i = 0; i < 5; i++) i % 2 ? barrel(c, 7.6 + (i % 3) * .8, 13.4, .3) : crate(c, 7.6 + (i % 3) * .9, 12.4 + (i % 2), .62, .1); sacks(c, 9.4, 10, r, 3); shelf(c, 10.2, 10.8, .6, 2.4, r);
    tree(c, .4, .6, 1.1, r); tree(c, 19.6, 1, 1.1, r); tree(c, 19.5, 14.8, 1.2, r); lamp(c, 3.4, 14.6);
    if (v === 'night') night(c, W, H, [[8.6, 3.2, 4.4], [4, 6.4, 3], [14.6, 8, 3.2], [13.6, 2.7, 2.6], [3.4, 14.6, 2.6]]);
  } };

  T.shop = { n: 'Dükkân', w: 22, h: 18, draw(c, r, W, H, cell, v) {
    const smith = v === 'smith', magic = v === 'magic'; cobble(c, 0, 0, W, H, '#9b9282', r); mirror(c, r, W);
    [[0, 0, 2, 8], [20.4, 0, 2, 7]].forEach(b => roofHouse(c, b[0] - (b[0] ? 0 : 1), -1, b[2] + 1, b[3], pick(r, ['#7a5a3a', '#6a6a72', '#9a6a3a']), r));
    const A = { x: 3, y: 2, w: 10, h: 10, f: smith ? 'stone' : magic ? 'dark' : 'wood' }, B = { x: 13, y: 2, w: 6, h: 5, f: smith ? 'stone' : 'dark' }, C = { x: 13, y: 7, w: 6, h: 5, f: 'wood' };
    plan(c, [A, B, C], [[7, 12, 'h', 2], [13, 4, 'v'], [13, 9, 'v'], [19, 9, 'v']], r); [[4, 12], [10.5, 12], [15, 12]].forEach(p => windowBar(c, p[0], p[1], 'h', 1.6));
    if (smith) {
      shadowed(c, sb(.25), sb(.12), sb(.18), null, () => { c.fillStyle = '#4c453e'; c.fillRect(3.3, 2.3, 4, 2.2); }); c.fillStyle = '#332d28'; c.fillRect(3.7, 2.7, 3.2, 1.4); for (let i = 0; i < 22; i++) { c.fillStyle = pick(r, ['#ff8a2e', '#ffc04a', '#d8481a', '#5a2a1c']); c.beginPath(); c.arc(between(r, 3.9, 6.7), between(r, 2.9, 3.9), .16, 0, TAU); c.fill(); } glow(c, 5.3, 3.5, 4.2, '255,140,50', .55);
      const anvil = (x, y) => { c.fillStyle = '#5c4026'; c.beginPath(); c.arc(x, y, .5, 0, TAU); c.fill(); shadowed(c, sb(.12), sb(.08), sb(.1), null, () => { c.fillStyle = '#70777d'; c.fillRect(x - .5, y - .2, .8, .4); c.beginPath(); c.moveTo(x + .3, y - .2); c.lineTo(x + .75, y); c.lineTo(x + .3, y + .2); c.fill(); }); c.fillStyle = '#aab1b6'; c.fillRect(x - .44, y - .14, .7, .14); }; anvil(6.4, 6.4); anvil(9.4, 6);
      water(c, () => { c.beginPath(); c.rect(8.3, 2.5, 1.8, .9); }, W, H, cell, '#3f6f86'); c.strokeStyle = '#4a3422'; c.lineWidth = .16; c.strokeRect(8.3, 2.5, 1.8, .9); for (let i = 0; i < 26; i++) { c.fillStyle = pick(r, ['#1d1b1a', '#2d2a28', '#3b3734']); blobPath(c, between(r, 10.9, 12.5), between(r, 2.5, 3.8), .24, .2, r, 6); c.fill(); }
      rack(c, 3.4, 9.6, 2, r); rack(c, 3.4, 11.2, 2, r); table(c, 10.6, 9.4, 2.6, 1.1); for (let i = 0; i < 4; i++) { c.fillStyle = '#b9bec2'; c.save(); c.translate(9.7 + i * .55, 9.4); c.rotate(between(r, -.6, .6)); c.fillRect(-.05, -.4, .1, .8); c.fillStyle = '#6a4a2a'; c.fillRect(-.12, .22, .24, .1); c.restore(); }
      for (let i = 0; i < 4; i++) crate(c, 13.8 + i * 1.1, 2.8, .75, between(r, -.1, .1)); for (let i = 0; i < 6; i++) { c.fillStyle = shade('#8b9298', between(r, -.2, .2)); c.fillRect(17, 4 + i * .3, 1.7, .18); } rack(c, 13.6, 6, 2, r); bed(c, 17.7, 7.3, 1.1, 2.1, '#7a5a3a'); table(c, 15.4, 9.7, 1.6, 1); chair(c, 15.4, 8.9); chest(c, 18, 11.4, 0); shelf(c, 13.4, 11.15, 2.4, .6, r);
      hay(c, 19.8, 14.2, .7, r); horse(c, 17.4, 14.6, .1, '#7a4a2a'); fence(c, 15, 13.3, 20.6, 13.3); fence(c, 20.6, 13.3, 20.6, 16.4);
    } else {
      const goods = (x, y, w) => { shadowed(c, sb(.14), sb(.08), sb(.12), null, () => { c.fillStyle = '#5c3e22'; c.fillRect(x, y, w, .9); }); for (let i = 0; i < w * 3; i++) { const p = x + .2 + i / 3; c.fillStyle = magic ? pick(r, ['#6fd1a0', '#d46a8a', '#7aa6e0', '#e3c04e', '#b48ae0']) : pick(r, ['#c94a3a', '#7fae5a', '#e3b04e', '#e9dfc8', '#8a5a34', '#5f86a8']); if (i % 2) { c.beginPath(); c.arc(p, y + .3 + (i % 3) * .14, .12, 0, TAU); c.fill(); } else c.fillRect(p - .1, y + .2, .2, .26 + (i % 3) * .1); } };
      shadowed(c, sb(.18), sb(.1), sb(.14), null, () => { c.fillStyle = '#5c3e22'; c.fillRect(8.8, 4.4, .9, 4.2); c.fillRect(8.8, 4.4, 4, .9); }); c.fillStyle = '#8a6236'; c.fillRect(8.92, 4.52, .3, 3.9); c.fillStyle = '#c69a3e'; c.fillRect(9.05, 6.4, .4, .5); candle(c, 9.25, 7.8);
      [[3.3, 2.3, 4.6], [3.3, 11, 3], [10, 11, 2.7]].forEach(q => goods(q[0], q[1], q[2])); shelf(c, 10, 2.25, 2.7, .7, r); shelf(c, 3.25, 4.2, .75, 5.6, r);
      if (magic) { c.fillStyle = '#4b3a6e'; c.beginPath(); c.arc(6.4, 7.2, 1.9, 0, TAU); c.fill(); sigil(c, 6.4, 7.2, 1.6, '#c7a6ff', pick(r, [5, 6, 7])); crystal(c, 11.6, 3.6, .5, r, '#8ad0f0'); crystal(c, 11.8, 9.6, .45, r, '#d08af0'); }
      else { table(c, 6.4, 6, 2.2, 1.2); for (let i = 0; i < 9; i++) { c.fillStyle = pick(r, ['#c94a3a', '#e3b04e', '#7fae5a']); c.beginPath(); c.arc(5.6 + (i % 5) * .4, 5.75 + Math.floor(i / 5) * .4, .16, 0, TAU); c.fill(); } barrel(c, 5, 8.6, .34); barrel(c, 5.8, 8.8, .34); sacks(c, 6.9, 8.6, r, 4); }
      for (let i = 0; i < 7; i++) (i % 3 ? crate : (cc, x, y) => barrel(cc, x, y, .32))(c, 13.8 + (i % 4) * 1.2, 2.8 + Math.floor(i / 4) * .95, .75, between(r, -.12, .12)); magic ? (c.globalAlpha = 1, table(c, 16.4, 5.4, 2.4, 1), candle(c, 17.2, 5.3), bones(c, 15.8, 5.4, r)) : sacks(c, 16.6, 5.6, r, 6);
      bed(c, 17.7, 7.3, 1.1, 2.1, '#5a6a8a'); table(c, 15.2, 9.8, 1.6, 1); chair(c, 15.2, 8.9); chest(c, 18, 11.3, 0); shelf(c, 13.4, 11.15, 2.2, .6, r); stall(c, 9.6, 12.6, 3, 1.1, pick(r, ['#a33a2a', '#2f5d8a', '#3a7a4a'])); cart(c, 16.6, 14.6, .06, r);
    }
    [[6.4, 12.7], [9.6, 12.7]].forEach(p => lamp(c, p[0], p[1])); barrel(c, 3.4, 12.9, .3); crate(c, 4.3, 12.9, .6, .2); path(c, [[-1, 16.6], [W + 1, 16.6]], 1.2, '#8a8273');
  } };

  T.bath = { n: 'Hamam', w: 24, h: 20, draw(c, r, W, H, cell) {
    cobble(c, 0, 0, W, H, '#a0937c', r); mirror(c, r, W);
    const SG = { x: 2, y: 2, w: 7, h: 16, f: 'marble' }, IL = { x: 9, y: 7, w: 3, h: 6, f: 'marble' }, SC = { x: 12, y: 2, w: 10, h: 16, f: 'marble' }, KH = { x: 9, y: 13, w: 3, h: 5, f: 'stone' }, DP = { x: 9, y: 2, w: 3, h: 5, f: 'wood' };
    plan(c, [SG, IL, SC, KH, DP], [[2, 9, 'v', 2], [9, 9, 'v', 2], [12, 9, 'v', 2], [9, 4, 'v'], [10, 13, 'h']], r, { wall: '#6b5d4c', top: '#a4937a', t: .42 });
    c.fillStyle = 'rgba(214,170,120,.18)'; c.fillRect(12, 2, 10, 16);
    const pool = (x, y, w, h, col) => { shadowed(c, sb(.15), sb(.06), sb(.1), null, () => { c.fillStyle = '#a89c86'; c.fillRect(x - .3, y - .3, w + .6, h + .6); }); water(c, () => { c.beginPath(); c.rect(x, y, w, h); }, W, H, cell, col); c.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 3; i++) c.fillRect(x + .1 + i * .22, y + h * .3, .12, h * .4); };
    pool(4, 8, 3, 4, '#4f9db5'); fountain(c, 5.5, 10, .7); for (let y = 2.4; y < 17; y += 1.55) if (Math.abs(y - 9.8) > 1.7) { c.fillStyle = '#7a5632'; shadowed(c, sb(.08), sb(.05), sb(.07), null, () => c.fillRect(2.25, y, .7, 1.4)); c.fillStyle = pick(r, ['#c24a3a', '#e9e1cd', '#4f7a9a', '#d3a94a']); c.fillRect(2.32, y + .1, .56, .6); } for (let x = 3.4; x < 8; x += 1.6) [2.3, 17].forEach(y => { shadowed(c, sb(.08), sb(.05), sb(.07), null, () => { c.fillStyle = '#7a5632'; c.fillRect(x, y, 1.4, .7); }); c.fillStyle = pick(r, ['#c24a3a', '#e9e1cd', '#4f7a9a', '#d3a94a']); c.fillRect(x + .1, y + .08, .6, .54); });
    // göbek taşı
    const gx = 17, gy = 10, oct = R => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; c.lineTo(gx + Math.cos(a) * R, gy + Math.sin(a) * R); } c.closePath(); }; glow(c, gx, gy, 5, '255,190,120', .4); shadowed(c, sb(.3), sb(.12), sb(.2), null, () => { oct(2.9); c.fillStyle = '#b3a68e'; c.fill(); }); oct(2.6); c.fillStyle = '#ece5d6'; c.fill(); c.strokeStyle = '#c7a45a'; c.lineWidth = .1; oct(2.2); c.stroke(); oct(1.1); c.fillStyle = '#b8563f'; c.fill(); oct(.7); c.fillStyle = '#ece5d6'; c.fill();
    [[13.8, 4], [20.2, 4], [13.8, 16], [20.2, 16]].forEach(p => pillar(c, p[0], p[1], .5, '#d9d0bd')); const kurna = (x, y) => { shadowed(c, sb(.1), sb(.06), sb(.1), null, () => { c.fillStyle = '#c9beA8'.toLowerCase(); c.fillRect(x - .4, y - .4, .8, .8); }); c.fillStyle = '#6fb0c4'; c.beginPath(); c.arc(x, y, .27, 0, TAU); c.fill(); c.fillStyle = '#d3a94a'; c.beginPath(); c.arc(x + .3, y - .3, .1, 0, TAU); c.fill(); }; [5.6, 7.4, 12.6, 14.4].forEach(y => kurna(21.5, y)); [15.4, 17, 18.6].forEach(x => { kurna(x, 2.6); }); pool(15, 15, 4, 2.4, '#57a9b4');
    c.fillStyle = '#3b332c'; c.fillRect(9.4, 16.4, 2.2, 1.3); for (let i = 0; i < 12; i++) { c.fillStyle = pick(r, ['#ff8a2e', '#ffc04a', '#d8481a']); c.beginPath(); c.arc(between(r, 9.7, 11.3), between(r, 16.7, 17.4), .16, 0, TAU); c.fill(); } glow(c, 10.5, 16.8, 2.6, '255,150,60', .5); for (let i = 0; i < 5; i++) { c.fillStyle = '#7a5632'; c.fillRect(9.3, 14 + i * .28, 1.1, .2); }
    shelf(c, 9.25, 2.25, 2.5, .6, r); crate(c, 11.4, 6.3, .65, .1); barrel(c, 11.4, 5.4, .3); barrel(c, 9.6, 6.4, .3); [[9.5, 7.6], [11.5, 7.6], [9.5, 12.4], [11.5, 12.4]].forEach(p => pillar(c, p[0], p[1], .28, '#d9d0bd'));
    for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(255,255,255,.13)'; blobPath(c, between(r, 12.8, 21.2), between(r, 3, 17), between(r, 1, 2.2), between(r, .6, 1.3), r, 10); c.fill(); }
    lamp(c, 1.4, 8.2); lamp(c, 1.4, 11.8);
  } };

  T.canal = { n: 'Kanal', w: 28, h: 20, draw(c, r, W, H, cell, v) {
    mirror(c, r, W); const lights = []; cobble(c, 0, 0, W, H, '#9b9282', r);
    [[-1, 5], [H - 4, 5]].forEach(([y, h], i) => { let x = 0; while (x < W) { const w = Math.min(Math.round(between(r, 4, 7)), W - x < 7 ? W - x : 9); if (Math.abs(x + w / 2 - 14) > w / 2 + 1.9) { roofHouse(c, x, y, w - .06, h, pick(r, ['#8a4a32', '#6a6a72', '#7a5a3a', '#96603a', '#5f6f7a']), r); const d = x + Math.floor(w / 2); c.fillStyle = '#4a321c'; c.fillRect(d, i ? y - .14 : y + h - .14, 1, .28); if (r() < .6) lights.push([d + .5, i ? y - .5 : y + h + .5, 2.6]); } x += w; } });
    shadowed(c, sb(.5), 0, 0, 'rgba(0,10,15,.8)', () => { c.fillStyle = '#4e483f'; c.fillRect(-1, 7, W + 2, 6); }); c.fillStyle = texture(c, cell, '#3f6a63', ['#4d7c73', '#315650', '#5f8f86'], .07, 'canal'); c.fillRect(0, 7, W, 6); clipRect(c, 0, 8, W, 4, () => waves(c, r, W, H, 90));
    [[7, 1], [12, 0]].forEach(([y, up]) => { shadowed(c, sb(.2), 0, sb(up ? .15 : -.1), null, () => { c.fillStyle = '#6e685c'; c.fillRect(0, y, W, 1); }); flagstones(c, 0, y, W, 1, '#857d6e', r, 1); }); [6.72, 13].forEach(y => { for (let x = 0; x < W; x++) { c.fillStyle = shade('#b0a793', between(r, -.1, .08)); c.fillRect(x + .02, y, .96, .28); } });
    [[4, 5.4, 1], [22, 5.4, 1], [6, 13, 0], [20, 13, 0]].forEach(([x, y, up]) => stairs(c, x, up ? 6 : 13, 2, 1, false, up ? '#a89f8c' : '#a89f8c')); // rıhtımdan su kenarına inen merdivenler
    [[9.2, 7], [18, 7], [2, 13], [25, 13]].forEach(([x, y]) => { c.fillStyle = '#1d2422'; c.beginPath(); c.arc(x, y, .62, y < 10 ? 0 : Math.PI, y < 10 ? Math.PI : TAU); c.fill(); c.fillStyle = '#7d868a'; for (let k = -2; k <= 2; k++) c.fillRect(x + k * .22 - .03, y < 10 ? y : y - .55, .06, .55); c.fillStyle = 'rgba(90,130,90,.6)'; c.fillRect(x - .3, y < 10 ? 8 : 11.5, .6, .5); });
    // taş köprü
    shadowed(c, sb(.8), sb(.3), sb(.2), 'rgba(0,0,0,.75)', () => { c.fillStyle = '#5f574b'; c.fillRect(11.7, 5.6, 4.6, 8.8); }); clipRect(c, 12, 5.6, 4, 8.8, () => { flagstones(c, 12, 5, 4, 10, '#a79d8a', r, 1); }); c.fillStyle = 'rgba(255,250,230,.1)'; c.fillRect(12, 9, 4, 2); [11.66, 16].forEach(x => { for (let y = 5.6; y < 14.4; y += 1) { c.fillStyle = shade('#8a8171', between(r, -.1, .1)); c.fillRect(x, y + .02, .34, .94); } }); [[11.8, 5.6], [16.2, 5.6], [11.8, 14.4], [16.2, 14.4]].forEach(p => { pillar(c, p[0], p[1], .38, '#b0a692'); torch(c, p[0], p[1], 1.6); lights.push([p[0], p[1], 3.6]); });
    boat(c, 7.6, 10.4, 3.4, 1.4, between(r, -.1, .1)); boat(c, 21.6, 9, 3, 1.3, Math.PI + between(r, -.1, .1)); boat(c, 24.6, 11.2, 2.8, 1.2, between(r, -.2, .2)); [[2.4, 7.5], [3.2, 7.5], [19.6, 12.5], [20.5, 12.5], [10.3, 12.5]].forEach((p, i) => i % 2 ? crate(c, p[0], p[1], .65, .1) : barrel(c, p[0], p[1], .3)); sacks(c, 17.2, 12.3, r, 3);
    for (let k = 0; k < 9; k++) { const x = Math.floor(between(r, 0, W)) + .5, y = pick(r, [5.4, 14.6]); if (Math.abs(x - 14) < 3.4) continue; r() < .5 ? barrel(c, x, y, .28) : crate(c, x, y, .55, between(r, -.3, .3)); } [[1.5, 6], [9.5, 6], [25.5, 6], [1.5, 14.2], [23.5, 14.2]].forEach(p => { lamp(c, p[0], p[1]); lights.push([p[0], p[1], 4]); });
    if (v === 'night') night(c, W, H, lights);
  } };

  T.roofs = { n: 'Şehir çatıları', w: 30, h: 22, draw(c, r, W, H, cell, v) {
    cobble(c, 0, 0, W, H, '#6d675d', r); c.fillStyle = 'rgba(10,12,20,.42)'; c.fillRect(0, 0, W, H); const lights = [], rows = [[0, 6], [8, 6], [16, 6]], B = [];
    for (let k = 0; k < 12; k++) { const x = between(r, 1, W - 1), y = pick(r, [6.6, 7.4, 14.6, 15.4]); r() < .5 ? barrel(c, x, y, .26) : crate(c, x, y, .5, r()); }
    rows.forEach(([y, h], j) => { let x = j === 1 ? -1 : 0; while (x < W) { let w = Math.round(between(r, 5, 8)); if (W - x - w < 5) w = W - x + 1; B.push({ x, y, w, h, j, flat: r() < .3 }); x += w + (r() < .55 ? 2 : 1); } });
    B.forEach(b => { if (b.flat) { shadowed(c, sb(.35), sb(.22), sb(.3), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#6f685c'; c.fillRect(b.x, b.y, b.w, b.h); }); flagstones(c, b.x + .3, b.y + .3, b.w - .6, b.h - .6, '#9d9483', r, 1); c.strokeStyle = '#857c6d'; c.lineWidth = .3; c.strokeRect(b.x + .15, b.y + .15, b.w - .3, b.h - .3); } else gable(c, b.x, b.y, b.w, b.h, pick(r, ['#9a4f37', '#7c5438', '#66707c', '#a2673c', '#84503e']), r, b.w >= b.h); });
    B.forEach(b => { const cx = b.x + b.w / 2, cy = b.y + b.h / 2; if (b.flat) { const k = r(); if (k < .4) { shadowed(c, sb(.15), sb(.1), sb(.14), null, () => { c.fillStyle = '#6b4a2a'; c.fillRect(cx - 1, cy - 1, 2, 1.6); }); planks(c, cx - .9, cy - .9, 1.8, 1.4, '#8f6b40', r); [[-1.6, 1.4], [-.8, 1.7], [1.4, 1.2]].forEach(q => { c.fillStyle = '#dfe3e6'; c.beginPath(); c.ellipse(cx + q[0], cy + q[1], .16, .09, r() * 3, 0, TAU); c.fill(); }); } else { for (let i = 0; i < 3; i++) { c.fillStyle = '#5a3c22'; c.fillRect(b.x + .8 + i * 1.3, b.y + .8, 1, .8); bush(c, b.x + 1.3 + i * 1.3, b.y + 1.2, .4, r, '#5a8a42'); } table(c, cx, cy + .8, 1.2, 1.2, true); chair(c, cx - 1, cy + .8); chair(c, cx + 1, cy + .8); } shadowed(c, sb(.1), sb(.06), sb(.08), null, () => { c.fillStyle = '#6a4a2a'; c.fillRect(b.x + b.w - 1.8, b.y + b.h - 1.8, 1, 1); }); c.strokeStyle = '#3a2816'; c.lineWidth = .06; c.strokeRect(b.x + b.w - 1.7, b.y + b.h - 1.7, .8, .8); }
      else { const n = 1 + (r() < .5 ? 1 : 0); for (let i = 0; i < n; i++) { const px = Math.max(.8, Math.min(W - .8, b.x + between(r, 1, b.w - 1))), py = b.y + pick(r, [1, b.h - 1.4]); shadowed(c, sb(.2), sb(.16), sb(.22), null, () => { c.fillStyle = '#7b4b3a'; c.fillRect(px - .45, py - .45, .9, .9); }); c.fillStyle = '#2a211c'; c.fillRect(px - .24, py - .24, .48, .48); for (let k = 0; k < 3; k++) { c.fillStyle = `rgba(225,225,225,${.16 - k * .04})`; c.beginPath(); c.arc(px + .3 + k * .45, py - .3 - k * .4, .3 + k * .16, 0, TAU); c.fill(); } } if (r() < .6) { const px = cx + between(r, -1, 1), py = b.y + pick(r, [1.2, b.h - 2.2]); c.fillStyle = '#4a3826'; c.fillRect(px - .6, py, 1.2, .9); c.fillStyle = '#f0cf7a'; c.fillRect(px - .48, py + .1, .42, .7); c.fillRect(px + .06, py + .1, .42, .7); lights.push([px, py + .45, 3]); } } });
    // çatıdan çatıya kalaslar ve çamaşır ipleri
    B.forEach((b, i) => { const n = B[i + 1]; if (n && n.j === b.j && n.x - b.x - b.w >= 1) { const y = b.y + 1 + Math.floor(r() * 3); plankWay(c, b.x + b.w - .6, y, n.x - b.x - b.w + 1.2, 1, r); } if (b.j < 2 && b.x + b.w > 1 && r() < .62) { const x = Math.max(0, b.x) + 1 + Math.floor(r() * 2); if (B.some(q => q.j === b.j + 1 && q.x <= x && q.x + q.w >= x + 1)) { plankWay(c, x, b.y + b.h - .6, 1, 3.2, r); return; } } if (b.j < 2) { const x = b.x + b.w - 1.6; c.strokeStyle = '#d9cfae'; c.lineWidth = .05; c.beginPath(); c.moveTo(x, b.y + b.h - .2); c.lineTo(x, b.y + b.h + 2.2); c.stroke(); for (let k = 0; k < 3; k++) { c.fillStyle = pick(r, ['#e9e1cd', '#a33a2a', '#4f7a9a', '#d3a94a']); c.fillRect(x - .3, b.y + b.h + .1 + k * .62, .6, .46); } } });
    for (let k = 0; k < 3; k++) { const x = between(r, 3, W - 3); lights.push([x, k % 2 ? 7 : 15, 3.4]); lamp(c, x, k % 2 ? 7 : 15); }
    if (v === 'night') night(c, W, H, lights, 'rgba(14,22,60,.46)');
  } };

  T.gate = { n: 'Şehir kapısı', w: 30, h: 22, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow', siege = v === 'siege'; snow ? outdoor(c, W, H, cell, '#e4eaee', ['#ffffff', '#c9d4dc', '#b4c2cc'], 'snowtop') : outdoor(c, W, H, cell, siege ? '#6b6a42' : '#5f7d3a', siege ? ['#7b774c', '#565633', '#857a55'] : GRASS, 'gategrass' + (v || ''));
    cobble(c, 0, 0, W, 9, snow ? '#c2cad0' : '#9b9282', r); path(c, [[15, 8], [15, H + 1]], 3.6, snow ? '#cbd4da' : '#a08560');
    [[-1, -1, 7, 5], [7, -1, 5, 5], [18, -1, 6, 5], [24, -1, 7, 5]].forEach(b => { roofHouse(c, b[0], b[1], b[2] - .06, b[3], pick(r, ['#8a4a32', '#7a5a3a', '#6a6a72', '#9a6a3a']), r); if (snow) snowRoof(c, { x: b[0], y: b[1], w: b[2] - .06, h: b[3] }, r); });
    if (!siege) { const m = Math.floor(r() * 1e6); water(c, () => { c.beginPath(); c.moveTo(-1, 16.2); for (let x = 0; x <= W + 1; x++) c.lineTo(x, 16.2 + Math.sin(x * .7 + m) * .14); for (let x = W + 1; x >= -1; x--) c.lineTo(x, 18.8 + Math.sin(x * .6 + m) * .14); c.closePath(); }, W, H, cell, snow ? '#7fa9bd' : '#3f6f7c'); plankWay(c, 13, 15, 4, 4.4, r); c.strokeStyle = '#4a4d50'; c.lineWidth = .09; [13.1, 16.9].forEach(x => { c.beginPath(); c.moveTo(x, 13.6); c.lineTo(x, 19); c.stroke(); }); }
    // sur
    const st = snow ? '#8f979d' : '#8a8274'; shadowed(c, sb(.7), sb(.15), sb(.5), 'rgba(0,0,0,.65)', () => { c.fillStyle = shade(st, -.3); c.fillRect(-1, 9, W + 2, 4); }); flagstones(c, 0, 9.5, W, 3, shade(st, .12), r, 1); c.fillStyle = shade(st, -.12); c.fillRect(0, 9, W, .5); c.fillRect(0, 12.5, W, .5); merlons(c, 0, W, 12.45, .55, shade(st, .05)); for (let x = 0; x < W; x += 2) { c.fillStyle = shade(st, .08); c.fillRect(x + .1, 9.05, 1.8, .3); }
    // geçit ve kuleler
    c.fillStyle = '#5c554a'; c.fillRect(13, 8.7, 4, 4.6); flagstones(c, 13, 9, 4, 4, '#857d6e', r, 1); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(13, 9, 4, 4); c.fillStyle = '#26262a'; c.fillRect(13, 12.3, 4, .22); for (let x = 13.2; x < 17; x += .4) { c.fillStyle = '#9ba1a6'; c.beginPath(); c.arc(x, 12.41, .12, 0, TAU); c.fill(); }
    [[13.02, 9.1, -1.2], [16.98, 9.1, Math.PI + 1.2]].forEach(([x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a); shadowed(c, sb(.12), sb(.06), sb(.1), null, () => { c.fillStyle = '#6a4a2a'; c.fillRect(0, -.14, 1.9, .28); }); c.fillStyle = '#3a3c3e'; [.4, 1.2].forEach(k => c.fillRect(k, -.16, .16, .32)); c.restore(); });
    [8, 17].forEach(x => { shadowed(c, sb(.6), sb(.25), sb(.45), 'rgba(0,0,0,.65)', () => { c.fillStyle = shade(st, -.22); c.fillRect(x, 8, 5, 6); }); flagstones(c, x + .6, 8.6, 3.8, 4.8, shade(st, .2), r, 1); merlons(c, x, x + 5, 13.5, .55, shade(st, .05)); merlons(c, x, x + 5, 7.95, .55, shade(st, .05)); [x, x + 4.45].forEach(p => { for (let y = 8.8; y < 13; y += 1) { c.fillStyle = shade(st, .1); c.fillRect(p, y, .55, .6); } }); c.fillStyle = '#4a3826'; c.fillRect(x + 2, 9, 1, 1); c.strokeStyle = '#2f2216'; c.lineWidth = .07; c.strokeRect(x + 2, 9, 1, 1); c.fillStyle = '#8a6236'; for (let k = 0; k < 4; k++) c.fillRect(x + 2.15, 9.12 + k * .22, .7, .08); brazier(c, x + 2.5, 12); });
    // surlara çıkan merdivenler, muhafız yeri
    stairs(c, 3, 7, 3, 2, true, '#a89f8c'); stairs(c, 24, 7, 3, 2, true, '#a89f8c'); stall(c, 18.6, 5.2, 2.4, 1.3, '#2f5d8a'); rack(c, 9.4, 6.6, 1.8, r); barrel(c, 11.8, 6.6, .32); crate(c, 11.8, 5.6, .7, .1); [[12.3, 7.6], [17.7, 7.6]].forEach(p => lamp(c, p[0], p[1]));
    if (siege) {
      for (let k = 0; k < 7; k++) { const x = between(r, 1, W - 1), y = between(r, 15, 21), q = between(r, .6, 1.1); if (Math.abs(x - 15) < 2.6) continue; c.fillStyle = '#4a422c'; blobPath(c, x, y, q, q * .8, r, 10); c.fill(); c.fillStyle = '#383221'; blobPath(c, x, y, q * .6, q * .45, r, 9); c.fill(); }
      [[4.4, .1], [22.8, -.08], [26.4, .06]].forEach(([x, a]) => { c.save(); c.translate(x, 14.6); c.rotate(a); shadowed(c, sb(.2), sb(.15), sb(.2), null, () => { c.fillStyle = '#6b4a28'; c.fillRect(-.5, -2.4, .16, 4.2); c.fillRect(.34, -2.4, .16, 4.2); for (let k = 0; k < 9; k++) c.fillRect(-.5, -2.2 + k * .46, 1, .12); }); c.restore(); });
      c.save(); c.translate(15, 16.6); shadowed(c, sb(.3), sb(.2), sb(.3), null, () => { c.fillStyle = '#5a3e24'; c.fillRect(-1.3, -1.8, 2.6, 3.6); }); planks(c, -1.15, -1.65, 2.3, 3.3, '#80603a', r); c.fillStyle = '#4a321c'; c.fillRect(-.3, -2.9, .6, 4); c.fillStyle = '#8b9298'; c.fillRect(-.36, -3.1, .72, .5); c.restore();
      [[3, 19.4], [26.5, 19]].forEach(([x, y]) => { shadowed(c, sb(.25), sb(.15), sb(.2), null, () => { c.fillStyle = '#6b4a2a'; c.fillRect(x - 1, y - 1.3, .24, 2.6); c.fillRect(x + .76, y - 1.3, .24, 2.6); c.fillRect(x - 1, y - .9, 2, .24); c.fillRect(x - 1, y + .8, 2, .24); }); c.strokeStyle = '#8a6236'; c.lineWidth = .2; c.beginPath(); c.moveTo(x, y + 1); c.lineTo(x, y - 1.5); c.stroke(); c.fillStyle = '#5c544a'; c.beginPath(); c.arc(x, y - 1.5, .34, 0, TAU); c.fill(); }); campfire(c, 9.4, 19); campfire(c, 20.8, 20); for (let k = 0; k < 14; k++) rock(c, between(r, 0, W), between(r, 13.6, 15), between(r, .18, .36), r, '#8a8274'); [[6.8, 11], [22.6, 11.2]].forEach(p => { torch(c, p[0], p[1], 2.4); c.fillStyle = '#ff8a2e'; blobPath(c, p[0], p[1], .5, .4, r, 8); c.fill(); c.fillStyle = '#ffd36a'; blobPath(c, p[0], p[1], .25, .2, r, 7); c.fill(); });
    } else { cart(c, 14.4, 20.6, Math.PI / 2, r); horse(c, 15.7, 20.2, -Math.PI / 2, '#8a5a34'); scatterTrees(c, r, W, H, 16, (x, y) => y < 20 || Math.abs(x - 15) < 3.6, snow ? 'snow' : 'tree'); for (let k = 0; k < 8; k++) { const x = between(r, 0, W); if (Math.abs(x - 15) > 3) bush(c, x, between(r, 14.4, 15.4), between(r, .25, .45), r, snow ? '#7f9a86' : '#4c7a3a'); } }
    if (v === 'night') night(c, W, H, [[10.5, 12, 5], [19.5, 12, 5], [12.3, 7.6, 3.6], [17.7, 7.6, 3.6]]);
  } };

  T.tower = { n: 'Kule katları', w: 26, h: 26, draw(c, r, W, H, cell) {
    c.fillStyle = texture(c, cell, '#3d434b', ['#4b525b', '#30353c', '#565e68'], .1, 'towerbg'); c.fillRect(0, 0, W, H); const R = 5, C = [[6.5, 6.5], [19.5, 6.5], [6.5, 19.5], [19.5, 19.5]];
    C.forEach(([x, y], f) => {
      const roof = f === 3; shadowed(c, sb(.7), sb(.3), sb(.4), 'rgba(0,0,0,.7)', () => { c.fillStyle = '#5a5349'; c.beginPath(); c.arc(x, y, R + 1, 0, TAU); c.fill(); }); c.fillStyle = '#8b8375'; c.beginPath(); c.arc(x, y, R + .85, 0, TAU); c.fill(); c.strokeStyle = '#5a5349'; c.lineWidth = .05; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.lineTo(x + Math.cos(a) * (R + .85), y + Math.sin(a) * (R + .85)); c.stroke(); }
      c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip(); if (f === 0 || roof) { c.fillStyle = '#5d574c'; c.fillRect(x - R, y - R, R * 2, R * 2); flagstones(c, Math.floor(x - R), Math.floor(y - R), R * 2 + 1, R * 2 + 1, roof ? '#a09786' : '#918a7b', r, 1); } else planks(c, x - R, y - R, R * 2, R * 2, f === 1 ? '#9c7548' : '#7d5a38', r, f === 2); c.strokeStyle = 'rgba(0,0,0,.32)'; c.lineWidth = .7; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); c.restore();
      if (roof) for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; c.save(); c.translate(x + Math.cos(a) * (R + .45), y + Math.sin(a) * (R + .45)); c.rotate(a); shadowed(c, sb(.12), sb(.05), sb(.1), null, () => { c.fillStyle = '#a89f8e'; c.fillRect(-.42, -.55, .84, 1.1); }); c.restore(); } else for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + (f ? .4 : .9); c.save(); c.translate(x + Math.cos(a) * (R + .42), y + Math.sin(a) * (R + .42)); c.rotate(a); c.fillStyle = '#2c2824'; c.fillRect(-.44, -.16, .88, .32); c.fillStyle = '#a9d3e2'; c.fillRect(-.36, -.07, .72, .14); c.restore(); }
      f < 3 ? spiral(c, x + 2.5, y - 2.5, 1.2) : (shadowed(c, sb(.12), sb(.06), sb(.1), null, () => { c.fillStyle = '#6a4a2a'; c.fillRect(x + 1.7, y - 3.3, 1.6, 1.6); }), c.strokeStyle = '#3a2816', c.lineWidth = .08, c.strokeRect(x + 1.85, y - 3.15, 1.3, 1.3));
      if (f === 0) { door(c, x - 1, y + R + .4, 'h', 2); table(c, x - 1.6, y + .4, 2, 1.2); [[-.5, -.9], [.5, -.9], [-.5, .9], [.5, .9]].forEach(p => chair(c, x - 1.6 + p[0], y + .4 + p[1])); rack(c, x - 3.6, y - 2.4, 1.7, r); barrel(c, x + 3.4, y + 1.6, .32); barrel(c, x + 3.6, y + .8, .32); crate(c, x + 2.8, y + 2.6, .7, .3); torch(c, x - 1.6, y + 4.4, 1.8); torch(c, x + 1.6, y + 4.4, 1.8); rug(c, x - .8, y + 2.6, 1.6, 2, '#7a2f2a'); }
      if (f === 1) { [[-3.6, -1.6], [-3.6, .6], [-1.6, 2]].forEach((p, i) => bed(c, x + p[0], y + p[1], i < 2 ? 2 : 1, i < 2 ? 1 : 2, pick(r, ['#8a3a4a', '#3f6a8a', '#4f7a4a']))); chest(c, x - 1.1, y - 1.1, 1.57); chest(c, x - 1.1, y + 1.1, 1.57); chest(c, x - .2, y + 4, 0); table(c, x + 2.4, y + 1.6, 1.4, 1.4, true); [[-1, 0], [1, 0], [0, 1]].forEach(p => chair(c, x + 2.4 + p[0], y + 1.6 + p[1])); c.fillStyle = '#5a5048'; c.fillRect(x - .9, y - 4.7, 1.8, .7); c.fillStyle = '#ff9a3a'; c.fillRect(x - .45, y - 4.5, .9, .35); glow(c, x, y - 3.9, 2.2, '255,170,80', .5); }
      if (f === 2) { for (let i = 0; i < 9; i++) { const a = Math.PI * .28 + i * .47; c.save(); c.translate(x + Math.cos(a) * 4.45, y + Math.sin(a) * 4.45); c.rotate(a + Math.PI / 2); shelf(c, -.95, -.35, 1.9, .7, r); c.restore(); } c.fillStyle = '#4b5a86'; c.beginPath(); c.arc(x - .4, y + .5, 1.9, 0, TAU); c.fill(); sigil(c, x - .4, y + .5, 1.6, '#a9e4ff', pick(r, [5, 6, 7])); table(c, x - 1.2, y - 2.6, 2, 1); chair(c, x - 1.2, y - 1.8); candle(c, x - .6, y - 2.7); crystal(c, x + 2.6, y + 1.4, .45, r, '#9a7ae0'); }
      if (roof) { brazier(c, x, y + .4); shadowed(c, sb(.2), sb(.14), sb(.2), null, () => { c.save(); c.translate(x - 2.6, y - 1.2); c.rotate(-.7); c.fillStyle = '#5a3e24'; c.fillRect(-.9, -.16, 1.8, .32); c.fillStyle = '#c69a3e'; c.fillRect(.7, -.22, .5, .44); c.restore(); }); crate(c, x - 2.4, y + 2.6, .7, .2); crate(c, x - 1.5, y + 3.2, .6, .5); rack(c, x + 1.4, y + 2.8, 1.6, r); for (let i = 0; i < 9; i++) { c.fillStyle = '#6f6a62'; c.beginPath(); c.arc(x + 3.2 + (i % 3) * .32, y + .2 + Math.floor(i / 3) * .3, .16, 0, TAU); c.fill(); } }
      // kat sırası: duvarın altında 1-4 nokta
      for (let i = 0; i <= f; i++) { c.fillStyle = '#e2bf6e'; c.beginPath(); c.arc(x - f * .3 + i * .6, y - R - 1.15 + (f > 1 ? 0 : 0), .16, 0, TAU); c.fill(); }
    });
  } };

  T.hall = { n: 'Zindan odası', w: 24, h: 18, draw(c, r, W, H, cell, v) {
    const g = grid0(W, H); carve(g, 3, 2, 18, 13); carve(g, 0, 8, 3, 2); carve(g, 21, 8, 3, 2); if (v === 'trap') carve(g, 11, 15, 2, 3); [[3, 2], [20, 2], [3, 14], [20, 14]].forEach(([x, y]) => carve(g, x, y, 1, 1, 0));
    const base = v === 'treasure' ? '#a2937a' : v === 'ritual' ? '#6f6874' : '#8f8778';
    drawRooms(c, g.map(q => q.map(Boolean)), W, H, cell, () => { flagstones(c, 0, 0, W, H, base, r, 1); c.fillStyle = texture(c, cell, 'rgba(0,0,0,0)', ['#4a4336', '#b5a98f'], .05, 'halldirt'); c.fillRect(0, 0, W, H); }, v === 'ritual' ? '#2c2833' : '#37302a');
    c.fillStyle = '#5c544a'; if (v !== 'treasure') { door(c, 3, 8, 'v', 2); door(c, 21, 8, 'v', 2); }
    const rubble = n => { for (let k = 0; k < n; k++) rock(c, between(r, 4, 20), between(r, 3, 14), between(r, .1, .2), r, '#857b6a'); };
    if (v === 'treasure') {
      // yuvarlak kasa kapısı
      shadowed(c, sb(.25), sb(.1), sb(.12), null, () => { c.fillStyle = '#5b6268'; c.fillRect(2.6, 7.7, .8, 2.6); }); c.fillStyle = '#8d969d'; c.beginPath(); c.arc(3, 9, .85, 0, TAU); c.fill(); c.strokeStyle = '#43494e'; c.lineWidth = .12; c.beginPath(); c.arc(3, 9, .55, 0, TAU); c.stroke(); for (let i = 0; i < 3; i++) { const a = i / 6 * TAU; c.beginPath(); c.moveTo(3 + Math.cos(a) * .7, 9 + Math.sin(a) * .7); c.lineTo(3 - Math.cos(a) * .7, 9 - Math.sin(a) * .7); c.stroke(); } door(c, 21, 8, 'v', 2);
      rug(c, 5, 7.6, 13.5, 2.8, '#7a2f2a'); [[8, 4.6, 2.3, 1.4], [15.6, 4.4, 2.6, 1.5], [7.6, 12.4, 2.4, 1.4], [16, 12.3, 2.7, 1.5]].forEach(q => coins(c, q[0], q[1], q[2], q[3], r, 130)); [[5.2, 4.5], [11.8, 3], [12.2, 13.9], [19, 5.8], [5, 13], [19.2, 11.2]].forEach((p, i) => chest(c, p[0], p[1], i * .4)); [[10.5, 5.6], [13.5, 5.6], [10.5, 12.4], [13.5, 12.4]].forEach(p => pillar(c, p[0], p[1], .5, '#c9b994'));
      shadowed(c, sb(.25), sb(.1), sb(.16), null, () => { c.fillStyle = '#b8ab92'; c.fillRect(11, 8, 2, 2); }); c.fillStyle = '#d6cbb3'; c.fillRect(11.25, 8.25, 1.5, 1.5); crystal(c, 12, 9, .55, r, '#e0506a'); [[4.6, 6.6], [4.6, 11.4], [19.6, 7], [19.6, 13.3]].forEach(p => statue(c, p[0], p[1], '#b7a06a')); for (let i = 0; i < 5; i++) { const x = 9.6 + i * 1.2; c.fillStyle = pick(r, ['#5f86a8', '#a5523c', '#c9b48a']); shadowed(c, sb(.08), sb(.05), sb(.08), null, () => { c.beginPath(); c.arc(x, 2.55, .24, 0, TAU); c.fill(); }); c.fillStyle = '#2a211c'; c.beginPath(); c.arc(x, 2.55, .1, 0, TAU); c.fill(); }
      [[4.5, 3.5], [19.5, 3.5]].forEach(p => brazier(c, p[0], p[1]));
    } else if (v === 'ritual') {
      c.fillStyle = 'rgba(30,16,36,.4)'; c.beginPath(); c.arc(12, 8.5, 5.2, 0, TAU); c.fill(); sigil(c, 12, 8.5, 4.6, '#ff5a6a', pick(r, [5, 6, 7])); c.strokeStyle = 'rgba(150,24,34,.75)'; c.lineWidth = .16; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .78; c.beginPath(); c.moveTo(12, 8.5); c.quadraticCurveTo(12 + Math.cos(a + .2) * 2.6, 8.5 + Math.sin(a + .2) * 2.6, 12 + Math.cos(a) * 4.8, 8.5 + Math.sin(a) * 4.8); c.stroke(); }
      shadowed(c, sb(.3), sb(.14), sb(.2), null, () => { c.fillStyle = '#4c4654'; c.fillRect(10.8, 7.9, 2.4, 1.2); }); c.fillStyle = '#7d7688'; c.fillRect(10.95, 8.02, 2.1, .9); c.fillStyle = 'rgba(150,24,34,.7)'; blobPath(c, 12.1, 8.5, .6, .28, r, 8); c.fill(); c.fillStyle = '#c9ced2'; c.fillRect(12.4, 8.3, .55, .09);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3; candle(c, 12 + Math.cos(a) * 4.6, 8.5 + Math.sin(a) * 4.6); } [[5, 3.6], [19, 3.6], [5, 13.4], [19, 13.4]].forEach(p => brazier(c, p[0], p[1], '190,110,255')); [[6.6, 5.4], [17.4, 5.4], [6.6, 11.6], [17.4, 11.6]].forEach(p => pillar(c, p[0], p[1], .55, '#837c90'));
      [[8, 2.4], [14, 2.4]].forEach(([x, y]) => { c.fillStyle = '#2a2622'; c.fillRect(x, y, 2, 1.6); straw(c, x + .1, y + .1, 1.8, 1.4, r); c.fillStyle = '#7f868b'; for (let k = 0; k <= 5; k++) c.fillRect(x + k * .4 - .03, y, .06, 1.6); c.fillRect(x, y + 1.54, 2, .1); }); shelf(c, 7, 14.2, 3, .6, r); table(c, 15.4, 14, 2.4, 1); bones(c, 15, 14, r); candle(c, 16.2, 13.9); statue(c, 12, 3.2, '#6d677d'); bones(c, 8.8, 3.2, r);
    } else if (v === 'trap') {
      const pit = (x, y, w, h, open) => { if (open) { c.fillStyle = '#1c1815'; c.fillRect(x + .06, y + .06, w - .12, h - .12); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = .12; c.strokeRect(x + .06, y + .06, w - .12, h - .12); for (let j = 0; j < h * 2; j++) for (let i = 0; i < w * 2; i++) { const p = x + .28 + i * .5, q = y + .38 + j * .5; c.fillStyle = '#a7adb1'; c.beginPath(); c.moveTo(p - .09, q + .1); c.lineTo(p, q - .22); c.lineTo(p + .09, q + .1); c.fill(); } } else { c.strokeStyle = 'rgba(30,22,16,.75)'; c.lineWidth = .07; c.strokeRect(x + .08, y + .08, w - .16, h - .16); c.beginPath(); c.moveTo(x + w / 2, y + .08); c.lineTo(x + w / 2, y + h - .08); c.stroke(); } };
      pit(6, 7, 2, 4, true); pit(11, 4, 2, 2, false); pit(11, 11, 2, 2, false); pit(16, 7, 2, 4, false); plankWay(c, 5.7, 8.05, 2.6, .9, r);
      [[9, 9], [10, 7], [13, 9], [14, 10], [9, 12], [15, 5], [14, 13], [8, 4]].forEach(p => { c.fillStyle = 'rgba(190,150,80,.55)'; c.fillRect(p[0] + .12, p[1] + .12, .76, .76); c.strokeStyle = 'rgba(60,40,18,.7)'; c.lineWidth = .06; c.strokeRect(p[0] + .2, p[1] + .2, .6, .6); });
      for (let x = 6; x < 19; x += 3) { [2, 15].forEach(y => { if (y === 15 && x === 12) return; c.fillStyle = '#17130f'; c.fillRect(x + .25, y - .12, .5, .3); }); } for (let i = 0; i < 9; i++) { const x = between(r, 5, 19), y = between(r, 3, 14); c.save(); c.translate(x, y); c.rotate(between(r, 1.2, 1.9)); c.fillStyle = '#6a4a2a'; c.fillRect(-.35, -.03, .7, .06); c.fillStyle = '#c5cacd'; c.fillRect(.3, -.06, .14, .12); c.restore(); }
      [[9.5, 5.5], [14.5, 5.5], [9.5, 11.5], [14.5, 11.5]].forEach(p => { pillar(c, p[0], p[1], .5, '#a89f8e'); }); c.strokeStyle = 'rgba(20,16,12,.7)'; c.lineWidth = .1; c.beginPath(); c.moveTo(13, 7.05); c.lineTo(16, 7.05); c.stroke(); [[13.7, 7.05], [15.2, 7.05]].forEach(p => { shadowed(c, sb(.15), sb(.1), sb(.16), null, () => { c.fillStyle = '#b9bec2'; c.beginPath(); c.arc(p[0], p[1] + .3, .5, 0, Math.PI); c.fill(); }); });
      chest(c, 19.4, 8, 0); statue(c, 19.5, 5); statue(c, 19.5, 12.4); bones(c, 7, 12, r); bones(c, 16.6, 4, r); [[4.4, 4], [4.4, 13], [18.6, 2.4], [18.6, 14.5]].forEach(p => torch(c, p[0], p[1], 2.2)); rubble(8);
    } else {
      [[6.5, 5], [11.99, 5], [17.5, 5], [6.5, 12], [11.99, 12], [17.5, 12]].forEach(([x, y]) => { shadowed(c, sb(.2), sb(.12), sb(.16), null, () => { c.fillStyle = '#6f685c'; c.fillRect(x - .7, y - .7, 1.4, 1.4); }); pillar(c, x, y, .55, '#b5ac9a'); });
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(12, 8.5, 1.9, 0, TAU); c.fill(); c.fillStyle = '#191614'; c.beginPath(); c.arc(12, 8.5, 1.5, 0, TAU); c.fill(); c.strokeStyle = '#7d868a'; c.lineWidth = .1; c.beginPath(); c.arc(12, 8.5, 1.5, 0, TAU); c.stroke(); c.save(); c.beginPath(); c.arc(12, 8.5, 1.5, 0, TAU); c.clip(); for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(12 + k * .42, 7); c.lineTo(12 + k * .42, 10); c.moveTo(10.5, 8.5 + k * .42); c.lineTo(13.5, 8.5 + k * .42); c.stroke(); } c.restore();
      [[4.6, 5.5], [4.6, 11.5], [19.4, 5.5], [19.4, 11.5]].forEach(p => statue(c, p[0], p[1])); for (let k = 0; k < 7; k++) { const x = between(r, 5, 19), y = pick(r, [3, 3.6, 13.4, 14]); r() < .5 ? barrel(c, x, y, .3) : crate(c, x, y, .62, between(r, -.3, .3)); } chest(c, 12, 2.7, 0); [[9.2, 2.3], [14.8, 2.3], [4.3, 3.5], [19.7, 3.5], [4.3, 13.5], [19.7, 13.5]].forEach(p => torch(c, p[0], p[1], 2.3)); bones(c, 8.4, 9.2, r); bones(c, 15.4, 8, r); rubble(14);
      c.strokeStyle = 'rgba(30,24,18,.5)'; c.lineWidth = .05; for (let k = 0; k < 6; k++) { let x = between(r, 4, 20), y = between(r, 3, 14); c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 4; i++) { x += between(r, -.8, .8); y += between(r, -.6, .6); c.lineTo(x, y); } c.stroke(); }
    }
  } };

  T.tomb = { n: 'Mezar odası', w: 22, h: 20, draw(c, r, W, H, cell, v) {
    const pyr = v === 'pyramid', g = grid0(W, H); carve(g, 5, 2, 12, 11); carve(g, 8, 14, 6, 3); carve(g, 10, 13, 2, 1); carve(g, 10, 17, 2, 3); [[1, 3], [1, 8], [18, 3], [18, 8]].forEach(([x, y]) => { carve(g, x, y, 3, 4); carve(g, x < 5 ? 4 : 17, y + 1, 1, 2); });
    const base = pyr ? '#c9ab72' : '#837d72'; drawRooms(c, g.map(q => q.map(Boolean)), W, H, cell, () => { flagstones(c, 0, 0, W, H, base, r, 1); c.fillStyle = texture(c, cell, 'rgba(0,0,0,0)', pyr ? ['#e6cd98', '#9c7f4c'] : ['#48433a', '#a9a294'], .06, 'tombdirt' + (v || '')); c.fillRect(0, 0, W, H); }, pyr ? '#6b5433' : '#302c29');
    if (pyr) for (let x = 5.3; x < 17; x += .55) { c.fillStyle = pick(r, ['#8a3a2a', '#2f5d7a', '#3f6b45', '#7a5a22']); const k = Math.floor(r() * 3); [2.12, 12.5].forEach(y => { if (y > 12 && x > 9.6 && x < 12.2) return; if (k === 0) c.fillRect(x, y, .28, .34); else if (k === 1) { c.beginPath(); c.arc(x + .15, y + .18, .15, 0, TAU); c.fill(); } else { c.beginPath(); c.moveTo(x, y + .34); c.lineTo(x + .16, y); c.lineTo(x + .32, y + .34); c.fill(); } }); }
    [[8, 4.5, 6, 6, 0], [8.6, 5.1, 4.8, 4.8, .12]].forEach(q => shadowed(c, sb(.25), sb(.06), sb(.14), null, () => { c.fillStyle = shade(pyr ? '#b8965a' : '#8f897d', q[4]); c.fillRect(q[0], q[1], q[2], q[3]); })); c.strokeStyle = pyr ? '#d9b14a' : 'rgba(40,36,30,.5)'; c.lineWidth = .07; c.strokeRect(8.85, 5.35, 4.3, 4.3);
    coffin(c, 11, 7.5, 1.9, 3.6, pyr ? '#b98d3a' : '#a59f92', pyr); [[1, 3], [1, 8], [18, 3], [18, 8]].forEach(([x, y]) => { coffin(c, x + 1.5, y + 2, 2.2, 1.1, pyr ? '#b08a52' : '#928c80', false); [[x + .5, y + .5], [x + 2.5, y + 3.5]].forEach(p => { shadowed(c, sb(.08), sb(.05), sb(.08), null, () => { c.fillStyle = pyr ? '#a5523c' : '#7a6a55'; c.beginPath(); c.arc(p[0], p[1], .24, 0, TAU); c.fill(); }); c.fillStyle = '#2a211c'; c.beginPath(); c.arc(p[0], p[1], .1, 0, TAU); c.fill(); }); });
    [[6.5, 3.5], [15.5, 3.5], [6.5, 11.5], [15.5, 11.5]].forEach(p => pillar(c, p[0], p[1], .5, pyr ? '#d8bd86' : '#b0a998')); [[7.6, 4.1], [14.4, 4.1], [7.6, 10.9], [14.4, 10.9]].forEach(p => brazier(c, p[0], p[1], pyr ? null : '140,220,190')); statue(c, 9.4, 3, pyr ? '#c79f55' : null); statue(c, 12.6, 3, pyr ? '#c79f55' : null); chest(c, 11, 3, 0);
    door(c, 10, 13.5, 'h', 2); door(c, 10, 17, 'h', 2); statue(c, 8.6, 15.5, pyr ? '#c79f55' : null); statue(c, 13.4, 15.5, pyr ? '#c79f55' : null); torch(c, 9.6, 17.6, 1.6); torch(c, 12.4, 17.6, 1.6); if (pyr) { coins(c, 6.6, 7.5, .9, 1.3, r, 60); coins(c, 15.6, 7.6, .9, 1.2, r, 60); for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(226,200,148,.75)'; const p = pick(r, [[between(r, 5.5, 16.5), 12.6], [between(r, 8.2, 13.8), 16.6], [11, between(r, 17.5, 19.5)], [between(r, 1.4, 3.6), 6.6]]); blobPath(c, p[0], p[1], between(r, .5, 1.3), between(r, .25, .5), r, 9); c.fill(); } } else { for (let k = 0; k < 4; k++) bones(c, between(r, 5.6, 16.4), pick(r, [between(r, 2.8, 4), between(r, 11, 12.4)]), r); web(c, 5.05, 2.05, 1.9, r, 0, Math.PI / 2); web(c, 16.95, 12.95, 1.7, r, Math.PI, Math.PI / 2); web(c, 20.95, 8.05, 1.1, r, Math.PI / 2, Math.PI / 2); for (let k = 0; k < 10; k++) rock(c, between(r, 5.4, 16.6), between(r, 2.4, 12.6), between(r, .1, .2), r, '#857f74'); }
  } };

  T.lair = { n: 'Büyük mağara', w: 30, h: 22, draw(c, r, W, H, cell, v) {
    mirror(c, r, W); const cx = 18 + between(r, -1, 1), cy = 11 + between(r, -.6, .6), big = v === 'dragon' ? [cx + .6, cy, 9.4, 7.8] : [cx + .8, cy, 8, 6.8], E = Math.round(cy) + pick(r, [-2, -1, 0, 1]);
    const P = { spider: ['#2b2725', ['#3a3431', '#1c1917', '#4a423d'], '#6d645a', ['#81776b', '#544c44', '#91877a']], dragon: ['#3f2d26', ['#523a31', '#2a1d18', '#664a3c'], '#86705d', ['#9b846e', '#6b5847', '#ae967c']], crystal: ['#272c40', ['#343a54', '#1a1e2e', '#454d6c'], '#71789a', ['#8890b2', '#5a6080', '#9aa3c6']], mushroom: ['#25292b', ['#33393b', '#181b1d', '#434b4c'], '#5f6b5c', ['#728070', '#4a5548', '#86957f']], river: ['#2e2a26', ['#3f3933', '#1e1b18', '#50483f'], '#7a7063', ['#8f8475', '#625a4f', '#a19684']] }[v] || null;
    const rv = v === 'river' ? along(wander(r, between(r, 10, 12), -1, between(r, 18, 21), H + 1, 5, 1.6), .3) : null, up = r() < .5, sy = q => up ? q : H - q;
    // salonlar: 0 büyük salon, 1 giriş, 2-3 yan odalar
    const M = caveSet(W, H, r, rv ? [[22, 11, 6, 7.6], [6, E + 1, 4.6, 4], [7.5, sy(17.6), 4.6, 2.8], [14.5, 11, 6, 5]] : [big, [5.2, E + 1, 3.6, 3], [7.6, sy(17.8), 4.4, 2.8], [6.8, sy(3.6), 3.8, 2.2]], rv ? [[1, 3], [2, 3], [1, 2], [3, 0]] : [[1, 0], [1, 2], [2, 0], [3, 0]].concat(r() < .5 ? [[1, 3]] : []), v === 'dragon' || rv ? [] : [[cx + 3.6, cy - 4, 2, 2], [cx - 5.6, cy + 1.4, 2, 2]], E);
    if (rv) rv.forEach(([x, y]) => { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j) < 3.1) M.add(Math.floor(x + i), Math.floor(y + j)); });
    const cells = M.cells, floor = caveFloor(c, W, H, cell, cells, P[0], P[1], P[2], P[3], 'lair' + v), any = () => { const q = pick(r, cells); return [q[0] + .5, q[1] + .5]; }, inner = cells.filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(d => M.has(x + d[0], y + d[1]))), mid = () => { const q = pick(r, inner.length ? inner : cells); return [q[0] + .5, q[1] + .5]; }, edge = cells.filter(([x, y]) => x > 1 && x < W - 2 && y > 1 && y < H - 2 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => !M.has(x + d[0], y + d[1])));
    const rocks = (n, col, avoid) => { for (let k = 0; k < n; k++) { const [x, y] = any(); if (avoid && avoid(x, y)) continue; rock(c, x, y, between(r, .2, .5), r, col); } };
    c.save(); floor(); c.clip(); for (let k = 0; k < 16; k++) { const [x, y] = any(); c.fillStyle = k % 2 ? 'rgba(0,0,0,.1)' : 'rgba(255,245,220,.07)'; blobPath(c, x, y, between(r, .8, 2), between(r, .6, 1.4), r, 9); c.fill(); }
    if (v === 'spider') {
      c.restore(); rocks(14, '#7b7165'); for (let k = 0; k < 9; k++) { const q = pick(r, edge), a = Math.atan2(cy - q[1], cx - q[0]); web(c, q[0] + .5 - Math.cos(a) * .6, q[1] + .5 - Math.sin(a) * .6, between(r, 1.8, 2.9), r, a - 1.1, 2.2); }
      web(c, cx, cy, 4.6, r, 0, TAU); for (let k = 0; k < 12; k++) { const a = r() * TAU, d = between(r, .4, 4.6), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .8; shadowed(c, sb(.12), sb(.08), sb(.12), null, () => { c.fillStyle = '#c9c4b4'; c.beginPath(); c.ellipse(x, y, .38, .46, a, 0, TAU); c.fill(); }); c.fillStyle = '#efebdf'; c.beginPath(); c.ellipse(x - .08, y - .12, .2, .24, a, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .04; c.beginPath(); c.moveTo(x - .35, y - .1); c.lineTo(x + .35, y + .16); c.moveTo(x - .3, y + .24); c.lineTo(x + .3, y - .26); c.stroke(); }
      for (let k = 0; k < 3; k++) { const [x, y] = mid(), a = r() * 3; c.save(); c.translate(x, y); c.rotate(a); shadowed(c, sb(.12), sb(.08), sb(.12), null, () => { c.fillStyle = '#b9b3a2'; c.beginPath(); c.ellipse(0, 0, .9, .34, 0, 0, TAU); c.fill(); }); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .05; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * .22 - .1, -.3); c.lineTo(i * .22 + .12, .3); c.stroke(); } c.restore(); } for (let k = 0; k < 8; k++) { const [x, y] = any(); bones(c, x, y, r); } torch(c, 1.6, E + .2, 1.8);
    } else if (v === 'dragon') {
      c.restore(); for (let k = 0; k < 6; k++) { const a = r() * TAU, d = between(r, 5.5, 8); c.fillStyle = 'rgba(25,14,10,.35)'; blobPath(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8, between(r, .8, 1.6), between(r, .5, 1), r, 9); c.fill(); }
      coins(c, cx + .6, cy, 4.6, 3.4, r, 420); coins(c, cx - 4.4, cy + 2.8, 1.7, 1.1, r, 90); coins(c, cx + 4.8, cy - 3.2, 1.5, 1, r, 80); [[-2.4, -2.2], [2.8, 2], [3.4, -1.4], [-1, 2.7]].forEach((p, i) => chest(c, cx + p[0], cy + p[1], i)); [[-1.4, 0], [1.6, -1.6], [1, 1.6]].forEach((p, i) => { c.save(); c.translate(cx + p[0], cy + p[1]); c.rotate(i * 1.3 + .4); c.fillStyle = '#c9ced2'; c.fillRect(-.7, -.07, 1.1, .14); c.fillStyle = '#7a4a22'; c.fillRect(.4, -.22, .1, .44); c.fillRect(.5, -.05, .3, .1); c.restore(); }); c.fillStyle = 'rgba(70,46,14,.28)'; c.beginPath(); c.ellipse(cx + .6, cy, 2.4, 1.7, 0, 0, TAU); c.fill();
      for (let k = 0; k < 10; k++) { const [x, y] = any(); if (Math.hypot(x - cx, y - cy) < 5) continue; bones(c, x, y, r); bones(c, x + .4, y + .2, r); } [[-6.6, -2.6], [-5.6, 4.6], [5.9, 4.3]].forEach(p => pillar(c, cx + p[0], cy + p[1], .7, '#8d7763')); rocks(20, '#7b6555', (x, y) => Math.hypot((x - cx) / 6, (y - cy) / 4.6) < 1); glow(c, cx, cy, 8, '255,170,70', .2); for (let k = 0; k < 4; k++) { const a = r() * TAU; torch(c, cx + Math.cos(a) * 7, cy + Math.sin(a) * 5.6, 1.8); }
    } else if (v === 'crystal') {
      const pd = Math.floor(r() * 1e6); water(c, () => blobPath(c, cx, cy, 3.4, 2.3, rng(pd), 11), W, H, cell, '#3a6f9e'); c.restore(); rocks(10, '#666d8c'); const cols = ['#8fd6ff', '#c79bff', '#7ff0d8', '#ff9fd6']; for (let k = 0; k < 22; k++) { const q = pick(r, edge); crystal(c, q[0] + .5, q[1] + .5, between(r, .5, 1), r, pick(r, cols)); } for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3; crystal(c, cx + Math.cos(a) * 4.7, cy + Math.sin(a) * 3.6, between(r, .6, 1.05), r, cols[k % 4]); } crystal(c, cx, cy, 1.5, r, '#d6f2ff'); for (let k = 0; k < 24; k++) { const [x, y] = any(); c.fillStyle = pick(r, cols); c.globalAlpha = .7; c.beginPath(); c.arc(x + between(r, -.4, .4), y + between(r, -.4, .4), .06, 0, TAU); c.fill(); c.globalAlpha = 1; }
    } else if (v === 'mushroom') {
      c.fillStyle = 'rgba(110,160,110,.22)'; for (let k = 0; k < 14; k++) { const [x, y] = any(); blobPath(c, x, y, between(r, 1, 2.4), between(r, .7, 1.7), r, 10); c.fill(); } const pd = Math.floor(r() * 1e6); water(c, () => blobPath(c, cx + 2.4, cy + 2, 2.8, 1.8, rng(pd), 10), W, H, cell, '#2f6a66'); c.restore(); rocks(8, '#6a7466', (x, y) => Math.hypot(x - cx - 2.4, y - cy - 2) < 3);
      const cols = ['#7a9ad8', '#b06fc0', '#58b8a0', '#d07a5a', '#c9b45a'], put = []; for (let t = 0; t < 260 && put.length < 34; t++) { const [x, y] = t % 3 ? (q => [q[0] + .5, q[1] + .5])(pick(r, edge)) : any(), q = pick(r, [.3, .4, .5, .75, 1.1, 1.5]); if (Math.hypot((x - cx - 2.4) / 3, (y - cy - 2) / 2) < 1 || x < 5 || put.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + q) * .86)) continue; put.push([x, y, q]); } put.sort((a, b) => a[2] - b[2]).forEach(p => mushroom(c, p[0], p[1], p[2], pick(r, cols), p[2] > .45)); for (let k = 0; k < 40; k++) { const [x, y] = any(); c.fillStyle = 'rgba(190,255,210,.6)'; c.beginPath(); c.arc(x + between(r, -.5, .5), y + between(r, -.5, .5), .05, 0, TAU); c.fill(); }
    } else if (v === 'river') {
      ribbon(c, rv, 2); c.fillStyle = 'rgba(30,24,18,.5)'; c.fill(); water(c, () => ribbon(c, rv, 1.7), W, H, cell, '#2b5f74'); c.strokeStyle = 'rgba(210,235,245,.4)'; c.lineWidth = .08; [-.8, 0, .9].forEach(o => { for (let k = 6; k < rv.length - 10; k += 14) { c.beginPath(); for (let i = 0; i < 8; i++) { const p = rv[k + i]; c.lineTo(p[0] - Math.sin(p[2]) * (o + Math.sin(i * .8) * .08), p[1] + Math.cos(p[2]) * o); } c.stroke(); } }); c.restore();
      const near = y => rv.reduce((a, p) => Math.abs(p[1] - y) < Math.abs(a[1] - y) ? p : a), b1 = near(cy - 4), b2 = near(cy + 4.5); plankWay(c, b1[0] - 2.6, Math.round(b1[1]) - .5, 5.2, 1, r); for (let i = -2; i <= 2; i++) rock(c, b2[0] + i * .95, b2[1] + (i % 2) * .3, .42, r, '#8f8778'); const wet = (x, y) => distToPts(rv, x, y) < 2.5; rocks(26, '#7b7165', wet); for (let k = 0; k < 7; k++) { const q = pick(r, edge); if (!wet(q[0], q[1])) mushroom(c, q[0] + .5, q[1] + .5, between(r, .22, .4), '#58b8a0', true); } boat(c, near(cy)[0], near(cy)[1], 3, 1.2, near(cy)[2]); const dry = cells.filter(q => distToPts(rv, q[0] + .5, q[1] + .5) > 4 && q[0] > cx - 2); if (dry.length) { const q = pick(r, dry); campfire(c, q[0] + .5, q[1] + .5); crate(c, q[0] + 1.8, q[1] + .6, .6, .2); barrel(c, q[0] - .8, q[1] + 1.2, .3); } torch(c, 5.4, E - .6, 1.8);
    }
  } };

  T.falls = { n: 'Şelale', w: 28, h: 22, draw(c, r, W, H, cell) {
    mirror(c, r, W); outdoor(c, W, H, cell, '#5f7d3a', GRASS, 'grass'); const fx = 14 + between(r, -1.5, 1.5), ph = r() * 6, top = x => 6.2 + Math.sin(x * .5 + ph) * .5 + Math.sin(x * 1.3 + ph) * .2, foot = x => top(x) + 3.2 + Math.sin(x * .8 + ph * 2) * .35;
    // dere
    const st = along(wander(r, fx, 12, fx + between(r, -5, 5), H + 1, 4, 1), .3), sd = Math.floor(r() * 1e6); ribbon(c, st, 2); c.fillStyle = '#8a7a52'; c.fill(); c.fillStyle = '#8a7a52'; blobPath(c, fx, 12.4, 6, 3.7, rng(sd), 12); c.fill(); water(c, () => ribbon(c, st, 1.6), W, H, cell, '#2f6f86'); water(c, () => blobPath(c, fx, 12.4, 5.5, 3.2, rng(sd), 12), W, H, cell, '#2f6f86'); clipRect(c, fx - 3.6, 10, 7.2, 5, () => { for (let k = 0; k < 6; k++) { c.strokeStyle = `rgba(235,248,252,${.5 - k * .07})`; c.lineWidth = .1; c.beginPath(); c.ellipse(fx, 10, 1.6 + k * .5, .8 + k * .5, 0, 0, Math.PI); c.stroke(); } });
    // uçurum yüzü
    shadowed(c, sb(.6), sb(.1), sb(.55), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#6b6152'; c.beginPath(); c.moveTo(-1, top(-1)); for (let x = -1; x <= W + 1; x += .5) c.lineTo(x, foot(x)); for (let x = W + 1; x >= -1; x -= .5) c.lineTo(x, top(x)); c.closePath(); c.fill(); }); for (let k = 0; k < 5; k++) { c.strokeStyle = shade('#8a7f6d', -.3 + k * .13); c.lineWidth = .4; c.beginPath(); for (let x = -1; x <= W + 1; x += .5) { const t = (4 - k + .5) / 5; c.lineTo(x, top(x) + (foot(x) - top(x)) * t + Math.sin(x * 2 + k * 2) * .08); } c.stroke(); } c.strokeStyle = 'rgba(40,32,24,.45)'; c.lineWidth = .07; for (let x = 0; x < W; x += between(r, .5, 1.2)) { c.beginPath(); c.moveTo(x, top(x) + .2); c.lineTo(x + between(r, -.3, .3), top(x) + between(r, 1, 3)); c.stroke(); }
    c.fillStyle = texture(c, cell, '#6d8c46', GRASS, .1, 'topgrass'); c.beginPath(); c.moveTo(-1, -1); for (let x = -1; x <= W + 1; x += .5) c.lineTo(x, top(x)); c.lineTo(W + 1, -1); c.closePath(); c.fill(); c.strokeStyle = '#46602c'; c.lineWidth = .14; c.beginPath(); for (let x = -1; x <= W + 1; x += .5) c.lineTo(x, top(x)); c.stroke();
    // şelalenin ardındaki mağara
    c.fillStyle = '#1b1714'; c.beginPath(); c.ellipse(fx + 2.6, foot(fx + 2.6) - .3, 1.3, 1.3, 0, Math.PI, TAU); c.fill(); c.strokeStyle = '#4a4236'; c.lineWidth = .18; c.stroke(); const up = along(wander(r, fx + between(r, -3, 3), -1, fx, 6.6, 3, .6), .3); water(c, () => ribbon(c, up, 1.7), W, H, cell, '#2f6f86');
    shadowed(c, sb(.4), 0, sb(.2), 'rgba(10,30,40,.6)', () => { c.fillStyle = '#9ccbd9'; c.fillRect(fx - 1.7, top(fx) - .3, 3.4, foot(fx) - top(fx) + 1); }); for (let i = 0; i < 34; i++) { const x = between(r, fx - 1.65, fx + 1.55); c.fillStyle = pick(r, ['rgba(255,255,255,.75)', 'rgba(210,236,244,.8)', 'rgba(90,150,172,.5)']); c.fillRect(x, top(fx) + between(r, -.3, .8), between(r, .05, .14), between(r, 1.4, 3)); } for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(fx + between(r, -2.1, 2.1), foot(fx) + between(r, .2, 1.1), between(r, .15, .42), 0, TAU); c.fill(); }
    for (let i = 0; i < 6; i++) rock(c, fx - 4 + i * 1.55 + between(r, -.1, .1), 14.2 + Math.sin(i) * .35, .45, r, '#8d8a80'); for (let k = 0; k < 14; k++) { const a = r() * Math.PI; rock(c, fx + Math.cos(a) * between(r, 5.6, 6.6), 12.4 + Math.sin(a) * between(r, 3.2, 4), between(r, .3, .7), r); }
    const pth = wander(r, -1, 16.5, fx - 5, 14.2, 3, .6); path(c, pth, 1.4, '#9a7d55'); const p2 = wander(r, fx + 5.4, 14.2, W + 1, 17, 3, .6); path(c, p2, 1.4, '#9a7d55'); for (let i = 0; i < 7; i++) { c.fillStyle = '#8a7f6d'; shadowed(c, sb(.08), 0, sb(.06), null, () => c.fillRect(24.4, 6.6 + i * .5, 1.6, .42)); }
    const cd = (x, y) => distToPts(st, x, y) < 2.9 || Math.hypot((x - fx) / 7.4, (y - 12.4) / 4.8) < 1 || distToPts(pth, x, y) < 1.9 || distToPts(p2, x, y) < 1.9 || (y > 4.6 && y < 11.2) || distToPts(up, x, y) < 2.6; for (let k = 0; k < 22; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (!cd(x, y)) bush(c, x, y, between(r, .3, .5), r); } scatterTrees(c, r, W, H, 44, cd, 'tree');
  } };

  // Sarp kaya kenarı: pts boyunca, dir yönünde yükselen katmanlar.
  function ledge(c, r, W, H, cell, line, dir, col, topTex) {
    const poly = o => { c.beginPath(); c.moveTo(-1, dir < 0 ? -2 : H + 2); line.forEach(p => c.lineTo(p[0], p[1] + dir * (o + (o ? Math.sin(p[0] * 1.7 + o * 5) * .12 : 0)))); c.lineTo(W + 1, dir < 0 ? -2 : H + 2); c.closePath(); };
    shadowed(c, sb(.7), sb(.12), sb(.3), 'rgba(0,0,0,.6)', () => { poly(0); c.fillStyle = shade(col, -.35); c.fill(); }); [.4, .85, 1.3].forEach((o, i) => { poly(o); c.fillStyle = shade(col, -.2 + i * .12); c.fill(); }); c.strokeStyle = 'rgba(30,24,18,.4)'; c.lineWidth = .07; line.forEach((p, i) => { if (i % 2 || i > line.length - 2) return; c.beginPath(); c.moveTo(p[0], p[1] + dir * .1); c.lineTo(p[0] + .3, p[1] + dir * 1.5); c.stroke(); }); shadowed(c, sb(.25), 0, sb(.1), 'rgba(0,0,0,.45)', () => { poly(1.8); c.fillStyle = col; c.fill(); }); poly(1.8); c.fillStyle = topTex; c.fill(); c.strokeStyle = shade(col, -.4); c.lineWidth = .1; c.stroke();
  }
  T.pass = { n: 'Dağ geçidi', w: 32, h: 18, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow', g = snow ? ['#dfe6ea', ['#ffffff', '#c4d0d8', '#aebdc7'], 'passsnow'] : ['#9a8b6e', ['#ab9c7e', '#83755b', '#bcae90'], 'passdirt']; fillAll(c, W, H, cell, g[0], g[1], .1, g[2]); const ph = r() * 6, A = [], B = []; for (let x = -1; x <= W + 1; x++) { const m = Math.sin(x * .3 + ph) * 1.3, w = 3 + Math.sin(x * .47 + ph * 2) * .8; A.push([x, 9 + m - w + between(r, -.2, .2)]); B.push([x, 9 + m + w + between(r, -.2, .2)]); }
    const mid = A.map((p, i) => [p[0], (p[1] + B[i][1]) / 2]); path(c, mid.filter((_, i) => i % 5 === 0 || i === mid.length - 1), 2, snow ? '#c8d2d9' : '#a8926a'); for (let k = 0; k < 40; k++) { const x = between(r, 0, W), i = Math.round(x) + 1; c.fillStyle = snow ? 'rgba(130,145,158,.6)' : 'rgba(90,78,58,.6)'; c.beginPath(); c.arc(x, between(r, A[i][1], B[i][1]), between(r, .05, .12), 0, TAU); c.fill(); }
    const col = snow ? '#8794a0' : '#8a7c68', tt = snow ? texture(c, cell, '#eef3f6', ['#ffffff', '#d2dce3', '#c0ccd5'], .1, 'topsnow') : texture(c, cell, '#8d8168', ['#a09378', '#746950', '#6f8a48'], .13, 'toprock'); ledge(c, r, W, H, cell, A, -1, col, tt); ledge(c, r, W, H, cell, B, 1, col, tt);
    const at = x => Math.max(0, Math.min(A.length - 1, Math.round(x) + 1)); for (let k = 0; k < 18; k++) { const x = between(r, 1, W - 1), i = at(x), up = r() < .5; rock(c, x, up ? A[i][1] + between(r, .3, .9) : B[i][1] - between(r, .3, .9), between(r, .25, .7), r, snow ? '#a3b0ba' : '#94876f'); }
    // pusu noktaları: yukarıda düzlük, ip merdiven, taş yığını
    [[between(r, 6, 11), -1], [between(r, 20, 26), 1]].forEach(([x, d]) => { const i = at(x), y = d < 0 ? A[i][1] - 3.2 : B[i][1] + 3.2; if (y < 1 || y > H - 1) return; c.fillStyle = snow ? '#c9d3da' : '#a89a7e'; blobPath(c, x, y, 2.4, 1.1, r, 11); c.fill(); for (let q = 0; q < 5; q++) rock(c, x - 1.6 + q * .75, y - d * -.0 + (d < 0 ? .8 : -.8), .3, r, '#7d7365'); c.fillStyle = '#7a5a34'; const y0 = d < 0 ? A[i][1] - 2 : B[i][1] - .1; c.fillRect(x + 1.9, y0, .1, 2.1); c.fillRect(x + 2.5, y0, .1, 2.1); for (let q = 0; q < 6; q++) c.fillRect(x + 1.9, y0 + .15 + q * .35, .7, .08); });
    // düşen kayalar yolu daraltır
    const bx = between(r, 14, 18), bi = at(bx); for (let k = 0; k < 9; k++) rock(c, bx + between(r, -1.6, 1.6), A[bi][1] + between(r, .4, 2.8), between(r, .35, .8), r, snow ? '#9aa7b1' : '#8d8069'); const ok = (x, y) => { const i = at(x); return y > A[i][1] - 2.8 && y < B[i][1] + 2.8; }; scatterTrees(c, r, W, H, snow ? 34 : 28, ok, snow ? 'snow' : 'pine'); if (!snow) for (let k = 0; k < 20; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (!ok(x, y)) bush(c, x, y, between(r, .25, .45), r, '#66803f'); }
  } };

  T.cliff = { n: 'Uçurum yolu', w: 30, h: 20, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow'; mirror(c, r, W); const ph = r() * 6, wall = x => 5.4 + Math.sin(x * .33 + ph) * 1.1 + Math.sin(x * .9 + ph) * .25, drop = x => wall(x) + 4.4 + Math.sin(x * .5 + ph * 1.7) * .55, line = (f, a, b) => { for (let x = a; b > a ? x <= b : x >= b; x += b > a ? .5 : -.5) c.lineTo(x, f(x)); };
    c.fillStyle = texture(c, cell, snow ? '#7f93a3' : '#6f8290', snow ? ['#93a6b4', '#6c808f'] : ['#81949f', '#5d707d'], .06, 'gorge' + (v || '')); c.fillRect(0, 0, W, H); for (let k = 0; k < 30; k++) { c.fillStyle = snow ? 'rgba(235,242,247,.5)' : 'rgba(74,104,78,.55)'; blobPath(c, between(r, 0, W), between(r, 16.5, H), between(r, .3, .8), between(r, .25, .6), r, 8); c.fill(); } for (let k = 0; k < 10; k++) { c.fillStyle = 'rgba(235,242,247,.2)'; blobPath(c, between(r, 0, W), between(r, 14, H), between(r, 2, 4.5), between(r, .6, 1.4), r, 10); c.fill(); }
    const rk = snow ? '#8794a0' : '#84765f'; [4, 3, 2, 1].forEach(k => { shadowed(c, sb(.4), 0, sb(.3), 'rgba(0,0,0,.4)', () => { c.beginPath(); c.moveTo(-1, 0); line(x => drop(x) + k * 1.05 + Math.sin(x * 1.4 + k * 3) * .3, -1, W + 1); c.lineTo(W + 1, 0); c.closePath(); c.fillStyle = shade(rk, -.12 * k - .04); c.fill(); }); }); c.strokeStyle = 'rgba(25,20,16,.35)'; c.lineWidth = .07; for (let x = 0; x < W; x += .8) { c.beginPath(); c.moveTo(x, drop(x) + .1); c.lineTo(x + between(r, -.4, .4), drop(x) + between(r, 1.4, 4)); c.stroke(); }
    const pt = snow ? ['#dbe3e8', ['#ffffff', '#c4d0d8'], 'cliffsnow'] : ['#ab976f', ['#bdaa83', '#917f5c', '#cbb994'], 'cliffpath']; c.beginPath(); c.moveTo(-1, 0); line(drop, -1, W + 1); c.lineTo(W + 1, 0); c.closePath(); c.fillStyle = texture(c, cell, pt[0], pt[1], .11, pt[2]); c.fill(); c.strokeStyle = shade(pt[0], -.35); c.lineWidth = .16; c.beginPath(); line(drop, -1, W + 1); c.stroke();
    // kopuk yer: kalas köprü
    const gx = Math.round(between(r, 17, 21)); c.fillStyle = shade(rk, -.45); c.beginPath(); c.moveTo(gx, wall(gx) - .4); c.lineTo(gx + 3, wall(gx + 3) - .4); c.lineTo(gx + 3.5, drop(gx) + 1.6); c.lineTo(gx - .5, drop(gx) + 1.6); c.closePath(); c.fill(); c.strokeStyle = shade(pt[0], -.45); c.lineWidth = .14; c.beginPath(); c.moveTo(gx, wall(gx)); c.lineTo(gx - .35, drop(gx) + .1); c.moveTo(gx + 3, wall(gx)); c.lineTo(gx + 3.35, drop(gx) + .1); c.stroke(); const py = Math.round(wall(gx) + 1.4); plankWay(c, gx - .7, py, 4.4, 1, r); c.strokeStyle = '#d8c391'; c.lineWidth = .06; c.beginPath(); c.moveTo(gx - .7, py - .05); c.lineTo(gx + 3.7, py - .05); c.stroke();
    const L = []; for (let x = -1; x <= W + 1; x++) L.push([x, wall(x)]); ledge(c, r, W, H, cell, L, -1, rk, snow ? texture(c, cell, '#eef3f6', ['#ffffff', '#d2dce3', '#c0ccd5'], .1, 'topsnow') : texture(c, cell, '#8d8168', ['#a09378', '#746950', '#6f8a48'], .13, 'toprock'));
    const mx = between(r, 5, 9), my = wall(mx); c.fillStyle = '#181412'; c.beginPath(); c.ellipse(mx, my + .15, 1.4, 1.9, 0, Math.PI, TAU); c.fill(); c.strokeStyle = shade(rk, -.45); c.lineWidth = .2; c.stroke(); torch(c, mx - 1.8, my + .2, 1.6); torch(c, mx + 1.8, my + .2, 1.6);
    for (let k = 0; k < 15; k++) { const x = between(r, 0, W); if (Math.abs(x - gx - 1.5) < 2.8 || Math.abs(x - mx) < 2) continue; const lo = r() < .6; rock(c, x, lo ? wall(x) + between(r, .3, .8) : drop(x) - between(r, .3, .7), between(r, .2, .55), r, snow ? '#a3b0ba' : '#94876f'); } for (let k = 0; k < 6; k++) rock(c, gx + 7 + between(r, -1, 1), wall(gx + 7) + between(r, .4, 2.4), between(r, .4, .8), r, snow ? '#a3b0ba' : '#8d8069'); scatterTrees(c, r, W, H, 20, (x, y) => y > wall(x) - 2.6, snow ? 'snow' : 'pine'); [[1.4, 0], [12, 0], [26.5, 0]].forEach(([x]) => deadTree(c, x, wall(x) + .9, .7, r));
  } };

  T.garden = { n: 'Saray bahçesi', w: 28, h: 24, draw(c, r, W, H, cell, v) {
    c.fillStyle = texture(c, cell, '#cdbd96', ['#ddcfac', '#b8a77e', '#a8966c'], .12, 'gravel2'); c.fillRect(0, 0, W, H); const cx = 14, cy = 13, hedge = (x, y, w, h) => { shadowed(c, sb(.25), sb(.16), sb(.22), 'rgba(20,30,10,.55)', () => { c.fillStyle = '#34592c'; c.fillRect(x, y, w, h); }); c.fillStyle = texture(c, cell, '#457339', ['#568a46', '#335a2b', '#6b9f55'], .2, 'hedge'); c.fillRect(x + .06, y + .06, w - .12, h - .12); for (let k = 0; k < w * h * 2.4; k++) { c.fillStyle = shade('#4f8040', between(r, -.18, .22)); c.globalAlpha = .7; blobPath(c, between(r, x + .2, x + w - .2), between(r, y + .15, y + h - .15), .24, .2, r, 6); c.fill(); } c.globalAlpha = 1; };
    // saray cephesi ve merdiven
    shadowed(c, sb(.6), 0, sb(.4), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#b8ad98'; c.fillRect(-1, -1, W + 2, 3); }); flagstones(c, 0, 0, W, 1.5, '#d5cbb6', r, 1); c.fillStyle = '#8f8570'; c.fillRect(0, 1.5, W, .5); for (let x = 1.5; x < W; x += 3) if (Math.abs(x + .7 - cx) > 2.4) { c.fillStyle = '#6fa3b8'; c.fillRect(x, 1.6, 1.4, .3); c.strokeStyle = '#efe7d4'; c.lineWidth = .08; c.strokeRect(x, 1.6, 1.4, .3); } [[10.4, 2, 7.2, .7, -.12], [10.8, 2.6, 6.4, .6, 0], [11.2, 3.1, 5.6, .5, .12]].forEach(q => { shadowed(c, sb(.15), 0, sb(.1), null, () => { c.fillStyle = shade('#c9bfa9', q[4]); c.fillRect(q[0], q[1], q[2], q[3]); }); }); door(c, 13, 1.9, 'h', 2); [10.8, 17.2].forEach(x => statue(c, x, 4.2, '#d2c9b6'));
    // çim bölümleri
    const Q = [[2, 5, 9.5, 5.5], [16.5, 5, 9.5, 5.5], [2, 15.5, 9.5, 6.5], [16.5, 15.5, 9.5, 6.5]]; Q.forEach(([x, y, w, h], i) => { c.fillStyle = texture(c, cell, '#6c9444', ['#7da552', '#5a7f37', '#90b765'], .1, 'lawn'); c.fillRect(x, y, w, h); const gapT = i < 2, a = x + w / 2; hedge(x, y, w, .8); if (gapT) { hedge(x, y + h - .8, w / 2 - 1.2, .8); hedge(a + 1.2, y + h - .8, w / 2 - 1.2, .8); } else hedge(x, y + h - .8, w, .8); const out = i % 2 ? x + w - .8 : x, inn = i % 2 ? x : x + w - .8; hedge(out, y + .8, .8, h - 1.6); hedge(inn, y + .8, .8, 1.1); hedge(inn, y + h - 1.9, .8, 1.1);
      const col = [['#d8495f', '#f0a5b4'], ['#e3b93f', '#f6e08a'], ['#8d6fc4', '#c9b4ee'], ['#e9e4f0', '#ffd7e2']][i], bx = a, by = y + h / 2; c.fillStyle = '#6a4b2e'; c.beginPath(); c.ellipse(bx, by, 2.5, 1.3, 0, 0, TAU); c.fill(); c.strokeStyle = '#d5cbb6'; c.lineWidth = .14; c.stroke(); for (let k = 0; k < 70; k++) { const q = r() * TAU, d = Math.sqrt(r()); c.fillStyle = r() < .35 ? '#4f7f3a' : pick(r, col); c.beginPath(); c.arc(bx + Math.cos(q) * 2.35 * d, by + Math.sin(q) * 1.15 * d, .14, 0, TAU); c.fill(); } if (i < 2) statue(c, bx, by, '#d2c9b6'); else tree(c, bx, by, 1.35, r, i === 2 ? ['#a85a7a', '#c4718f', '#dc92ab', '#f0b8c9'] : null); });
    fountain(c, cx, cy, 2.1); [[-3.4, -1], [3.4, -1], [-3.4, 1], [3.4, 1]].forEach(([a, b]) => { shadowed(c, sb(.1), sb(.06), sb(.08), null, () => { c.fillStyle = '#e0d8c6'; c.fillRect(cx + a - .3, cy + b - .7, .6, 1.4); }); }); [[-1, 0], [1, 0]].forEach(([s]) => { const x = cx + s * 9.5; c.fillStyle = '#d9d0bd'; c.beginPath(); for (let i = 0; i < 8; i++) { const q = (i + .5) / 8 * TAU; c.lineTo(x + Math.cos(q) * 2, cy + Math.sin(q) * 2); } c.closePath(); shadowed(c, sb(.25), sb(.12), sb(.18), null, () => c.fill()); for (let i = 0; i < 8; i++) { const q = (i + .5) / 8 * TAU; pillar(c, x + Math.cos(q) * 1.75, cy + Math.sin(q) * 1.75, .2, '#f0e9da'); } table(c, x, cy, 1.1, 1.1, true); });
    hedge(0, 22.7, 11.6, 1.1); hedge(16.4, 22.7, 11.6, 1.1); hedge(0, 4.4, .9, 18.3); hedge(27.1, 4.4, .9, 18.3); [[11.9, 23.2], [16.1, 23.2]].forEach(p => pillar(c, p[0], p[1], .5, '#d2c9b6')); c.fillStyle = '#2f3236'; c.fillRect(12.4, 23.1, 3.2, .2); for (let x = 12.5; x < 15.7; x += .32) c.fillRect(x, 22.95, .08, .5); const L = [[12.4, 7.6], [15.6, 7.6], [12.4, 18.4], [15.6, 18.4], [11.8, 4.6], [16.2, 4.6], [7, 11.2], [21, 11.2], [7, 14.8], [21, 14.8]]; L.forEach(p => lamp(c, p[0], p[1])); [[12.4, 10], [15.6, 10], [12.4, 16], [15.6, 16]].forEach(p => { c.fillStyle = '#b06a44'; c.beginPath(); c.arc(p[0], p[1], .4, 0, TAU); c.fill(); bush(c, p[0], p[1], .42, r, '#4f8a3c'); });
    if (v === 'night') night(c, W, H, L.map(p => [p[0], p[1], 3.8]).concat([[cx, cy, 4.4]]));
  } };

  T.mill = { n: 'Değirmen', w: 26, h: 20, draw(c, r, W, H, cell, v) {
    outdoor(c, W, H, cell, '#68883f', GRASS, 'millgrass'); mirror(c, r, W); const st = along(wander(r, 6.5, -1, 6.5, H + 1, 5, .5), .3); ribbon(c, st, 2.4); c.fillStyle = '#8a7a52'; c.fill(); water(c, () => ribbon(c, st, 1.9), W, H, cell, '#33718a'); c.strokeStyle = 'rgba(220,240,248,.4)'; c.lineWidth = .07; for (let k = 0; k < st.length - 12; k += 7) { const o = between(r, -1.4, 1.4); c.beginPath(); for (let i = 0; i < 9; i++) { const p = st[k + i]; c.lineTo(p[0] - Math.sin(p[2]) * o, p[1] + Math.cos(p[2]) * o); } c.stroke(); }
    path(c, wander(r, -1, 16.5, W + 1, 16, 5, .4), 1.8, '#a88b60'); path(c, [[14, 16], [14, 12]], 1.4, '#a88b60'); plankWay(c, 3.6, 15.4, 5.8, 2, r); [15.3, 17.4].forEach(y => { c.strokeStyle = '#5a3e22'; c.lineWidth = .1; c.beginPath(); c.moveTo(3.6, y); c.lineTo(9.4, y); c.stroke(); });
    const M = { x: 9, y: 3, w: 8, h: 9, f: 'wood' }, D = { x: 17, y: 5, w: 5, h: 7, f: 'stone' }; plan(c, [M, D], [[13, 12, 'h', 2], [17, 8, 'v'], [19, 12, 'h', 1]], r, { wall: '#54493c', top: '#8f8471' }); [[11, 3], [14, 3], [19, 5]].forEach(p => windowBar(c, p[0], p[1], 'h', 1.2));
    // su çarkı ve mil
    shadowed(c, sb(.35), sb(.2), sb(.28), 'rgba(0,20,30,.6)', () => { c.fillStyle = '#5a3e24'; c.fillRect(7.1, 4.4, 1.5, 5); }); for (let k = 0; k < 11; k++) { c.fillStyle = k % 2 ? '#8a6640' : '#a07a4c'; c.fillRect(7, 4.45 + k * .45, 1.7, .36); } c.fillStyle = 'rgba(235,248,252,.6)'; for (let k = 0; k < 12; k++) { c.beginPath(); c.arc(between(r, 6.6, 8.7), between(r, 9.3, 10.1), between(r, .1, .24), 0, TAU); c.fill(); } c.fillStyle = '#4a3018'; c.fillRect(8.4, 6.72, 3.2, .36);
    const stone = (x, y, q) => { shadowed(c, sb(.25), sb(.12), sb(.18), null, () => { c.fillStyle = '#7d776c'; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); }); c.fillStyle = '#b1aa9c'; c.beginPath(); c.arc(x, y, q * .86, 0, TAU); c.fill(); c.strokeStyle = 'rgba(70,64,54,.6)'; c.lineWidth = .06; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * q * .25, y + Math.sin(a) * q * .25); c.lineTo(x + Math.cos(a + .3) * q * .82, y + Math.sin(a + .3) * q * .82); c.stroke(); } c.fillStyle = '#4a3018'; c.beginPath(); c.arc(x, y, q * .2, 0, TAU); c.fill(); }; stone(12.4, 6.9, 1.35); stone(15.3, 5, .95); c.fillStyle = 'rgba(245,238,218,.55)'; for (let k = 0; k < 9; k++) { blobPath(c, 12.4 + between(r, -2, 2), 6.9 + between(r, -1.8, 2), between(r, .2, .5), .2, r, 7); c.fill(); }
    sacks(c, 9.7, 10.2, r, 6); sacks(c, 15.2, 7, r, 6); stairs(c, 9.3, 3.3, 1.1, 2.4, false, '#8a6440'); crate(c, 16.4, 11.2, .7, .1); barrel(c, 15.6, 11.3, .3); sacks(c, 17.6, 6, r, 9); sacks(c, 20.2, 5.8, r, 9); crate(c, 21.3, 10.6, .7, .2); crate(c, 21.3, 11.3, .6, 0); chest(c, 17.8, 11.2, 0); torch(c, 13, 3.4, 2); lamp(c, 12.4, 12.7); lamp(c, 15.6, 12.7); cart(c, 18.6, 14, .05, r); horse(c, 21.5, 14.1, .05, '#7a4a2a'); hay(c, 23.8, 10.5, .8, r); hay(c, 24.2, 12, .6, r);
    for (let y = 18.2; y < H; y += .42) for (let x = 11; x < W; x += .32) { c.fillStyle = shade('#d9b34c', between(r, -.15, .2)); c.fillRect(x + between(r, -.05, .05), y, .1, .34); } fence(c, 11, 17.9, W, 17.9); const av = (x, y) => distToPts(st, x, y) < 3 || (x > 7.8 && x < 25 && y > 1.6) || Math.abs(y - 16.3) < 2; scatterTrees(c, r, W, H, 22, av, 'tree'); for (let k = 0; k < 12; k++) { const p = pick(r, st), s = pick(r, [-1, 1]); if ((p[1] > 14.4 && p[1] < 18.4) || (s > 0 && p[1] < 13)) continue; rock(c, p[0] + s * 2.2, p[1], between(r, .18, .38), r, '#8d8a80'); }
    if (v === 'night') night(c, W, H, [[13, 5, 4.6], [14, 12.6, 4.4], [19, 8, 3]]);
  } };

  // Boş zeminler: token ve kendi çizimin için sade arka plan.
  T.plain = { n: 'Boş zemin', w: 30, h: 22, draw(c, r, W, H, cell, v) {
    const soft = (cols, n, a, b) => { for (let k = 0; k < n; k++) { const x = between(r, 0, W), y = between(r, 0, H), q = between(r, a, b) * 1.35, col = pick(r, cols), g = c.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, col); g.addColorStop(.45, col); g.addColorStop(1, col.replace(/,[^,]*\)$/, ',0)')); c.save(); c.translate(x, y); c.rotate(between(r, -.4, .4)); c.scale(1, between(r, .55, .85)); c.fillStyle = g; c.fillRect(-q, -q, q * 2, q * 2); c.restore(); } }, tuft = (n, col) => { for (let k = 0; k < n; k++) { const x = between(r, 0, W), y = between(r, 0, H); c.strokeStyle = shade(col, between(r, -.15, .2)); c.lineWidth = .05; c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(x + i * .06, y); c.lineTo(x + i * .14, y - .26); } c.stroke(); } }, peb = (n, col) => { for (let k = 0; k < n; k++) rock(c, between(r, 0, W), between(r, 0, H), between(r, .08, .18), r, col); };
    if (v === 'snow') { outdoor(c, W, H, cell, '#e4eaee', ['#ffffff', '#c9d4dc', '#b4c2cc'], 'snowtop'); soft(['rgba(255,255,255,.35)', 'rgba(170,190,206,.16)'], 34, 1.4, 4); c.strokeStyle = 'rgba(160,182,198,.35)'; c.lineWidth = .1; for (let k = 0; k < 22; k++) { const x = between(r, 0, W), y = between(r, 0, H), L = between(r, 1.6, 3.6); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - .5, x + L, y); c.stroke(); } peb(8, '#a7b2ba'); }
    else if (v === 'desert') { fillAll(c, W, H, cell, '#ddbf87', ['#ead2a0', '#c9a970', '#bb985c'], .1, 'dune'); soft(['rgba(255,238,200,.22)', 'rgba(170,130,75,.13)'], 26, 1.6, 4.4); for (let k = 0; k < 30; k++) { const x = between(r, -1, W), y = between(r, 0, H), L = between(r, 2.4, 5.5); c.strokeStyle = 'rgba(160,120,65,.32)'; c.lineWidth = .13; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - .9, x + L, y); c.stroke(); c.strokeStyle = 'rgba(255,242,208,.45)'; c.lineWidth = .08; c.beginPath(); c.moveTo(x, y - .12); c.quadraticCurveTo(x + L / 2, y - 1.02, x + L, y - .12); c.stroke(); } peb(12, '#b39c72'); }
    else if (v === 'stone') { c.fillStyle = '#5d574c'; c.fillRect(0, 0, W, H); flagstones(c, 0, 0, W, H, '#918a7b', r, 1); c.fillStyle = texture(c, cell, 'rgba(0,0,0,0)', ['#5a5344', '#b9ae97'], .05, 'plaindirt'); c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(40,34,26,.4)'; c.lineWidth = .045; for (let k = 0; k < 16; k++) { let x = between(r, 0, W), y = between(r, 0, H); c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 4; i++) { x += between(r, -.6, .6); y += between(r, -.5, .5); c.lineTo(x, y); } c.stroke(); } soft(['rgba(96,120,70,.18)', 'rgba(0,0,0,.07)'], 12, .5, 1.4); }
    else if (v === 'wood') { planks(c, 0, 0, W, H, '#9c7548', r); soft(['rgba(60,36,14,.1)', 'rgba(255,225,170,.07)'], 20, 1, 3); c.fillStyle = 'rgba(50,30,14,.5)'; for (let k = 0; k < 120; k++) { c.beginPath(); c.arc(between(r, 0, W), Math.floor(between(r, 0, H / .33)) * .33 + .16, .03, 0, TAU); c.fill(); } }
    else if (v === 'cave') { fillAll(c, W, H, cell, '#6e6253', ['#857561', '#544a3e', '#9a8a72'], .11, 'cavefloor'); soft(['rgba(0,0,0,.12)', 'rgba(210,190,155,.09)'], 34, 1, 3.2); peb(46, '#7f7362'); c.strokeStyle = 'rgba(30,24,18,.4)'; c.lineWidth = .05; for (let k = 0; k < 14; k++) { let x = between(r, 0, W), y = between(r, 0, H); c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 5; i++) { x += between(r, -.7, .7); y += between(r, -.5, .5); c.lineTo(x, y); } c.stroke(); } }
    else if (v === 'sea') { c.fillStyle = texture(c, cell, '#2a6079', ['#357390', '#204e64', '#47849f'], .07, 'plainsea'); c.fillRect(0, 0, W, H); soft(['rgba(110,180,200,.1)', 'rgba(0,20,40,.12)'], 22, 1.6, 4.6); waves(c, r, W, H, 170); }
    else { outdoor(c, W, H, cell, '#5f7d3a', GRASS, 'grass'); soft(['rgba(150,180,90,.14)', 'rgba(40,64,24,.13)'], 30, 1.2, 3.8); tuft(150, '#7fa04a'); for (let k = 0; k < 46; k++) { c.fillStyle = pick(r, ['#e8d46a', '#d9e3f0', '#c97ab0', '#f0f0e0']); c.beginPath(); c.arc(between(r, 0, W), between(r, 0, H), .06, 0, TAU); c.fill(); } peb(14, '#8a8578'); }
  } };

  T.caravan = { n: 'Kervan pususu', w: 30, h: 20, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow', des = v === 'desert'; snow ? outdoor(c, W, H, cell, '#e4eaee', ['#ffffff', '#c9d4dc', '#b4c2cc'], 'snowtop') : des ? fillAll(c, W, H, cell, '#d6b77e', ['#e4c88e', '#c4a46a', '#b8955c'], .1, 'sand') : outdoor(c, W, H, cell, '#5f7d3a', GRASS, 'grass');
    const rd = wander(r, -1, 10, W + 1, 10, 5, .7), P = along(rd, .5), at = t => P[Math.floor(t * (P.length - 1))], rockC = snow ? '#a7b2ba' : des ? '#b39c72' : '#8a8578'; path(c, rd, 3.2, snow ? '#cbd4da' : des ? '#c2a067' : '#9a7d55'); c.strokeStyle = 'rgba(70,50,30,.28)'; c.lineWidth = .14; [-.65, .65].forEach(o => { trace(c, P.map(p => [p[0], p[1] + o])); c.stroke(); });
    // yolu kesen ağaç ya da kaya yığını
    const bl = at(.87); if (des) for (let k = 0; k < 10; k++) rock(c, bl[0] + between(r, -.7, .7), bl[1] - 2.2 + k * .5, between(r, .45, .85), r, rockC); else { c.save(); c.translate(bl[0], bl[1]); c.rotate(1.35); shadowed(c, sb(.3), sb(.2), sb(.26), null, () => { c.fillStyle = '#5f4527'; c.fillRect(-3, -.36, 6, .72); }); c.fillStyle = '#7d5e38'; c.fillRect(-3, -.3, 6, .24); c.fillStyle = '#c9a06a'; c.beginPath(); c.ellipse(3, 0, .14, .36, 0, 0, TAU); c.fill(); c.restore(); tree(c, bl[0] - .7, bl[1] - 3.2, 1.6, r, snow ? ['#4d6656', '#668070', '#a9bcb2', '#e8f0ee'] : null); }
    const wagon = (p, a, col, tip) => { c.save(); c.translate(p[0], p[1]); c.rotate(a); c.fillStyle = '#33241a'; if (tip) [[-.9, 1], [.7, 1]].forEach(q => { c.beginPath(); c.arc(q[0], q[1], .42, 0, TAU); c.fill(); c.fillStyle = '#8a6640'; c.beginPath(); c.arc(q[0], q[1], .28, 0, TAU); c.fill(); c.fillStyle = '#33241a'; c.fillRect(q[0] - .3, q[1] - .04, .6, .08); c.fillRect(q[0] - .04, q[1] - .3, .08, .6); }); else [[-1.1, -1], [.6, -1], [-1.1, .82], [.6, .82]].forEach(q => c.fillRect(q[0], q[1], .6, .18)); shadowed(c, sb(.25), sb(.16), sb(.22), null, () => { c.fillStyle = '#6b4a2a'; c.fillRect(-1.5, -.84, 3, 1.68); }); planks(c, -1.42, -.76, 2.84, 1.52, '#96703f', r, true); if (col) { c.fillStyle = col; c.fillRect(-1.35, -.86, 2.5, 1.72); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-1.35, 0, 2.5, .86); c.strokeStyle = 'rgba(60,44,24,.5)'; c.lineWidth = .06; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(-1.35 + k * .625, -.86); c.lineTo(-1.35 + k * .625, .86); c.stroke(); } } c.strokeStyle = '#5a3e22'; c.lineWidth = .1; c.beginPath(); c.moveTo(1.5, -.3); c.lineTo(2.6, -.12); c.moveTo(1.5, .3); c.lineTo(2.6, .12); c.stroke(); c.restore(); };
    const w1 = at(.62), w2 = at(.4), w3 = at(.17); wagon(w1, w1[2] + .08, '#e4d9bd'); horse(c, w1[0] + 3.3, w1[1] + .1, w1[2] + .1, '#7a4a2a'); wagon([w2[0], w2[1] - .5], w2[2] - .7, null, true); wagon(w3, w3[2] - .05, pick(r, ['#a6533a', '#4f6f86'])); horse(c, w3[0] + 3.2, w3[1] - .2, w3[2] - .15, '#3f3028');
    for (let k = 0; k < 12; k++) { const x = w2[0] + between(r, -1, 3.4), y = w2[1] + between(r, .7, 2.6); k % 3 === 0 ? crate(c, x, y, .55, r() * 2) : k % 3 === 1 ? barrel(c, x, y, .28) : sacks(c, x, y, r, 1); } chest(c, w2[0] + 1.8, w2[1] - 1.6, .4); for (let k = 0; k < 14; k++) { const x = between(r, 3, 24), y = 10 + between(r, -2.6, 2.6); c.save(); c.translate(x, y); c.rotate(r() * TAU); c.fillStyle = '#6a4a2a'; c.fillRect(-.35, -.03, .7, .06); c.fillStyle = '#c5cacd'; c.fillRect(.3, -.06, .14, .12); c.restore(); }
    // iki yanda siper
    const road = (x, y) => distToPts(P, x, y); [[5, 4.2], [14.5, 3.6], [24, 4.4], [8.6, 15.8], [18.5, 16.2], [27, 15.4]].forEach(([x, y]) => { for (let k = 0; k < 4; k++) rock(c, x + between(r, -1.3, 1.3), y + between(r, -.6, .6), between(r, .45, .95), r, rockC); }); for (let k = 0; k < 26; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (road(x, y) > 2.9) des ? rock(c, x, y, between(r, .15, .35), r, rockC) : bush(c, x, y, between(r, .3, .55), r, snow ? '#7f9a86' : '#4c7a3a'); }
    if (des) { for (let k = 0; k < 9; k++) { const x = between(r, 1, W - 1), y = between(r, 1, H - 1); if (road(x, y) < 3.4) continue; shadowed(c, sb(.12), sb(.1), sb(.14), null, () => { c.fillStyle = '#4f7f45'; c.fillRect(x - .12, y - .6, .24, 1.2); c.fillRect(x - .45, y - .2, .9, .2); c.fillRect(x - .45, y - .45, .18, .4); c.fillRect(x + .27, y - .5, .18, .45); }); } } else scatterTrees(c, r, W, H, 46, (x, y) => road(x, y) < 4 || [[5, 4.2], [14.5, 3.6], [24, 4.4], [8.6, 15.8], [18.5, 16.2], [27, 15.4]].some(p => Math.hypot(p[0] - x, p[1] - y) < 2.2), snow ? 'snow' : 'tree');
    if (v === 'night') { torch(c, w1[0] - 1.4, w1[1] - 1.1, 2); campfire(c, w3[0] - .4, w3[1] - 2.4); night(c, W, H, [[w1[0] - 1.4, w1[1] - 1.1, 5], [w3[0] - .4, w3[1] - 2.4, 6], [w2[0], w2[1], 4]]); }
  } };

  T.tunnel = { n: 'Kaçakçı tüneli', w: 32, h: 16, draw(c, r, W, H, cell) {
    mirror(c, r, W); c.fillStyle = texture(c, cell, '#3f372f', ['#504639', '#2d2721', '#61543f'], .14, 'tunrock'); c.fillRect(0, 0, W, H); for (let k = 0; k < 26; k++) { c.fillStyle = shade('#3f372f', between(r, -.2, .12)); blobPath(c, between(r, 0, W), between(r, 0, H), between(r, .8, 2.2), between(r, .6, 1.5), r, 7); c.fill(); }
    const P = along(wander(r, -1, 8, W + 1, 8, 6, 1.7), .25), at = x => P.reduce((a, p) => Math.abs(p[0] - x) < Math.abs(a[0] - x) ? p : a), a1 = at(8), a2 = at(22), rooms = [{ x: 6, y: 1, w: 6, h: 4, p: a1, d: -1 }, { x: 19, y: 11, w: 7, h: 4, p: a2, d: 1 }], floor = (g, col) => { c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = col; c.lineWidth = 3 + g; trace(c, P); c.stroke(); rooms.forEach(q => { c.fillRect(q.x - g / 2, q.y - g / 2, q.w + g, q.h + g); const cx = Math.floor(q.p[0]); q.cx = cx; q.d < 0 ? c.fillRect(cx - g / 2, q.y + q.h - .2, 2 + g, q.p[1] - q.y - q.h + .4) : c.fillRect(cx - g / 2, q.p[1], 2 + g, q.y - q.p[1] + .2); }); };
    shadowed(c, sb(.5), 0, 0, 'rgba(0,0,0,.85)', () => floor(.7, '#211b16')); floor(.36, '#6b6153'); floor(0, texture(c, cell, '#8f8473', ['#a39785', '#746a5b', '#b4a894'], .12, 'tunfloor')); c.save(); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = .06; for (let i = 0; i < P.length; i += 4) { const p = P[i]; c.beginPath(); c.moveTo(p[0] - Math.sin(p[2]) * -1.45, p[1] + Math.cos(p[2]) * -1.45); c.lineTo(p[0] - Math.sin(p[2]) * 1.45, p[1] + Math.cos(p[2]) * 1.45); c.stroke(); } c.restore(); rooms.forEach(q => clipRect(c, q.x, q.y, q.w, q.h, () => flagstones(c, q.x, q.y, q.w, q.h, '#8f8778', r, 1)));
    for (let i = 14; i < P.length; i += 20) { const p = P[i]; if (rooms.some(q => Math.abs(q.cx + 1 - p[0]) < 1.6)) continue; c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); shadowed(c, sb(.18), sb(.1), sb(.14), null, () => { c.fillStyle = '#7a5630'; c.fillRect(-.14, -1.6, .28, 3.2); c.fillStyle = '#5a3e22'; c.fillRect(-.24, -1.75, .48, .42); c.fillRect(-.24, 1.33, .48, .42); }); c.restore(); }
    c.fillStyle = 'rgba(50,80,84,.55)'; for (let k = 0; k < 4; k++) { const p = pick(r, P); blobPath(c, p[0], p[1] + between(r, -.6, .6), between(r, .6, 1.3), between(r, .3, .6), r, 9); c.fill(); }
    const A = rooms[0], B = rooms[1]; door(c, A.cx, A.y + A.h, 'h', 2); door(c, B.cx, B.y, 'h', 2); for (let i = 0; i < 9; i++) (i % 3 ? crate(c, A.x + .6 + (i % 5) * 1.1, A.y + .6 + Math.floor(i / 5) * .95, .72, between(r, -.12, .12)) : barrel(c, A.x + .6 + (i % 5) * 1.1, A.y + .6 + Math.floor(i / 5) * .95, .33)); sacks(c, A.x + .5, A.y + 3.2, r, 3); chest(c, A.x + 5.4, A.y + 3.4, 0); bed(c, B.x + .3, B.y + 1.7, 1, 2, '#7a5a3a'); bed(c, B.x + 1.7, B.y + 1.7, 1, 2, '#4f6a7a'); table(c, B.x + 4.6, B.y + 2.6, 2, 1.1); [[-.6, -.9], [.6, -.9], [-.6, .9]].forEach(q => chair(c, B.x + 4.6 + q[0], B.y + 2.6 + q[1])); candle(c, B.x + 4.9, B.y + 2.5); rack(c, B.x + 4.8, B.y + .2, 1.8, r); chest(c, B.x + 6.4, B.y + 3.5, 0);
    const cv = at(16); for (let k = 0; k < 13; k++) rock(c, cv[0] + between(r, -1.3, 1.3), cv[1] - 1.4 + between(r, 0, 1.6), between(r, .25, .6), r, '#7d7365'); [3, 13, 19, 29].forEach(x => { const p = at(x); torch(c, p[0] + Math.sin(p[2]) * 1.4, p[1] - Math.cos(p[2]) * 1.4, 2.3); }); torch(c, A.x + 3, A.y + .2, 2.2); torch(c, B.x + 3.4, B.y + 3.8, 2.2); const e = at(28); c.fillStyle = '#6a4a2a'; c.fillRect(e[0] - .4, e[1] - 1.3, .1, 1.3); c.fillRect(e[0] + .3, e[1] - 1.3, .1, 1.3); for (let k = 0; k < 4; k++) c.fillRect(e[0] - .4, e[1] - 1.15 + k * .32, .8, .08); glow(c, e[0], e[1] - .8, 1.8, '230,240,255', .4); bones(c, cv[0] + 2.4, cv[1] + .8, r);
  } };

  T.wreck = { n: 'Batık gemi', w: 30, h: 20, draw(c, r, W, H, cell) {
    c.fillStyle = texture(c, cell, '#4f8b8a', ['#5f9c98', '#3f7674', '#74aea6'], .1, 'seabed'); c.fillRect(0, 0, W, H); for (let k = 0; k < 22; k++) { const x = between(r, -1, W), y = between(r, 0, H), L = between(r, 2, 5); c.strokeStyle = 'rgba(200,226,205,.2)'; c.lineWidth = .14; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - .7, x + L, y); c.stroke(); }
    for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(16,48,62,.28)'; blobPath(c, between(r, 0, W), pick(r, [between(r, 0, 3), between(r, 17, 20)]), between(r, 2, 5), between(r, 1, 2.2), r, 11); c.fill(); }
    // iki parça gövde
    const half = (x, y, a, bow) => { c.save(); c.translate(x, y); c.rotate(a); const hull = () => { c.beginPath(); if (bow) { c.moveTo(-5, -3.2); c.lineTo(-4.2, -2); c.lineTo(-5.4, -1); c.lineTo(-4.4, .2); c.lineTo(-5.2, 1.4); c.lineTo(-4.5, 3.2); c.lineTo(1.6, 3.2); c.quadraticCurveTo(4.6, 2.6, 6.4, 0); c.quadraticCurveTo(4.6, -2.6, 1.6, -3.2); } else { c.moveTo(5, -3.2); c.lineTo(4.4, -1.8); c.lineTo(5.4, -.6); c.lineTo(4.2, .4); c.lineTo(5.2, 1.8); c.lineTo(4.6, 3.2); c.lineTo(-4, 3.2); c.quadraticCurveTo(-5.4, 3, -5.4, 0); c.quadraticCurveTo(-5.4, -3, -4, -3.2); } c.closePath(); }; shadowed(c, sb(.7), sb(.3), sb(.4), 'rgba(0,20,30,.7)', () => { hull(); c.fillStyle = '#3d3426'; c.fill(); }); c.save(); hull(); c.clip(); planks(c, -6, -3.4, 13, 6.8, '#7d6f4e', r); for (let k = 0; k < 4; k++) { c.fillStyle = '#1f2a2a'; blobPath(c, between(r, -3.6, 3.6), between(r, -2, 2), between(r, .5, 1.1), between(r, .4, .8), r, 8); c.fill(); } for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(86,140,110,.45)'; blobPath(c, between(r, -5, 5), between(r, -3, 3), between(r, .4, 1.2), between(r, .3, .8), r, 9); c.fill(); } c.restore(); hull(); c.strokeStyle = '#4a3d29'; c.lineWidth = .3; c.stroke(); if (bow) { c.fillStyle = '#4a3d29'; c.beginPath(); c.arc(0, 0, .42, 0, TAU); c.fill(); c.fillStyle = '#1f2a2a'; c.fillRect(-3, -.9, 1.8, 1.8); c.strokeStyle = '#8a7a56'; c.lineWidth = .08; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(-3 + k * .45, -.9); c.lineTo(-3 + k * .45, .9); c.stroke(); } } else { c.strokeStyle = '#4a3d29'; c.lineWidth = .16; c.beginPath(); c.arc(-3.4, 0, .6, 0, TAU); c.stroke(); planks(c, -5, -2.7, 2.2, 1.6, '#6a5d40', r, true); } [-1, 1].forEach(s => [-2.4, 0, 2].forEach(q => { c.fillStyle = '#23282a'; c.fillRect(q - .14, s > 0 ? 2.4 : -3.3, .28, .9); })); c.restore(); };
    half(8.4, 8.2, .22, false); half(20.6, 11.4, .42, true); c.save(); c.translate(14, 14); c.rotate(-.5); shadowed(c, sb(.3), sb(.2), sb(.3), null, () => { c.fillStyle = '#5c4d33'; c.fillRect(-5, -.24, 10, .48); c.fillRect(1.4, -2, .3, 4); }); c.fillStyle = 'rgba(200,205,180,.55)'; c.beginPath(); c.moveTo(1.7, -1.8); c.quadraticCurveTo(3.6, -.8, 4.2, 1.2); c.lineTo(1.7, 1.6); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = '#3a4042'; c.lineWidth = .2; c.beginPath(); c.moveTo(25.4, 4); c.lineTo(25.4, 6.4); c.stroke(); c.beginPath(); c.arc(25.4, 5.6, .95, .3, Math.PI - .3); c.stroke(); c.beginPath(); c.arc(25.4, 3.8, .24, 0, TAU); c.stroke();
    for (let k = 0; k < 34; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (Math.hypot((x - 8.4) / 6.4, (y - 8.2) / 4.4) < 1 || Math.hypot((x - 20.6) / 7, (y - 11.4) / 4.8) < 1) continue; const t = r(); if (t < .4) { const col = pick(r, ['#e0705f', '#e59a4c', '#c76aa0', '#f0c86a']); c.strokeStyle = shade(col, -.2); c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r(); c.lineWidth = .15; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * .5, y + Math.sin(a) * .5); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(x + Math.cos(a) * .52, y + Math.sin(a) * .52, .13, 0, TAU); c.fill(); } } else if (t < .75) { c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.strokeStyle = pick(r, ['#3f8a5a', '#57a06a', '#2f6e4c']); c.lineWidth = .12; const q = x + (i - 2) * .16; c.beginPath(); c.moveTo(q, y + .5); c.quadraticCurveTo(q + .3, y, q - .1, y - .6); c.stroke(); } } else rock(c, x, y, between(r, .35, .8), r, '#6c8280'); }
    coins(c, 14.6, 9.6, 1.4, .8, r, 60); chest(c, 14, 8.9, .3); chest(c, 16, 10.4, -.5); crate(c, 13, 11, .6, .6); barrel(c, 16.4, 7.8, .32); barrel(c, 12.6, 4, .32); bones(c, 11.6, 13.4, r); bones(c, 18, 5.6, r); for (let k = 0; k < 44; k++) { c.strokeStyle = 'rgba(225,245,245,.5)'; c.lineWidth = .04; c.beginPath(); c.arc(between(r, 0, W), between(r, 0, H), between(r, .05, .16), 0, TAU); c.stroke(); } for (let k = 0; k < 5; k++) { const x = between(r, 0, W); c.fillStyle = 'rgba(210,245,240,.06)'; c.beginPath(); c.moveTo(x, -1); c.lineTo(x + 2, -1); c.lineTo(x - 3, H + 1); c.lineTo(x - 7, H + 1); c.closePath(); c.fill(); }
  } };

  T.lighthouse = { n: 'Deniz feneri', w: 26, h: 22, draw(c, r, W, H, cell, v) {
    mirror(c, r, W); c.fillStyle = texture(c, cell, '#255a73', ['#30708c', '#1c475c', '#41809b'], .07, 'lightsea'); c.fillRect(0, 0, W, H); waves(c, r, W, H, 90); const cx = 12, cy = 10, sd = Math.floor(r() * 1e6), isle = g => blobPath(c, cx + 1, cy + .4, 9.6 + g, 7.4 + g, rng(sd), 16); [[1.5, 'rgba(150,205,220,.3)'], [.8, 'rgba(235,248,250,.6)']].forEach(([g, col]) => { isle(g); c.fillStyle = col; c.fill(); }); shadowed(c, sb(.5), sb(.2), sb(.4), 'rgba(0,15,25,.7)', () => { isle(0); c.fillStyle = '#6c665a'; c.fill(); }); isle(-.55); c.fillStyle = '#8a8374'; c.fill(); isle(-1.1); c.fillStyle = texture(c, cell, '#7f9550', ['#90a75f', '#69803f', '#a3a184'], .13, 'islegrass'); c.fill();
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; rock(c, cx + 1 + Math.cos(a) * between(r, 8, 9.4), cy + .4 + Math.sin(a) * between(r, 6, 7.2), between(r, .3, .8), r, '#837d70'); }
    path(c, [[cx, cy + 4], [cx + 1, cy + 6], [cx + 4, 18]], 1.4, '#a5977a'); plankWay(c, 15, 16.4, 2, 5, r); c.fillStyle = '#4a3020'; [17, 19, 21].forEach(y => [15, 17].forEach(x => { c.beginPath(); c.arc(x, y, .16, 0, TAU); c.fill(); })); boat(c, 18.4, 19.2, 3, 1.3, 1.5);
    const K = { x: 16, y: 6, w: 5, h: 5, f: 'wood' }; plan(c, [K], [[18, 11, 'h']], r); bed(c, 19.7, 6.3, 1, 2.1, '#3f6a8a'); table(c, 17.5, 8.6, 1.5, 1.1); chair(c, 17.5, 9.6); c.fillStyle = '#4a4540'; c.fillRect(16.3, 6.3, 1.2, .8); c.fillStyle = '#ff9a3a'; c.fillRect(16.6, 6.5, .6, .35); glow(c, 16.9, 6.8, 2, '255,170,80', .45); chest(c, 20.3, 10.5, 0); path(c, [[18.5, 11.3], [17, 14], [15.8, 16]], 1.1, '#a5977a');
    const R = 4; shadowed(c, sb(.8), sb(.35), sb(.45), 'rgba(0,0,0,.65)', () => { c.fillStyle = '#a5433a'; c.beginPath(); c.arc(cx, cy, R + .9, 0, TAU); c.fill(); }); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ece6d8' : '#b04a3f'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R + .75, i / 16 * TAU, (i + 1) / 16 * TAU); c.closePath(); c.fill(); } c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip(); c.fillStyle = '#5d574c'; c.fillRect(cx - 5, cy - 5, 10, 10); flagstones(c, cx - 4, cy - 4, 8, 8, '#a39a88', r, 1); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .7; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.restore(); spiral(c, cx, cy, 1.45); door(c, cx - .5, cy + R + .4, 'h', 1); for (let i = 0; i < 4; i++) barrel(c, cx - 2.6 + (i % 2) * .75, cy - 2 + Math.floor(i / 2) * .7, .32); crate(c, cx + 2.4, cy - 2, .8, .2); crate(c, cx + 2.9, cy - .9, .65, .5); table(c, cx + 2.5, cy + 1.9, 1.4, .9); candle(c, cx + 2.6, cy + 1.8); shelf(c, cx - 3.5, cy + .6, .6, 1.8, r); glow(c, cx, cy, 3, '255,225,150', .4);
    for (let k = 0; k < 9; k++) { const a = r() * TAU; bush(c, cx + 1 + Math.cos(a) * 6.8, cy + Math.sin(a) * 5, between(r, .3, .45), r, '#6a8544'); } for (let k = 0; k < 9; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (Math.hypot((x - cx - 1) / 11.5, (y - cy) / 9.4) > 1) rock(c, x, y, between(r, .3, .7), r, '#6f7470'); } lamp(c, 14.6, 16.2); lamp(c, 17.4, 21);
    if (v === 'night') { night(c, W, H, [[cx, cy, 6.5], [18, 8, 4], [14.6, 16.2, 3.4], [17.4, 21, 3.4]], 'rgba(10,18,52,.56)'); [[-.5, .16], [Math.PI - .5, .16]].forEach(([a, s]) => { const g = c.createRadialGradient(cx, cy, 2, cx, cy, 17); g.addColorStop(0, 'rgba(255,240,180,.42)'); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 17, a - s, a + s); c.closePath(); c.fill(); }); }
  } };

  T.fey = { n: 'Peri ormanı', w: 28, h: 20, draw(c, r, W, H, cell) {
    outdoor(c, W, H, cell, '#3f7466', ['#4d8776', '#325e54', '#64a08a', '#5a6fa0'], 'feygrass'); const cx = 15 + between(r, -2, 2), cy = 10 + between(r, -1, 1); for (let k = 0; k < 16; k++) { c.fillStyle = pick(r, ['rgba(150,110,200,.14)', 'rgba(110,210,190,.13)']); blobPath(c, between(r, 0, W), between(r, 0, H), between(r, 1.4, 3.6), between(r, 1, 2.4), r, 10); c.fill(); }
    const P = along(wander(r, -1, between(r, 6, 14), cx - 5, cy + 1.4, 3, 1.4), 1.05); P.forEach(p => { glow(c, p[0], p[1], .9, '170,240,230', .3); shadowed(c, sb(.08), sb(.05), sb(.08), null, () => { c.fillStyle = '#9fb6b6'; blobPath(c, p[0], p[1], .42, .34, r, 8); c.fill(); }); c.fillStyle = '#c9dedb'; blobPath(c, p[0] - .06, p[1] - .07, .26, .18, r, 7); c.fill(); });
    c.fillStyle = texture(c, cell, '#5a9a84', ['#6cae97', '#478270', '#a3d8c0'], .1, 'feyclear'); blobPath(c, cx, cy, 6.2, 4.8, r, 14); c.fill(); const sd = Math.floor(r() * 1e6); glow(c, cx + 1, cy - .6, 4.6, '130,230,255', .35); water(c, () => blobPath(c, cx + 1, cy - .6, 2.8, 1.9, rng(sd), 11), W, H, cell, '#4aa3c4'); for (let k = 0; k < 9; k++) { const a = r() * TAU, d = r() * .8, x = cx + 1 + Math.cos(a) * 2.3 * d, y = cy - .6 + Math.sin(a) * 1.5 * d; c.fillStyle = '#4f9a6a'; c.beginPath(); c.arc(x, y, .24, .4, TAU - .1); c.lineTo(x, y); c.fill(); if (k % 3 === 0) { c.fillStyle = '#ffc6e4'; c.beginPath(); c.arc(x, y, .12, 0, TAU); c.fill(); } }
    // mantar halkası ve taş kapı
    const mx = cx - 3.4, my = cy + 2.4; sigil(c, mx, my, 1.2, '#d9b8ff', 6); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; mushroom(c, mx + Math.cos(a) * 1.75, my + Math.sin(a) * 1.75, between(r, .2, .3), pick(r, ['#e0705f', '#d885c9', '#f0b45a']), true); } glow(c, cx + 4.8, cy + 1.4, 2.4, '220,170,255', .5); [[4.8, .2], [4.8, 2.7]].forEach(p => { shadowed(c, sb(.25), sb(.18), sb(.22), null, () => { c.fillStyle = '#7d8a90'; blobPath(c, cx + p[0], cy + p[1], .6, .5, r, 7); c.fill(); }); c.fillStyle = '#a9b8bc'; blobPath(c, cx + p[0] - .08, cy + p[1] - .08, .4, .3, r, 7); c.fill(); }); c.fillStyle = 'rgba(225,190,255,.75)'; c.beginPath(); c.ellipse(cx + 4.8, cy + 1.45, .22, .95, 0, 0, TAU); c.fill();
    const pals = [['#6a3f86', '#85539f', '#a673bd', '#cda2dd'], ['#2f7a7a', '#3f9490', '#5fb3a8', '#92d6c6'], ['#a3477a', '#bd5f90', '#d684ab', '#f0b3cd'], ['#3f5f9a', '#5276b3', '#7497cc', '#a8c2e6']], put = []; for (let t = 0; t < 1400 && put.length < 62; t++) { const x = between(r, -.5, W + .5), y = between(r, -.5, H + .5), q = between(r, .9, 1.7); if (Math.hypot((x - cx) / 8, (y - cy) / 6.6) < 1 || distToPts(P, x, y) < 2 || put.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + q) * .66)) continue; put.push([x, y, q]); }
    for (let k = 0; k < 26; k++) { const x = between(r, 0, W), y = between(r, 0, H); if (distToPts(P, x, y) < 1.3 || Math.hypot((x - cx - 1) / 4, (y - cy) / 3.4) < 1) continue; mushroom(c, x, y, between(r, .16, .34), pick(r, ['#7a9ad8', '#d885c9', '#58c8a8']), true); } put.sort((a, b) => a[1] - b[1]).forEach(p => tree(c, p[0], p[1], p[2], r, pick(r, pals))); for (let k = 0; k < 70; k++) { const x = between(r, 0, W), y = between(r, 0, H); glow(c, x, y, .3, pick(r, ['255,250,180', '190,255,240', '255,200,245']), .8); }
  } };

  T.witch = { n: 'Cadı kulübesi', w: 26, h: 20, draw(c, r, W, H, cell, v) {
    outdoor(c, W, H, cell, '#4d5a36', ['#3e4a2a', '#66704a', '#2f3a22'], 'witchgrass'); mirror(c, r, W); [[4, 4, 3.4, 2.4], [22.4, 5, 2.8, 3], [4.6, 16.6, 3.8, 2.2], [21.6, 17, 3.6, 2]].forEach(p => { const sd = Math.floor(r() * 1e6); water(c, () => blobPath(c, p[0], p[1], p[2], p[3], rng(sd), 11), W, H, cell, '#3a4a3a'); for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(130,160,80,.6)'; c.beginPath(); c.arc(p[0] + between(r, -p[2], p[2]) * .6, p[1] + between(r, -p[3], p[3]) * .5, .22, 0, TAU); c.fill(); } });
    const pth = [[13, 13], [13.6, 15], [12, 17.4], [13, H + 1]]; path(c, pth, 1.4, '#6b6044'); for (let k = 0; k < 80; k++) { c.strokeStyle = '#7a8a4a'; c.lineWidth = .04; const x = between(r, 0, W), y = between(r, 0, H); c.beginPath(); c.moveTo(x, y); c.lineTo(x + between(r, -.15, .15), y - .35); c.stroke(); }
    // kemik çit
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + .1; if (Math.abs(Math.atan2(Math.sin(a - 1.5), Math.cos(a - 1.5))) < .24) continue; const x = 13 + Math.cos(a) * 8.4, y = 8.6 + Math.sin(a) * 7; c.fillStyle = '#4a3826'; c.fillRect(x - .08, y - .4, .16, .8); if (i % 4 === 0) { c.fillStyle = '#e6dfca'; c.beginPath(); c.arc(x, y - .45, .2, 0, TAU); c.fill(); c.fillStyle = '#2a211c'; c.fillRect(x - .11, y - .49, .08, .08); c.fillRect(x + .03, y - .49, .08, .08); } }
    const A = { x: 9, y: 4, w: 8, h: 7, f: 'dark' }, B = { x: 6, y: 5, w: 3, h: 5, f: 'dark' }; plan(c, [A, B], [[12, 11, 'h', 2], [9, 7, 'v']], r, { wall: '#33291f', top: '#5f4f3b' }); planks(c, 11, 11.2, 4, 1.3, '#7a5f40', r, true); [[10, 4], [14.5, 4]].forEach(p => windowBar(c, p[0], p[1], 'h', 1.2));
    c.fillStyle = 'rgba(60,40,80,.55)'; c.beginPath(); c.arc(13, 7.6, 1.9, 0, TAU); c.fill(); sigil(c, 13, 7.6, 1.7, '#b8f07a', 5); glow(c, 13, 7.6, 2.8, '150,240,100', .5); shadowed(c, sb(.2), sb(.12), sb(.18), null, () => { c.fillStyle = '#26282a'; c.beginPath(); c.arc(13, 7.6, .85, 0, TAU); c.fill(); }); c.fillStyle = '#7fce4a'; c.beginPath(); c.arc(13, 7.6, .66, 0, TAU); c.fill(); for (let k = 0; k < 7; k++) { c.fillStyle = '#c9f59a'; c.beginPath(); c.arc(13 + between(r, -.45, .45), 7.6 + between(r, -.45, .45), between(r, .06, .14), 0, TAU); c.fill(); }
    shelf(c, 9.25, 4.25, 2.6, .6, r); for (let i = 0; i < 9; i++) { c.fillStyle = pick(r, ['#6fd1a0', '#d46a8a', '#7aa6e0', '#e3c04e', '#b48ae0']); c.beginPath(); c.arc(13.6 + i * .34, 4.55 + (i % 2) * .16, .13, 0, TAU); c.fill(); } table(c, 15.7, 7.2, 1.2, 2.2); bones(c, 15.6, 6.8, r); candle(c, 15.8, 7.9); table(c, 10.4, 9.6, 1.6, 1); c.fillStyle = '#efe6cd'; c.fillRect(10, 9.4, .7, .5); candle(c, 11, 9.4); bed(c, 6.3, 5.3, 1.1, 2.1, '#5a3f6e'); chest(c, 7.9, 9.4, 0); shelf(c, 8.1, 5.3, .6, 1.6, r); for (let i = 0; i < 5; i++) { c.strokeStyle = '#6f8a3e'; c.lineWidth = .08; c.beginPath(); c.moveTo(14.6 + i * .42, 10.7); c.lineTo(14.7 + i * .42, 10.2); c.stroke(); }
    [[10.2, 12.4], [16, 12], [17.8, 9.4]].forEach(p => { c.fillStyle = '#dd7f2e'; shadowed(c, sb(.1), sb(.06), sb(.1), null, () => { c.beginPath(); c.ellipse(p[0], p[1], .4, .34, 0, 0, TAU); c.fill(); }); c.fillStyle = '#4f6a2a'; c.fillRect(p[0] - .05, p[1] - .12, .1, .2); }); for (let k = 0; k < 8; k++) mushroom(c, between(r, 7, 19), pick(r, [between(r, 12.8, 14), between(r, 2.2, 3.2)]), between(r, .16, .28), pick(r, ['#c9483f', '#a05ab0']), false); barrel(c, 18, 5, .32); barrel(c, 18, 5.8, .32); campfire(c, 19, 12.4);
    const av = (x, y) => Math.hypot((x - 13) / 9.4, (y - 8.6) / 8) < 1 || distToPts(pth, x, y) < 2; scatterTrees(c, r, W, H, 24, av, 'dead'); scatterTrees(c, r, W, H, 16, av, 'tree', 3); if (v === 'night') night(c, W, H, [[13, 7.6, 5.5], [19, 12.4, 4.4], [7.5, 7, 2.6]], 'rgba(12,20,44,.52)');
  } };

  T.trench = { n: 'Savaş alanı', w: 32, h: 22, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow'; outdoor(c, W, H, cell, snow ? '#d7dfe4' : '#75683f', snow ? ['#f4f8fa', '#b9c6cf', '#a39c8c'] : ['#85774b', '#5f5433', '#6d7a42', '#92845a'], 'mud' + (v || '')); for (let k = 0; k < 22; k++) { c.fillStyle = snow ? 'rgba(110,98,78,.22)' : 'rgba(60,48,28,.25)'; blobPath(c, between(r, 0, W), between(r, 0, H), between(r, 1, 3), between(r, .6, 1.8), r, 10); c.fill(); }
    const crater = (x, y, q) => { c.fillStyle = snow ? '#b8b2a4' : '#8a7a50'; blobPath(c, x, y, q * 1.15, q, r, 12); c.fill(); c.fillStyle = '#5b4d31'; blobPath(c, x, y, q * .88, q * .76, r, 11); c.fill(); c.fillStyle = '#40361f'; blobPath(c, x + q * .06, y + q * .08, q * .55, q * .45, r, 10); c.fill(); };
    [[10, 10], [16.5, 12.4], [21.5, 9.4], [13.6, 8], [25.5, 12.6], [5, 12]].forEach(p => crater(p[0] + between(r, -.8, .8), p[1] + between(r, -.6, .6), between(r, .9, 1.7)));
    // zikzak siperler (2 kare geniş)
    const zig = (y, s) => { const p = [[-1, y]]; for (let x = 3; x <= W + 1; x += 4) { const t = (x - 3) / 4 % 2; p.push([x, y + (t ? s : 0)], [x + 1.2, y + (t ? 0 : s)]); } p.push([W + 1, y]); return p; }, dig = (pts, d) => { c.lineJoin = 'miter'; c.lineCap = 'butt'; c.strokeStyle = snow ? '#a89c84' : '#94835a'; c.lineWidth = 3.1; trace(c, pts); c.stroke(); shadowed(c, sb(.35), 0, 0, 'rgba(0,0,0,.6)', () => { c.strokeStyle = '#3a2f1c'; c.lineWidth = 2.3; trace(c, pts); c.stroke(); }); c.strokeStyle = '#6b583a'; c.lineWidth = 1.9; trace(c, pts); c.stroke(); const L = along(pts, .42); L.forEach(p => { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); c.fillStyle = shade('#8f6e42', between(r, -.15, .1)); c.fillRect(-.17, -.72, .34, 1.44); c.restore(); }); for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], q = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax); for (let t = .3; t < q; t += .72) { const x = ax + Math.cos(a) * t + Math.sin(a) * 1.35 * d, y = ay + Math.sin(a) * t - Math.cos(a) * 1.35 * d; c.save(); c.translate(x, y); c.rotate(a + between(r, -.1, .1)); shadowed(c, sb(.08), sb(.04), sb(.06), null, () => { c.fillStyle = '#a8946a'; c.beginPath(); c.ellipse(0, 0, .38, .22, 0, 0, TAU); c.fill(); }); c.fillStyle = '#c4b189'; c.beginPath(); c.ellipse(-.05, -.05, .22, .1, 0, 0, TAU); c.fill(); c.restore(); } } };
    dig(zig(4, 1.6), -1); dig(zig(17.6, -1.6), 1); // kazıklar
    [[3, 7.8], [9, 13], [14, 14], [19, 7.6], [23.6, 14.4], [28.6, 8]].forEach(([x, y]) => { c.strokeStyle = 'rgba(20,14,6,.35)'; c.lineWidth = .5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 1.2, y + .25); c.lineTo(x + 1.5, y + .25); c.stroke(); c.strokeStyle = '#4e3820'; c.lineWidth = .18; c.beginPath(); c.moveTo(x - 1.5, y); c.lineTo(x + 1.5, y); c.stroke(); for (let k = -3; k <= 3; k++) { c.strokeStyle = '#c49a62'; c.lineWidth = .13; c.beginPath(); c.moveTo(x + k * .4 - .18, y + .48); c.lineTo(x + k * .4 + .18, y - .48); c.stroke(); } });
    const ban = (x, y, col) => { c.fillStyle = '#4a3420'; c.beginPath(); c.arc(x, y, .12, 0, TAU); c.fill(); shadowed(c, sb(.12), sb(.1), sb(.14), null, () => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - .1); c.lineTo(x + 1.3, y - .35); c.lineTo(x + 1, y + .1); c.lineTo(x + 1.35, y + .5); c.lineTo(x, y + .6); c.fill(); }); }; [[4.5, 1.4], [15.5, 1.4], [26.5, 1.4]].forEach(p => ban(p[0], p[1], '#a5352c')); [[5.5, 20.4], [16.5, 20.4], [27.5, 20.4]].forEach(p => ban(p[0], p[1], '#2f5d8a'));
    [[9.5, 1.6], [21, 20.4]].forEach(p => { tent(c, p[0], p[1], 2.4, 1.8, '#c9b48a'); crate(c, p[0] + 2, p[1], .7, .1); barrel(c, p[0] + 2.8, p[1], .32); }); campfire(c, 21.4, 1.5); campfire(c, 11, 20.6); for (let k = 0; k < 46; k++) { const x = between(r, 1, W - 1), y = between(r, 6.8, 15); c.save(); c.translate(x, y); c.rotate(r() * TAU); c.fillStyle = '#5a4226'; c.fillRect(-.35, -.03, .7, .06); c.fillStyle = '#d9dcde'; c.fillRect(-.42, -.07, .16, .14); c.restore(); } for (let k = 0; k < 7; k++) { const x = between(r, 2, W - 2), y = between(r, 7, 15); if (k % 2) bones(c, x, y, r); else { c.save(); c.translate(x, y); c.rotate(r() * 3); c.fillStyle = '#8b9298'; c.beginPath(); c.arc(0, 0, .36, 0, TAU); c.fill(); c.fillStyle = pick(r, ['#a5352c', '#2f5d8a']); c.beginPath(); c.arc(0, 0, .24, 0, TAU); c.fill(); c.restore(); } }
    c.save(); c.translate(17.4, 10.4); c.rotate(.5); shadowed(c, sb(.3), sb(.2), sb(.26), null, () => { c.fillStyle = '#5a3e24'; c.fillRect(-1.6, -.9, 3.2, .3); c.fillRect(-1.6, .6, 3.2, .3); c.fillRect(-1.3, -.9, .3, 1.8); c.fillRect(.9, -.9, .3, 1.8); }); c.strokeStyle = '#7d5a34'; c.lineWidth = .24; c.beginPath(); c.moveTo(-.4, 0); c.lineTo(1.9, .7); c.stroke(); c.fillStyle = '#33241a'; c.beginPath(); c.arc(-1.9, 1.1, .5, 0, TAU); c.fill(); c.fillStyle = '#7d5a34'; c.beginPath(); c.arc(-1.9, 1.1, .32, 0, TAU); c.fill(); c.restore(); [[2, 10], [29.5, 11.6], [7.4, 9]].forEach(p => deadTree(c, p[0], p[1], 1, r)); for (let k = 0; k < 9; k++) rock(c, between(r, 0, W), between(r, 7, 15), between(r, .25, .6), r, snow ? '#a7b2ba' : '#8a8067');
  } };

  T.fort = { n: 'Kazıklı karakol', w: 28, h: 22, draw(c, r, W, H, cell, v) {
    const snow = v === 'snow'; snow ? outdoor(c, W, H, cell, '#e4eaee', ['#ffffff', '#c9d4dc', '#b4c2cc'], 'snowtop') : outdoor(c, W, H, cell, '#5f7d3a', GRASS, 'grass'); const x0 = 4, y0 = 2, x1 = 24, y1 = 17, gx = 14; path(c, [[gx, 14], [gx + between(r, -.6, .6), 18], [gx + between(r, -3, 3), H + 1]], 2.4, snow ? '#cbd4da' : '#9a7d55'); c.fillStyle = snow ? texture(c, cell, '#c3cdd4', ['#dbe3e8', '#a5b1b9'], .1, 'snowplaza') : texture(c, cell, '#93805a', ['#a3906a', '#786745', '#6f7f46'], .12, 'fortdirt'); c.fillRect(x0, y0, x1 - x0, y1 - y0);
    // hendek kazıkları
    for (let x = x0 - 1; x < x1 + 1; x += .55) { if (Math.abs(x - gx) < 2.2) continue; c.fillStyle = '#6a4c2a'; c.beginPath(); c.moveTo(x, y1 + 1); c.lineTo(x + .12, y1 + 1.9); c.lineTo(x + .26, y1 + 1); c.fill(); } for (let y = y0; y < y1; y += .55) [[x0 - .95, -1], [x1 + .95, 1]].forEach(([x, s]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * .9, y + .12); c.lineTo(x, y + .26); c.fill(); });
    const logs = pts => { shadowed(c, sb(.4), sb(.2), sb(.28), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#4e361c'; pts.forEach(p => { c.beginPath(); c.arc(p[0], p[1], .3, 0, TAU); c.fill(); }); }); pts.forEach(p => { c.fillStyle = shade('#a27a48', between(r, -.12, .12)); c.beginPath(); c.arc(p[0], p[1], .24, 0, TAU); c.fill(); c.strokeStyle = 'rgba(70,45,20,.6)'; c.lineWidth = .04; c.beginPath(); c.arc(p[0], p[1], .13, 0, TAU); c.stroke(); if (snow) { c.fillStyle = 'rgba(250,253,255,.75)'; c.beginPath(); c.arc(p[0] - .05, p[1] - .06, .15, 0, TAU); c.fill(); } }); }, ring = []; for (let x = x0; x <= x1; x += .5) { ring.push([x, y0]); if (Math.abs(x - gx) > 1.6) ring.push([x, y1]); } for (let y = y0 + .5; y < y1; y += .5) ring.push([x0, y], [x1, y]);
    // seğirdim yolu
    planks(c, x0 + .3, y0 + .3, x1 - x0 - .6, 1, '#8a6640', r, true); planks(c, x0 + .3, y0 + 1.3, 1, y1 - y0 - 1.6, '#8a6640', r); planks(c, x1 - 1.3, y0 + 1.3, 1, y1 - y0 - 1.6, '#8a6640', r); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x0 + 1.3, y0 + 1.3, x1 - x0 - 2.6, .3); c.fillRect(x0 + 1.3, y0 + 1.3, .3, y1 - y0 - 1.6); logs(ring);
    [[x0, y0], [x1 - 2.6, y0], [x0, y1 - 2.6], [x1 - 2.6, y1 - 2.6]].forEach(([x, y], i) => { shadowed(c, sb(.45), sb(.25), sb(.35), 'rgba(0,0,0,.6)', () => { c.fillStyle = '#5a3e22'; c.fillRect(x - .3, y - .3, 3.2, 3.2); }); planks(c, x, y, 2.6, 2.6, '#a27d4c', r, i % 2 === 0); c.strokeStyle = '#5a3e22'; c.lineWidth = .18; c.strokeRect(x - .1, y - .1, 2.8, 2.8); torch(c, x + 1.3, y + .5, 1.6); if (i % 2) rack(c, x + .5, y + 1.6, 1.4, r); else crate(c, x + .7, y + 1.8, .7, .2); });
    [[gx - 2, y1], [gx + 2, y1]].forEach(p => pillar(c, p[0], p[1], .45, '#8a6640')); [[gx - 1.7, y1, -1.15], [gx + 1.7, y1, Math.PI + 1.15]].forEach(([x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a); shadowed(c, sb(.12), sb(.08), sb(.1), null, () => { c.fillStyle = '#6a4a2a'; c.fillRect(0, -.16, 1.7, .32); }); c.restore(); });
    // içerisi
    roofHouse(c, 9.5, 4, 9, 4, snow ? '#8a6a50' : '#8a5a36', r); if (snow) snowRoof(c, { x: 9.5, y: 4, w: 9, h: 4 }, r); c.fillStyle = '#3a2816'; c.fillRect(13.2, 7.86, 1.6, .28); campfire(c, gx, 11); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .78; c.save(); c.translate(gx + Math.cos(a) * 1.7, 11 + Math.sin(a) * 1.7); c.rotate(a + Math.PI / 2); shadowed(c, sb(.1), sb(.05), sb(.08), null, () => { c.fillStyle = '#5a3e24'; c.fillRect(-.7, -.18, 1.4, .36); }); c.restore(); } tent(c, 7.6, 10, 2, 1.8, '#a6533a'); tent(c, 7.6, 12.6, 2, 1.8, '#8a6a4a'); tent(c, 20.4, 10, 2, 1.8, '#7a7a5a'); [[18.4, 13], [18.4, 13.0]].slice(0, 1).forEach(([x, y]) => { c.fillStyle = '#2a2622'; c.fillRect(x, y, 2.4, 1.8); straw(c, x + .1, y + .1, 2.2, 1.6, r); c.fillStyle = '#7f868b'; for (let k = 0; k <= 6; k++) c.fillRect(x + k * .4 - .03, y, .06, 1.8); [y, y + 1.7].forEach(q => c.fillRect(x, q, 2.4, .1)); });
    rack(c, 9.6, 8.6, 2.2, r); rack(c, 16.4, 8.6, 2.2, r); for (let i = 0; i < 6; i++) i % 2 ? barrel(c, 6 + (i % 3) * .8, 5 + Math.floor(i / 3) * .8, .3) : crate(c, 6 + (i % 3) * .8, 5 + Math.floor(i / 3) * .8, .62, .1); sacks(c, 19.8, 5, r, 6); [[10.6, 14.4], [11.8, 14.4]].forEach(([x, y]) => { c.fillStyle = '#6a4a2a'; c.fillRect(x - .08, y - .4, .16, .8); c.fillStyle = '#c9b07a'; c.beginPath(); c.arc(x, y - .5, .25, 0, TAU); c.fill(); }); scatterTrees(c, r, W, H, 34, (x, y) => (x > x0 - 2.4 && x < x1 + 2.4 && y > y0 - 2 && y < y1 + 3) || Math.abs(x - gx) < 3, snow ? 'snow' : 'pine');
    if (v === 'night') night(c, W, H, [[gx, 11, 6.5], [5.3, 2.5, 3], [22.7, 2.5, 3], [5.3, 14.9, 3], [22.7, 14.9, 3]]);
  } };

  // Bölümler: [anahtar, ad]. Listede ve çiplerde bu sırayla görünür.
  Maps.CATS = [['all', 'Hepsi'], ['zindan', 'Zindan'], ['magara', 'Mağara'], ['orman', 'Orman ve kır'], ['dag', 'Dağ ve kar'], ['col', 'Çöl'], ['su', 'Su ve deniz'], ['koy', 'Köy ve çiftlik'], ['sehir', 'Şehir'], ['han', 'Han ve ev içi'], ['kale', 'Kale ve saray'], ['tapinak', 'Tapınak ve mezar'], ['ozel', 'Özel sahne'], ['bos', 'Boş zeminler']];
  // Hazır harita listesi: ad, tür, çeşit, tohum, bölüm. Adlar başka dosyalarda da geçer (hazır maceralar): değiştirme, yenisini sona ekle.
  Maps.PRESETS = [
    ['Unutulmuş zindan', 'dungeon', '', 11, 'zindan'], ['Taş mahzen', 'dungeon', '', 427, 'zindan'], ['Kanalizasyon', 'dungeon', 'sewer', 77, 'zindan'], ['Kraliyet mezar odaları', 'dungeon', 'crypt', 909, 'tapinak'],
    ['Goblin mağarası', 'cave', '', 5, 'magara'], ['Yeraltı gölü', 'cave', 'lake', 31, 'magara'], ['Buz mağarası', 'cave', 'ice', 64, 'magara'],
    ['Orman açıklığı', 'forest', '', 3, 'orman'], ['Çam ormanı', 'forest', 'pine', 18, 'orman'], ['Orman yolu pususu', 'forest', 'road', 42, 'orman'], ['Karlı geçit', 'forest', 'snow', 12, 'dag'], ['Bataklık', 'forest', 'swamp', 23, 'orman'],
    ['Kırık Kazan tavernası', 'tavern', '', 8, 'han'], ['Yol hanı', 'tavern', '', 55, 'han'],
    ['Köy meydanı', 'village', '', 2, 'koy'], ['Pazar kasabası', 'village', '', 91, 'koy'],
    ['Eski mezarlık', 'graveyard', '', 6, 'tapinak'], ['Kale avlusu', 'castle', '', 4, 'kale'],
    ['Korsan gemisi güvertesi', 'ship', '', 13, 'su'], ['Nehir geçidi', 'river', '', 21, 'su'],
    ['Terk edilmiş tapınak', 'temple', '', 9, 'tapinak'], ['Çöl harabeleri', 'temple', 'desert', 16, 'col'], ['Haydut kampı', 'camp', '', 33, 'orman'],
    ['Hapishane', 'prison', '', 7, 'zindan'], ['Cüce madeni', 'mine', '', 14, 'magara'], ['Terk edilmiş maden', 'mine', '', 52, 'magara'], ['Volkan mağarası', 'lava', '', 9, 'magara'], ['Taş labirent', 'labyrinth', '', 3, 'zindan'],
    ['Uçurum köprüsü', 'bridge', '', 5, 'dag'], ['Karlı uçurum', 'bridge', 'snow', 17, 'dag'], ['Palmiyeli sahil', 'beach', '', 8, 'su'], ['Issız ada', 'beach', 'island', 20, 'su'], ['Vaha', 'oasis', '', 6, 'col'], ['Vahada gece', 'oasis', 'night', 28, 'col'],
    ['Donmuş göl', 'icelake', '', 10, 'dag'], ['Taş çember', 'stones', '', 4, 'tapinak'], ['Karda kamp', 'camp', 'snow', 40, 'dag'], ['Gece kampı', 'camp', 'night', 71, 'orman'],
    ['Büyük kütüphane', 'library', '', 12, 'kale'], ['Büyücü kulesi', 'library', 'tower', 30, 'kale'], ['Taht salonu', 'throne', '', 1, 'kale'], ['Malikâne', 'manor', '', 15, 'han'], ['Malikânede gece', 'manor', 'night', 48, 'han'],
    ['Şehir sokağı', 'street', '', 19, 'sehir'], ['Pazar sokağı', 'street', 'market', 36, 'sehir'], ['Gece sokağı', 'street', 'night', 60, 'sehir'], ['Liman', 'harbor', '', 22, 'su'], ['Gece limanı', 'harbor', 'night', 45, 'su'],
    ['Çiftlik', 'farm', '', 24, 'koy'], ['Çiftlikte gece', 'farm', 'night', 58, 'koy'], ['Karlı köy', 'village', 'snow', 26, 'koy'], ['Köyde gece', 'village', 'night', 37, 'koy'],
    ['Arena', 'arena', '', 2, 'ozel'], ['Dövüş çukuru', 'arena', 'pit', 34, 'ozel'], ['Karanlık taht', 'throne', 'dark', 66, 'kale'], ['Cüce köprüsü', 'bridge', 'stone', 25, 'magara'], ['Lav köprüsü', 'bridge', 'lava', 41, 'magara'],
    ['Gece ayini', 'stones', 'night', 50, 'tapinak'], ['Karda ayin alanı', 'stones', 'snow', 73, 'tapinak'], ['Çit labirenti', 'labyrinth', 'hedge', 29, 'ozel'], ['Gemi baskını', 'boarding', '', 11, 'su'], ['Gece baskını', 'boarding', 'night', 63, 'su'],
    // 3. sürümde eklenenler
    ['Sütunlu salon', 'hall', '', 7, 'zindan'], ['Tuzaklı oda', 'hall', 'trap', 21, 'zindan'], ['Hazine odası', 'hall', 'treasure', 5, 'zindan'], ['Kaçakçı tüneli', 'tunnel', '', 4, 'zindan'],
    ['Örümcek yuvası', 'lair', 'spider', 3, 'magara'], ['Ejderha ini', 'lair', 'dragon', 2, 'magara'], ['Kristal mağara', 'lair', 'crystal', 5, 'magara'], ['Mantar mağarası', 'lair', 'mushroom', 2, 'magara'], ['Yeraltı nehri', 'lair', 'river', 6, 'magara'],
    ['Peri ormanı', 'fey', '', 3, 'orman'], ['Cadı kulübesi', 'witch', '', 6, 'orman'], ['Cadı kulübesinde gece', 'witch', 'night', 9, 'orman'], ['Kervan pususu', 'caravan', '', 4, 'orman'], ['Gece kervan pususu', 'caravan', 'night', 12, 'orman'],
    ['Dağ geçidi', 'pass', '', 5, 'dag'], ['Karlı dağ geçidi', 'pass', 'snow', 8, 'dag'], ['Uçurum yolu', 'cliff', '', 3, 'dag'], ['Buzlu uçurum yolu', 'cliff', 'snow', 7, 'dag'], ['Karda kervan pususu', 'caravan', 'snow', 6, 'dag'], ['Karda karakol', 'fort', 'snow', 4, 'dag'],
    ['Çölde kervan pususu', 'caravan', 'desert', 9, 'col'], ['Firavun mezarı', 'tomb', 'pyramid', 3, 'col'],
    ['Şelale', 'falls', '', 4, 'su'], ['Batık gemi', 'wreck', '', 5, 'su'], ['Deniz feneri', 'lighthouse', '', 3, 'su'], ['Fenerde gece', 'lighthouse', 'night', 8, 'su'],
    ['Değirmen', 'mill', '', 3, 'koy'], ['Değirmende gece', 'mill', 'night', 6, 'koy'],
    ['Dükkân', 'shop', '', 3, 'sehir'], ['Demirci', 'shop', 'smith', 5, 'sehir'], ['Büyücü dükkânı', 'shop', 'magic', 7, 'sehir'], ['Hamam', 'bath', '', 2, 'sehir'], ['Kanal boyu', 'canal', '', 4, 'sehir'], ['Kanal boyunda gece', 'canal', 'night', 9, 'sehir'], ['Şehrin çatıları', 'roofs', '', 5, 'sehir'], ['Çatılarda gece', 'roofs', 'night', 8, 'sehir'], ['Şehir kapısı', 'gate', '', 3, 'sehir'], ['Karlı şehir kapısı', 'gate', 'snow', 6, 'sehir'],
    ['Han odaları', 'inn', '', 4, 'han'], ['Handa gece', 'inn', 'night', 7, 'han'], ['Ev içi', 'house', '', 5, 'han'], ['Evde gece', 'house', 'night', 8, 'han'], ['Ev bodrumu', 'house', 'cellar', 3, 'han'],
    ['Kule katları', 'tower', '', 3, 'kale'], ['Saray bahçesi', 'garden', '', 4, 'kale'], ['Saray bahçesinde gece', 'garden', 'night', 6, 'kale'], ['Surlarda kuşatma', 'gate', 'siege', 5, 'kale'], ['Kazıklı karakol', 'fort', '', 3, 'kale'], ['Karakolda gece', 'fort', 'night', 7, 'kale'],
    ['Kral mezarı', 'tomb', '', 4, 'tapinak'], ['Ayin odası', 'hall', 'ritual', 9, 'tapinak'],
    ['Savaş alanı', 'trench', '', 4, 'ozel'], ['Karda savaş alanı', 'trench', 'snow', 6, 'ozel'],
    ['Çimen', 'plain', '', 3, 'bos'], ['Kar', 'plain', 'snow', 4, 'bos'], ['Kum', 'plain', 'desert', 5, 'bos'], ['Taş zemin', 'plain', 'stone', 3, 'bos'], ['Ahşap zemin', 'plain', 'wood', 3, 'bos'], ['Mağara zemini', 'plain', 'cave', 4, 'bos'], ['Açık deniz', 'plain', 'sea', 5, 'bos']
  ];
  // Elle çizilmiş, serbest lisanslı haritalar (dosya olarak gelir). cell = resimdeki bir karenin pikseli. Ayrıntı: img/maps/KAYNAKLAR.md
  const FERRIN = 'https://opengameart.org/content/cavern-battlemap', ET = 'https://elven-tower.itch.io/stock-art-maps-creative-commons-', SPEARS = 'https://opengameart.org/content/maps-for-an-africanfantasy-inspired-book-spears-of-the-dawn', DYSON = 'https://opengameart.org/content/south-east-asian-inspired-maps-by-dyson-logos-scarlet-heroes';
  const CR = { et: 'Çizen: Elven Tower Cartography (itch.io), lisans CC BY 4.0, boyutu uyarlandı', kc: 'Çizen: Kevin Crawford (OpenGameArt), lisans CC0', dl: 'Çizen: Dyson Logos (OpenGameArt), lisans CC0' };
  const file = (name, src, w, h, cell, cat, credit, url) => ({ name, src, thumb: src.replace('.jpg', '-kucuk.jpg'), w, h, cell, cat, credit, url });
  Maps.FILES = [
    { name: 'Göllü mağara (Ferrin)', src: 'img/maps/ferrin-cavern.jpg', thumb: 'img/maps/ferrin-cavern-kucuk.jpg', w: 2000, h: 2000, cell: 50, cat: 'magara',
      credit: 'Çizen: Ferrin (OpenGameArt), lisans CC0', url: FERRIN },
    file('Goblin ini', 'img/maps/goblin-ini.jpg', 1760, 1760, 88, 'magara', CR.et, ET + 'july-26'),
    file('Yıkık gözlemevi', 'img/maps/gozlemevi.jpg', 2016, 2016, 72, 'kale', CR.et, ET + 'july-26'),
    file('Tuzaklı kasa dairesi', 'img/maps/tuzakli-kasa.jpg', 1680, 1680, 84, 'zindan', CR.et, ET + 'july-26'),
    file('Kilise ve mezarlık', 'img/maps/kilise-mezarlik.jpg', 2160, 1224, 72, 'tapinak', CR.et, ET + 'may-26'),
    file('Kilisenin altındaki mağara', 'img/maps/kilise-alti.jpg', 2000, 1300, 100, 'tapinak', CR.et, ET + 'may-26'),
    file('Hırsızlar loncası', 'img/maps/hirsizlar-loncasi.jpg', 1900, 2000, 100, 'zindan', CR.et, ET + 'may-26'),
    file('Çeşmeli altın odalar', 'img/maps/cesmeli-odalar.jpg', 1600, 2080, 80, 'zindan', CR.et, ET + 'may-26'),
    file('Kafatası kulübe', 'img/maps/kafatasi-kulube.jpg', 1400, 2000, 100, 'orman', CR.et, ET + 'may-26'),
    file('Meşe malikânesi', 'img/maps/mese-malikanesi.jpg', 2024, 1518, 46, 'han', CR.et, ET + 'august-26'),
    file('Sessiz bekçiler', 'img/maps/sessiz-bekciler.jpg', 896, 2176, 64, 'zindan', CR.et, ET + 'august-26'),
    file('Yeraltı tünelleri', 'img/maps/yeralti-tunelleri.jpg', 2160, 1440, 60, 'magara', CR.kc, SPEARS),
    file('Türbe labirenti', 'img/maps/turbe-labirenti.jpg', 2160, 1440, 60, 'tapinak', CR.kc, SPEARS),
    file('Tapınak köşkü', 'img/maps/tapinak-kosku.jpg', 1860, 1380, 60, 'tapinak', CR.kc, SPEARS),
    file('Eski manastır', 'img/maps/eski-manastir.jpg', 2106, 1512, 54, 'tapinak', CR.dl, DYSON),
    file('Yıkık zindan', 'img/maps/yikik-zindan.jpg', 2156, 1628, 44, 'zindan', CR.dl, DYSON)
  ];
  // Arama kelimeleri ve "Ne için iyi" cümlesi. Anahtar: tür, "tür/çeşit" ya da dosyanın adı. Çeşitte yazmayan, türünkini kullanır.
  const INFO = {
    dungeon: ['zindan oda koridor kapı yeraltı mahzen keşif iskelet goblin tuzak', 'Oda oda gezilen klasik zindan. Sisle güzel açılır.'],
    'dungeon/sewer': ['kanalizasyon lağım şehir altı su kanal fare sıçan kaçak hırsız', 'Şehrin altında kovalamaca, fare sürüsü, gizli geçit.'],
    'dungeon/crypt': ['mezar kripta lahit ölümsüz iskelet hortlak vampir nekromant', 'Ölümsüzlerle dolu mezar odaları.'],
    cave: ['mağara in goblin ayı kaya yeraltı', 'Goblinler, ayı ini ya da ilk macera.'],
    'cave/lake': ['göl su yeraltı balık yaratık', 'Suda bir şey yaşıyorsa: göl ortada, kaçacak yer az.'],
    'cave/ice': ['kar buz kış soğuk donmuş yeti', 'Soğuk, kaygan bir mağara. Yeti ya da beyaz ejderha.'],
    forest: ['orman ağaç doğa kurt yolculuk karşılaşma kır', 'Yolda ani bir karşılaşma için en kolay harita.'],
    'forest/road': ['yol pusu haydut kervan yolculuk', 'Yolu kesen haydutlar. Ağaçlar iki tarafa da siper olur.'],
    'forest/snow': ['kar kış soğuk kurt yeti çam geçit', 'Karda iz sürme, kurt sürüsü.'],
    'forest/swamp': ['bataklık çamur su sis kertenkele cadı zehir', 'Yürümesi zor zemin: çamurda yavaşla, sudan bir şey çıksın.'],
    tavern: ['taverna han meyhane bar içki yemek dinlenme dedikodu kavga masa', 'Maceranın başladığı yer. Bar kavgasına da uygun.'],
    village: ['köy kasaba meydan ev kuyu halk pazar', 'Köylülerle konuşma, köyü baskından koruma.'],
    graveyard: ['mezarlık mezar taş ölümsüz zombi hayalet gece korku', 'Zombi baskını ve kayıp ceset hikâyeleri.'],
    castle: ['kale avlu sur kule asker kuşatma kapı', 'Kapıyı savunma ya da avluya gizlice girme.'],
    ship: ['gemi korsan güverte deniz yelken yolculuk', 'Güvertede dövüş, denizden çıkan yaratık.'],
    river: ['nehir dere köprü su geçit trol yol orman', 'Köprüyü tutan bir trol ya da haydut çetesi.'],
    temple: ['tapınak harabe sunak sütun tarikat rahip kutsal', 'Tarikatçılar, eski bir sır, sunak başında son dövüş.'],
    'temple/desert': ['çöl kum harabe sıcak mumya', 'Kumdan çıkan harabe: hazine avı, mumya, akrep.'],
    camp: ['kamp çadır ateş haydut dinlenme orman gece nöbeti', 'Haydut kampını basma ya da kendi kampını savunma.'],
    prison: ['hapishane hücre parmaklık gardiyan kaçış tutsak zindan', 'Hapisten kaçış ya da birini kurtarma.'],
    mine: ['maden mağara cüce ray vagon kazma tünel kobold', 'Dar tüneller, göçük tehlikesi, kobold tuzakları.'],
    lava: ['volkan lav ateş sıcak mağara ejderha şeytan patron savaşı', 'Patron savaşı: lava düşen yanar.'],
    labyrinth: ['labirent çıkmaz duvar minotor bulmaca kaybolmak', 'Minotor kovalamacası. Sisi açık tut.'],
    'labyrinth/hedge': ['çit bahçe yeşil bitki peri', 'Peri oyunları, bahçede kovalamaca.'],
    bridge: ['köprü uçurum ip düşme dağ geçit', 'Dar köprüde dövüş: iten kazanır.'],
    'bridge/stone': ['cüce taş yeraltı mağara köprü uçurum patron savaşı', 'Tek geçitte tutunma sahnesi, patron kovalamacası.'],
    'bridge/lava': ['lav ateş volkan sıcak şeytan mağara patron savaşı', 'Final savaşı: altı lav, geçit tek.'],
    beach: ['sahil kumsal deniz palmiye korsan kaza batık', 'Gemi kazasından sonra uyanış, yengeç ve korsanlar.'],
    'beach/island': ['ada ıssız deniz hazine korsan', 'Hazine adası: gömülü sandık ve onu arayanlar.'],
    oasis: ['vaha çöl kum su palmiye sıcak kervan dinlenme', 'Çölde mola, su başında pazarlık ya da pusu.'],
    icelake: ['göl buz kar kış soğuk donmuş balıkçı', 'Kırılan buzda dövüş: ağır zırhlılar dikkat etsin.'],
    stones: ['taş çember druid ayin tören sunak büyü orman', 'Druid buluşması ya da bozulacak bir ayin.'],
    library: ['kütüphane kitap büyücü okul arşiv araştırma sessiz', 'İpucu arama, konuşan kitaplar, gizli bölme.'],
    'library/tower': ['büyücü kule kitap büyü çember okul', 'Büyücünün evi: soru sormaya da kavgaya da gelinir.'],
    throne: ['taht salon kral kraliçe saray soylu konuşma', 'Kralla görüşme, suikast, büyük açıklama.'],
    'throne/dark': ['karanlık kötü patron savaşı şeytan lich vampir final', 'Kötünün salonu: son savaş burada.'],
    manor: ['malikâne konak ev soylu vampir cinayet hırsızlık oda', 'Cinayet soruşturması, davet ya da soygun.'],
    street: ['sokak şehir ev dükkân kovalamaca hırsız pusu', 'Şehirde kovalamaca ve sokak kavgası.'],
    'street/market': ['pazar çarşı tezgâh alışveriş yankesici kalabalık', 'Pazar alışverişi, yankesici kovalamaca.'],
    harbor: ['liman iskele gemi deniz kaçakçı depo balıkçı', 'Kaçakçıları basma, gemiye gizlice binme.'],
    farm: ['çiftlik tarla ahır saman köy hayvan korkuluk', 'Kaybolan hayvanlar, tarlada gezen bir şey.'],
    arena: ['arena gladyatör dövüş turnuva seyirci kum', 'Gladyatör dövüşü, turnuva, canavarla teke tek.'],
    'arena/pit': ['çukur yasadışı bahis dövüş yeraltı kafes', 'Yeraltı dövüşleri ve bahis.'],
    boarding: ['gemi korsan baskın deniz yelken rampa çatışma', 'İki gemi yan yana: korsan baskını.'],
    hall: ['zindan salon oda sütun kapı yeraltı dövüş', 'Tek odalık dövüş: sütunlar siper olur.'],
    'hall/trap': ['tuzak çukur kazık ok testere bulmaca plaka zindan', 'Tuzaklı geçit: nereye bastıklarını sor.'],
    'hall/treasure': ['hazine altın sandık kasa mücevher ganimet soygun', 'Zindanın sonundaki ödül ya da büyük soygun.'],
    'hall/ritual': ['ayin tören tarikat sunak kan kurban şeytan çağırma büyü patron savaşı', 'Ayini yarıda kesme sahnesi.'],
    tunnel: ['tünel kaçakçı hırsız gizli geçit yeraltı depo zindan', 'Gizli geçit, kaçış yolu, kaçakçı baskını.'],
    lair: ['mağara in canavar yuva yeraltı patron savaşı', 'Bir canavarın yuvası.'],
    'lair/spider': ['örümcek ağ yumurta zehir koza böcek drow', 'Dev örümcekler. Ağlı yerler zor zemin sayılsın.'],
    'lair/dragon': ['ejderha hazine altın patron savaşı final', 'Ejderhanın hazinesi: büyük final.'],
    'lair/crystal': ['kristal büyü ışık parlak mavi göl elemental', 'Büyülü bir yer: kristal golem, eski sır.'],
    'lair/mushroom': ['mantar spor myconid yeraltı zehir ışık', 'Mantar halkı, zehirli sporlar, tuhaf bir köy.'],
    'lair/river': ['nehir su yeraltı köprü sandal akıntı', 'Akıntıyı geçme: dar köprü mü, kaygan taşlar mı?'],
    fey: ['peri orman büyü mantar halka kapı renkli rüya elf', 'Peri diyarına geçiş, garip pazarlıklar.'],
    witch: ['cadı kulübe bataklık iksir kazan lanet orman büyü', 'Cadıyla pazarlık ya da lanet bozma.'],
    caravan: ['kervan araba at pusu yol haydut tüccar yolculuk baskın', 'Kervan koruma görevi, yolda pusu.'],
    'caravan/desert': ['çöl kum sıcak kaya kaktüs', 'Çölde kum haydutları kervanı bekliyor.'],
    pass: ['dağ geçit pusu kaya dar yol okçu haydut dev', 'Yukarıda okçular, aşağıda siz: zor bir pusu.'],
    cliff: ['uçurum yol dağ dar kalas düşme mağara kaya', 'Dar yolda dövüş: düşme tehlikesi hep var.'],
    fort: ['karakol kamp kazık asker ork kule nöbet savunma kuşatma', 'Ork karakolunu basma ya da geceyi savunma.'],
    tomb: ['mezar oda lahit kral ölümsüz lanet hazine kripta', 'Lahit açılınca başlayan dövüş.'],
    'tomb/pyramid': ['piramit çöl kum mumya firavun lahit altın', 'Mumya, lanet ve kum altındaki hazine.'],
    falls: ['şelale su göl gizli mağara doğa nehir uçurum', 'Şelalenin arkasında gizli bir mağara var.'],
    wreck: ['batık gemi deniz su altı hazine köpekbalığı mercan enkaz', 'Su altında hazine avı. Nefesi unutma.'],
    lighthouse: ['fener deniz ada kule ışık fırtına kaza', 'Işığı sönen fener: ne oldu orada?'],
    mill: ['değirmen köy dere un su çark çiftlik', 'Köyde saklanan suçlu, dereyi kirleten bir şey.'],
    shop: ['dükkân mağaza alışveriş tüccar şehir satıcı', 'Alışveriş, pazarlık, gece soygunu.'],
    'shop/smith': ['demirci silah kılıç zırh örs ocak ateş', 'Silah siparişi, zırh onarımı, atölyede kavga.'],
    'shop/magic': ['büyücü büyü iksir kristal eşya tılsım', 'Büyülü eşya bakma, kontrolden çıkan bir deney.'],
    bath: ['hamam havuz buhar su göbek taşı şehir casus', 'Gizli buluşma: burada kimsenin silahı yok.'],
    canal: ['kanal köprü sandal su şehir kaçakçı kanalizasyon kovalamaca', 'Sandalda kovalamaca, köprü altında buluşma.'],
    roofs: ['çatı dam kovalamaca hırsız şehir suikastçı atlama', 'Çatıdan çatıya kovalamaca.'],
    gate: ['şehir kapı sur kule nöbetçi köprü hendek giriş asker', 'Şehre giriş, nöbetçiyi ikna, kapıyı savunma.'],
    'gate/siege': ['kuşatma savaş sur merdiven mancınık koçbaşı ordu ork', 'Büyük kuşatma: merdivenleri it, koçbaşını durdur.'],
    inn: ['han oda yatak otel konaklama koridor üst kat taverna', 'Gece handa kalırken suikastçı ya da hırsız.'],
    house: ['ev oda mutfak yatak köy şehir aile', 'Arama, soruşturma, ev baskını.'],
    'house/cellar': ['bodrum mahzen kiler fıçı şarap gizli geçit fare tünel', 'Fare avı ya da bodrumdaki gizli kapı.'],
    tower: ['kule kat merdiven büyücü nöbet sihirbaz', 'Dört kat yan yana: kat kat yukarı çıkılır.'],
    garden: ['bahçe saray çit havuz çiçek soylu balo gizlice', 'Balo gecesi, gizli buluşma, bahçeden sızma.'],
    trench: ['savaş siper ordu cephe asker çukur mancınık', 'İki ordu arasında kalan alan.'],
    plain: ['boş düz zemin arka plan sade', 'Harita yoksa bunu koy, üstüne kendin çiz.'],
    'plain/': ['çim çayır yeşil kır tarla'], 'plain/snow': ['kar kış buz'], 'plain/desert': ['çöl kum'], 'plain/stone': ['taş zindan şehir kale'], 'plain/wood': ['ahşap tahta ev taverna gemi'], 'plain/cave': ['mağara kaya toprak yeraltı'], 'plain/sea': ['deniz su gemi okyanus'],
    'Göllü mağara (Ferrin)': ['mağara göl su yeraltı büyük keşif', 'Uzun bir mağara keşfi: birkaç yol, bir göl.'],
    'Goblin ini': ['mağara goblin hobgoblin yuva kamp yeraltı', 'Goblinlerin yuvasını basma.'],
    'Yıkık gözlemevi': ['gözlemevi kule yıkık harabe yıldız büyücü teleskop astronomi', 'Yıldızlara bakan büyücüden kalanlar.'],
    'Tuzaklı kasa dairesi': ['tuzak kasa hazine soygun bulmaca zindan', 'Soygun: her odada başka bir tuzak.'],
    'Kilise ve mezarlık': ['kilise mezarlık mezar köy rahip vampir ölümsüz', 'Köy kilisesi: cenaze, vampir, gece nöbeti.'],
    'Kilisenin altındaki mağara': ['mağara kilise gizli tarikat yeraltı kripta mezar', 'Kilisenin altından inilen gizli yer.'],
    'Hırsızlar loncası': ['hırsız lonca gizli yeraltı şehir suç üs', 'Loncaya giriş sınavı ya da baskın.'],
    'Çeşmeli altın odalar': ['çeşme altın saray zindan hazine lanet büyü', 'Lanetli bir çeşme ve onu koruyanlar.'],
    'Kafatası kulübe': ['kafatası kulübe cadı şaman orman kemik ev', 'Şamanın ya da cadının evi.'],
    'Meşe malikânesi': ['malikâne konak ev soylu büyük oda cinayet balo', 'Büyük konak: soygun, davet, cinayet.'],
    'Sessiz bekçiler': ['otomat robot golem heykel bekçi zindan makine', 'Uyanan makine bekçiler: uzun bir salon.'],
    'Yeraltı tünelleri': ['mağara tünel yeraltı labirent keşif drow', 'Mağara ve tünel ağı. Uzun keşif için.'],
    'Türbe labirenti': ['türbe mezar labirent ölümsüz lahit saray', 'Çok odalı türbe: birden fazla oturum sürer.'],
    'Tapınak köşkü': ['tapınak köşk bahçe rahip kutsal avlu', 'Tapınak ziyareti ya da gece sızma.'],
    'Eski manastır': ['manastır tapınak keşiş rahip avlu', 'Keşişlerin sakladığı bir şey var.'],
    'Yıkık zindan': ['zindan harabe yıkık oda koridor keşif büyük', 'Büyük bir harabe: oda oda keşif.']
  };
  const own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
  const VTAG = { night: 'gece karanlık fener ay', snow: 'kar karlı kış soğuk buz', desert: 'çöl kum sıcak' };
  function info(kind, i) {
    if (kind === 'file') { const f = Maps.FILES[i], a = own(INFO, f.name) || ['', '']; return { name: f.name, group: f.cat, tags: a[0] + ' çizilmiş', hint: a[1] || '' }; }
    const [name, type, v, , group] = Maps.PRESETS[i], a = own(INFO, type) || ['', ''], b = own(INFO, type + '/' + v) || ['', ''];
    return { name, group, tags: [b[0], a[0], own(VTAG, v)].filter(Boolean).join(' '), hint: b[1] || a[1] || '' };
  }
  const groupName = k => (Maps.CATS.find(c => c[0] === k) || ['', ''])[1];
  Maps.index = () => ['file', 'preset'].flatMap(kind => (kind === 'file' ? Maps.FILES : Maps.PRESETS).map((_, i) => { const x = info(kind, i); return { kind, i, n: x.name, group: x.group, groupName: groupName(x.group), tags: x.tags, hint: x.hint }; }));
  // Aramada "kilic" yazan "kılıç"ı bulsun. Rehber yüklüyse onun kuralı kullanılır.
  const norm = s => (App.Guide && App.Guide.norm ? App.Guide.norm(s) : String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/[âàá]/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u'));
  // Her kelime bir yerde geçmeli. Tam kelime önce gelir; 3 harflik kısa aramada ("kar", "han") tam kelime varsa yalnız onlar çıkar.
  Maps.find = function (q) {
    const words = s => norm(s).split(/[^a-z0-9]+/).filter(Boolean), qs = words(q); if (!qs.length) return [];
    let L = Maps.index().map(x => ({ x, nw: words(x.n), tw: words(x.tags), gw: words(x.groupName), s: 0 }));
    qs.forEach(t => {
      const sc = m => (m.nw.includes(t) ? 6 : m.tw.includes(t) ? 4 : m.nw.some(w => w.startsWith(t)) ? 3 : m.tw.some(w => w.startsWith(t)) ? 2 : t.length > 3 && m.nw.concat(m.tw, m.gw).some(w => w.includes(t) || (t.length > 4 && w.length > 3 && t.startsWith(w))) ? 1 : 0);
      L.forEach(m => { m.k = sc(m); }); const exact = t.length <= 3 && L.some(m => m.k >= 4);
      L = L.filter(m => (exact ? m.k >= 4 : m.k > 0)); L.forEach(m => { m.s += m.k; });
    });
    return L.map((m, i) => [m, i]).sort((a, b) => b[0].s - a[0].s || a[1] - b[1]).map(m => m[0].x);
  };
  Maps.TYPES = T;
  Maps.render = function (type, variant, seed, cell) {
    const t = T[type]; if (!t) return null;
    const cv = document.createElement('canvas'); cv.width = t.w * cell; cv.height = t.h * cell;
    const c = cv.getContext('2d'); PX = cell; c.scale(cell, cell);
    t.draw(c, rng(seed * 7919 + type.length), t.w, t.h, cell, variant);
    return cv;
  };

  // ---------- GM paneli ----------
  const CELL = 64, FEW = 4;
  // Küçük resimler sırayla, birer birer çizilir (sayfa takılmasın); bir kez çizilen saklanır.
  let thumbQ = [], thumbBusy = false;
  const thumbs = {};
  let mapCat = 'all', mapQ = ''; const mapOpen = new Set(); // panel yeniden kurulunca seçim ve arama kalsın
  function queueThumb(card) { thumbQ.push(card); if (!thumbBusy) nextThumb(); }
  function nextThumb() {
    let card = thumbQ.shift(); while (card && !card.isConnected) card = thumbQ.shift();
    if (!card) { thumbBusy = false; return; }
    thumbBusy = true;
    try {
      const i = +card.dataset.map, img = $('img', card);
      if (img) {
        if (!thumbs[i]) { const [, type, v, seed] = Maps.PRESETS[i]; thumbs[i] = Maps.render(type, v, seed, 10).toDataURL('image/jpeg', .8); }
        img.src = thumbs[i];
      }
    } catch (e) { /* bir küçük resim çizilemezse ötekiler yine çizilsin */ }
    setTimeout(nextThumb, 16);
  }
  const cardHTML = x => { if (x.kind === 'file') { const f = Maps.FILES[x.i]; return `<button type="button" class="mapcard${f.h > f.w * 1.8 ? ' tall' : ''}" data-mapfile="${x.i}"><img alt="" src="${f.thumb}" width="200" height="150" loading="lazy" decoding="async"><span>${esc(x.n)}</span><small class="muted">Elle çizilmiş</small></button>`; }
    const t = T[Maps.PRESETS[x.i][1]]; return `<button type="button" class="mapcard" data-map="${x.i}"><img alt=""${thumbs[x.i] ? ` src="${thumbs[x.i]}"` : ''} width="${t.w * 5}" height="${t.h * 5}"><span>${esc(x.n)}</span></button>`; };
  App.mounts.maps = function (host) {
    host.innerHTML = '<div class="maproot"></div>'; const sec = host.firstChild; // yeniden çağrılırsa eski dinleyiciler gider
    const all = Maps.index(), by = k => { const L = all.filter(x => x.group === k), P = L.filter(x => x.kind === 'preset'), F = L.filter(x => x.kind === 'file'), o = []; while (P.length || F.length) { if (P.length) o.push(P.shift()); if (F.length) o.push(F.shift()); } return o; }; let io = null;
    sec.innerHTML = `<h3>Hazır haritalar</h3>
      <p class="muted small">${all.length} harita var, hepsi karelere oturur. Birine dokun, büyük hâlini gör. Beğenmezsen "Başka çeşit" ile aynı türden yenisini çizdir.</p>
      <div class="mapsearch"><input type="search" class="mapq" placeholder="Harita ara: taverna, kar, gemi…" aria-label="Harita ara" autocomplete="off" enterkeyhint="search" value="${esc(mapQ)}"></div>
      <div class="muscats mapcats" role="group" aria-label="Harita bölümleri">${Maps.CATS.map(([k, n]) => `<button type="button" class="chip" data-mapcat="${k}">${esc(n)}</button>`).join('')}</div>
      <div class="maplist mapgroups" aria-live="off"></div>`;
    const list = $('.maplist', sec), input = $('.mapq', sec), grid = L => `<div class="mapgrid">${L.map(cardHTML).join('')}</div>`;
    const draw = top => {
      const q = mapQ.trim(); let h;
      if (q) { const L = Maps.find(q); h = L.length ? `<section><div class="maphead"><h4>Bulunanlar <small>${L.length}</small></h4><button type="button" class="linkbtn" data-mapclear="1">Aramayı temizle</button></div>${grid(L)}</section>` : `<p class="mapnone">"${esc(q)}" için harita yok. Daha kısa bir kelime dene.<br><button type="button" class="btn" data-mapclear="1">Aramayı temizle</button></p>`; }
      else h = Maps.CATS.filter(([k]) => k !== 'all' && (mapCat === 'all' || mapCat === k)).map(([k, n]) => {
        const L = by(k), one = mapCat !== 'all', full = one || mapOpen.has(k); if (!L.length) return '';
        return `<section data-mapgroup="${k}"><div class="maphead"><h4>${esc(n)} <small>${L.length}</small></h4>${!one && L.length > FEW ? `<button type="button" class="linkbtn" data-mapmore="${k}" aria-expanded="${full}">${full ? 'Daha az göster' : `Hepsini göster (${L.length})`}</button>` : ''}</div>${grid(full ? L : L.slice(0, FEW))}</section>`; }).join('');
      list.innerHTML = h; if (top) list.scrollTop = 0;
      $$('[data-mapcat]', sec).forEach(x => x.setAttribute('aria-pressed', !q && x.dataset.mapcat === mapCat));
      if (io) io.disconnect(); io = null;
      const cards = $$('[data-map]', list).filter(c => !thumbs[+c.dataset.map]); if (!cards.length) return;
      if (window.IntersectionObserver) { io = new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); queueThumb(e.target); } }), { rootMargin: '120px' }); cards.forEach(c => io.observe(c)); }
      else cards.forEach(queueThumb);
    };
    input.addEventListener('input', () => { mapQ = input.value; draw(true); });
    sec.addEventListener('click', e => {
      const b = e.target.closest('[data-mapcat],[data-mapmore],[data-mapclear]'); if (!b) return;
      if (b.dataset.mapcat) { mapCat = b.dataset.mapcat; mapQ = input.value = ''; draw(true); }
      else if (b.dataset.mapclear) { mapQ = input.value = ''; draw(true); input.focus({ preventScroll: true }); }
      else { const k = b.dataset.mapmore; mapOpen.has(k) ? mapOpen.delete(k) : mapOpen.add(k); const y = list.scrollTop; draw(); list.scrollTop = y; const again = $(`[data-mapmore="${k}"]`, list); if (again) again.focus({ preventScroll: true }); }
    });
    draw();
  };
  const hintHTML = h => (h ? `<p class="maphint"><b>Ne için iyi:</b> ${esc(h)}</p>` : '');
  async function openMap(i) {
    const p = Maps.PRESETS[i]; if (!p) return;
    let seed = p[3];
    const draw = () => { const cv = Maps.render(p[1], p[2], seed, 24); const im = $('#dialog .mapprev img'); if (im && cv) im.src = cv.toDataURL('image/jpeg', .85); };
    const t = T[p[1]];
    const done = App.dialog(`<form method="dialog" class="dlg mapdlg"><h3>${esc(p[0])}</h3>
      <div class="mapprev"><img alt="Harita önizlemesi" width="${t.w * 24}" height="${t.h * 24}"></div>
      ${hintHTML(info('preset', i).hint)}
      <p class="muted small">${t.w} × ${t.h} kare (her kare 1,5 m). Haritaya konunca herkesin ekranına gider; kare çizgileri kendiliğinden ayarlanır.</p>
      <div class="btnrow end"><button value="no" class="btn" formnovalidate>Vazgeç</button><button type="button" class="btn" data-mapre="1">Başka çeşit</button><button value="yes" class="btn primary">Haritaya koy</button></div></form>`);
    $('#dialog [data-mapre]').addEventListener('click', () => { seed = Math.floor(Math.random() * 1e6); draw(); });
    draw();
    if (await done !== 'yes') return;
    place(p[1], p[2], seed, p[0]);
  }
  Maps.open = openMap;
  Maps.place = place;
  function place(type, variant, seed, name) {
    const cv = Maps.render(type, variant, seed, CELL); if (!cv) return;
    let q = .82, url = cv.toDataURL('image/jpeg', q);
    while (url.length > 900000 && q > .45) { q -= .08; url = cv.toDataURL('image/jpeg', q); }
    const m = App.deep(S.meta); const old = m.map && m.map.img;
    m.map = { img: App.addImg(url), w: cv.width, h: cv.height, name: name || '' };
    m.grid = { on: true, size: CELL, ox: 0, oy: 0 };
    App.setMeta(m); if (old) App.deleteImg(old);
    App.toast((name || 'Harita') + ' masaya kondu; herkes görüyor.'); App.showTab('board'); App.Board && App.Board.fit(true);
  }
  async function openFile(i) {
    const f = Maps.FILES[i]; if (!f) return;
    const n = Math.round(f.w / f.cell), k = Math.round(f.h / f.cell);
    const done = App.dialog(`<form method="dialog" class="dlg mapdlg"><h3>${esc(f.name)}</h3>
      <div class="mapprev"><img alt="Harita önizlemesi" src="${f.src}" width="${f.w}" height="${f.h}"></div>
      ${hintHTML(info('file', i).hint)}
      <p class="muted small">${n} × ${k} kare (her kare 1,5 m). Haritaya konunca herkesin ekranına gider; kare çizgileri resimdekilerle örtüşür.</p>
      <p class="muted small mapcredit">${esc(f.credit)}.${f.url ? ` <a href="${esc(f.url)}" target="_blank" rel="noopener">Kaynağı aç</a>` : ''}</p>
      <div class="btnrow end"><button value="no" class="btn" formnovalidate>Vazgeç</button><button value="yes" class="btn primary">Haritaya koy</button></div></form>`);
    if (await done !== 'yes') return;
    try { await placeFile(f); } catch (e) { App.toast('Harita yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.'); }
  }
  Maps.openFile = openFile;
  Maps.placeFile = placeFile;
  async function placeFile(f) {
    const r = await fetch(f.src); if (!r.ok) throw new Error('yok');
    const blob = await r.blob();
    const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
    if (!/^data:image\/jpeg;base64,/.test(url)) throw new Error('resim değil');
    const m = App.deep(S.meta); const old = m.map && m.map.img;
    m.map = { img: App.addImg(url), w: f.w, h: f.h, name: f.name };
    m.grid = { on: true, size: f.cell, ox: 0, oy: 0 };
    App.setMeta(m); if (old) App.deleteImg(old);
    App.toast(f.name + ' masaya kondu; herkes görüyor.'); App.showTab('board'); App.Board && App.Board.fit(true);
  }
  document.addEventListener('click', e => {
    if (!App.isGM()) return;
    const m = e.target.closest('[data-map]'); if (m) return openMap(+m.dataset.map);
    const f = e.target.closest('[data-mapfile]'); if (f) openFile(+f.dataset.mapfile);
  });
})();
