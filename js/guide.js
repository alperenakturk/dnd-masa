/* Rehber: kural, eşya, büyü, ırk, sınıf ve durum araması + bilgi pencereleri. */
(function () {
  const App = window.App, D = window.D, R = window.R;
  const { $, esc } = App;
  const S = App.S;
  const Gd = App.Guide = {};
  const own = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
  const CT = { A: 'Aksiyon', B: 'Bonus aksiyon', T: 'Tepki' };
  // "kilic" yazan da "kılıç"ı bulsun.
  const norm = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/[âàá]/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
  Gd.norm = norm;
  const lvText = s => (s.lv ? s.lv + '. seviye' : 'Cantrip');
  const clsNames = a => (a || []).map(k => (D.CLASSES[k] || {}).n).filter(Boolean).join(', ');
  const itemSub = i => [i.rar ? D.RAR[i.rar][0] : '', i.cost || '', i.w && D.WEAPONS[i.w] ? D.WEAPONS[i.w][4] + ' ' + D.DT[D.WEAPONS[i.w][5]] : i.a && i.a !== 'shield' && D.ARMOR[i.a] ? 'AC ' + D.ARMOR[i.a][3] : i.a === 'shield' ? 'AC +2' : ''].filter(Boolean).join(' · ');

  let IDX = null;
  function index() {
    if (IDX) return IDX;
    const L = [], add = (kind, k, n, sub, img, text, x) => L.push(Object.assign({ kind, k, n, sub, img, nn: norm(n), t: norm(n + ' ' + text) }, x));
    const ruleImg = App.monIcon('u-guide', '#8a2f27');
    const body = r => (r.b || []).map(b => (Array.isArray(b) ? b.slice(1).join(' ') : b)).join(' ');
    (D.RULES || []).forEach(r => add('rule', r.k, r.t, r.s, ruleImg, r.s + ' ' + (r.tags || '') + ' ' + body(r), { cat: r.cat, tg: norm(r.tags), up: 4 }));
    (D.GMG || []).forEach(r => add('gm', r.k, r.t, r.s, App.monIcon('u-crown', '#5a3a6a'), r.s + ' ' + (r.tags || '') + ' ' + body(r), { cat: r.cat, tg: norm(r.tags), up: 8 }));
    (D.PLAYER_HELP || []).forEach(r => add('site', r.k, r.t, r.s, App.monIcon('u-gear', '#2f5a48'), r.s + ' ' + (r.tags || '') + ' ' + body(r), { cat: 'site', tg: norm(r.tags), up: 6 }));
    Object.values(D.ITEMS || {}).forEach(i => add('item', i.k, i.n, itemSub(i) || i.d, App.monIcon(i.ic, i.col), i.en + ' ' + i.d + ' ' + (i.rar ? D.RAR[i.rar][0] : '') + ' ' + ((D.ITEM_CATS.find(c => c[0] === i.cat) || [])[1] || ''), { cat: i.cat, rar: i.rar }));
    Object.values(D.SPELLS).forEach(s => add('spell', s.id, s.n, lvText(s) + ' · ' + (own(D.SCHOOLS, s.sch) || [''])[0] + (s.c ? ' · konsantrasyon' : ''), App.monIcon('u-spell', (own(D.SCHOOLS, s.sch) || [0, '#3b5b86'])[1]), s.en + ' ' + s.d + ' ' + clsNames(s.cls) + ' ' + (s.dt ? D.DT[s.dt] : '') + (s.heal ? ' iyileştirme şifa' : ''), { lv: s.lv, cls: s.cls }));
    Object.entries(D.SPECIES).forEach(([k, s]) => add('species', k, s.n, s.d, Avatar.url({ skin: 1, hair: 2, hairColor: 2, bg: 0, beard: k === 'dwarf' ? 3 : 0 }, k), s.en + ' ırk tür ' + s.d));
    Object.entries(D.CLASSES).forEach(([k, c]) => add('class', k, c.n, c.d, App.monIcon('c-' + k, '#5a3a2a'), c.en + ' sınıf ' + c.d));
    Object.entries(D.CONDITIONS).forEach(([k, c]) => add('cond', k, c[0], c[1], App.monIcon('u-skill', '#4a4440'), 'durum etki ' + c[1]));
    return (IDX = L);
  }
  Gd.index = index;
  const KINDS = [['all', 'Hepsi'], ['rule', 'Kurallar'], ['site', 'Site yardımı'], ['item', 'Eşyalar'], ['spell', 'Büyüler'], ['species', 'Irklar'], ['class', 'Sınıflar'], ['cond', 'Durumlar']];
  const KN = { gm: 'GM rehberi', site: 'Site yardımı', rule: 'Kural', item: 'Eşya', spell: 'Büyü', species: 'Irk', class: 'Sınıf', cond: 'Durum' };
  Gd.search = function (f) {
    const q = norm((f.q || '').trim()), words = q.split(/\s+/).filter(Boolean);
    let L = index().filter(x => (f.kind === 'all' || x.kind === f.kind)
      && (!f.cat || f.cat === 'all' || x.cat === f.cat) && (!f.rar || x.rar === f.rar)
      && (f.lv === undefined || f.lv === '' || x.lv === +f.lv) && (!f.cls || (x.cls || []).includes(f.cls)));
    if (words.length) {
      L = App.Search.rank(L, f.q);
    } else if (f.kind === 'all') L = L.filter(x => x.kind === 'rule' && x.cat === 'start');
    else if (f.kind === 'spell') L = L.slice().sort((a, b) => a.lv - b.lv || a.n.localeCompare(b.n, 'tr'));
    return L;
  };
  const rowHTML = (x, tag) => `<li><button class="mon gd" data-info="${x.kind}:${esc(x.k)}"><img src="${x.img || ''}" alt="" loading="lazy"><span class="mon-n"><b>${esc(x.n)}</b><small>${esc(x.sub)}</small></span>${tag ? `<span class="mon-s"><small>${KN[x.kind]}</small></span>` : ''}</button></li>`;

  // Bir kutunun içine arama kur. opt.kind sabitse tür çipleri gösterilmez.
  function build(host, opt) {
    const f = Object.assign({ q: '', kind: 'all', cat: '', rar: '', lv: '', cls: '', max: 40 }, opt);
    host.innerHTML = `<input type="search" class="gd-q" placeholder="${opt && opt.kind === 'item' ? 'Eşya ara: kılıç, iksir, ip…' : 'Ara: siper, ateş topu, iksir, elf…'}" aria-label="Rehberde ara" autocomplete="off">
      ${opt && opt.fixed ? '' : `<div class="chips gd-k">${KINDS.map(([k, n]) => `<button class="chip ${f.kind === k ? 'on' : ''}" data-gk="${k}" aria-pressed="${f.kind === k}">${n}</button>`).join('')}</div>`}
      <div class="gd-f"></div><ul class="monlist gdlist"></ul>`;
    const flt = $('.gd-f', host), list = $('.gdlist', host);
    const sel = (k, l, opts) => `<select data-gf="${k}" aria-label="${l}">${opts.map(([v, n]) => `<option value="${v}" ${String(f[k]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const filters = () => {
      flt.innerHTML = f.kind === 'item' ? sel('cat', 'Eşya türü', D.ITEM_CATS || []) + sel('rar', 'Nadirlik', [['', 'Her nadirlik'], ...Object.entries(D.RAR || {}).map(([k, r]) => [k, r[0]])])
        : f.kind === 'spell' ? sel('lv', 'Seviye', [['', 'Her seviye'], [0, 'Cantrip'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [n, n + '. seviye'])]) + sel('cls', 'Sınıf', [['', 'Her sınıf'], ...Object.entries(D.CLASSES).filter(([, c]) => c.cast).map(([k, c]) => [k, c.n])])
          : f.kind === 'rule' ? sel('cat', 'Konu', [['', 'Bütün konular'], ...(D.RULE_CATS || []).filter(c => c[0] !== 'gm' || App.isGM())]) : '';
    };
    const draw = () => {
      let L = Gd.search(f); if (!App.isGM()) L = L.filter(x => x.kind !== 'gm' && (x.kind !== 'rule' || x.cat !== 'gm'));
      list.innerHTML = L.length ? L.slice(0, f.max).map(x => rowHTML(x, f.kind === 'all' && f.q)).join('') + (L.length > f.max ? `<li><button class="btn" data-gmore>Daha fazla göster (${L.length - f.max})</button></li>` : '') : `<li class="empty">"${esc(f.q)}" için bir şey bulunamadı. Daha kısa yazmayı dene.</li>`;
    };
    host.addEventListener('input', e => { if (e.target.matches('.gd-q')) { f.q = e.target.value; f.max = 40; draw(); } });
    host.addEventListener('change', e => { const b = e.target.closest('[data-gf]'); if (b) { f[b.dataset.gf] = b.value; f.max = 40; draw(); } });
    host.addEventListener('click', e => {
      const k = e.target.closest('[data-gk]');
      if (k) { Object.assign(f, { kind: k.dataset.gk, cat: '', rar: '', lv: '', cls: '', max: 40 }); host.querySelectorAll('[data-gk]').forEach(b => { b.classList.toggle('on', b === k); b.setAttribute('aria-pressed', b === k); }); filters(); draw(); }
      if (e.target.closest('[data-gmore]')) { f.max += 80; draw(); }
    });
    filters(); draw();
  }
  Gd.build = build;
  Gd.mount = function (el) {
    if (!el || el.dataset.ready) return; el.dataset.ready = 1;
    el.innerHTML = '<div class="pane-pad"><h2>Rehber</h2><p class="muted small">Bir şeye dokun: ne işe yaradığını, nasıl göründüğünü ve ne zaman kullanacağını okursun.</p><div class="gdbox"></div></div>';
    build($('.gdbox', el), {});
  };
  // Çantaya eklemek için eşya arama penceresi
  Gd.pick = function () {
    const p = App.dialog('<div class="dlg pickdlg"><h3>Eşya ekle</h3><div class="gdbox"></div><form method="dialog" class="btnrow end"><button value="" class="btn">Kapat</button></form></div>');
    build($('#dialog .gdbox'), { kind: 'item', fixed: 1 }); if (!App.phone()) $('#dialog .gd-q').focus();
    return p;
  };

  // ---------- Bilgi pencereleri ----------
  const li = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const facts = a => `<dl class="facts">${a.filter(x => x[1] !== '' && x[1] != null).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const head = (img, t, sub, cls) => `<div class="stat-head ${cls || ''}">${img ? `<img src="${img}" alt="" width="64" height="64">` : ''}<div><h3>${esc(t)}</h3><p class="muted small">${sub}</p></div></div>`;
  const V = {};
  V.rule = k => {
    const r = (D.RULES || []).find(x => x.k === k); if (!r) return null;
    return { html: head('', r.t, esc((D.RULE_CATS.find(c => c[0] === r.cat) || ['', ''])[1])) + `<p class="lead">${esc(r.s)}</p>` + r.b.map(b => (Array.isArray(b) ? li(b.slice(1)) : `<p>${esc(b)}</p>`)).join('') };
  };
  const article = (r, sub) => r && { html: head('', r.t, esc(sub)) + `<p class="lead">${esc(r.s)}</p>` + r.b.map(b => (Array.isArray(b) ? li(b.slice(1)) : `<p>${esc(b)}</p>`)).join('') };
  V.gm = k => { if (!App.isGM()) return null; const r = (D.GMG || []).find(x => x.k === k); return r && article(r, 'GM rehberi' + ((D.GM_CATS || []).find(c => c[0] === r.cat) ? ' · ' + D.GM_CATS.find(c => c[0] === r.cat)[1] : '')); };
  V.site = k => article((D.PLAYER_HELP || []).find(x => x.k === k), 'Site yardımı');
  V.item = k => {
    const i = own(D.ITEMS, k); if (!i) return null;
    const w = i.w && D.WEAPONS[i.w], a = i.a && D.ARMOR[i.a], c = App.Sheet.current();
    const props = w ? [...w[6]].map(ch => ({ f: 'Zarif: Güç yerine Çeviklik kullanabilirsin', l: 'Hafif: öbür elinde ikinci hafif silah tutabilirsin', 2: 'İki elle tutulur', h: 'Ağır: küçük yapılılar zorlanır', r: 'Uzun menzilli: 3 m öteye vurur', t: 'Fırlatılabilir', a: 'Mühimmat ister', o: 'Doldurması uzun: aksiyon başına bir atış', v: 'İki elle tutarsan daha çok hasar' })[ch]).filter(Boolean) : [];
    // Üstünde nasıl durur: oyuncunun kendi karakterine (yoksa örnek bir kahramana) giydir.
    const who = c || { species: 'human', cls: 'fighter', avatar: { skin: 1, hair: 1, hairColor: 2, body: 1 }, armor: 'none', weapons: [] };
    const eq = App.eqOf(who); if (a && i.a !== 'shield') eq.armor = k; if (i.a === 'shield') { eq.shield = k; } if (w) { eq.weapons = [k]; if (w[6].includes('2') || w[3] === 'r') eq.shield = false; }
    const fits = w || a;
    return {
      html: head(App.monIcon(i.ic, i.col), i.n, [i.en, i.rar ? `<b style="color:${D.RAR[i.rar][1]}">${D.RAR[i.rar][0]}</b>` : (D.ITEM_CATS.find(x => x[0] === i.cat) || [])[1], i.att ? 'uyumlanma ister' : ''].filter(Boolean).join(' · '))
        + `<div class="${fits ? 'withfig' : ''}">${fits ? `<figure><img src="${Avatar.fullUrl(who.avatar, who.species, eq)}" alt=""><figcaption>${c ? 'Sende böyle durur' : 'Üstte böyle durur'}</figcaption></figure>` : ''}<div><h4>Ne işe yarar?</h4><p>${esc(i.d)}</p><h4>Neye benzer?</h4><p>${esc(i.look)}</p>${i.how ? `<h4>Ne zaman kullanılır?</h4><p>${esc(i.how)}</p>` : ''}</div></div>`
        + facts([['Hasar', w ? w[4] + (w[9] ? ' (iki elle ' + w[9] + ')' : '') + (i.plus ? ' +' + i.plus : '') + (i.xdmg ? ' + ' + i.xdmg[0] + ' ' + esc(D.DT[i.xdmg[1]]) : '') + ' ' + esc(D.DT[w[5]]) : ''], ['Menzil', w ? w[8] || '' : ''], ['Zırh Sınıfı', a && i.a !== 'shield' ? a[3] + (i.plus ? i.plus : 0) + (a[4] === null ? ' + Çeviklik' : a[4] ? ' + Çeviklik (en çok 2)' : '') : i.a === 'shield' ? '+' + (2 + (i.plus || 0)) : ''], ['Fiyat', esc(i.cost || '')], ['Ağırlık', i.wt ? String(i.wt).replace('.', ',') + ' kg' : '']])
        + (w && w[7] ? `<p class="small"><b>Ustalık, ${esc(D.MASTERY[w[7]][0])}:</b> ${esc(D.MASTERY[w[7]][1])}</p>` : '') + (props.length ? li(props) : ''),
      actions: App.Bag.actions(k)
    };
  };
  V.spell = k => {
    const s = own(D.SPELLS, k); if (!s) return null;
    const sch = own(D.SCHOOLS, s.sch) || ['', '#3b5b86', ''];
    return {
      html: head(App.monIcon('u-spell', sch[1]), s.n, `${esc(s.en)} · ${lvText(s)}${sch[0] ? ' · ' + esc(sch[0]) : ''}`)
        + `<p class="lead">${esc(s.d)}</p>${s.long ? `<h4>Ne zaman kullanılır?</h4><p>${esc(s.long)}</p>` : ''}`
        + facts([['Süresi', esc(CT[s.ct] || s.ct)], ['Menzil', esc(s.r)], ['Hasar', s.dmg ? esc(s.dmg) + (s.dt ? ' ' + esc(D.DT[s.dt]) : '') : ''], ['İyileştirme', s.heal ? esc(s.heal) : ''], ['Hedef kurtarması', s.save ? esc(D.ABN[s.save]) + (s.half ? ' (yarı hasar)' : '') : ''], ['Yüksek slotla', s.up ? 'seviye başına +' + esc(s.up) : ''], ['Sınıflar', esc(clsNames(s.cls))]])
        + (s.c ? '<p class="small"><b>Konsantrasyon:</b> Sürdürmek için dikkatini verirsin; aynı anda yalnızca bir tane olur, hasar alınca bozulabilir.</p>' : '') + (s.rit ? '<p class="small"><b>Ritüel:</b> 10 dakika fazladan harcayıp slotsuz yapabilirsin.</p>' : '')
    };
  };
  const figs = (av, sp, cls) => { const e = D.CLASSES[cls].equip; return Avatar.fullUrl(av, sp, { armor: e.armor, shield: e.shield, weapons: e.weapons, cls }); };
  V.species = k => {
    const s = own(D.SPECIES, k), L = s && own((D.LORE || {}).species, k); if (!s) return null;
    const hero = (D.HEROES || []).find(h => h.species === k), h = Avatar.HEIGHT[k];
    return {
      html: `<div class="withfig"><figure><img src="${figs(hero ? hero.avatar : { skin: 1, hair: 2, hairColor: 2 }, k, hero ? hero.cls : 'fighter')}" alt=""></figure><div>${head('', s.n, esc(s.en))}${L ? `<p class="lead">${esc(L.who)}</p><h4>Neye benzer?</h4><p>${esc(L.look)}</p><h4>Nasıl oynanır?</h4><p>${esc(L.play)}</p>` : `<p>${esc(s.d)}</p>`}</div></div>`
        + facts([['Boy', h ? h[0] + '–' + h[1] + ' cm' : ''], ['Hız', String(s.speed).replace('.', ',') + ' m'], ['Karanlıkta görme', s.dv ? s.dv + ' m' : 'Yok'], ['Kime göre', L ? esc(L.like) : ''], ['İyi giden sınıflar', L ? esc(clsNames(L.fits)) : '']])
        + `<h4>Özellikleri</h4><ul>${s.t.map(t => `<li><b>${esc(t[0])}:</b> ${esc(t[1])}</li>`).join('')}</ul>`
        + (s.lineages ? `<h4>Soylar</h4><ul>${Object.values(s.lineages).map(l => `<li><b>${esc(l[0])}:</b> ${esc(l[1])}</li>`).join('')}</ul>` : '')
    };
  };
  V.class = k => {
    const c = own(D.CLASSES, k), L = c && own((D.LORE || {}).cls, k); if (!c) return null;
    const hero = (D.HEROES || []).find(h => h.cls === k);
    return {
      html: `<div class="withfig"><figure><img src="${figs(hero ? hero.avatar : {}, hero ? hero.species : 'human', k)}" alt=""></figure><div>${head('', c.n, esc(c.en))}${L ? `<p class="lead">${esc(L.fantasy)}</p><h4>Nasıl oynanır?</h4><p>${esc(L.play)}</p><h4>Sıran gelince</h4><p>${esc(L.turn)}</p><h4>İlk turda</h4><p>${esc(L.first)}</p>` : `<p>${esc(c.d)}</p>`}</div></div>`
        + (L ? `<div class="procon"><div><h4>İyi yanları</h4>${li(L.good)}</div><div><h4>Zor yanları</h4>${li(L.hard)}</div></div>` : '')
        + facts([['Zorluk', L ? ['', 'Kolay', 'Orta', 'Zor'][L.ease] : ''], ['Can zarı', 'd' + c.hd], ['Kurtarmaları', c.saves.map(a => esc(D.ABN[a])).join(', ')], ['Kullanabildiği', esc(c.prof)], ['Kime göre', L ? esc(L.like) : '']])
        + `<h4>Seviye seviye</h4><ul>${c.feats.map(f => `<li><b>${f.lv}. seviye, ${esc(f.n)}:</b> ${esc(f.d)}</li>`).join('')}</ul>`
    };
  };
  V.cond = k => { const c = own(D.CONDITIONS, k); return c && { html: head(App.monIcon('u-skill', '#4a4440'), c[0], 'Durum') + `<p class="lead">${esc(c[1])}</p>` }; };
  App.info = async function (kind, k) {
    const v = V[kind] && V[kind](k); if (!v) return;
    const r = await App.dialog(`<form method="dialog" class="dlg statblock infodlg">${v.html}<div class="btnrow end sticky">${v.actions || ''}<button value="" class="btn">Kapat</button></div></form>`);
    if (r && r.startsWith('bag:')) App.Bag.act(r.slice(4), k);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-info]'); if (!b) return;
    e.preventDefault(); const [kind, ...k] = b.dataset.info.split(':'); App.info(kind, k.join(':'));
  });
})();
