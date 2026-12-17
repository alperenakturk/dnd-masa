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
  A.HAIR = ['Kel', 'Kısa', 'Uzun', 'Topuz', 'İbik', 'Örgülü', 'Kıvırcık'];
  A.EYES = ['Normal', 'Kısık', 'İri'];
  A.MOUTH = ['Gülümseme', 'Ciddi', 'Sırıtma', 'Asık'];
  A.BEARD = ['Yok', 'Kirli sakal', 'Kısa sakal', 'Uzun sakal'];
  A.BG = ['#2f4f43', '#6b2f2a', '#2e3f5c', '#5b4a2a', '#4a3357', '#3b3b3b'];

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

  A.svg = function (av, species) {
    av = av || {}; species = species || 'human';
    const skins = A.skinList(species);
    const skin = skins[(av.skin || 0) % skins.length];
    const hc = A.HAIRC[(av.hairColor || 0) % A.HAIRC.length];
    const bg = A.BG[(av.bg || 0) % A.BG.length];
    const sk2 = shade(skin, 0.82);
    const s = [];
    s.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">`);
    s.push(`<circle cx="50" cy="50" r="50" fill="${bg}"/>`);
    s.push(`<circle cx="50" cy="50" r="46" fill="none" stroke="${shade(bg, 1.35)}" stroke-width="1.5" stroke-dasharray="2 3"/>`);
    // omuzlar
    s.push(`<path d="M14 100 Q16 76 38 72 L62 72 Q84 76 86 100 Z" fill="${shade(bg, 0.6)}" stroke="${INK}" stroke-width="2"/>`);
    s.push(`<path d="M42 72 L50 84 L58 72" fill="none" stroke="${INK}" stroke-width="2"/>`);
    const hair = av.hair || 0;
    // uzun saç arka
    if (hair === 2 || hair === 5) s.push(`<path d="M27 40 Q24 78 34 82 L66 82 Q76 78 73 40 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/>`);
    if (species === 'dragonborn') {
      // ejder kafası
      s.push(`<path d="M50 70 Q36 70 32 58 Q28 44 34 32 Q42 22 52 22 Q64 22 68 34 Q72 46 70 54 Q78 58 78 64 Q74 70 62 68 Q56 70 50 70 Z" fill="${skin}" stroke="${INK}" stroke-width="2"/>`);
      s.push(`<path d="M36 30 Q30 18 22 16 Q30 24 32 34" fill="${sk2}" stroke="${INK}" stroke-width="2"/>`);
      s.push(`<path d="M60 24 Q68 12 80 12 Q70 18 66 30" fill="${sk2}" stroke="${INK}" stroke-width="2"/>`);
      s.push(`<path d="M40 52 Q44 50 48 52 M40 58 Q44 56 48 58" stroke="${sk2}" stroke-width="2" fill="none"/>`);
      s.push(`<circle cx="74" cy="61" r="1.2" fill="${INK}"/>`);
      s.push(`<path d="M58 66 Q66 66 74 64" stroke="${INK}" stroke-width="1.6" fill="none"/>`);
      s.push(`<ellipse cx="58" cy="42" rx="4" ry="3.2" fill="#f3d36b" stroke="${INK}" stroke-width="1.5"/><ellipse cx="58" cy="42" rx="1" ry="2.6" fill="${INK}"/>`);
      s.push(`</svg>`);
      return s.join('');
    }
    // boyun
    s.push(`<path d="M42 62 L42 74 Q50 78 58 74 L58 62 Z" fill="${sk2}" stroke="${INK}" stroke-width="2"/>`);
    // kulaklar
    const pointy = species === 'elf' || species === 'gnome';
    if (pointy) {
      s.push(`<path d="M29 46 Q18 34 16 28 Q24 36 31 40 Z" fill="${skin}" stroke="${INK}" stroke-width="2"/>`);
      s.push(`<path d="M71 46 Q82 34 84 28 Q76 36 69 40 Z" fill="${skin}" stroke="${INK}" stroke-width="2"/>`);
    } else {
      s.push(`<ellipse cx="28.5" cy="47" rx="4" ry="6" fill="${skin}" stroke="${INK}" stroke-width="2"/><ellipse cx="71.5" cy="47" rx="4" ry="6" fill="${skin}" stroke="${INK}" stroke-width="2"/>`);
    }
    // yüz
    const wide = species === 'dwarf' || species === 'goliath' || species === 'orc';
    const rx = wide ? 22 : 20, ry = species === 'halfling' || species === 'gnome' ? 21 : 24;
    s.push(`<ellipse cx="50" cy="45" rx="${rx}" ry="${ry}" fill="${skin}" stroke="${INK}" stroke-width="2"/>`);
    if (species === 'goliath') s.push(`<path d="M36 36 L42 40 M38 52 L44 50 M64 34 L60 40 M62 54 L58 50" stroke="${shade(skin, 0.6)}" stroke-width="2.2" stroke-linecap="round"/>`);
    // yanaklar
    s.push(`<circle cx="38" cy="53" r="3.5" fill="#e0806a" opacity=".25"/><circle cx="62" cy="53" r="3.5" fill="#e0806a" opacity=".25"/>`);
    // gözler
    const ey = 45, eye = av.eyes || 0;
    const eyeCol = species === 'tiefling' ? '#f0c24a' : INK;
    if (eye === 1) {
      s.push(`<path d="M37 ${ey} Q42 ${ey - 3} 46 ${ey}" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M54 ${ey} Q58 ${ey - 3} 63 ${ey}" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
    } else {
      const r = eye === 2 ? 3.6 : 2.6;
      if (species === 'tiefling') s.push(`<ellipse cx="41.5" cy="${ey}" rx="${r + 0.6}" ry="${r}" fill="${eyeCol}" stroke="${INK}" stroke-width="1.4"/><ellipse cx="58.5" cy="${ey}" rx="${r + 0.6}" ry="${r}" fill="${eyeCol}" stroke="${INK}" stroke-width="1.4"/>`);
      else s.push(`<circle cx="41.5" cy="${ey}" r="${r}" fill="${INK}"/><circle cx="58.5" cy="${ey}" r="${r}" fill="${INK}"/><circle cx="42.5" cy="${ey - 1}" r="${r / 3}" fill="#fff"/><circle cx="59.5" cy="${ey - 1}" r="${r / 3}" fill="#fff"/>`);
    }
    // kaşlar
    const hcB = hair === 0 ? shade(skin, 0.55) : hc;
    s.push(`<path d="M36 ${ey - 7} Q41 ${ey - 10} 46 ${ey - 7.5}" stroke="${hcB}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M54 ${ey - 7.5} Q59 ${ey - 10} 64 ${ey - 7}" stroke="${hcB}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`);
    // burun
    s.push(`<path d="M50 ${ey + 2} Q48 ${ey + 8} 51 ${ey + 9}" stroke="${shade(skin, 0.6)}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`);
    // sakal
    const beard = av.beard || 0;
    if (beard === 1) s.push(`<path d="M32 50 Q34 68 50 70 Q66 68 68 50 Q60 62 50 62 Q40 62 32 50 Z" fill="${hc}" opacity=".35"/>`);
    if (beard === 2) s.push(`<path d="M31 48 Q32 72 50 74 Q68 72 69 48 Q62 60 50 60 Q38 60 31 48 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/>`);
    if (beard === 3) s.push(`<path d="M30 46 Q28 70 40 84 Q50 92 60 84 Q72 70 70 46 Q62 60 50 60 Q38 60 30 46 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/><path d="M44 72 L46 84 M56 72 L54 84" stroke="${shade(hc, 0.7)}" stroke-width="1.5"/>`);
    // ağız
    const my = 58, mouth = av.mouth || 0;
    if (mouth === 0) s.push(`<path d="M44 ${my} Q50 ${my + 5} 56 ${my}" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    if (mouth === 1) s.push(`<path d="M45 ${my + 1} L55 ${my + 1}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`);
    if (mouth === 2) s.push(`<path d="M43 ${my - 1} Q50 ${my + 7} 57 ${my - 1} Z" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`);
    if (mouth === 3) s.push(`<path d="M44 ${my + 3} Q50 ${my - 2} 56 ${my + 3}" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    if (species === 'orc') s.push(`<path d="M43 ${my + 2} L42 ${my - 5} L45.5 ${my + 1} Z M57 ${my + 2} L58 ${my - 5} L54.5 ${my + 1} Z" fill="#f4ecd8" stroke="${INK}" stroke-width="1.3"/>`);
    // saç ön
    if (hair === 1) s.push(`<path d="M29 40 Q30 18 50 18 Q70 18 71 40 Q64 28 50 28 Q36 28 29 40 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/>`);
    if (hair === 2 || hair === 5) s.push(`<path d="M28 44 Q26 17 50 17 Q74 17 72 44 Q68 30 56 27 Q50 34 38 30 Q31 34 28 44 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/>`);
    if (hair === 5) s.push(`<path d="M30 58 L30 80 M70 58 L70 80" stroke="${shade(hc, 0.7)}" stroke-width="5" stroke-dasharray="4 2" stroke-linecap="round"/>`);
    if (hair === 3) s.push(`<circle cx="50" cy="14" r="8" fill="${hc}" stroke="${INK}" stroke-width="2"/><path d="M29 40 Q30 20 50 20 Q70 20 71 40 Q62 26 50 26 Q38 26 29 40 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/>`);
    if (hair === 4) s.push(`<path d="M44 24 Q46 8 50 6 Q54 8 56 24 Q50 22 44 24 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/>`);
    if (hair === 6) s.push(`<path d="M27 42 Q22 30 30 24 Q30 14 42 15 Q50 8 58 15 Q70 14 70 24 Q78 30 73 42 Q70 32 62 30 Q56 34 50 30 Q44 34 38 30 Q30 32 27 42 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/>`);
    // boynuz
    if (species === 'tiefling') s.push(`<path d="M36 26 Q28 12 36 6 Q34 16 42 23 Z" fill="#3a2a2a" stroke="${INK}" stroke-width="1.8"/><path d="M64 26 Q72 12 64 6 Q66 16 58 23 Z" fill="#3a2a2a" stroke="${INK}" stroke-width="1.8"/>`);
    s.push(`</svg>`);
    return s.join('');
  };
  A.url = function (av, species) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(A.svg(av, species)); };

  window.Avatar = A;
})();
