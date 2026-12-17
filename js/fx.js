/* Görsel efektler: büyü/saldırı sonucu kısa parçacık animasyonu. */
(function () {
  const FX = {};
  let cv, ctx, parts = [], extras = [], raf = 0, W = 0, H = 0, dpr = 1;
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  FX.init = function () {
    cv = document.getElementById('fxcanvas'); ctx = cv.getContext('2d');
    const rs = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    addEventListener('resize', rs); rs();
  };

  FX.kindFor = function (dt) {
    return ({ fire: 'fire', cold: 'frost', lightning: 'lightning', thunder: 'thunder', radiant: 'radiant', necrotic: 'necrotic', force: 'force', acid: 'toxic', poison: 'toxic', psychic: 'psychic', heal: 'heal', slashing: 'slash', piercing: 'slash', bludgeoning: 'slash' })[dt] || 'slash';
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const P = {
    fire: { cols: ['#ffb347', '#ff6a2b', '#ffd36b', '#e8401c'], n: 90, sp: [2, 7], up: -0.12, life: [30, 60], size: [3, 9], glow: 1 },
    frost: { cols: ['#d9f3ff', '#8fd3ff', '#ffffff', '#5fb4e8'], n: 70, sp: [3, 9], up: 0.02, life: [30, 55], size: [2, 5], shard: 1 },
    radiant: { cols: ['#fff3b0', '#ffd75e', '#ffffff'], n: 80, sp: [1, 6], up: -0.03, life: [35, 70], size: [2, 5], glow: 1 },
    necrotic: { cols: ['#3d2a4d', '#5c3a6e', '#1d1424', '#7a5a8c'], n: 60, sp: [0.5, 3], up: -0.05, life: [50, 90], size: [8, 20], smoke: 1 },
    force: { cols: ['#c9a8ff', '#8f6bff', '#ffffff'], n: 70, sp: [2, 8], up: 0, life: [25, 50], size: [2, 4], glow: 1 },
    toxic: { cols: ['#9fe05a', '#5fa83a', '#d4ff8a'], n: 50, sp: [0.5, 3], up: -0.08, life: [40, 80], size: [4, 10], bubble: 1 },
    psychic: { cols: ['#ff8fd0', '#d86bff', '#ffd0f0'], n: 60, sp: [1, 5], up: 0, life: [30, 60], size: [2, 5], glow: 1 },
    heal: { cols: ['#9ff2b4', '#5fd18a', '#ffffff'], n: 50, sp: [0.5, 2.5], up: -0.1, life: [40, 80], size: [4, 8], plus: 1 },
    slash: { cols: ['#ffffff', '#ffe9c2'], n: 25, sp: [3, 8], up: 0.05, life: [15, 30], size: [1.5, 3] },
    lightning: { cols: ['#fffbe0', '#b8e1ff', '#ffffff'], n: 40, sp: [3, 10], up: 0, life: [10, 25], size: [1.5, 3], glow: 1 },
    thunder: { cols: ['#e0e6ff', '#9aa8d8'], n: 30, sp: [4, 10], up: 0, life: [15, 30], size: [2, 4] }
  };

  FX.play = function (kind, x, y, big) {
    if (reduce() || !ctx) return;
    x = x == null ? W / 2 : x; y = y == null ? H * 0.42 : y;
    const p = P[kind] || P.slash;
    const n = Math.round(p.n * (big ? 1.6 : 1));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(p.sp[0], p.sp[1]) * (big ? 1.3 : 1);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, up: p.up, life: rand(p.life[0], p.life[1]), age: 0, r: rand(p.size[0], p.size[1]), c: p.cols[i % p.cols.length], k: kind, p });
    }
    if (kind === 'slash') for (let i = 0; i < 3; i++) extras.push({ t: 'slash', x, y, age: -i * 4, life: 18, ang: -0.9 + i * 0.35 });
    if (kind === 'lightning') for (let i = 0; i < 3; i++) extras.push({ t: 'bolt', x, y, age: -i * 3, life: 14, seed: Math.random() });
    if (kind === 'thunder' || kind === 'force' || kind === 'psychic' || big) extras.push({ t: 'ring', x, y, age: 0, life: 40, c: kind === 'force' ? '#b79bff' : kind === 'psychic' ? '#ff9ad8' : big ? '#ffd75e' : '#dfe6ff' });
    if (kind === 'radiant') extras.push({ t: 'rays', x, y, age: 0, life: 50 });
    if (kind === 'lightning') extras.push({ t: 'flash', age: 0, life: 8 });
    if (!raf) raf = requestAnimationFrame(tick);
  };

  function tick() {
    ctx.clearRect(0, 0, W, H);
    parts = parts.filter(q => q.age < q.life);
    extras = extras.filter(e => e.age < e.life);
    for (const q of parts) {
      q.age++; q.x += q.vx; q.y += q.vy; q.vx *= 0.95; q.vy = q.vy * 0.95 + q.up * 3;
      const t = 1 - q.age / q.life;
      ctx.globalAlpha = Math.max(0, t);
      ctx.fillStyle = q.c;
      if (q.p.glow) { ctx.shadowBlur = 12; ctx.shadowColor = q.c; } else ctx.shadowBlur = 0;
      if (q.p.plus) { const r = q.r * t + 1; ctx.fillRect(q.x - r, q.y - r / 3, r * 2, r / 1.5); ctx.fillRect(q.x - r / 3, q.y - r, r / 1.5, r * 2); }
      else if (q.p.shard) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.vy, q.vx)); ctx.fillRect(-q.r * 2, -q.r / 3, q.r * 4, q.r / 1.5); ctx.restore(); }
      else if (q.p.bubble) { ctx.strokeStyle = q.c; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1.2 - t * 0.4), 0, 7); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.5, q.r * (q.p.smoke ? 1 + (1 - t) : t)), 0, 7); ctx.fill(); }
    }
    ctx.shadowBlur = 0;
    for (const e of extras) {
      e.age++; if (e.age < 0) continue;
      const t = e.age / e.life;
      ctx.globalAlpha = Math.max(0, 1 - t);
      if (e.t === 'ring') { ctx.strokeStyle = e.c; ctx.lineWidth = 4 * (1 - t) + 1; ctx.beginPath(); ctx.arc(e.x, e.y, 20 + t * 220, 0, 7); ctx.stroke(); }
      if (e.t === 'slash') {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * (1 - t) + 1; ctx.lineCap = 'round'; ctx.beginPath();
        const L = 140, a = e.ang, k = Math.min(1, t * 2.5);
        ctx.moveTo(e.x - Math.cos(a) * L, e.y - Math.sin(a) * L - 30);
        ctx.quadraticCurveTo(e.x, e.y + 10, e.x - Math.cos(a) * L + Math.cos(a) * 2 * L * k, e.y - Math.sin(a) * L - 30 + Math.sin(a) * 2 * L * k);
        ctx.stroke();
      }
      if (e.t === 'bolt') {
        ctx.strokeStyle = '#eaf6ff'; ctx.shadowBlur = 18; ctx.shadowColor = '#9fd2ff'; ctx.lineWidth = 3;
        let px = e.x + (e.seed - 0.5) * 120, py = 0; ctx.beginPath(); ctx.moveTo(px, py);
        while (py < e.y) { py += 18 + Math.random() * 20; px += (Math.random() - 0.5) * 40; ctx.lineTo(px, Math.min(py, e.y)); }
        ctx.stroke(); ctx.shadowBlur = 0;
      }
      if (e.t === 'flash') { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.35 * (1 - t); ctx.fillRect(0, 0, W, H); }
      if (e.t === 'rays') {
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(t * 0.8); ctx.fillStyle = '#ffe9a0';
        for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-8, 60 + t * 160); ctx.lineTo(8, 60 + t * 160); ctx.fill(); }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    if (parts.length || extras.length) raf = requestAnimationFrame(tick); else { raf = 0; ctx.clearRect(0, 0, W, H); }
  }

  window.FX = FX;
})();
