/* Basit avatar oluşturucu: SVG olarak çizer. Ayarlar karakterde küçük bir nesne olarak durur. */
(function () {
  const A = {};
  A.SKIN = {
    base: ['#f5d6c0', '#e9bf9b', '#d39d74', '#b07a52', '#8a5a3b', '#5c3b28'],
    orc: ['#8fa86a', '#6f8c4f', '#5a6f45', '#9a9c7a'],
    tiefling: ['#c25b4e', '#9d3f3f', '#7e4f8f', '#b07aa8', '#d58a6a'],
    goliath: ['#a7acae', '#8c9497', '#c2b8a8', '#7b8587'],
    dragonborn: ['#a33a2a', '#2f5f9e', '#c79a3a', '#3f7a45', '#b8bcc4', '#e8e4dc', '#2b2b2b', '#b06a3a', '#8a6d2f', '#5a8a3a']
  };
  A.HAIRC = ['#1f1a17', '#4a2f1d', '#7a4b2a', '#a5512b', '#d9b26a', '#e9e4d8', '#8b2d2d', '#3e5b7a'];
  A.HAIR = ['Kel', 'Kısa', 'Uzun', 'Topuz', 'İbik', 'Örgülü', 'Kıvırcık', 'Dalgalı uzun', 'At kuyruğu', 'Yana taralı', 'Dağınık', 'Çift topuz', 'Kâküllü'];
  A.EYES = ['Normal', 'Kısık', 'İri'];
  A.EYEC = ['#241a12', '#5b3a1e', '#3f6b3a', '#2f5f8f', '#7a7f86', '#8a5a9e', '#c08a1e', '#a33a2a'];
  A.MOUTH = ['Gülümseme', 'Ciddi', 'Sırıtma', 'Asık'];
  A.BEARD = ['Yok', 'Kirli sakal', 'Kısa sakal', 'Uzun sakal', 'Bıyık', 'Keçi sakalı'];
  A.MARK = ['Yok', 'Yara izi', 'Çil', 'Savaş boyası', 'Göz bandı', 'Dövme', 'Gözlük'];
  A.ACC = ['Yok', 'Küpe', 'Alın bandı', 'Kapüşon', 'Geniş şapka', 'Sivri şapka', 'Çiçek tacı'];
  A.BODY = ['İnce', 'Normal', 'İri'];
  A.CLOTH = ['#7a2f28', '#2f5a48', '#2e4a72', '#5a3f6e', '#8a6a2a', '#3b3b42', '#7d5a3c', '#c9bfa6', '#2f6a72', '#8f3f5e'];
  A.CLOAK = ['Yok', 'Kısa pelerin', 'Uzun pelerin'];
  A.BG = ['#2f4f43', '#6b2f2a', '#2e3f5c', '#5b4a2a', '#4a3357', '#3b3b3b', '#7a5a4a', '#3f6a70'];
  // Türlere göre boy aralığı (cm): [en az, en çok, ortalama]
  A.HEIGHT = { human: [145, 200, 172], elf: [145, 195, 170], dwarf: [115, 150, 132], halfling: [80, 110, 95], gnome: [85, 120, 102], dragonborn: [165, 215, 190], goliath: [185, 240, 215], orc: [165, 215, 190], tiefling: [145, 200, 172] };
  A.heightOf = (av, sp) => { const h = A.HEIGHT[sp] || A.HEIGHT.human; const v = +(av && av.h) || h[2]; return Math.max(h[0], Math.min(h[1], v)); };

  A.skinList = function (species) {
    if (species === 'orc') return A.SKIN.orc.concat(A.SKIN.base.slice(2));
    if (species === 'tiefling') return A.SKIN.tiefling.concat(A.SKIN.base.slice(0, 3));
    if (species === 'goliath') return A.SKIN.goliath;
    if (species === 'dragonborn') return A.SKIN.dragonborn;
    return A.SKIN.base;
  };

  const INK = '#241a12';
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(Math.min(255, Math.max(0, r * f))); g = Math.round(Math.min(255, Math.max(0, g * f))); b = Math.round(Math.min(255, Math.max(0, b * f)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // ---------- Malzemeler ----------
  // Zırh anahtarı → görünüş. mat: kumaş/deri/post/zincir/pul/levha, full: kol ve bacak da kaplı, pad: omuzluk.
  const LOOKS = {
    none: { mat: 'cloth' }, padded: { mat: 'padded' }, leather: { mat: 'leather' }, studded: { mat: 'studded' },
    hide: { mat: 'hide', pad: 'fur' }, chainshirt: { mat: 'chain' }, scale: { mat: 'scale', pad: 'leather' },
    breastplate: { mat: 'plate', short: 1 }, halfplate: { mat: 'plate', pad: 'metal' }, ringmail: { mat: 'ring' },
    chainmail: { mat: 'chain', full: 1, skirt: 1 }, splint: { mat: 'splint', pad: 'metal', full: 1 }, plate: { mat: 'plate', pad: 'metal', full: 1, legs: 1 }
  };
  const METAL = '#b4bac1', LEATHER = '#8a5a34', FUR = '#7d6a55';
  function resolve(eq) {
    eq = eq || {}; const I = window.D && D.ITEMS;
    let ak = eq.armor || 'none'; if (I && I[ak] && I[ak].a) ak = I[ak].a;
    const look = LOOKS[ak] || LOOKS.none;
    const ws = (eq.weapons || []).map(k => (I && I[k] && I[k].w) || k).filter(k => window.D && D.WEAPONS[k]);
    return { ak, look, ws, shield: !!eq.shield, cls: eq.cls || '' };
  }
  function defs(col) {
    const m2 = shade(METAL, .78), m3 = shade(METAL, 1.18), l2 = shade(LEATHER, .75), f2 = shade(FUR, .72);
    return `<defs>
      <pattern id="p-cloth" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="${col}"/></pattern>
      <pattern id="p-padded" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${shade(col, 1.12)}"/><path d="M0 0L10 10M10 0L0 10" stroke="${shade(col, .72)}" stroke-width="1"/></pattern>
      <pattern id="p-leather" width="40" height="16" patternUnits="userSpaceOnUse"><rect width="40" height="16" fill="${LEATHER}"/><path d="M0 15H40" stroke="${l2}" stroke-width="1" stroke-dasharray="3 2"/></pattern>
      <pattern id="p-studded" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="${shade(LEATHER, .82)}"/><circle cx="4.5" cy="4.5" r="1.5" fill="${m3}"/></pattern>
      <pattern id="p-hide" width="9" height="8" patternUnits="userSpaceOnUse"><rect width="9" height="8" fill="${FUR}"/><path d="M1 1l1.5 4M5 2l1 4M7.5 0l.6 3" stroke="${f2}" stroke-width="1.2" stroke-linecap="round"/></pattern>
      <pattern id="p-chain" width="6" height="5" patternUnits="userSpaceOnUse"><rect width="6" height="5" fill="${m2}"/><path d="M0 2.5a1.5 1.5 0 013 0a1.5 1.5 0 013 0" fill="none" stroke="${m3}" stroke-width="1"/><path d="M-1.5 5a1.5 1.5 0 013 0a1.5 1.5 0 013 0a1.5 1.5 0 013 0" fill="none" stroke="${shade(METAL, .55)}" stroke-width=".8"/></pattern>
      <pattern id="p-ring" width="10" height="9" patternUnits="userSpaceOnUse"><rect width="10" height="9" fill="${shade(LEATHER, .9)}"/><circle cx="5" cy="4.5" r="2.6" fill="none" stroke="${m3}" stroke-width="1.4"/></pattern>
      <pattern id="p-scale" width="10" height="12" patternUnits="userSpaceOnUse"><rect width="10" height="12" fill="${m2}"/><path d="M0 0v3a5 5 0 0010 0V0z" fill="${METAL}" stroke="${INK}" stroke-width=".7"/><path d="M-5 6v3a5 5 0 0010 0V6zM5 6v3a5 5 0 0010 0V6z" fill="${m3}" stroke="${INK}" stroke-width=".7"/></pattern>
      <pattern id="p-splint" width="8" height="30" patternUnits="userSpaceOnUse"><rect width="8" height="30" fill="${METAL}"/><path d="M0 0V30" stroke="${INK}" stroke-width="1"/><path d="M2.5 0V30" stroke="${m3}" stroke-width="1.4"/></pattern>
      <linearGradient id="p-plate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9dee3"/><stop offset=".55" stop-color="${METAL}"/><stop offset="1" stop-color="${m2}"/></linearGradient>
    </defs>`;
  }
  const fill = m => `url(#p-${m})`;
  const st = (w) => `stroke="${INK}" stroke-width="${w || 2}" stroke-linejoin="round" stroke-linecap="round"`;

  // Baş: portrede ve tam boy çizimde ortak. back = saçın arkada kalan kısmı, front = yüz ve ön saç.
  function head(av, species, cloakCol) {
    const skins = A.skinList(species);
    const skin = skins[(av.skin || 0) % skins.length];
    const hc = A.HAIRC[(av.hairColor || 0) % A.HAIRC.length];
    const sk2 = shade(skin, 0.82);
    const s = [], back = [];
    const hair = av.hair || 0, acc = av.acc || 0, mark = av.mark || 0;
    const hood = acc === 3;
    if (hood) back.push(`<path d="M50 8 Q20 8 19 46 Q18 74 30 84 L70 84 Q82 74 81 46 Q80 8 50 8 Z" fill="${shade(cloakCol, .7)}" ${st()}/>`);
    if (species === 'dragonborn') {
      s.push(`<path d="M50 70 Q36 70 32 58 Q28 44 34 32 Q42 22 52 22 Q64 22 68 34 Q72 46 70 54 Q78 58 78 64 Q74 70 62 68 Q56 70 50 70 Z" fill="${skin}" ${st()}/>`);
      s.push(`<path d="M36 30 Q30 18 22 16 Q30 24 32 34" fill="${sk2}" ${st()}/><path d="M60 24 Q68 12 80 12 Q70 18 66 30" fill="${sk2}" ${st()}/>`);
      s.push(`<path d="M33 44 L26 42 L32 50 L25 52 L33 57" fill="${sk2}" ${st(1.6)}/>`);
      s.push(`<path d="M40 52 Q44 50 48 52 M40 58 Q44 56 48 58 M42 34 Q46 32 50 34" stroke="${sk2}" stroke-width="2" fill="none"/>`);
      s.push(`<circle cx="74" cy="61" r="1.2" fill="${INK}"/><path d="M58 66 Q66 66 74 64" stroke="${INK}" stroke-width="1.6" fill="none"/>`);
      s.push(`<ellipse cx="58" cy="42" rx="4" ry="3.2" fill="${av.eyeColor ? shade(A.EYEC[av.eyeColor % A.EYEC.length], 1.5) : '#f3d36b'}" stroke="${INK}" stroke-width="1.5"/><ellipse cx="58" cy="42" rx="1" ry="2.6" fill="${INK}"/>`);
      if (mark === 1) s.push(`<path d="M52 33 L62 52" stroke="${shade(skin, .55)}" stroke-width="2.2" stroke-linecap="round"/>`);
      if (mark === 3) s.push(`<path d="M46 48 L68 50 M47 52 L66 54" stroke="#f1e6cc" stroke-width="2.2" stroke-linecap="round"/>`);
      if (mark === 4) s.push(`<path d="M33 34 L70 46" stroke="${INK}" stroke-width="2"/><ellipse cx="58" cy="42" rx="6" ry="5.4" fill="${INK}"/>`);
      hats(s, acc, cloakCol, 24);
      return { back: back.join(''), front: s.join(''), skin, sk2 };
    }
    // arkada kalan saç
    if (!hood) {
      if (hair === 2 || hair === 5) back.push(`<path d="M27 40 Q24 78 34 82 L66 82 Q76 78 73 40 Z" fill="${hc}" ${st()}/>`);
      if (hair === 7) back.push(`<path d="M26 38 Q18 56 24 68 Q18 82 32 88 Q42 82 50 86 Q58 82 68 88 Q82 82 76 68 Q82 56 74 38 Z" fill="${hc}" ${st()}/>`);
      if (hair === 8) back.push(`<path d="M66 24 Q92 26 88 56 Q88 72 78 80 Q82 60 72 44 Z" fill="${hc}" ${st()}/>`);
      if (hair === 12) back.push(`<path d="M27 36 Q23 62 30 66 L70 66 Q77 62 73 36 Z" fill="${hc}" ${st()}/>`);
    }
    // boyun
    s.push(`<path d="M42 62 L42 75 Q50 79 58 75 L58 62 Z" fill="${sk2}" ${st()}/>`);
    const pointy = species === 'elf' || species === 'gnome', big = species === 'orc' || species === 'halfling';
    if (!hood) {
      if (pointy) s.push(`<path d="M31 50 Q18 38 13 26 Q24 33 32 39 Z" fill="${skin}" ${st()}/><path d="M69 50 Q82 38 87 26 Q76 33 68 39 Z" fill="${skin}" ${st()}/>`);
      else if (big) s.push(`<path d="M30 52 Q21 46 21 36 Q28 38 32 42 Z" fill="${skin}" ${st()}/><path d="M70 52 Q79 46 79 36 Q72 38 68 42 Z" fill="${skin}" ${st()}/>`);
      else s.push(`<ellipse cx="28.5" cy="47" rx="4" ry="6" fill="${skin}" ${st()}/><ellipse cx="71.5" cy="47" rx="4" ry="6" fill="${skin}" ${st()}/>`);
      if (acc === 1) s.push(`<circle cx="28" cy="55" r="2" fill="#e2bf6e" ${st(1)}/><circle cx="72" cy="55" r="2" fill="#e2bf6e" ${st(1)}/>`);
    }
    // yüz
    const wide = species === 'dwarf' || species === 'goliath' || species === 'orc';
    const rx = wide ? 22 : 20, ry = species === 'halfling' || species === 'gnome' ? 21 : 24;
    s.push(wide ? `<path d="M28 42 Q28 21 50 21 Q72 21 72 42 Q72 58 64 65 Q57 70 50 70 Q43 70 36 65 Q28 58 28 42 Z" fill="${skin}" ${st()}/>` : `<ellipse cx="50" cy="45" rx="${rx}" ry="${ry}" fill="${skin}" ${st()}/>`);
    if (species === 'goliath') s.push(`<path d="M36 34 L42 38 M34 52 L40 50 M64 34 L58 38 M66 52 L60 50 M50 24 L50 30" stroke="${shade(skin, 0.62)}" stroke-width="2.4" stroke-linecap="round"/>`);
    if (species === 'orc') s.push(`<path d="M44 40 Q50 37 56 40" stroke="${shade(skin, .7)}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
    s.push(`<circle cx="38" cy="53" r="3.5" fill="#e0806a" opacity=".25"/><circle cx="62" cy="53" r="3.5" fill="#e0806a" opacity=".25"/>`);
    // işaretler (göz altında kalanlar)
    if (mark === 2) s.push(`<g fill="${shade(skin, .68)}">${[[36, 51], [39.5, 53], [42, 50.5], [58, 50.5], [60.5, 53], [64, 51], [47, 49], [53, 49]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r=".9"/>`).join('')}</g>`);
    if (mark === 3) s.push(`<path d="M32 50 L45 52 M33 54.5 L44 55.5 M68 50 L55 52 M67 54.5 L56 55.5" stroke="#8a2f27" stroke-width="2.4" stroke-linecap="round"/>`);
    if (mark === 5) s.push(`<path d="M62 30 Q70 36 67 46 Q71 52 64 60 M66 40 L62 38 M67 48 L62 50" stroke="#2f5a72" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/>`);
    // gözler
    const ey = 45, eye = av.eyes || 0;
    const ec = av.eyeColor ? A.EYEC[av.eyeColor % A.EYEC.length] : INK;
    if (eye === 1) {
      s.push(`<path d="M37 ${ey} Q42 ${ey - 3} 46 ${ey}" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M54 ${ey} Q58 ${ey - 3} 63 ${ey}" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
      if (av.eyeColor) s.push(`<circle cx="41.8" cy="${ey + .2}" r="1.7" fill="${ec}"/><circle cx="58.4" cy="${ey + .2}" r="1.7" fill="${ec}"/>`);
    } else {
      const r = eye === 2 ? 3.8 : 2.8;
      if (species === 'tiefling') { const g = av.eyeColor ? ec : '#f0c24a'; s.push(`<ellipse cx="41.5" cy="${ey}" rx="${r + 0.8}" ry="${r}" fill="${g}" stroke="${INK}" stroke-width="1.4"/><ellipse cx="58.5" cy="${ey}" rx="${r + 0.8}" ry="${r}" fill="${g}" stroke="${INK}" stroke-width="1.4"/>`); }
      else if (av.eyeColor || eye === 2) s.push([41.5, 58.5].map(x => `<ellipse cx="${x}" cy="${ey}" rx="${r + 1.2}" ry="${r + .4}" fill="#fff" stroke="${INK}" stroke-width="1.3"/><circle cx="${x}" cy="${ey}" r="${r * .78}" fill="${ec}"/><circle cx="${x}" cy="${ey}" r="${r * .38}" fill="${INK}"/><circle cx="${x + 1}" cy="${ey - 1}" r="${r / 4}" fill="#fff"/>`).join(''));
      else s.push(`<circle cx="41.5" cy="${ey}" r="${r}" fill="${INK}"/><circle cx="58.5" cy="${ey}" r="${r}" fill="${INK}"/><circle cx="42.5" cy="${ey - 1}" r="${r / 3}" fill="#fff"/><circle cx="59.5" cy="${ey - 1}" r="${r / 3}" fill="#fff"/>`);
    }
    // kaşlar
    const hcB = hair === 0 ? shade(skin, 0.55) : shade(hc, .85);
    const angry = species === 'orc' ? 2 : 0;
    s.push(`<path d="M36 ${ey - 7} Q41 ${ey - 10} 46 ${ey - 7.5 + angry}" stroke="${hcB}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M54 ${ey - 7.5 + angry} Q59 ${ey - 10} 64 ${ey - 7}" stroke="${hcB}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`);
    s.push(species === 'dwarf' || species === 'gnome' ? `<path d="M48 ${ey + 2} Q44 ${ey + 9} 50 ${ey + 10} Q56 ${ey + 9} 52 ${ey + 2}" fill="${shade(skin, .93)}" stroke="${shade(skin, 0.6)}" stroke-width="1.6" stroke-linecap="round"/>` : `<path d="M50 ${ey + 2} Q48 ${ey + 8} 51 ${ey + 9}" stroke="${shade(skin, 0.6)}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`);
    // sakal
    const beard = av.beard || 0;
    if (beard === 1) s.push(`<path d="M32 50 Q34 68 50 70 Q66 68 68 50 Q60 62 50 62 Q40 62 32 50 Z" fill="${hc}" opacity=".35"/>`);
    if (beard === 2) s.push(`<path d="M31 48 Q32 72 50 74 Q68 72 69 48 Q62 60 50 60 Q38 60 31 48 Z" fill="${hc}" ${st()}/>`);
    if (beard === 3) s.push(`<path d="M30 46 Q28 70 40 84 Q50 92 60 84 Q72 70 70 46 Q62 60 50 60 Q38 60 30 46 Z" fill="${hc}" ${st()}/><path d="M44 72 L46 84 M56 72 L54 84" stroke="${shade(hc, 0.7)}" stroke-width="1.5"/>`);
    if (beard === 5) s.push(`<path d="M43 62 Q50 60 57 62 Q57 74 50 80 Q43 74 43 62 Z" fill="${hc}" ${st(1.6)}/>`);
    // ağız
    const my = 59, mouth = av.mouth || 0;
    if (mouth === 0) s.push(`<path d="M44 ${my} Q50 ${my + 5} 56 ${my}" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    if (mouth === 1) s.push(`<path d="M45 ${my + 1} L55 ${my + 1}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`);
    if (mouth === 2) s.push(`<path d="M43 ${my - 1} Q50 ${my + 7} 57 ${my - 1} Z" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`);
    if (mouth === 3) s.push(`<path d="M44 ${my + 3} Q50 ${my - 2} 56 ${my + 3}" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    if (beard === 4 || beard === 3 || beard === 2) s.push(`<path d="M50 56 Q44 53 38 59 Q44 60 50 58 Q56 60 62 59 Q56 53 50 56 Z" fill="${hc}" ${st(1.4)}/>`);
    if (species === 'orc') s.push(`<path d="M43 ${my + 2} L41.5 ${my - 6} L46 ${my + 1} Z M57 ${my + 2} L58.5 ${my - 6} L54 ${my + 1} Z" fill="#f4ecd8" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`);
    if (mark === 1) s.push(`<path d="M58 34 L64 58" stroke="${shade(skin, .58)}" stroke-width="2.4" stroke-linecap="round"/><path d="M58 41 L62.5 39.6 M60 47.5 L64.4 46 M61.6 53.5 L66 52" stroke="${shade(skin, .58)}" stroke-width="1.3" stroke-linecap="round"/>`);
    if (mark === 4) s.push(`<path d="M30 33 L70 47" stroke="${INK}" stroke-width="2.2"/><path d="M52 39 Q59 36 65.5 41 Q66 51 58.5 52 Q52 50 52 39 Z" fill="${INK}"/>`);
    if (mark === 6) s.push(`<g fill="rgba(255,255,255,.25)" stroke="${INK}" stroke-width="1.7"><circle cx="41" cy="${ey + .5}" r="6.6"/><circle cx="59" cy="${ey + .5}" r="6.6"/><path d="M47.6 ${ey} Q50 ${ey - 2} 52.4 ${ey} M34.4 ${ey} L29 ${ey - 2} M65.6 ${ey} L71 ${ey - 2}" fill="none"/></g>`);
    // öndeki saç
    const H = p => s.push(`<path d="${p}" fill="${hc}" ${st()}/>`), hi = shade(hc, 1.35);
    if (!hood) {
      if (hair === 1) H('M29 40 Q30 18 50 18 Q70 18 71 40 Q64 28 50 28 Q36 28 29 40 Z');
      if (hair === 2 || hair === 5) H('M28 44 Q26 17 50 17 Q74 17 72 44 Q68 30 56 27 Q50 34 38 30 Q31 34 28 44 Z');
      if (hair === 5) s.push(`<path d="M30 58 L30 82 M70 58 L70 82" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M30 58 L30 82 M70 58 L70 82" stroke="${hc}" stroke-width="5" stroke-linecap="round"/><path d="M28 63l4 3M28 70l4 3M28 77l4 3M68 63l4 3M68 70l4 3M68 77l4 3" stroke="${INK}" stroke-width="1.2"/>`);
      if (hair === 3) { s.push(`<circle cx="50" cy="13" r="8.5" fill="${hc}" ${st()}/>`); H('M29 40 Q30 20 50 20 Q70 20 71 40 Q62 26 50 26 Q38 26 29 40 Z'); }
      if (hair === 4) H('M43 25 Q44 6 50 3 Q56 6 57 25 Q50 22 43 25 Z');
      if (hair === 6) H('M27 42 Q22 30 30 24 Q30 14 42 15 Q50 8 58 15 Q70 14 70 24 Q78 30 73 42 Q70 32 62 30 Q56 34 50 30 Q44 34 38 30 Q30 32 27 42 Z');
      if (hair === 7) H('M27 46 Q22 16 50 16 Q78 16 73 46 Q70 32 60 26 Q54 38 40 34 Q30 36 27 46 Z');
      if (hair === 8) H('M28 40 Q28 17 50 17 Q72 17 72 38 Q62 25 48 25 Q34 28 28 40 Z');
      if (hair === 9) H('M28 42 Q24 18 46 16 Q72 14 73 36 Q60 30 48 22 Q40 34 28 42 Z');
      if (hair === 10) H('M27 40 L22 30 L30 28 L27 17 L38 20 L43 10 L50 18 L59 9 L62 20 L74 16 L70 28 L79 31 L73 42 Q68 30 58 30 L53 36 L48 28 L41 35 L38 29 Q31 32 27 40 Z');
      if (hair === 11) { s.push(`<circle cx="30" cy="19" r="8" fill="${hc}" ${st()}/><circle cx="70" cy="19" r="8" fill="${hc}" ${st()}/>`); H('M28 42 Q28 18 50 18 Q72 18 72 42 Q66 28 50 24 Q34 28 28 42 Z'); }
      if (hair === 12) H('M27 46 Q24 17 50 17 Q76 17 73 46 L68 38 Q50 34 32 38 Z');
      if (hair && hair !== 4) s.push(`<path d="M38 22 Q45 18.5 52 19.6" stroke="${hi}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/>`);
    }
    if (species === 'tiefling') s.push(`<path d="M37 27 Q26 13 33 2 Q35 15 44 23 Z" fill="#4a3434" ${st(1.8)}/><path d="M63 27 Q74 13 67 2 Q65 15 56 23 Z" fill="#4a3434" ${st(1.8)}/><path d="M33 11l4 1M34 17l4-1M67 11l-4 1M66 17l-4-1" stroke="${INK}" stroke-width="1"/>`);
    if (hood) s.push(`<path fill-rule="evenodd" d="M50 7 Q22 9 21 46 Q21 68 34 80 Q40 74 34 64 Q28 52 31 40 Q36 24 50 23 Q64 24 69 40 Q72 52 66 64 Q60 74 66 80 Q79 68 79 46 Q78 9 50 7 Z" fill="${cloakCol}" ${st()}/>`);
    hats(s, acc, cloakCol, 27);
    return { back: back.join(''), front: s.join(''), skin, sk2 };
  }
  function hats(s, acc, col, y) {
    if (acc === 2) s.push(`<path d="M29 ${y + 9} Q50 ${y - 1} 71 ${y + 9} L71 ${y + 14} Q50 ${y + 4} 29 ${y + 14} Z" fill="${col}" ${st(1.6)}/><circle cx="50" cy="${y + 7}" r="2.4" fill="#e2bf6e" ${st(1)}/>`);
    if (acc === 4) s.push(`<path d="M34 ${y + 1} Q34 ${y - 18} 50 ${y - 18} Q66 ${y - 18} 66 ${y + 1} Z" fill="${col}" ${st()}/><path d="M12 ${y + 5} Q50 ${y - 10} 88 ${y + 5} Q70 ${y + 12} 50 ${y + 8} Q30 ${y + 12} 12 ${y + 5} Z" fill="${shade(col, 1.12)}" ${st()}/><path d="M64 ${y - 6} Q80 ${y - 18} 84 ${y - 30} Q72 ${y - 22} 62 ${y - 10}" fill="#f1e6cc" ${st(1.4)}/>`);
    if (acc === 5) s.push(`<path d="M32 ${y + 4} Q42 ${y - 8} 47 ${y - 26} Q60 ${y - 33} 70 ${y - 22} Q60 ${y - 22} 58 ${y - 16} Q62 ${y - 6} 68 ${y + 4} Z" fill="${col}" ${st()}/><path d="M14 ${y + 7} Q50 ${y - 6} 86 ${y + 7} Q68 ${y + 14} 50 ${y + 11} Q32 ${y + 14} 14 ${y + 7} Z" fill="${shade(col, 1.12)}" ${st()}/><path d="M34 ${y + 1} Q50 ${y - 5} 66 ${y + 1}" stroke="#e2bf6e" stroke-width="3" fill="none"/>`);
    if (acc === 6) s.push(`<path d="M29 ${y + 10} Q50 ${y - 3} 71 ${y + 10}" stroke="#4c7d2a" stroke-width="4" fill="none"/>${[[31, y + 9, '#d97b8f'], [39, y + 4.5, '#f1e6cc'], [50, y + 2.6, '#e2bf6e'], [61, y + 4.5, '#d97b8f'], [69, y + 9, '#f1e6cc']].map(f => `<circle cx="${f[0]}" cy="${f[1]}" r="4" fill="${f[2]}" ${st(1.2)}/><circle cx="${f[0]}" cy="${f[1]}" r="1.3" fill="#8f6a1f"/>`).join('')}`);
  }
  const clothOf = av => A.CLOTH[(av.outfit == null ? (av.bg || 0) : av.outfit) % A.CLOTH.length];
  const cloakOf = av => A.CLOTH[(av.cloakColor == null ? 0 : av.cloakColor) % A.CLOTH.length];

  // ---------- Portre (token ve küçük resim) ----------
  A.svg = function (av, species, eq) {
    av = av || {}; species = species || 'human';
    const e = resolve(eq), L = e.look, col = clothOf(av), ck = cloakOf(av);
    const bg = A.BG[(av.bg || 0) % A.BG.length];
    const h = head(av, species, ck);
    const s = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">`, defs(col)];
    s.push(`<circle cx="50" cy="50" r="50" fill="${bg}"/><circle cx="50" cy="50" r="46" fill="none" stroke="${shade(bg, 1.35)}" stroke-width="1.5" stroke-dasharray="2 3"/>`);
    if (av.cloak) s.push(`<path d="M8 100 Q12 70 38 68 L62 68 Q88 70 92 100 Z" fill="${shade(ck, .8)}" ${st()}/>`);
    s.push(h.back);
    const bare = e.ak === 'none' && e.cls === 'barbarian';
    s.push(`<path d="M14 100 Q16 77 38 73 L62 73 Q84 77 86 100 Z" fill="${bare ? h.skin : L.mat === 'plate' ? 'url(#p-plate)' : fill(L.mat)}" ${st()}/>`);
    if (bare) s.push(`<path d="M30 76 L62 100" stroke="${INK}" stroke-width="9"/><path d="M30 76 L62 100" stroke="${LEATHER}" stroke-width="6"/>`);
    else if (L.mat === 'plate') s.push(`<path d="M50 84 L50 100 M36 80 Q50 92 64 80" fill="none" ${st(1.6)}/>`);
    else s.push(`<path d="M42 73 L50 85 L58 73" fill="${h.sk2}" ${st()}/>`);
    if (L.pad) { const f = L.pad === 'metal' ? 'url(#p-plate)' : L.pad === 'fur' ? fill('hide') : fill('leather'); s.push(`<path d="M10 96 Q9 76 27 75 Q35 78 34 92 Q22 88 10 96 Z" fill="${f}" ${st()}/><path d="M90 96 Q91 76 73 75 Q65 78 66 92 Q78 88 90 96 Z" fill="${f}" ${st()}/>`); }
    if (av.cloak) s.push(`<path d="M22 80 Q34 70 44 72 L46 78 Q34 78 26 90 Z M78 80 Q66 70 56 72 L54 78 Q66 78 74 90 Z" fill="${ck}" ${st(1.8)}/><circle cx="50" cy="79" r="3.2" fill="#e2bf6e" ${st(1.4)}/>`);
    s.push(h.front);
    if (av.helm && (L.mat === 'plate' || L.mat === 'chain' || L.mat === 'splint' || L.mat === 'scale') && species !== 'dragonborn') s.push(helm(L));
    s.push(`</svg>`);
    return s.join('');
  };
  function helm(L) {
    return L.mat === 'chain'
      ? `<path fill-rule="evenodd" d="M50 12 Q24 12 25 46 Q24 70 34 78 L66 78 Q76 70 75 46 Q76 12 50 12 Z M50 29 Q34 30 33 46 Q34 62 50 66 Q66 62 67 46 Q66 30 50 29 Z" fill="${fill('chain')}" ${st()}/>`
      : `<path d="M50 9 Q25 10 26 44 L27 58 L35 60 L35 40 Q42 36 50 37 Q58 36 65 40 L65 60 L73 58 L74 44 Q75 10 50 9 Z" fill="url(#p-plate)" ${st()}/><path d="M48 12 L48 52 L52 52 L52 12 Z" fill="${METAL}" ${st(1.4)}/><path d="M30 38 Q50 29 70 38" fill="none" ${st(1.6)}/>`;
  }

  // ---------- Tam boy çizim ----------
  const BUILD = { human: [1, 1], elf: [1.03, .93], dwarf: [.7, 1.22], halfling: [.62, .92], gnome: [.6, .88], dragonborn: [1.08, 1.12], goliath: [1.16, 1.22], orc: [1.08, 1.17], tiefling: [1, .97] };
  A.fullSvg = function (av, species, eq) {
    av = av || {}; species = species || 'human';
    const e = resolve(eq), L = e.look, col = clothOf(av), ck = cloakOf(av);
    const [bh, bw] = BUILD[species] || BUILD.human;
    const HR = A.HEIGHT[species] || A.HEIGHT.human, hv = A.heightOf(av, species);
    const hf = bh * (1 + (hv - HR[2]) / HR[2] * .75), wf = bw * [.86, 1, 1.18][av.body == null ? 1 : av.body];
    const G = 286, cx = 100;
    const ll = 84 * hf, tl = 64 * hf, sw = 27 * wf, ws = 19 * wf, hp = 21 * wf;
    const hipY = G - ll, shY = hipY - tl, aw = 12 * Math.sqrt(wf) * (.7 + .3 * hf), lw = 15 * Math.sqrt(wf) * (.7 + .3 * hf);
    const h = head(av, species, ck);
    const headS = hf < .8 ? .9 : 1;
    const hx = cx - 50 * headS, hy = shY + 6 - 76 * headS;
    const o = [];
    const top = hy - 14;
    o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300">`, defs(col));
    const limb = (pts, w, f) => { const d = 'M' + pts.map(p => p.map(n => n.toFixed(1)).join(' ')).join(' L'); return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; };
    const n = x => (+x).toFixed(1);
    o.push(`<ellipse cx="${cx}" cy="${G + 4}" rx="${n(46 * wf)}" ry="7" fill="#000" opacity=".28"/>`);
    const caster = ['wizard', 'sorcerer', 'warlock'].includes(e.cls), robe = e.ak === 'none' && (caster || e.cls === 'cleric' || e.cls === 'druid' || e.cls === 'bard' && false);
    const bare = e.ak === 'none' && e.cls === 'barbarian', monk = e.ak === 'none' && e.cls === 'monk';
    // kuyruk
    if (species === 'tiefling') o.push(limb([[cx + 8, hipY + 6], [cx + 36, hipY + 34], [cx + 54, hipY + 26], [cx + 62, hipY + 6]], 4, h.skin), `<path d="M${n(cx + 62)} ${n(hipY + 8)} l-8 -4 l10 -13 l6 15 z" fill="${h.skin}" ${st()}/>`);
    if (species === 'dragonborn') o.push(`<path d="M${n(cx + 6)} ${n(hipY)} Q${n(cx + 50)} ${n(hipY + 30)} ${n(cx + 74)} ${n(G - 14)} Q${n(cx + 40)} ${n(hipY + 58)} ${n(cx - 4)} ${n(hipY + 26)} Z" fill="${h.sk2}" ${st()}/>`);
    // pelerin (arka)
    if (av.cloak || (av.acc === 3)) { const cl = av.cloak === 1 || !av.cloak ? hipY + ll * .25 : G - 8; o.push(`<path d="M${n(cx - sw * .7)} ${n(shY - 2)} Q${n(cx - sw * 1.75)} ${n(shY + tl * .7)} ${n(cx - sw * 1.55)} ${n(cl)} Q${n(cx - sw * .6)} ${n(cl + 7)} ${n(cx)} ${n(cl)} Q${n(cx + sw * .6)} ${n(cl + 7)} ${n(cx + sw * 1.55)} ${n(cl)} Q${n(cx + sw * 1.75)} ${n(shY + tl * .7)} ${n(cx + sw * .7)} ${n(shY - 2)} Z" fill="${shade(ck, .78)}" ${st()}/>`); }
    // sırttaki silah
    const melee = e.ws.find(k => D.WEAPONS[k][3] === 'm'), ranged = e.ws.find(k => D.WEAPONS[k][3] === 'r' && k !== 'dart' && k !== 'sling');
    const handR = [cx - sw - 13 * wf, shY + tl * .92], handL = [cx + sw + 11 * wf, shY + tl * .9];
    if (ranged && (melee || e.shield)) o.push(`<g transform="translate(${n(cx + 6)} ${n(shY + tl * .45)}) rotate(38) scale(${n(.62 + .3 * hf)})">${weapon(ranged)}</g>`);
    o.push(`<g transform="translate(${n(hx)} ${n(hy)}) scale(${headS})">${h.back}</g>`);
    // bacaklar
    const legF = L.legs ? '#c3c9cf' : L.full ? shade(METAL, .8) : monk ? shade(col, .9) : shade(col, .55);
    const fx = 11 * wf;
    if (!robe) {
      o.push(limb([[cx - hp * .52, hipY + 4], [cx - fx - 1, hipY + ll * .5], [cx - fx - 2, G - 10]], lw, legF), limb([[cx + hp * .52, hipY + 4], [cx + fx + 1, hipY + ll * .5], [cx + fx + 2, G - 10]], lw, legF));
      if (L.legs) o.push(`<ellipse cx="${n(cx - fx - 1)}" cy="${n(hipY + ll * .5)}" rx="${n(lw * .62)}" ry="${n(lw * .6)}" fill="url(#p-plate)" ${st(1.6)}/><ellipse cx="${n(cx + fx + 1)}" cy="${n(hipY + ll * .5)}" rx="${n(lw * .62)}" ry="${n(lw * .6)}" fill="url(#p-plate)" ${st(1.6)}/>`);
    }
    const boot = (x, d) => { const c = L.legs ? '#aab1b8' : monk ? h.skin : shade(LEATHER, .72), t = G - Math.max(16, ll * .27); return (robe ? '' : `<path d="M${n(x - lw * .6)} ${n(t)} L${n(x + lw * .6)} ${n(t)} L${n(x + lw * .55)} ${n(G - 6)} L${n(x - lw * .55)} ${n(G - 6)} Z" fill="${c}" ${st()}/>`) + `<path d="M${n(x - d * lw * .5)} ${n(G - 9)} Q${n(x + d * lw * 1.15)} ${n(G - 11)} ${n(x + d * lw * 1.25)} ${n(G + 1)} L${n(x - d * lw * .62)} ${n(G + 1)} Z" fill="${c}" ${st()}/>`; };
    o.push(boot(cx - fx - 2, -1), boot(cx + fx + 2, 1));
    // kollar (gövdenin arkasında kalan üst kısım)
    const sleeve = bare ? h.skin : monk ? h.skin : L.full && L.mat === 'plate' ? '#bfc6cc' : L.full ? shade(METAL, .84) : L.mat === 'chain' ? shade(METAL, .84) : shade(col, robe ? .92 : .8);
    const armR = [[cx - sw + 3, shY + 9], [cx - sw - 9 * wf, shY + tl * .5], handR], armL = [[cx + sw - 3, shY + 9], [cx + sw + 9 * wf, shY + tl * .5], handL];
    o.push(limb(armR, aw, sleeve), limb(armL, aw, sleeve));
    // gövde
    const T = `M${n(cx - sw)} ${n(shY + 6)} Q${n(cx - sw * .7)} ${n(shY - 3)} ${n(cx - 9)} ${n(shY - 3)} L${n(cx + 9)} ${n(shY - 3)} Q${n(cx + sw * .7)} ${n(shY - 3)} ${n(cx + sw)} ${n(shY + 6)}`;
    if (robe) {
      const f = shade(col, 1);
      o.push(`<path d="${T} Q${n(cx + ws)} ${n(shY + tl * .55)} ${n(cx + ws)} ${n(hipY)} Q${n(cx + hp * 1.7)} ${n(hipY + ll * .55)} ${n(cx + hp * 1.75)} ${n(G - 7)} Q${n(cx)} ${n(G + 1)} ${n(cx - hp * 1.75)} ${n(G - 7)} Q${n(cx - hp * 1.7)} ${n(hipY + ll * .55)} ${n(cx - ws)} ${n(hipY)} Q${n(cx - ws)} ${n(shY + tl * .55)} ${n(cx - sw)} ${n(shY + 6)} Z" fill="${f}" ${st()}/>`);
      o.push(`<path d="M${n(cx - 6)} ${n(shY + 6)} L${n(cx - 9)} ${n(G - 5)} M${n(cx + 6)} ${n(shY + 6)} L${n(cx + 9)} ${n(G - 5)}" stroke="${shade(col, 1.55)}" stroke-width="2.4" fill="none"/>`);
      o.push(`<path d="M${n(cx - hp)} ${n(hipY + 22 * hf)} L${n(cx - hp * 1.35)} ${n(G - 14)} M${n(cx + hp)} ${n(hipY + 22 * hf)} L${n(cx + hp * 1.35)} ${n(G - 14)}" stroke="${shade(col, .7)}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    } else {
      const sk = L.skirt || L.mat === 'cloth' || L.mat === 'padded' || L.mat === 'leather' || L.mat === 'studded' || L.mat === 'ring' || L.mat === 'scale' || L.mat === 'chain' || L.mat === 'hide';
      const by = sk ? hipY + (L.skirt ? 26 : 16) * hf : hipY + 5, bwX = sk ? hp * 1.18 : hp;
      const under = L.short || L.mat === 'plate' || L.mat === 'splint';
      if (under) o.push(`<path d="M${n(cx - ws)} ${n(hipY - 12 * hf)} L${n(cx + ws)} ${n(hipY - 12 * hf)} L${n(cx + hp * 1.22)} ${n(hipY + 20 * hf)} Q${n(cx)} ${n(hipY + 25 * hf)} ${n(cx - hp * 1.22)} ${n(hipY + 20 * hf)} Z" fill="${L.legs ? shade(METAL, .82) : shade(col, .85)}" ${st()}/>`);
      const f = bare || monk ? h.skin : L.mat === 'plate' ? 'url(#p-plate)' : fill(L.mat);
      const endY = under ? hipY - 4 : by;
      o.push(`<path d="${T} Q${n(cx + ws * 1.05)} ${n(shY + tl * .6)} ${n(cx + ws)} ${n(hipY - 8 * hf)} L${n(cx + (under ? ws : bwX))} ${n(endY)} Q${n(cx)} ${n(endY + 6)} ${n(cx - (under ? ws : bwX))} ${n(endY)} L${n(cx - ws)} ${n(hipY - 8 * hf)} Q${n(cx - ws * 1.05)} ${n(shY + tl * .6)} ${n(cx - sw)} ${n(shY + 6)} Z" fill="${f}" ${st()}/>`);
      if (L.mat === 'plate') o.push(`<path d="M${n(cx)} ${n(shY + 6)} L${n(cx)} ${n(hipY - 6)} M${n(cx - sw * .72)} ${n(shY + tl * .42)} Q${n(cx)} ${n(shY + tl * .66)} ${n(cx + sw * .72)} ${n(shY + tl * .42)}" fill="none" ${st(1.5)}/><path d="M${n(cx - sw * .5)} ${n(shY + 8)} Q${n(cx - sw * .62)} ${n(shY + 22)} ${n(cx - sw * .4)} ${n(shY + 30)}" stroke="#fff" stroke-width="2.4" fill="none" opacity=".6" stroke-linecap="round"/>`);
      else if (bare) o.push(`<path d="M${n(cx - 13 * wf)} ${n(shY + tl * .36)} Q${n(cx - 5)} ${n(shY + tl * .43)} ${n(cx)} ${n(shY + tl * .36)} Q${n(cx + 5)} ${n(shY + tl * .43)} ${n(cx + 13 * wf)} ${n(shY + tl * .36)} M${n(cx)} ${n(shY + tl * .5)} L${n(cx)} ${n(hipY - 14 * hf)}" fill="none" stroke="${shade(h.skin, .65)}" stroke-width="2" stroke-linecap="round"/><path d="M${n(cx - hp * 1.1)} ${n(hipY - 6)} L${n(cx + hp * 1.1)} ${n(hipY - 6)} L${n(cx + hp * 1.35)} ${n(hipY + 24 * hf)} L${n(cx + 8)} ${n(hipY + 20 * hf)} L${n(cx)} ${n(hipY + 28 * hf)} L${n(cx - 8)} ${n(hipY + 20 * hf)} L${n(cx - hp * 1.35)} ${n(hipY + 24 * hf)} Z" fill="${fill('hide')}" ${st()}/>` + limb([[cx - sw * .7, shY + 4], [cx + ws * .8, hipY - 12 * hf]], 6, LEATHER));
      else if (monk) o.push(`<path d="M${n(cx - sw * .95)} ${n(shY + 3)} L${n(cx + ws)} ${n(hipY - 6)} L${n(cx + hp * 1.1)} ${n(hipY + 16 * hf)} L${n(cx - hp * 1.1)} ${n(hipY + 16 * hf)} L${n(cx - ws)} ${n(hipY - 8)} Z" fill="${col}" ${st()}/>`);
      else if (L.mat === 'cloth') o.push(`<path d="M${n(cx - 7)} ${n(shY - 3)} L${n(cx)} ${n(shY + 13)} L${n(cx + 7)} ${n(shY - 3)}" fill="${h.sk2}" ${st(1.8)}/><path d="M${n(cx)} ${n(shY + 13)} L${n(cx)} ${n(shY + 30 * hf)}" ${st(1.4)}/><path d="M${n(cx - 3)} ${n(shY + 17)} l6 4 M${n(cx + 3)} ${n(shY + 17)} l-6 4" stroke="${shade(col, 1.6)}" stroke-width="1.3"/>`);
      else o.push(`<path d="M${n(cx - 8)} ${n(shY - 3)} Q${n(cx)} ${n(shY + 8)} ${n(cx + 8)} ${n(shY - 3)}" fill="${shade(col, .8)}" ${st(1.8)}/>`);
    }
    // kemer
    const beltY = robe ? hipY : hipY - 7 * hf, belt = monk ? '#2b2118' : e.cls === 'cleric' || caster ? '#c69a3e' : shade(LEATHER, .6);
    o.push(`<path d="M${n(cx - ws - 1)} ${n(beltY - 4)} Q${n(cx)} ${n(beltY + 1)} ${n(cx + ws + 1)} ${n(beltY - 4)} L${n(cx + ws + 1)} ${n(beltY + 4)} Q${n(cx)} ${n(beltY + 9)} ${n(cx - ws - 1)} ${n(beltY + 4)} Z" fill="${belt}" ${st(1.6)}/>`, monk ? `<path d="M${n(cx + 4)} ${n(beltY + 5)} l3 20 l5 -1 l-3 -19" fill="${belt}" ${st(1.4)}/>` : `<rect x="${n(cx - 5)}" y="${n(beltY - 3)}" width="10" height="9" rx="1.5" fill="#e2bf6e" ${st(1.4)}/>`);
    if (!robe && !monk) o.push(`<path d="M${n(cx + ws * .45)} ${n(beltY + 5)} q8 -2 11 2 q2 10 -4 12 q-8 1 -9 -5 z" fill="${shade(LEATHER, .85)}" ${st(1.5)}/>`);
    // omuzluk
    if (L.pad || bare) { const f = bare || L.pad === 'fur' ? fill('hide') : L.pad === 'metal' ? 'url(#p-plate)' : fill('leather'); const pr = 12 * wf; o.push(`<path d="M${n(cx - sw + pr * .7)} ${n(shY - 4)} Q${n(cx - sw - pr)} ${n(shY - 6)} ${n(cx - sw - pr * .95)} ${n(shY + pr * 1.35)} Q${n(cx - sw - 1)} ${n(shY + pr * .75)} ${n(cx - sw + pr * .85)} ${n(shY + pr * 1.05)} Z" fill="${f}" ${st()}/>`); if (!bare) o.push(`<path d="M${n(cx + sw - pr * .7)} ${n(shY - 4)} Q${n(cx + sw + pr)} ${n(shY - 6)} ${n(cx + sw + pr * .95)} ${n(shY + pr * 1.35)} Q${n(cx + sw + 1)} ${n(shY + pr * .75)} ${n(cx + sw - pr * .85)} ${n(shY + pr * 1.05)} Z" fill="${f}" ${st()}/>`); }
    // pelerin (ön yaka)
    if (av.cloak || av.acc === 3) o.push(`<path d="M${n(cx - sw * 1.02)} ${n(shY + 9)} Q${n(cx - sw * .7)} ${n(shY - 7)} ${n(cx - 8)} ${n(shY - 6)} L${n(cx)} ${n(shY + 5)} L${n(cx + 8)} ${n(shY - 6)} Q${n(cx + sw * .7)} ${n(shY - 7)} ${n(cx + sw * 1.02)} ${n(shY + 9)} Q${n(cx)} ${n(shY + 19)} ${n(cx - sw * 1.02)} ${n(shY + 9)} Z" fill="${ck}" ${st()}/><circle cx="${cx}" cy="${n(shY + 9)}" r="4" fill="#e2bf6e" ${st(1.4)}/>`);
    // baş
    o.push(`<g transform="translate(${n(hx)} ${n(hy)}) scale(${headS})">${h.front}${av.helm && ['plate', 'chain', 'splint', 'scale'].includes(L.mat) && species !== 'dragonborn' ? helm(L) : ''}</g>`);
    // eller, silah, kalkan
    const glove = L.legs ? '#c3c9cf' : h.skin, ds = .62 + .3 * hf;
    const main = melee || (ranged && !e.shield ? ranged : null) || (e.ws[0] && D.WEAPONS[e.ws[0]] ? e.ws[0] : null);
    if (main) o.push(`<g transform="translate(${n(handR[0])} ${n(handR[1])}) rotate(${main === ranged ? 0 : -6}) scale(${n(ds)})">${weapon(main)}</g>`);
    o.push(`<circle cx="${n(handR[0])}" cy="${n(handR[1])}" r="${n(aw * .62)}" fill="${glove}" ${st()}/>`);
    const off = !e.shield && e.ws.filter(k => k !== main && D.WEAPONS[k][3] === 'm' && /l/.test(D.WEAPONS[k][6]))[0];
    if (e.shield) o.push(`<g transform="translate(${n(handL[0] - 2)} ${n(handL[1] - 8)}) scale(${n(ds)})"><path d="M0 -31 Q14 -25 25 -27 Q28 6 0 31 Q-28 6 -25 -27 Q-14 -25 0 -31 Z" fill="${col}" ${st(3)}/><path d="M0 -23 Q11 -19 18 -20 Q19 4 0 22 Q-19 4 -18 -20 Q-11 -19 0 -23 Z" fill="none" stroke="#e2bf6e" stroke-width="2.6"/><path d="M0 -13 L4 -3 L14 -3 L6 4 L9 14 L0 8 L-9 14 L-6 4 L-14 -3 L-4 -3 Z" fill="#e2bf6e" ${st(1.4)}/></g>`);
    else {
      if (off && !/2/.test(main ? D.WEAPONS[main][6] : '')) o.push(`<g transform="translate(${n(handL[0])} ${n(handL[1])}) rotate(8) scale(${n(ds)})">${weapon(off)}</g>`);
      o.push(`<circle cx="${n(handL[0])}" cy="${n(handL[1])}" r="${n(aw * .62)}" fill="${glove}" ${st()}/>`);
      if (caster && !off) o.push(`<circle cx="${n(handL[0] + 3)}" cy="${n(handL[1] - 15)}" r="7" fill="${e.cls === 'warlock' ? '#8a5a9e' : e.cls === 'sorcerer' ? '#ff9a4a' : '#8fd3ff'}" opacity=".9"/><circle cx="${n(handL[0] + 3)}" cy="${n(handL[1] - 15)}" r="12" fill="${e.cls === 'warlock' ? '#c9a8ff' : e.cls === 'sorcerer' ? '#ffd36b' : '#d9f3ff'}" opacity=".35"/><circle cx="${n(handL[0] + 1)}" cy="${n(handL[1] - 17)}" r="2.2" fill="#fff"/>`);
    }
    o.push('</svg>');
    return o.join('');
  };
  // Silahlar: el (0,0) noktasında, yukarı doğru çizilir.
  const WOOD = '#7a4f2c';
  function weapon(k) {
    const pole = (a, b, w) => `<path d="M0 ${a} L0 ${b}" stroke="${INK}" stroke-width="${(w || 5) + 3}" stroke-linecap="round"/><path d="M0 ${a} L0 ${b}" stroke="${WOOD}" stroke-width="${w || 5}" stroke-linecap="round"/>`;
    const blade = (len, w, curve) => `<path d="M0 12 L0 -4" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M0 12 L0 -4" stroke="${WOOD}" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="14" r="3.6" fill="#e2bf6e" ${st(1.6)}/>` + (curve ? `<path d="M${-w} -8 Q${-w - 3} ${-len * .6} ${w * 1.6} ${-len} Q${w * 2.4} ${-len * .55} ${w} -8 Z" fill="url(#p-plate)" ${st()}/>` : `<path d="M${-w} -8 L${-w} ${-len + w * 2} L0 ${-len - 3} L${w} ${-len + w * 2} L${w} -8 Z" fill="url(#p-plate)" ${st()}/><path d="M0 -12 L0 ${-len + w * 3}" stroke="${shade(METAL, .7)}" stroke-width="1.6"/>`) + `<path d="M${-w - 8} -7 L${w + 8} -7" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M${-w - 8} -7 L${w + 8} -7" stroke="#c69a3e" stroke-width="4.6" stroke-linecap="round"/>`;
    const axe = (y, r, two) => `<path d="M2 ${y - r * .35} Q${r * .7} ${y - r * .9} ${r} ${y - r} Q${r * 1.35} ${y} ${r} ${y + r} Q${r * .7} ${y + r * .7} 2 ${y + r * .35} Z" fill="url(#p-plate)" ${st()}/>` + (two ? `<path d="M-2 ${y - r * .35} Q${-r * .7} ${y - r * .9} ${-r} ${y - r} Q${-r * 1.35} ${y} ${-r} ${y + r} Q${-r * .7} ${y + r * .7} -2 ${y + r * .35} Z" fill="url(#p-plate)" ${st()}/>` : '');
    const tip = (y, l) => `<path d="M0 ${y - l} L6 ${y - l * .35} L3 ${y} L-3 ${y} L-6 ${y - l * .35} Z" fill="url(#p-plate)" ${st()}/>`;
    switch (k) {
      case 'dagger': return blade(26, 3.4); case 'shortsword': return blade(44, 4); case 'scimitar': return blade(52, 4, 1);
      case 'rapier': return blade(66, 1.9) + `<path d="M-9 -4 Q0 10 9 -4" fill="none" stroke="#c69a3e" stroke-width="3"/>`;
      case 'longsword': return blade(66, 4.6); case 'greatsword': return blade(92, 6);
      case 'handaxe': return pole(16, -34, 4.6) + axe(-28, 13); case 'battleaxe': return pole(22, -52, 5) + axe(-42, 18); case 'greataxe': return pole(48, -76, 5.6) + axe(-60, 23, 1);
      case 'halberd': return pole(60, -92, 5) + axe(-78, 16) + tip(-92, 22); case 'glaive': return pole(60, -78, 5) + `<path d="M-4 -78 Q-6 -106 10 -124 Q14 -98 5 -78 Z" fill="url(#p-plate)" ${st()}/>`;
      case 'spear': return pole(56, -72, 4.6) + tip(-72, 24); case 'javelin': return pole(38, -52, 3.6) + tip(-52, 17); case 'dart': return pole(8, -14, 2.6) + tip(-14, 10);
      case 'quarterstaff': return pole(60, -76, 6) + `<path d="M-3 -60 L3 -64 M-3 40 L3 36" stroke="#c69a3e" stroke-width="4"/>`;
      case 'club': return `<path d="M-3 12 L-7 -40 Q0 -50 7 -40 L3 12 Z" fill="${WOOD}" ${st()}/>`; case 'greatclub': return `<path d="M-4 40 L-11 -58 Q0 -72 11 -58 L4 40 Z" fill="${WOOD}" ${st()}/><path d="M-5 -44 l3 3 M4 -52 l3 3 M2 -34 l3 3" ${st(1.6)}/>`;
      case 'mace': case 'morningstar': return pole(16, -34, 4.6) + `<circle cx="0" cy="-42" r="12" fill="url(#p-plate)" ${st()}/>` + (k === 'morningstar' ? `<path d="M0 -60V-54M0 -30V-24M-18 -42H-12M12 -42H18M-12 -54l4 4M12 -54l-4 4M-12 -30l4 -4M12 -30l-4 -4" ${st(3)}/>` : `<path d="M-5 -52V-32M0 -54V-30M5 -52V-32" ${st(1.5)}/>`);
      case 'flail': return pole(18, -30, 5) + `<path d="M0 -32 Q16 -44 20 -24" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="3 2"/><circle cx="21" cy="-14" r="9" fill="url(#p-plate)" ${st()}/>`;
      case 'warhammer': case 'lighthammer': case 'maul': { const m = k === 'maul' ? 1.5 : k === 'lighthammer' ? .75 : 1.05; return pole(18 * m, -44 * m, 5) + `<rect x="${-17 * m}" y="${-56 * m}" width="${34 * m}" height="${17 * m}" rx="3" fill="url(#p-plate)" ${st()}/>`; }
      case 'warpick': return pole(18, -46, 5) + `<path d="M-14 -42 Q2 -54 24 -34 Q6 -38 -14 -36 Z" fill="url(#p-plate)" ${st()}/>`;
      case 'sickle': return pole(12, -10, 4.6) + `<path d="M0 -10 Q-18 -30 4 -42 Q26 -44 26 -22 Q18 -36 6 -32 Q-6 -26 4 -10 Z" fill="url(#p-plate)" ${st()}/>`;
      case 'whip': return pole(10, -8, 4.6) + `<path d="M0 -10 Q-24 -40 -8 -50 Q14 -54 6 -30 Q-8 -8 -26 20 Q-30 34 -18 40" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M0 -10 Q-24 -40 -8 -50 Q14 -54 6 -30 Q-8 -8 -26 20 Q-30 34 -18 40" fill="none" stroke="${LEATHER}" stroke-width="2.8" stroke-linecap="round"/>`;
      case 'longbow': case 'shortbow': { const m = k === 'longbow' ? 1.3 : 1; return `<path d="M10 ${-50 * m} L10 ${50 * m}" stroke="#efe3c7" stroke-width="1.6"/><path d="M10 ${-50 * m} Q-14 ${-26 * m} -2 0 Q-14 ${26 * m} 10 ${50 * m}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M10 ${-50 * m} Q-14 ${-26 * m} -2 0 Q-14 ${26 * m} 10 ${50 * m}" fill="none" stroke="${WOOD}" stroke-width="4.6" stroke-linecap="round"/>`; }
      case 'lightcrossbow': case 'heavycrossbow': case 'handcrossbow': { const m = k === 'heavycrossbow' ? 1.25 : k === 'handcrossbow' ? .7 : 1; return `<g transform="scale(${m})">` + pole(22, -30, 7) + `<path d="M-26 -14 Q0 -44 26 -14" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M-26 -14 Q0 -44 26 -14" fill="none" stroke="${METAL}" stroke-width="4.6" stroke-linecap="round"/><path d="M-26 -14 L0 -2 L26 -14" fill="none" stroke="#efe3c7" stroke-width="1.6"/></g>`; }
      case 'sling': return `<path d="M0 0 Q-10 24 -4 38 Q2 44 8 38 Q8 20 0 0" fill="none" stroke="${LEATHER}" stroke-width="3"/><circle cx="2" cy="39" r="5" fill="#8d8d88" ${st(1.6)}/>`;
    }
    return blade(50, 4);
  }

  // Aynı görünüş tekrar tekrar çizilmesin: son 200 sonucu sakla.
  const cache = new Map();
  function cached(kind, av, species, eq) {
    const e = eq || {}, k = kind + JSON.stringify([av, species, e.armor, !!e.shield, e.weapons, e.cls]);
    let u = cache.get(k);
    if (!u) { u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent((kind === 'f' ? A.fullSvg : A.svg)(av, species, e)); if (cache.size > 200) cache.clear(); cache.set(k, u); }
    return u;
  }
  A.url = (av, species, eq) => cached('p', av, species, eq);
  A.fullUrl = (av, species, eq) => cached('f', av, species, eq);
  // Rastgele ama uyumlu bir görünüş.
  A.random = function (species, cls) {
    const r = n => Math.floor(Math.random() * n), h = A.HEIGHT[species] || A.HEIGHT.human;
    return { kind: 'gen', skin: r(A.skinList(species).length), hair: r(A.HAIR.length), hairColor: r(A.HAIRC.length), eyes: r(3), eyeColor: r(A.EYEC.length), mouth: r(4),
      beard: species === 'dwarf' ? 2 + r(2) : r(3) ? 0 : r(A.BEARD.length), mark: r(3) ? 0 : r(A.MARK.length), acc: r(2) ? 0 : r(5), bg: r(A.BG.length), outfit: r(A.CLOTH.length), cloak: r(3), cloakColor: r(A.CLOTH.length), body: r(3), h: h[0] + r(h[1] - h[0]), helm: false };
  };

  window.Avatar = A;
})();
