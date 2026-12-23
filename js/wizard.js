/* Karakter oluşturma: "Hızlı kur" (hazır kahraman) ve "Adım adım". */
(function () {
  const App = window.App, D = window.D, R = window.R;
  const { $, esc, deep } = App;
  const S = App.S, setHTML = App.setHTML;
  const sg = R.sign;
  const own = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
  const any = a => a[R.rnd(a.length) - 1];
  const Wz = App.Wizard = {};
  let mode = '', W = null, W0 = '', step = 0, isNew = false, eqEdited = false, hero = null, filter = 'all', lookTab = 'body', full = true, drawn = '', touched = false, draft = null, lib = [], fromLib = false, sugg = { sp: '', l: [] };
  const quiz = { where: '', power: '', role: '', ease: '' };
  const el = () => $('#wizard');

  // ---------- Aç / kapat ----------
  const MAXL = D.MAX_LEVEL || 5;
  const fixedLvl = () => (App.isGM() ? 0 : +App.opt('lvl') || 0);
  const startLvl = () => +App.opt('lvl') || 1;
  function show(m) {
    mode = m; const e = el();
    if (e.hidden) { e.hidden = false; document.body.classList.add('wiz-open'); App.setStatus('wiz'); }
    draw();
  }
  function close() { el().hidden = true; el().innerHTML = ''; document.body.classList.remove('wiz-open'); W = null; hero = null; mode = ''; drawn = ''; App.setStatus(''); }
  Wz.close = close;
  Wz.isOpen = () => !!mode;
  function own0(c) { if (App.isGM()) { c.owner = null; c.npc = true; } else { c.owner = S.me.pid; c.ownerName = S.me.name; c.npc = false; } }
  Wz.start = function () {
    isNew = true; W = null; hero = null; filter = 'all'; touched = false; fromLib = false; draft = null; lib = []; show('pick');
    // Yarım kalan karakter ve bu cihazda daha önce oynananlar
    Promise.all([App.Session.draft(), App.Session.library()]).then(([d, l]) => { draft = d; lib = App.isGM() ? [] : l; if (mode === 'pick') draw(); });
  };
  Wz.open = function (c, at) {
    if (!c) return Wz.start();
    isNew = false; W = deep(c); App.fixChar(W); W._method = 'man'; eqEdited = true;
    if (JSON.stringify(W.base) === JSON.stringify(Object.assign({}, W.base, D.CLASSES[W.cls].rec))) W._method = 'rec';
    step = 0; if (at) { const i = stepsFor().findIndex(s => s[0] === at); if (i >= 0) step = i; }
    show('steps'); W0 = JSON.stringify(W);
  };

  // ---------- Varsayılanlar ----------
  function bgPlus(c) { const ab = D.BGS[c.bg].ab.slice().sort((x, y) => (c.base[y] || 0) - (c.base[x] || 0)); c.bgPlus = { [ab[0]]: 2, [ab[1]]: 1 }; }
  function gear(c) {
    const e = D.CLASSES[c.cls].equip, bg = D.BGS[c.bg];
    c.armor = e.armor; c.shield = e.shield; c.weapons = [...new Set(e.weapons.concat(bg.weapons || []))];
    c.gold = e.gold + bg.gold; c.items = ''; c.inv = [];
    const st = D.STARTER || { cls: {}, bg: {} };
    (st.cls[c.cls] || []).concat(st.bg[c.bg] || []).forEach(([k, q]) => { if (own(D.ITEMS, k)) { const x = c.inv.find(i => i.k === k); if (x) x.q = Math.max(x.q, q); else c.inv.push({ k, q }); } });
  }
  function classDefaults(c) {
    c.base = Object.assign({}, D.CLASSES[c.cls].rec); c._method = 'rec'; c.asi = {};
    c.skills = []; c.expertise = []; c.choices = {}; c.cantrips = []; c.spells = []; bgPlus(c); gear(c);
  }
  function rndName(sp) {
    const n = (own((D.LORE || {}).species, sp) || { names: { e: ['Aren'], k: ['Lyra'], s: [''] } }).names;
    return (any(R.rnd(2) === 1 ? n.e : n.k) + ' ' + any(n.s)).trim().slice(0, 30);
  }
  function heroChar(h, lvl) {
    const c = R.blankChar(); own0(c);
    Object.assign(c, { cls: h.cls, species: h.species, lineage: h.lineage || '', bg: h.bg, level: lvl, name: h.n });
    if (h.giant) c.giant = h.giant; if (h.ancestry) c.ancestry = h.ancestry;
    c.avatar = Object.assign(Avatar.random(h.species, h.cls), { mark: 0, acc: 0, eyeColor: 0, helm: false }, h.avatar, { kind: 'gen' });
    classDefaults(c); R.autoFill(c);
    c.notes = h.story; c.pers = Object.assign(ideas(), h.trait ? { trait: h.trait } : {});
    return c;
  }
  function randomChar() {
    const c = R.blankChar(); own0(c);
    c.cls = any(Object.keys(D.CLASSES)); const rec = D.REC[c.cls]; c.species = any(rec.species); c.bg = rec.bg; c.level = startLvl();
    const sp = D.SPECIES[c.species]; c.lineage = sp.lineages ? any(Object.keys(sp.lineages)) : '';
    c.ancestry = any(Object.keys(D.DRAGON)); c.giant = any(Object.keys(D.GIANT));
    c.avatar = Avatar.random(c.species, c.cls); c.name = rndName(c.species);
    classDefaults(c); R.autoFill(c); c.pers = ideas(); return c;
  }
  const PERS = [['trait', 'Huyu', 'ör. En kötü durumda bile şaka yapar.'], ['goal', 'Amacı', 'ör. Kayıp kardeşini bulmak.'], ['fear', 'Korkusu', 'ör. Derin su.'], ['quirk', 'Tuhaflığı', 'ör. Kılıcıyla konuşur.']];
  Wz.PERS = PERS;
  function ideas() { const I = D.IDEAS || {}; return Object.fromEntries(PERS.map(([k]) => [k, I[k] ? any(I[k]) : ''])); }

  // ---------- Ortak parçalar ----------
  const STYLE = [['all', 'Hepsi'], ['easy', 'Kolay'], ['melee', 'Yakın dövüş'], ['ranged', 'Uzaktan'], ['magic', 'Büyü'], ['heal', 'İyileştirme'], ['sneak', 'Gizlilik']];
  const EASE = ['', 'Kolay', 'Orta', 'Zor'];
  const figure = c => Avatar.fullUrl(c.avatar, c.species, App.eqOf(c));
  const heroFig = h => { const e = D.CLASSES[h.cls].equip; return Avatar.url(h.avatar, h.species, { armor: e.armor, shield: e.shield, weapons: e.weapons, cls: h.cls }); };
  const lvlSeg = () => (fixedLvl() ? '' : `<div class="field"><span>Seviye</span><div class="seg big">${Array.from({ length: MAXL }, (_, i) => i + 1).map(l => `<button data-wz="level" data-v="${l}" class="${W.level === l ? 'on' : ''}" aria-pressed="${W.level === l}">${l}</button>`).join('')}</div><small class="muted">Emin değilsen 1. seviyede kal: en az özellik, en kolay başlangıç.</small></div>`);
  function shell(top, foot, key) {
    const e = el();
    if (!$('.wiz', e)) e.innerHTML = '<div class="wiz"><header class="wiz-top"></header><div class="wiz-body"></div><footer class="wiz-foot"></footer></div>';
    setHTML($('.wiz-top', e), top); setHTML($('.wiz-foot', e), foot); $('.wiz-foot', e).hidden = !foot;
    const moved = drawn !== key; drawn = key; return { body: $('.wiz-body', e), moved };
  }
  function draw() {
    if (!mode) return;
    if (mode === 'pick') drawPick(); else if (mode === 'quiz') drawQuiz(); else if (mode === 'hero') drawHero(); else drawSteps();
    // Sayfa kapanırsa yarım kalan karakter kaybolmasın.
    if (isNew && W && (mode === 'steps' || (mode === 'hero' && touched))) App.Session.saveDraft({ W: deep(W), mode, step, hero: hero ? hero.k : '', lib: fromLib, eq: eqEdited });
  }

  // ---------- 1) Hazır kahramanlar ----------
  function drawPick() {
    const H = (D.HEROES || []).filter(h => { const r = D.REC[h.cls]; return filter === 'all' || (filter === 'easy' ? r.ease === 1 : r.style.includes(filter)); }).sort((a, b) => D.REC[a.cls].ease - D.REC[b.cls].ease);
    const { body, moved } = shell('<button class="btn ghost" data-wz="close">Kapat</button><b class="wiz-t">Karakterini seç</b><button class="btn ghost" data-wz="scratch">Kendim kur</button>', '', 'pick');
    const hv = partyView();
    setHTML(body, `${draft ? `<section class="draftbox"><img src="${App.avatarURL(draft.W)}" alt=""><span><b>Yarım kalan karakterin var</b><small>${esc(draft.W.name || 'Adsız')} · ${esc(kind(draft.W))} · ${App.Session.ago(draft.ts)}</small></span><button class="btn primary" data-wz="draft">Devam et</button><button class="btn ghost" data-wz="nodraft">Sil</button></section>` : ''}
      ${lib.length ? `<details class="more libbox"><summary>Daha önce oynadığın karakterler (${lib.length})</summary><p class="muted small">Birini seçersen kopyası bu masaya gelir; canı ve hakları dolu başlar.</p><div class="ccs">${lib.map((x, i) => `<button class="cc" data-wz="lib" data-v="${i}"><img src="${x.img || App.avatarURL(x.c)}" alt=""><span><b>${esc(x.c.name || 'İsimsiz')}</b><small>${esc(kind(x.c))} ${+x.c.level || 1}${x.title ? ' · ' + esc(x.title) : ''}</small></span></button>`).join('')}</div></details>` : ''}
      <h2>Kim olmak istersin?</h2>
      <p class="muted">Bir kahramana dokun. Adını ve görünüşünü sonra değiştirirsin, hesapların hepsi hazır.</p>
      ${hv.text ? `<p class="partyhint">${hv.text}</p>` : ''}
      <button class="way quizbtn" data-wz="quiz"><b>Kararsızım, bana uygun olanı bul</b><small>Dört kısa soru, yarım dakika.</small></button>
      <div class="chips scroll">${STYLE.map(([k, n]) => `<button class="chip ${filter === k ? 'on' : ''}" data-wz="filter" data-v="${k}" aria-pressed="${filter === k}">${n}</button>`).join('')}</div>
      <div class="heroes">${H.map(h => { const c = D.CLASSES[h.cls], r = D.REC[h.cls]; return `<button class="hero" data-wz="hero" data-v="${h.k}"><img src="${heroFig(h)}" alt=""><span><b>${esc(h.n)}</b><em>${esc(D.SPECIES[h.species].n)} ${esc(c.n)}</em><small>${esc(h.blurb)}</small><i class="ease e${r.ease}">${EASE[r.ease]}</i></span></button>`; }).join('')}</div>
      <div class="otherways"><button class="way" data-wz="scratch"><b>Kendim kurayım</b><small>Sınıf, ırk, geçmiş, büyü: her şeyi adım adım seç. Her adımda önerilenler işaretli. 5–10 dakika.</small></button>
        <button class="way" data-wz="random"><b>Şansıma ne çıkarsa</b><small>Site sana rastgele bir karakter yapsın, beğenmezsen yeniden dene.</small></button></div>`);
    if (moved) body.scrollTop = 0;
  }
  const kind = c => `${(D.SPECIES[c.species] || { n: '' }).n} ${(D.CLASSES[c.cls] || { n: '' }).n}`.trim();
  // Grupta kimler var, ne eksik?
  function partyView() {
    const l = Object.values(S.chars).filter(c => !c.npc && c.owner !== S.me.pid && D.CLASSES[c.cls]), set = new Set(l.map(c => c.cls)); if (!l.length) return { set, text: '' };
    const has = a => a.some(k => set.has(k));
    const miss = [['iyileştirebilen biri', ['cleric', 'druid', 'bard', 'paladin']], ['önde duracak sağlam biri', ['fighter', 'barbarian', 'paladin']], ['kilit açıp gizlice dolaşacak biri', ['rogue', 'ranger', 'monk']], ['uzaktan büyü yapan biri', ['wizard', 'sorcerer', 'warlock', 'druid', 'bard']]].filter(([, a]) => !has(a));
    const names = [...set].map(k => D.CLASSES[k].n);
    return { set, text: `<b>Grupta şimdilik:</b> ${esc(names.join(', '))}.${miss.length ? ` Henüz ${esc(miss[0][0])} yok (${miss[0][1].slice(0, 3).map(k => esc(D.CLASSES[k].n)).join(', ')}). Yine de içinden geleni seç.` : ' Dengeli bir grup, ne seçsen olur.'}` };
  }
  // ---------- Bana uygun olanı bul ----------
  const QZ = [['where', 'Savaşta nerede durursun?', [['near', 'Düşmanın dibinde'], ['far', 'Uzakta, güvende'], ['', 'Fark etmez']]],
    ['power', 'Gücün nereden gelsin?', [['weapon', 'Silahımdan'], ['magic', 'Büyüden'], ['both', 'İkisinden de biraz']]],
    ['role', 'En çok ne yapmak istersin?', [['hit', 'Çok hasar vurmak'], ['help', 'Arkadaşlarımı korumak'], ['sneak', 'Gizlice iş çevirmek'], ['talk', 'Konuşup ikna etmek']]],
    ['ease', 'Kurallarla aran nasıl?', [['easy', 'İlk oyunum, kolay olsun'], ['', 'Biraz uğraşırım']]]];
  const FIT = { barbarian: ['near', 'weapon', 'hit help'], bard: ['far', 'magic', 'help talk'], cleric: ['near far', 'both magic', 'help'], druid: ['far', 'magic', 'help hit'], fighter: ['near far', 'weapon', 'hit help'], monk: ['near', 'weapon', 'hit sneak'], paladin: ['near', 'both', 'help hit talk'], ranger: ['far', 'both weapon', 'hit sneak'], rogue: ['near far', 'weapon', 'sneak hit talk'], sorcerer: ['far', 'magic', 'hit talk'], warlock: ['far', 'magic both', 'hit talk'], wizard: ['far', 'magic', 'hit sneak'] };
  function drawQuiz() {
    const { body, moved } = shell('<button class="btn ghost" data-wz="back">Geri</button><b class="wiz-t">Bana uygun olanı bul</b><button class="btn ghost" data-wz="close">Kapat</button>', '', 'quiz');
    const n = Object.values(quiz).filter(Boolean).length;
    const score = k => { const f = FIT[k]; return (quiz.where && f[0].includes(quiz.where) ? 2 : 0) + (quiz.power && f[1].includes(quiz.power) ? (f[1].startsWith(quiz.power) ? 3 : 2) : 0) + (quiz.role && f[2].includes(quiz.role) ? (f[2].startsWith(quiz.role) ? 3 : 2) : 0) + (quiz.ease === 'easy' ? (3 - D.REC[k].ease) * 1.5 : 0) - D.REC[k].ease * .1; };
    const top = (D.HEROES || []).slice().sort((a, b) => score(b.cls) - score(a.cls)).slice(0, 3);
    setHTML(body, `<div class="quiz">${QZ.map(([k, q, a]) => `<section><h3>${q}</h3><div class="chips">${a.map(([v, t]) => `<button class="chip ${quiz[k] === v && (v || quiz['_' + k]) ? 'on' : ''}" data-wz="qz" data-g="${k}" data-v="${v}">${t}</button>`).join('')}</div></section>`).join('')}
      <h2>${n ? 'Sana en uygunları' : 'Cevapladıkça öneriler değişir'}</h2><div class="heroes">${top.map(h => { const r = D.REC[h.cls], L = own((D.LORE || {}).cls, h.cls) || {}; return `<button class="hero" data-wz="hero" data-v="${h.k}"><img src="${heroFig(h)}" alt=""><span><b>${esc(D.CLASSES[h.cls].n)}</b><em>${esc(h.n)}, ${esc(D.SPECIES[h.species].n)}</em><small>${esc(L.play || h.blurb)}</small><i class="ease e${r.ease}">${EASE[r.ease]}</i></span></button>`; }).join('')}</div></div>`);
    if (moved) body.scrollTop = 0;
  }
  function drawHero() {
    const o = R.compute(W), L = own((D.LORE || {}).cls, W.cls) || {}, a = o.attacks[0];
    const { body, moved } = shell('<button class="btn ghost" data-wz="back">Geri</button><b class="wiz-t">Kahramanın</b><button class="btn ghost" data-wz="close">Kapat</button>',
      '<button class="btn" data-wz="tune">Ayrıntıları seçeyim</button><button class="btn primary" data-wz="save">Bununla oyna</button>', 'hero');
    setHTML(body, `<div class="heropage"><div class="hp-fig"><img src="${figure(W)}" alt="">${hero || fromLib ? '' : '<button class="btn" data-wz="random">Yeniden dene</button>'}</div><div>
      <h2>${esc(o.sp.n)} ${esc(o.cl.n)} <small class="ease e${D.REC[W.cls].ease}">${EASE[D.REC[W.cls].ease]}</small></h2>
      <label class="field">Adı<span class="inrow"><input data-wz-in="name" value="${esc(W.name)}" maxlength="30" autocomplete="off"><button class="btn" data-wz="rname">Rastgele</button></span></label>
      ${hero ? `<p class="lead">${esc(hero.blurb)}</p>` : ''}<p>${esc(L.play || o.cl.d)}</p>
      <div class="ministats"><span><b>${o.maxHp}</b>Can</span><span><b>${o.ac}</b>Zırh</span><span><b>${String(o.speed).replace('.', ',')} m</b>Hız</span><span><b>${sg(a.atk)}</b>${esc(a.n)}</span></div>
      ${L.first ? `<p class="small"><b>İlk turda:</b> ${esc(L.first)}</p>` : ''}
      ${lvlSeg()}${ownerPick()}
      <button class="btn wide" data-wz="edlook">Görünüşünü değiştir</button>
      ${lookTab && Wz.lookOpen ? `<div class="lookbox">${lookOpts()}</div>` : ''}
      <details class="more"><summary>Hikâyesi</summary><textarea rows="6" data-wz-in="notes" aria-label="Hikâyesi">${esc(W.notes)}</textarea></details>
    </div></div>`);
    if (moved) body.scrollTop = 0;
  }
  const ownerPick = () => (App.isGM() && isNew ? `<label class="field">Bu karakter kimin?<select data-wz-in="owner"><option value="">Benim (NPC)</option>${App.players().filter(([, p]) => p.role !== 'gm').map(([pid, p]) => `<option value="${pid}" ${W.owner === pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>` : '');

  // ---------- Görünüş düzenleyici ----------
  function lookOpts() {
    const av = W.avatar || {}, dragon = W.species === 'dragonborn', H = Avatar.HEIGHT[W.species], h = Avatar.heightOf(av, W.species);
    const chips = (k, list) => `<div class="chips">${list.map((n, i) => `<button class="chip ${(av[k] || 0) === i ? 'on' : ''}" data-wz="av" data-k="${k}" data-v="${i}" aria-pressed="${(av[k] || 0) === i}">${esc(n)}</button>`).join('')}</div>`;
    const sw = (k, cols, d) => `<div class="swatches">${cols.map((c, i) => `<button class="sw ${(av[k] === undefined ? d || 0 : av[k]) % cols.length === i ? 'on' : ''}" style="background:${c}" data-wz="av" data-k="${k}" data-v="${i}" aria-label="Renk ${i + 1}"></button>`).join('')}</div>`;
    const T = {
      body: () => `<b>Boy: <span class="hval">${h}</span> cm</b><input type="range" class="slider" data-wz-in="h" min="${H[0]}" max="${H[1]}" value="${h}" aria-label="Boy"><p class="muted small">${esc(D.SPECIES[W.species].n)} için ${H[0]}–${H[1]} cm.</p>
        <b>Yapı</b>${chips('body', Avatar.BODY)}<b>${dragon ? 'Pul rengi' : 'Ten rengi'}</b>${sw('skin', Avatar.skinList(W.species))}`,
      face: () => `<b>Göz rengi</b>${sw('eyeColor', Avatar.EYEC)}<b>Gözler</b>${chips('eyes', Avatar.EYES)}${dragon ? '' : `<b>İfade</b>${chips('mouth', Avatar.MOUTH)}<b>Sakal</b>${chips('beard', Avatar.BEARD)}`}<b>İz</b>${chips('mark', Avatar.MARK)}`,
      hair: () => `${dragon ? '' : `<b>Saç</b>${chips('hair', Avatar.HAIR)}<b>Saç rengi</b>${sw('hairColor', Avatar.HAIRC)}`}<b>Baş süsü</b>${chips('acc', Avatar.ACC)}`,
      cloth: () => `<p class="muted small">Zırhın, kalkanın ve silahın ekipmanından gelir: oyunda zırh değiştirince resmin de değişir.</p><b>Kıyafet rengi</b>${sw('outfit', Avatar.CLOTH)}<b>Pelerin</b>${chips('cloak', Avatar.CLOAK)}${av.cloak ? `<b>Pelerin rengi</b>${sw('cloakColor', Avatar.CLOTH)}` : ''}
        <label class="check"><input type="checkbox" data-wz-in="helm" ${av.helm ? 'checked' : ''}> Miğfer tak (ağır ve orta zırhla)</label><b>Arka plan</b>${sw('bg', Avatar.BG)}`
    };
    const img = av.kind === 'img';
    return `<div class="seg looktabs">${[['body', 'Vücut'], ['face', 'Yüz'], ['hair', 'Saç'], ['cloth', 'Kıyafet']].map(([k, n]) => `<button data-wz="ltab" data-v="${k}" class="${lookTab === k ? 'on' : ''}" aria-pressed="${lookTab === k}">${n}</button>`).join('')}</div>
      <div class="look-opts">${T[lookTab]()}</div>
      <div class="btnrow"><button class="btn" data-wz="avrand">Rastgele</button><label class="btn file">Fotoğraf koy<input type="file" accept="image/*" data-wz-in="photo" hidden></label>${img ? '<button class="btn" data-wz="avgen">Çizime dön</button>' : ''}</div>`;
  }

  // ---------- 2) Adım adım ----------
  const STEPS = [['cls', 'Sınıf'], ['species', 'Irk'], ['bg', 'Geçmiş'], ['abil', 'Puanlar'], ['skills', 'Seçimler'], ['spells', 'Büyüler'], ['gear', 'Ekipman'], ['look', 'Görünüş'], ['name', 'Ad']];
  const ARRAY = [15, 14, 13, 12, 10, 8];
  function stepsFor() { const o = R.compute(W); return STEPS.filter(s => s[0] !== 'spells' || o.cast || o.featKeys.includes('magic')); }
  function drawSteps() {
    const steps = stepsFor(); step = Math.max(0, Math.min(step, steps.length - 1));
    const cur = steps[step][0], o = R.compute(W), last = step === steps.length - 1;
    const { body, moved } = shell(`<button class="btn ghost" data-wz="close">Kapat</button><ol class="wiz-steps">${steps.map((s, i) => `<li class="${i === step ? 'on' : i < step ? 'done' : ''}"><button data-wz="go" data-i="${i}" aria-label="${i + 1}. adım: ${s[1]}" ${i === step ? 'aria-current="step"' : ''}><span>${i + 1}</span><em>${s[1]}</em></button></li>`).join('')}</ol>
      <div class="wiz-sum"><img src="${App.avatarURL(W)}" alt=""><div><b>${esc(W.name || 'Yeni karakter')}</b><small>Seviye ${o.lvl} ${esc(o.sp.n)} ${esc(o.cl.n)} · Can ${o.maxHp} · AC ${o.ac}</small></div></div>`,
      `${step > 0 ? '<button class="btn" data-wz="prev">Geri</button>' : isNew ? '<button class="btn" data-wz="start">Hazır kahramanlar</button>' : '<span></span>'}
        ${!last ? `${isNew ? '<button class="btn ghost" data-wz="finish" title="Kalanları önerilenlerle doldurur">Kalanı doldur</button>' : '<button class="btn" data-wz="save">Kaydet</button>'}<button class="btn primary" data-wz="next">İleri</button>` : `<button class="btn primary" data-wz="save">${isNew ? 'Karakteri kaydet' : 'Kaydet'}</button>`}`, 'steps' + step);
    const y = body.scrollTop; setHTML(body, STEP[cur](o)); body.scrollTop = moved ? 0 : y;
    const ol = $('.wiz-steps', el()), on = $('li.on', ol);
    if (on) ol.scrollLeft += on.getBoundingClientRect().left - ol.getBoundingClientRect().left - (ol.clientWidth - on.offsetWidth) / 2;
  }
  const REC = () => D.REC[W.cls] || {};
  const badge = '<span class="rec">Önerilen</span>';
  function card(group, val, on, title, desc, extra, rec, img) {
    return `<button class="opt ${on ? 'on' : ''} ${img ? 'pic' : ''}" data-wz="set" data-g="${group}" data-v="${esc(val)}" aria-pressed="${on}">${img ? `<img src="${img}" alt="">` : ''}<b>${title}${rec ? ' ' + badge : ''}</b>${extra ? `<span class="opt-x">${extra}</span>` : ''}<p>${esc(desc)}</p></button>`;
  }
  function checkList(group, list, chosen, max, label, desc, lock, rec, info) {
    const full = chosen.length >= max, sorted = rec ? list.slice().sort((a, b) => (rec.includes(b) - rec.includes(a))) : list;
    return `<div class="checks">${sorted.map(k => {
      const on = chosen.includes(k), locked = lock && lock.includes(k), dis = (!on && full) || locked;
      return `<div class="ckw"><label class="ck ${on || locked ? 'on' : ''} ${dis ? 'dis' : ''}"><input type="checkbox" data-wz="tog" data-g="${group}" data-v="${k}" ${on || locked ? 'checked' : ''} ${dis ? 'disabled' : ''}><span><b>${esc(label(k))}${rec && rec.includes(k) && !locked ? ' ' + badge : ''}</b>${desc ? `<small>${esc(desc(k))}</small>` : ''}</span></label>${info ? `<button class="inf" data-info="${info}:${k}" aria-label="${esc(label(k))} hakkında">?</button>` : ''}</div>`;
    }).join('')}</div>`;
  }
  const count = (n, max) => `<small class="${n >= max ? 'ok' : 'warn'}">${n}/${max} seçildi${n >= max ? '. Değiştirmek için birini kaldır.' : ''}</small>`;
  const fillBtn = (g, t) => `<button class="btn small" data-wz="fill" data-v="${g}">${t || 'Önerilenleri seç'}</button>`;
  const spHint = k => { const s = D.SPELLS[k]; return s.dmg ? ' · ' + s.dmg + (s.dt ? ' ' + D.DT[s.dt] : '') : s.heal ? ' · iyileştirir' : ''; };
  const clsImg = k => { const h = (D.HEROES || []).find(x => x.cls === k); return h ? heroFig(h) : App.monIcon('c-' + k, '#5a3a2a'); };
  const spImg = k => { const h = (D.HEROES || []).find(x => x.species === k); return h ? heroFig(h) : Avatar.url({}, k, {}); };

  const STEP = {
    cls() {
      const L = own((D.LORE || {}).cls, W.cls);
      return `<h2>Sınıf: nasıl bir kahramansın?</h2><p class="muted">Sınıf, oyunda ne yaptığını belirler. İlk kez oynuyorsan "Kolay" yazanlardan seç.</p>${lvlSeg()}
        <div class="opts pics">${Object.entries(D.CLASSES).sort((a, b) => D.REC[a[0]].ease - D.REC[b[0]].ease).map(([k, c]) => card('cls', k, W.cls === k, c.n, c.d, `<i class="ease e${D.REC[k].ease}">${EASE[D.REC[k].ease]}</i>`, false, clsImg(k)) + (W.cls === k && L ? `<section class="lore span"><p class="lead">${esc(L.fantasy)}</p><p>${esc(L.play)}</p><div class="procon"><div><h4>İyi yanları</h4><ul>${L.good.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h4>Zor yanları</h4><ul>${L.hard.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div><p class="small"><b>Kime göre:</b> ${esc(L.like)}</p><button class="linkbtn" data-info="class:${k}">Seviye seviye ne kazanır?</button></section>` : '')).join('')}</div>`;
    },
    species() {
      const sp = D.SPECIES[W.species], L = own((D.LORE || {}).species, W.species), rl = REC().lineage || [];
      let sub = '';
      if (sp.lineages) sub = `<h3>${esc(sp.n)} soyu</h3><div class="opts small">${Object.entries(sp.lineages).map(([k, l]) => card('lineage', k, W.lineage === k, l[0], l[1], '', rl.includes(k))).join('')}</div>`;
      if (sp.ancestry) sub = `<h3>Ejder soyu: nefesinin elementi</h3><div class="opts small">${Object.entries(D.DRAGON).map(([k, d]) => card('ancestry', k, W.ancestry === k, d[0], D.DT[d[1]] + ' nefesi ve direnci')).join('')}</div>`;
      if (sp.giant) sub = `<h3>Dev soyu</h3><div class="opts small">${Object.entries(D.GIANT).map(([k, g]) => card('giant', k, W.giant === k, g[0], g[1])).join('')}</div>`;
      if (W.species === 'elf') sub += `<h3>Keskin Duyular</h3><div class="opts small">${D.SPECIES.elf.keen.map(k => card('keen', k, W.keen === k, D.SKILLS[k][0], D.SKILLS[k][2], '', k === 'perception')).join('')}</div>`;
      if (W.species === 'human') sub += `<h3>İnsan yeteneği</h3><div class="opts small">${D.HUMAN_FEATS.filter(k => k !== D.BGS[W.bg].feat).map(k => card('humanFeat', k, W.humanFeat === k, D.FEATS[k][0], D.FEATS[k][1], '', (REC().humanFeat || [])[0] === k)).join('')}</div>`;
      return `<h2>Irk: hangi halktansın?</h2><p class="muted">Görünüşünü ve birkaç özel yeteneğini belirler. Hepsi her sınıfla oynanır; önerilenler ${esc(D.CLASSES[W.cls].n)} ile daha kolay gider.</p>
        <div class="opts pics">${Object.entries(D.SPECIES).map(([k, s]) => card('species', k, W.species === k, s.n, s.d, '', REC().species.includes(k), spImg(k)) + (W.species === k ? `<section class="lore span"><div class="withfig"><figure><img src="${figure(W)}" alt=""></figure><div>${L ? `<p class="lead">${esc(L.who)}</p><p>${esc(L.look)}</p><p><b>Nasıl oynanır:</b> ${esc(L.play)}</p>` : ''}<ul class="traits">${sp.t.map(t => `<li><b>${esc(t[0])}:</b> ${esc(t[1])}</li>`).join('')}</ul></div></div>${sub}</section>` : '')).join('')}</div>`;
    },
    bg() {
      const bg = D.BGS[W.bg], plus = W.bgPlus || {}, m21 = Object.values(plus).some(v => v === 2), L = own((D.LORE || {}).bg, W.bg);
      return `<h2>Geçmiş: kahraman olmadan önce neydin?</h2><p class="muted">İki beceri, bir yetenek ve hikâyene bir başlangıç verir.</p>
        <div class="opts">${Object.entries(D.BGS).map(([k, b]) => card('bg', k, W.bg === k, b.n, b.d, `${b.sk.map(s => D.SKILLS[s][0]).join(', ')} · ${D.FEATS[b.feat][0]}`, REC().bg === k)).join('')}</div>
        ${L ? `<section class="lore"><h3>${esc(bg.n)}</h3><p class="lead">${esc(L.story)}</p><h4>Hikâyene bir başlangıç seç</h4><ul>${L.hooks.map((h, i) => `<li>${esc(h)} <button class="linkbtn" data-wz="hook" data-i="${i}">Notlarıma ekle</button></li>`).join('')}</ul></section>` : ''}
        <h3>Başlangıç yeteneğin: ${esc(D.FEATS[bg.feat][0])}</h3><p>${esc(D.FEATS[bg.feat][1])}</p>
        <details class="more"><summary>Puan artışını değiştir</summary><p class="muted small">Geçmişin ${bg.ab.map(a => D.ABN[a]).join(', ')} puanlarını artırır. Site sınıfına en uygun olanı seçti.</p>
          <div class="seg"><button data-wz="plusmode" data-v="21" class="${m21 ? 'on' : ''}">+2 ve +1</button><button data-wz="plusmode" data-v="111" class="${m21 ? '' : 'on'}">Üçüne +1</button></div>
          ${m21 ? `<div class="plusgrid">${bg.ab.map(a => `<div><b>${D.ABN[a]}</b><div class="seg">${[0, 1, 2].map(v => `<button data-wz="plus" data-a="${a}" data-v="${v}" class="${(plus[a] || 0) === v ? 'on' : ''}">+${v}</button>`).join('')}</div></div>`).join('')}</div>` : ''}</details>`;
    },
    abil(o) {
      const m = W._method || 'rec', used = D.ABIL.map(([a]) => W.base[a]), asi = W.asi || {}, spent = Object.values(asi).reduce((s, v) => s + v, 0);
      return `<h2>Yetenek puanların</h2><p class="muted">10 ortalama, 15 çok iyi. Yanındaki değer (ör. +2) zarlarına eklenir. Site ${esc(o.cl.n)} için en iyi dağılımı seçti, istersen hiç dokunma.</p>
        <div class="seg"><button data-wz="method" data-v="rec" class="${m === 'rec' ? 'on' : ''}">Önerilen</button><button data-wz="method" data-v="arr" class="${m === 'arr' ? 'on' : ''}">Kendim dağıtayım</button><button data-wz="method" data-v="man" class="${m === 'man' ? 'on' : ''}">Zarla / elle</button></div>
        ${m === 'arr' ? '<p class="muted small">15, 14, 13, 12, 10, 8 sayılarını dağıt. Birini değiştirince diğeriyle yer değişir.</p>' : m === 'man' ? '<p class="muted small">Zarla attıysan sonuçları gir (3–18). <button class="linkbtn" data-wz="rollab">Site atsın (4d6, en düşüğü çıkar)</button></p>' : ''}
        <div class="abgrid">${D.ABIL.map(([a, n, s, d]) => `<div class="abw"><b>${n}</b><small>${esc(d)}</small>${m === 'arr' ? `<select data-wz-in="base-${a}" aria-label="${n}">${ARRAY.map(v => `<option value="${v}" ${W.base[a] === v ? 'selected' : ''}>${v}</option>`).join('')}</select>` : m === 'man' ? `<input type="number" inputmode="numeric" min="3" max="18" value="${W.base[a]}" data-wz-in="base-${a}" aria-label="${n}">` : `<b class="big">${W.base[a]}</b>`}
          <span class="abfin">${(W.bgPlus || {})[a] ? '+' + W.bgPlus[a] + ' geçmiş ' : ''}${o.lvl >= 4 && asi[a] ? '+' + asi[a] + ' seviye ' : ''}= <b>${o.score[a]}</b>, değeri <b>${sg(o.mod[a])}</b></span></div>`).join('')}</div>
        ${m === 'arr' && new Set(used).size < 6 ? '<p class="err">Aynı sayıyı iki kez kullandın; her sayı bir kez kullanılmalı.</p>' : ''}
        ${o.lvl >= 4 ? `<h3>4. seviye artışı ${count(spent, 2)}</h3><p class="muted small">2 puanın var: ikisini aynı yere ya da birer birer dağıt. ${fillBtn('asi')}</p><div class="plusgrid">${D.ABIL.map(([a, n]) => `<div><b>${n}</b><div class="seg">${[0, 1, 2].map(v => `<button data-wz="asi" data-a="${a}" data-v="${v}" class="${(asi[a] || 0) === v ? 'on' : ''}">+${v}</button>`).join('')}</div></div>`).join('')}</div>` : ''}`;
    },
    skills(o) {
      const P = R.pools(W, o), lock = o.bg.sk.concat(W.species === 'elf' && W.keen ? [W.keen] : []), rec = (REC().skills || []).filter(k => P.skills.includes(k)).slice(0, o.nSkills + 1);
      W.skills = P.skillsOn;
      let html = `<h2>Beceriler ve seçimler</h2><p class="muted">Yetkin olduğun becerilerde zarına ${sg(o.pb)} eklenir. Geçmişinden gelenler zaten işaretli.</p>
        <h3>${o.nSkills} beceri seç ${count(W.skills.length, o.nSkills)} ${fillBtn('skills')}</h3>
        ${checkList('skills', Object.keys(D.SKILLS).filter(k => P.skills.includes(k) || lock.includes(k)), W.skills, o.nSkills, k => D.SKILLS[k][0], k => D.SKILLS[k][2], lock, rec)}`;
      if (o.nExpertise) { W.expertise = P.expertiseOn; html += `<h3>Uzmanlık: ${o.nExpertise} beceri ${count(W.expertise.length, o.nExpertise)} ${fillBtn('expertise')}</h3><p class="muted small">Bunlarda bonusun iki katına çıkar (${sg(o.pb * 2)}).</p>${checkList('expertise', P.expertise, W.expertise, o.nExpertise, k => D.SKILLS[k][0], null, null, REC().exp)}`; }
      (o.cl.choices || []).forEach(q => {
        if (q.lv > o.lvl) return;
        const multi = typeof q.multi === 'function' ? q.multi(o.lvl) : q.multi, opts = q.o.filter(x => !x[3] || x[3] <= o.lvl), rc = [].concat((REC().ch || {})[q.k] || []);
        if (multi) { const ch = [].concat(W.choices[q.k] || []).filter(k => opts.some(x => x[0] === k)).slice(0, multi); W.choices[q.k] = ch; html += `<h3>${esc(q.n)} ${count(ch.length, multi)}</h3>${checkList('ch-' + q.k, opts.map(x => x[0]), ch, multi, k => opts.find(x => x[0] === k)[1], k => opts.find(x => x[0] === k)[2], null, rc)}`; }
        else html += `<h3>${esc(q.n)}</h3><div class="opts small">${opts.map(x => card('ch-' + q.k, x[0], W.choices[q.k] === x[0], x[1], x[2], '', rc.includes(x[0]))).join('')}</div>`;
      });
      return html;
    },
    spells(o) {
      const P = R.pools(W, o), r = REC(), nm = k => D.SPELLS[k].n + spHint(k), ds = k => D.SPELLS[k].d; let html = '<h2>Büyüler</h2>';
      if (o.cast) {
        W.cantrips = P.cantripsOn; W.spells = P.spellsOn;
        html += `<p class="muted">Cantrip'ler bedava ve sınırsız. Seviyeli büyüler hak (slot) harcar, dinlenince dolar. Emin değilsen önerilenleri seç, oyunda değiştirebilirsin.</p><div class="btnrow">${fillBtn('spells', 'Önerilen büyüleri seç')}</div>`;
        if (o.cast.nCantrips) html += `<h3>${o.cast.nCantrips} cantrip ${count(W.cantrips.length, o.cast.nCantrips)}</h3>${checkList('cantrips', P.cantrips, W.cantrips, o.cast.nCantrips, nm, ds, null, (r.cantrips || []).slice(0, o.cast.nCantrips + 1), 'spell')}`;
        html += `<h3>${o.cast.nPrep} hazır büyü ${count(W.spells.length, o.cast.nPrep)}</h3>`;
        for (let L = 1; L <= o.cast.maxLv; L++) { const list = P.spells.filter(k => D.SPELLS[k].lv === L); if (list.length) html += `<h4 class="sublvl">${L}. seviye</h4>${checkList('spells', list, W.spells, o.cast.nPrep, nm, ds, null, ((r.spells || {})[L] || []).slice(0, 5), 'spell')}`; }
        if (o.cast.always.length) html += `<p class="muted small">Her zaman hazır (sayılmaz): ${o.cast.always.map(k => D.SPELLS[k].n).join(', ')}</p>`;
      }
      if (o.miList) {
        W.mi = W.mi || { cantrips: [], spell: '' }; const M = (D.REC_MI || {})[o.miList] || {};
        html += `<h3>Geçmişinden: Büyüye Giriş ${count(P.miCantripsOn.length + (P.miSpellOn ? 1 : 0), 3)} ${fillBtn('mi')}</h3><p class="muted small">2 cantrip ve günde bir kez bedava yapacağın 1 büyü (${o.miList === 'cleric' ? 'Rahip' : 'Sihirbaz'} listesinden).</p>
          ${checkList('mi-c', P.miCantrips, P.miCantripsOn, 2, nm, ds, null, M.cantrips, 'spell')}<h4>1. seviye büyü</h4><div class="opts small">${P.miSpells.map(k => card('mi-s', k, P.miSpellOn === k, esc(D.SPELLS[k].n), D.SPELLS[k].d, '', (M.spells || []).includes(k))).join('')}</div>`;
      }
      return html;
    },
    gear(o) {
      const sel = Object.entries(D.ARMOR).map(([k, a]) => `<option value="${k}" ${W.armor === k ? 'selected' : ''}>${esc(a[0])}${k !== 'none' ? ' (AC ' + a[3] + (a[4] === null ? ' + ÇEV' : a[4] ? ' + ÇEV en çok 2' : '') + ')' : ''}</option>`).join('');
      const inv = W.inv.filter(e => own(D.ITEMS, e.k));
      return `<h2>Ekipman</h2><p class="muted">Sınıfının ve geçmişinin eşyaları hazır. Bir eşyaya dokunursan ne işe yaradığını okursun.</p>
        <div class="gearfig"><img src="${figure(W)}" alt=""><div>
          <label class="field">Zırh<select data-wz-in="armor">${own(D.ARMOR, W.armor) ? '' : `<option value="${esc(W.armor)}" selected>${esc((own(D.ITEMS, W.armor) || { n: W.armor }).n)}</option>`}${sel}</select></label><p class="muted small">Kullanabildiğin: ${esc(o.cl.prof)}</p>
          ${o.cl.noShield ? '' : `<label class="check"><input type="checkbox" data-wz-in="shield" ${W.shield ? 'checked' : ''}> Kalkan (AC +2)</label>`}
          <p>Zırh Sınıfın (AC): <b>${o.ac}</b></p></div></div>
        <h3>Silahların</h3><div class="chips">${W.weapons.map(k => { const w = R.weaponOf(k); return w ? `<span class="chip on">${esc(w.n)} <button class="x" data-wz="wdel" data-v="${esc(k)}" aria-label="${esc(w.n)} bırak">×</button></span>` : ''; }).join('') || '<span class="muted">Silahın yok.</span>'}</div>
        <details class="more"><summary>Silah ekle</summary>${checkList('weapons', Object.keys(D.WEAPONS), W.weapons, 8, k => D.WEAPONS[k][0] + ' · ' + D.WEAPONS[k][4] + ' ' + D.DT[D.WEAPONS[k][5]], k => (R.weaponProf(W, k) ? '' : 'Yetkin değilsin: isabetin düşük olur'), null, null, 'item')}</details>
        <h3>Çantan</h3>${inv.length ? `<ul class="baglist">${inv.map(e => { const it = D.ITEMS[e.k]; return `<li class="bi"><button class="bi-main" data-info="item:${esc(e.k)}"><img src="${App.monIcon(it.ic, it.col)}" alt=""><span><b>${esc(it.n)}${e.q > 1 ? ' <i>×' + e.q + '</i>' : ''}</b><small>${esc(it.d)}</small></span></button></li>`; }).join('')}</ul>` : '<p class="muted">Boş. Oyunda dolar.</p>'}
        <p><b>${+W.gold || 0}</b> altın <button class="linkbtn" data-wz="gearreset">Başlangıç ekipmanına dön</button></p>`;
    },
    look() {
      return `<h2>Görünüş</h2><div class="look"><div class="look-prev"><img src="${full ? figure(W) : App.avatarURL(W)}" class="${full ? 'full' : 'por'}" alt="Karakterinin görünüşü"><div class="seg"><button data-wz="pv" data-v="1" class="${full ? 'on' : ''}">Tam boy</button><button data-wz="pv" data-v="" class="${full ? '' : 'on'}">Portre</button></div></div><div>${lookOpts()}</div></div>`;
    },
    name(o) {
      const miss = R.missing(W, true), L = (D.LORE || {}).species ? own(D.LORE.species, W.species) : null;
      return `<h2>Adın ve hikâyen</h2>
        <label class="field">Karakterin adı<span class="inrow"><input data-wz-in="name" value="${esc(W.name)}" maxlength="30" placeholder="${L ? esc(L.names.k[0] + ', ' + L.names.e[0]) : ''}" autocomplete="off"><button class="btn" data-wz="rname">Rastgele</button></span></label>
        ${ownerPick()}
        <div class="chips names" aria-label="Ad önerileri">${nameIdeas().map(n => `<button class="chip ${W.name === n ? 'on' : ''}" data-wz="setname" data-v="${esc(n)}">${esc(n)}</button>`).join('')}<button class="chip add" data-wz="morenames">Başka adlar</button></div>
        <h3>Kişiliğin</h3><p class="muted small">Masada nasıl konuşacağını bunlar belirler. Hazır fikirlerden al ya da kendin yaz, boş da bırakabilirsin.</p>
        <div class="pers">${PERS.map(([k, n, ph]) => `<label class="field">${n}<span class="inrow"><input data-wz-in="pers-${k}" value="${esc((W.pers || {})[k] || '')}" maxlength="120" placeholder="${esc(ph)}" autocomplete="off"><button class="btn" data-wz="idea" data-v="${k}">Fikir ver</button></span></label>`).join('')}</div>
        <div class="btnrow"><button class="btn" data-wz="idea">Hepsine fikir ver</button></div>
        <label class="field">Hikâyen<textarea rows="6" data-wz-in="notes" placeholder="Nereden geliyorsun, neyin peşindesin? Boş da bırakabilirsin.">${esc(W.notes)}</textarea></label>
        <h3>Özet</h3><div class="summary"><p><b>Seviye ${o.lvl} ${esc(o.sp.n)} ${esc(o.cl.n)}</b> (${esc(o.bg.n)})</p>
          <p>Can <b>${o.maxHp}</b> · AC <b>${o.ac}</b> · İnisiyatif <b>${sg(o.init)}</b> · Hız <b>${String(o.speed).replace('.', ',')} m</b></p><p>${D.ABIL.map(([a, , s]) => `${s} <b>${o.score[a]}</b> (${sg(o.mod[a])})`).join(' · ')}</p>
          ${miss.length ? `<p class="warn">Eksik kalanlar: ${miss.map(esc).join(', ')}. ${fillBtn('all', 'Benim için tamamla')}</p>` : '<p class="ok">Her şey tamam.</p>'}</div>`;
    }
  };

  function nameIdeas(more) {
    if (more || sugg.sp !== W.species || !sugg.l.length) { const l = new Set(); for (let i = 0; i < 40 && l.size < 5; i++) l.add(rndName(W.species)); sugg = { sp: W.species, l: [...l] }; }
    return sugg.l;
  }

  // ---------- Olaylar ----------
  const nameBox = () => { const i = $('[data-wz-in="name"]', el()); if (i) W.name = i.value.trim().slice(0, 30); };
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-wz]'); if (!b || !mode || b.tagName === 'INPUT') return;
    const v = b.dataset.v;
    if (W && mode !== 'pick') nameBox();
    switch (b.dataset.wz) {
      case 'close':
        if (mode === 'steps' && !isNew && JSON.stringify(W) !== W0 && !await App.confirm('Kapat?', 'Kaydedilmemiş değişiklikler kaybolur.', 'Kapat')) return;
        if (isNew && W && (mode === 'steps' || touched)) App.toast('Yarım kalan karakterin saklandı, istediğinde devam edersin.');
        close(); return;
      case 'draft': W = App.fixChar(deep(draft.W)); own0(W); if (fixedLvl()) W.level = fixedLvl(); hero = D.HEROES.find(h => h.k === draft.hero) || null; fromLib = !!draft.lib; eqEdited = !!draft.eq; step = Math.max(0, draft.step || 0); touched = true; W0 = ''; show(draft.mode === 'hero' ? 'hero' : 'steps'); return;
      case 'nodraft': draft = null; App.Session.dropDraft(); break;
      case 'lib': {
        const x = lib[+v]; if (!x) return;
        W = App.fixChar(deep(x.c)); Object.assign(W, { id: R.blankChar().id, v: 0, ready: false, cond: [], death: { s: 0, f: 0 }, hp: { cur: null, temp: 0 }, slots: {}, res: {}, hdUsed: 0, toggles: {}, _method: 'man' }); delete W.by; own0(W);
        if (fixedLvl()) W.level = fixedLvl(); if (W.avatar && W.avatar.kind === 'img') W.avatar = Object.assign({}, W.avatar, x.img ? { img: App.addImg(x.img) } : { kind: 'gen' });
        R.autoFill(W); hero = null; fromLib = true; eqEdited = true; Wz.lookOpen = false; touched = true; show('hero'); return;
      }
      case 'quiz': show('quiz'); return;
      case 'qz': quiz[b.dataset.g] = v; quiz['_' + b.dataset.g] = v ? '' : 1; break;
      case 'setname': W.name = v; touched = true; break;
      case 'morenames': nameIdeas(true); break;
      case 'filter': filter = v; break;
      case 'hero': touched = false; fromLib = false; hero = D.HEROES.find(h => h.k === v); W = heroChar(hero, startLvl()); Wz.lookOpen = false; show('hero'); return;
      case 'random': touched = false; fromLib = false; hero = null; W = randomChar(); Wz.lookOpen = false; show('hero'); return;
      case 'back': case 'start': W = null; hero = null; show('pick'); return;
      case 'scratch': fromLib = false; hero = null; W = R.blankChar(); own0(W); W.level = startLvl(); classDefaults(W); W.avatar = Object.assign(Avatar.random('human', W.cls), { acc: 0, mark: 0 }); eqEdited = false; step = 0; show('steps'); W0 = JSON.stringify(W); return;
      case 'tune': eqEdited = false; step = 0; show('steps'); return;
      case 'edlook': Wz.lookOpen = !Wz.lookOpen; break;
      case 'ltab': lookTab = v; break;
      case 'pv': full = !!v; break;
      case 'go': step = +b.dataset.i; break;
      case 'prev': step--; break;
      case 'next': step++; break;
      case 'finish': R.autoFill(W); step = stepsFor().length - 1; if (!W.name) W.name = rndName(W.species); break;
      case 'save': return save();
      case 'level': { const l = Math.max(1, Math.min(MAXL, +v)); W.level = l; if (mode === 'hero') R.autoFill(W); break; }
      case 'rname': W.name = rndName(W.species); break;
      case 'idea': { const n = ideas(); W.pers = Object.assign({}, W.pers, v ? { [v]: n[v] } : n); break; }
      case 'hook': { const h = D.LORE.bg[W.bg].hooks[+b.dataset.i]; if (!(W.notes || '').includes(h)) W.notes = ((W.notes || '').trim() + '\n' + h).trim(); App.toast('Notlarına eklendi.'); break; }
      case 'fill': fill(v); break;
      case 'rollab': D.ABIL.forEach(([a]) => { const r = [1, 2, 3, 4].map(() => R.rnd(6)).sort((x, y) => x - y); W.base[a] = r[1] + r[2] + r[3]; }); break;
      case 'set': setOpt(b.dataset.g, v); break;
      case 'plusmode': { const ab = D.BGS[W.bg].ab; if (v === '111') { W.bgPlus = {}; ab.forEach(x => { W.bgPlus[x] = 1; }); } else bgPlus(W); break; }
      case 'plus': {
        const ab = D.BGS[W.bg].ab, x = b.dataset.a, n = +v, P = Object.assign({}, W.bgPlus), had = P[x] || 0; P[x] = n;
        const o2 = ab.find(y => y !== x && (P[y] || 0) === n && n); if (o2) P[o2] = had; // yer değiştir
        if (!ab.some(y => P[y] === 2)) P[ab.find(y => y !== x && !P[y]) || ab.find(y => y !== x)] = 2;
        if (!ab.some(y => P[y] === 1)) P[ab.find(y => !P[y])] = 1;
        W.bgPlus = P; break;
      }
      case 'asi': { const a = b.dataset.a, A = {}; if (+v) A[a] = +v; let left = 2 - +v; Object.entries(W.asi || {}).forEach(([k, n]) => { if (k !== a && left > 0) { A[k] = Math.min(n, left); left -= A[k]; } }); W.asi = A; break; }
      case 'method': W._method = v; if (v === 'rec' || (v === 'arr' && D.ABIL.map(([x]) => W.base[x]).sort((p, q) => q - p).join() !== ARRAY.join())) W.base = Object.assign({}, D.CLASSES[W.cls].rec); break;
      case 'gearreset': gear(W); eqEdited = false; break;
      case 'wdel': W.weapons = W.weapons.filter(k => k !== v); eqEdited = true; break;
      case 'av': W.avatar = Object.assign({}, W.avatar, { kind: 'gen', [b.dataset.k]: +v }); break;
      case 'avgen': W.avatar = Object.assign({}, W.avatar, { kind: 'gen' }); break;
      case 'avrand': W.avatar = Avatar.random(W.species, W.cls); break;
      default: return;
    }
    draw();
  });
  function setOpt(g, v) {
    if (g === 'cls') { if (W.cls !== v) { W.cls = v; if (isNew) { W.bg = D.REC[v].bg; W.mi = { cantrips: [], spell: '' }; } classDefaults(W); } }
    else if (g === 'species') {
      if (W.species === v) return; W.species = v; const sp = D.SPECIES[v], rl = REC().lineage || [];
      W.lineage = sp.lineages ? rl.find(k => own(sp.lineages, k)) || Object.keys(sp.lineages)[0] : '';
      const H = Avatar.HEIGHT[v]; W.avatar = Object.assign({}, W.avatar, { skin: 0, h: H[2], beard: v === 'dwarf' ? 3 : 0 });
    }
    else if (g === 'bg') { if (W.bg === v) return; W.bg = v; bgPlus(W); W.mi = { cantrips: [], spell: '' }; if (!eqEdited) gear(W); }
    else if (g === 'mi-s') W.mi = Object.assign({}, W.mi, { spell: v });
    else if (g.startsWith('ch-')) W.choices[g.slice(3)] = v;
    else W[g] = v;
  }
  // Yalnızca istenen bölümü önerilenlerle yeniden doldur.
  function fill(g) {
    if (g === 'all') { R.autoFill(W); return; }
    const x = deep(W), keep = { skills: ['skills'], expertise: ['expertise'], spells: ['cantrips', 'spells'], mi: ['mi'], asi: ['asi'] }[g] || [];
    keep.forEach(k => { x[k] = k === 'mi' ? { cantrips: [], spell: '' } : k === 'asi' ? {} : []; }); R.autoFill(x); keep.forEach(k => { W[k] = x[k]; });
  }
  document.addEventListener('change', async e => {
    const b = e.target.closest('[data-wz="tog"],[data-wz-in]'); if (!b || !mode || !W) return;
    if (b.dataset.wz === 'tog') {
      const g = b.dataset.g, v = b.dataset.v, tog = a => (b.checked ? [...new Set((a || []).concat(v))] : (a || []).filter(x => x !== v));
      if (g === 'mi-c') W.mi = Object.assign({}, W.mi, { cantrips: tog((W.mi || {}).cantrips) });
      else if (g.startsWith('ch-')) W.choices[g.slice(3)] = tog(W.choices[g.slice(3)]);
      else { W[g] = tog(W[g]); if (g === 'weapons') eqEdited = true; }
      draw(); return;
    }
    const k = b.dataset.wzIn;
    if (k === 'name') { W.name = b.value.trim().slice(0, 30); touched = true; draftSoon(); const s = $('.wiz-sum b', el()); if (s) s.textContent = W.name || 'Yeni karakter'; return; }
    touched = true;
    if (k === 'notes') { W.notes = b.value.slice(0, 5000); draftSoon(); return; }
    if (k.startsWith('pers-')) { W.pers = Object.assign({}, W.pers, { [k.slice(5)]: b.value.trim().slice(0, 120) }); draftSoon(); return; }
    if (k.startsWith('base-')) {
      const a = k.slice(5), v = Math.max(3, Math.min(18, parseInt(b.value, 10) || 10));
      if (W._method === 'arr') { const o2 = D.ABIL.map(x => x[0]).find(x => x !== a && W.base[x] === v); if (o2) W.base[o2] = W.base[a]; }
      W.base[a] = v;
    }
    else if (k === 'armor') { W.armor = b.value; eqEdited = true; }
    else if (k === 'shield') { W.shield = b.checked; eqEdited = true; }
    else if (k === 'helm') W.avatar = Object.assign({}, W.avatar, { helm: b.checked });
    else if (k === 'h') W.avatar = Object.assign({}, W.avatar, { h: +b.value });
    else if (k === 'owner') { const p = S.pres[b.value]; W.owner = p ? b.value : null; W.npc = !p; W.ownerName = p ? p.name : ''; }
    else if (k === 'photo' && b.files[0]) {
      try { const r = await App.processImage(b.files[0], 256, true, 0.85); if (!W) return; W.avatar = Object.assign({}, W.avatar, { kind: 'img', img: App.addImg(r.url) }); full = false; }
      catch (err) { App.toast(err.message, 'err'); }
    }
    draw();
  });
  const draftSoon = () => { if (isNew && W && mode !== 'pick') App.Session.saveDraft({ W: deep(W), mode, step, hero: hero ? hero.k : '', lib: fromLib, eq: eqEdited }); };
  // Boy sürgüsü: sürüklerken yalnızca resim yenilenir, sürgü elden kaçmaz.
  let hT = 0;
  document.addEventListener('input', e => {
    const b = e.target.closest('[data-wz-in]'); if (!b || !mode || !W) return;
    if (b.dataset.wzIn === 'name') W.name = b.value.slice(0, 30);
    if (b.dataset.wzIn === 'notes') { W.notes = b.value.slice(0, 5000); touched = true; draftSoon(); }
    if (b.dataset.wzIn === 'h') {
      W.avatar = Object.assign({}, W.avatar, { h: +b.value }); const t = $('.hval', el()); if (t) t.textContent = b.value;
      cancelAnimationFrame(hT); hT = requestAnimationFrame(() => { const i = $('.look-prev img.full,.hp-fig img', el()); if (i && W) i.src = figure(W); });
    }
  });
  function save() {
    const goto = (k, msg) => { if (mode === 'steps') { step = Math.max(0, stepsFor().findIndex(s => s[0] === k)); draw(); } App.toast(msg, 'err'); const i = $('[data-wz-in="name"]', el()); if (k === 'name' && i) i.focus(); };
    W.name = (W.name || '').trim();
    if (!W.name) return goto('name', 'Karakterine bir ad ver.');
    if (W._method === 'arr' && new Set(D.ABIL.map(([a]) => W.base[a])).size < 6) return goto('abil', 'Yetenek puanlarında aynı sayı iki kez var.');
    const o = R.compute(W); W.level = o.lvl;
    if (!isNew) {
      // Sihirbaz açıkken başkası (ör. GM) karakteri değiştirmiş olabilir: dokunulmayan alanları güncel halinden al.
      const live = S.chars[W.id]; if (!live) { close(); App.toast('Bu karakter bu arada silinmiş.', 'err'); return; }
      const orig = JSON.parse(W0 || '{}');
      Object.keys(live).forEach(k => { if (k !== 'v' && JSON.stringify(W[k]) === JSON.stringify(orig[k])) W[k] = deep(live[k]); }); W.v = live.v;
    }
    if (W.hp.cur != null) W.hp.cur = Math.min(W.hp.cur, o.maxHp);
    const c = deep(W); delete c._method;
    if (isNew) App.Session.dropDraft();
    const first = isNew; if (first && c.owner && !R.missing(c).length) c.ready = true;
    close(); App.setChar(c); S.ui.charId = c.id;
    if (!first) { App.showTab('sheet'); App.render(); App.toast('Kaydedildi.'); return; }
    if (!App.isGM() && App.opt('autoPlace') && App.opt('move')) App.placeChar(c, true);
    App.showTab(App.isGM() ? 'sheet' : 'board'); App.render();
    App.toast(c.name + (c.ready ? ' hazır!' : ' kaydedildi.')); if (!App.isGM()) App.tour();
  }
})();
