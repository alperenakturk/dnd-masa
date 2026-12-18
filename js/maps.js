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
    const k = key + base + cell;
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
    c.save(); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(x + rad * .3, y + rad * .3, rad, 0, TAU); c.fill(); c.restore();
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
  T.village = { n: 'Köy', w: 30, h: 22, draw(c, r, W, H, cell) {
    outdoor(c, W, H, cell, '#5f7d3a', ['#6f8f45', '#4d6a2e', '#86a352'], 'grass');
    const cx = W / 2 + between(r, -2, 2), cy = H / 2 + between(r, -1.5, 1.5);
    const roads = [wander(r, -1, cy, W + 1, cy + between(r, -2, 2), 5, 1), wander(r, cx, -1, cx + between(r, -2, 2), H + 1, 5, 1)];
    roads.forEach(p => path(c, p, 2.4, '#a08560'));
    c.fillStyle = texture(c, cell, '#9a8a6a', ['#b4a27e', '#7d6e52'], .1, 'plaza'); c.beginPath(); c.arc(cx, cy, 4.2, 0, TAU); c.fill();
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
    // çitler, ağaçlar
    for (let k = 0; k < 3; k++) { const x = between(r, 1, W - 6), y = between(r, 1, H - 1); if (houses.some(o => x > o.x - 6 && x < o.x + o.w && Math.abs(y - o.y) < o.h + 1)) continue; c.strokeStyle = '#6a4e30'; c.lineWidth = .08; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y); c.stroke(); }
    scatterTrees(c, r, W, H, 16, (x, y) => houses.some(o => x > o.x - 1 && x < o.x + o.w + 1 && y > o.y - 1 && y < o.y + o.h + 1) || roads.some(p => distToPts(p, x, y) < 2.2) || Math.hypot(x - cx, y - cy) < 5, 'tree', 5);
    for (let k = 0; k < 6; k++) { const x = between(r, 1, W - 1), y = between(r, 1, H - 1); if (roads.some(p => distToPts(p, x, y) < 1.5)) r() < .5 ? barrel(c, x + 1.6, y, .28) : crate(c, x + 1.6, y, .55, r()); }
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
  T.camp = { n: 'Kamp', w: 26, h: 20, draw(c, r, W, H, cell) {
    outdoor(c, W, H, cell, '#5f7d3a', ['#6f8f45', '#4d6a2e', '#86a352'], 'grass');
    const cx = W / 2 + between(r, -2, 2), cy = H / 2 + between(r, -1, 1);
    c.fillStyle = texture(c, cell, '#8a7550', ['#9a8560', '#6e5c3e'], .1, 'dirt2'); blobPath(c, cx, cy, 6.5, 5, r, 12); c.fill();
    const road = wander(r, -1, between(r, 3, H - 3), cx - 4, cy, 3, 1); path(c, road, 1.6, '#9a7d55');
    campfire(c, cx, cy);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .3; c.save(); c.translate(cx + Math.cos(a) * 1.6, cy + Math.sin(a) * 1.6); c.rotate(a + Math.PI / 2); shadowed(c, sb(.1), sb(.05), sb(.08), null, () => { c.fillStyle = '#5a3e24'; c.fillRect(-.8, -.18, 1.6, .36); }); c.restore(); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + between(r, -.2, .2), d = between(r, 3.6, 4.6); tent(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 1.6, pick(r, ['#c9b48a', '#8a6a4a', '#7a7a5a', '#a6533a'])); }
    for (let i = 0; i < 6; i++) { const a = between(r, 0, TAU), d = between(r, 2.4, 5.5); r() < .5 ? crate(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, .6, r()) : barrel(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, .3); }
    c.fillStyle = '#6a4a2a'; for (let i = 0; i < 3; i++) c.fillRect(cx + 5.8, cy - 2 + i * .02, .1, .1);
    scatterTrees(c, r, W, H, 50, (x, y) => Math.hypot(x - cx, y - cy) < 7.2 || distToPts(road, x, y) < 2, 'tree', 7);
  } };

  // Hazır harita listesi: ad, tür, çeşit, tohum.
  Maps.PRESETS = [
    ['Unutulmuş zindan', 'dungeon', '', 11], ['Taş mahzen', 'dungeon', '', 427], ['Kanalizasyon', 'dungeon', 'sewer', 77], ['Kraliyet mezar odaları', 'dungeon', 'crypt', 909],
    ['Goblin mağarası', 'cave', '', 5], ['Yeraltı gölü', 'cave', 'lake', 31], ['Buz mağarası', 'cave', 'ice', 64],
    ['Orman açıklığı', 'forest', '', 3], ['Çam ormanı', 'forest', 'pine', 18], ['Orman yolu pususu', 'forest', 'road', 42], ['Karlı geçit', 'forest', 'snow', 12], ['Bataklık', 'forest', 'swamp', 23],
    ['Kırık Kazan tavernası', 'tavern', '', 8], ['Yol hanı', 'tavern', '', 55],
    ['Köy meydanı', 'village', '', 2], ['Pazar kasabası', 'village', '', 91],
    ['Eski mezarlık', 'graveyard', '', 6], ['Kale avlusu', 'castle', '', 4],
    ['Korsan gemisi güvertesi', 'ship', '', 13], ['Nehir geçidi', 'river', '', 21],
    ['Terk edilmiş tapınak', 'temple', '', 9], ['Çöl harabeleri', 'temple', 'desert', 16], ['Haydut kampı', 'camp', '', 33]
  ];
  // Elle çizilmiş, serbest lisanslı haritalar (dosya olarak gelir). cell = resimdeki bir karenin pikseli.
  Maps.FILES = [
    { name: 'Göllü mağara (Ferrin)', src: 'img/maps/ferrin-cavern.jpg', thumb: 'img/maps/ferrin-cavern-kucuk.jpg', w: 2000, h: 2000, cell: 50,
      credit: 'Çizen: Ferrin (OpenGameArt), lisans CC0' }
  ];
  Maps.TYPES = T;
  Maps.render = function (type, variant, seed, cell) {
    const t = T[type]; if (!t) return null;
    const cv = document.createElement('canvas'); cv.width = t.w * cell; cv.height = t.h * cell;
    const c = cv.getContext('2d'); PX = cell; c.scale(cell, cell);
    t.draw(c, rng(seed * 7919 + type.length), t.w, t.h, cell, variant);
    return cv;
  };

  // ---------- GM paneli ----------
  const CELL = 64;
  // Küçük resimler sırayla, birer birer çizilir (sayfa takılmasın); bir kez çizilen saklanır.
  let thumbQ = [], thumbBusy = false;
  const thumbs = {};
  function queueThumb(card) { thumbQ.push(card); if (!thumbBusy) nextThumb(); }
  function nextThumb() {
    const card = thumbQ.shift(); if (!card) { thumbBusy = false; return; }
    thumbBusy = true;
    try {
      const i = +card.dataset.map, img = $('img', card);
      if (img && card.isConnected) {
        if (!thumbs[i]) { const [, type, v, seed] = Maps.PRESETS[i]; thumbs[i] = Maps.render(type, v, seed, 10).toDataURL('image/jpeg', .8); }
        img.src = thumbs[i];
      }
    } catch (e) { /* bir küçük resim çizilemezse ötekiler yine çizilsin */ }
    setTimeout(nextThumb, 16);
  }
  App.mounts.maps = function (sec) {
    sec.innerHTML = `<h3>Hazır haritalar</h3>
      <p class="muted small">İlki elle çizilmiş bir harita, ötekileri site kendisi çizer; hepsi karelere oturur. Birine dokun; site çizenlerde beğenmezsen "Başka çeşit" ile aynı türden yenisini çizdir.</p>
      <div class="maplist">${Maps.FILES.map((f, i) => `<button class="mapcard" data-mapfile="${i}"><img alt="" src="${f.thumb}" width="200" height="200" loading="lazy"><span>${esc(f.name)}</span><small class="muted">Çizilmiş harita</small></button>`).join('')}${Maps.PRESETS.map(([n, type], i) => `<button class="mapcard" data-map="${i}"><img alt=""${thumbs[i] ? ` src="${thumbs[i]}"` : ''} width="${T[type].w * 5}" height="${T[type].h * 5}"><span>${esc(n)}</span></button>`).join('')}</div>`;
    const cards = $$('.mapcard', sec).filter(c => !thumbs[+c.dataset.map]);
    if (window.IntersectionObserver) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); queueThumb(e.target); } })); cards.forEach(c => io.observe(c)); }
    else cards.forEach(queueThumb);
  };
  async function openMap(i) {
    const p = Maps.PRESETS[i]; if (!p) return;
    let seed = p[3];
    const draw = () => { const cv = Maps.render(p[1], p[2], seed, 24); const im = $('#dialog .mapprev img'); if (im && cv) im.src = cv.toDataURL('image/jpeg', .85); };
    const t = T[p[1]];
    const done = App.dialog(`<form method="dialog" class="dlg mapdlg"><h3>${esc(p[0])}</h3>
      <div class="mapprev"><img alt="Harita önizlemesi" width="${t.w * 24}" height="${t.h * 24}"></div>
      <p class="muted small">${t.w} × ${t.h} kare (her kare 1,5 m). Haritaya konunca herkesin ekranına gider; kare çizgileri kendiliğinden ayarlanır.</p>
      <div class="btnrow end"><button value="no" class="btn" formnovalidate>Vazgeç</button><button type="button" class="btn" data-mapre="1">Başka çeşit</button><button value="yes" class="btn primary">Haritaya koy</button></div></form>`);
    $('#dialog [data-mapre]').addEventListener('click', () => { seed = Math.floor(Math.random() * 1e6); draw(); });
    draw();
    if (await done !== 'yes') return;
    place(p[1], p[2], seed, p[0]);
  }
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
      <p class="muted small">${n} × ${k} kare (her kare 1,5 m). ${esc(f.credit)}. Haritaya konunca herkesin ekranına gider; kare çizgileri resimdekilerle örtüşür.</p>
      <div class="btnrow end"><button value="no" class="btn" formnovalidate>Vazgeç</button><button value="yes" class="btn primary">Haritaya koy</button></div></form>`);
    if (await done !== 'yes') return;
    try { await placeFile(f); } catch (e) { App.toast('Harita yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.'); }
  }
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
