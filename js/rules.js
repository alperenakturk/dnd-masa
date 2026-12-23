/* Karakter hesapları ve zar motoru */
(function () {
  const D = window.D;
  const R = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  R.mod = s => Math.floor((s - 10) / 2);
  R.sign = n => (n >= 0 ? '+' + n : '−' + Math.abs(n));
  R.PB = 2; // eski kod için; seviyeye göre doğrusu R.pbOf
  const maxLevel = () => D.MAX_LEVEL || 5;
  const lvlOf = v => clamp(Math.floor(+v) || 1, 1, maxLevel());
  R.pbOf = lvl => 2 + Math.floor((Math.max(1, +lvl || 1) - 1) / 4);
  // Ağdan gelen anahtarlar güvenli aransın (ör. "constructor" yanlışlıkla bulunmasın)
  const own = (o, k) => (o && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
  const arr = v => (Array.isArray(v) ? v : []);
  const uniq = a => [...new Set(a)];
  const bare = n => String(n).replace(/ \(.*\)/, '');

  R.blankChar = function () {
    return {
      id: 'c' + Math.random().toString(36).slice(2, 9), owner: null, ownerName: '', name: '', npc: false,
      cls: 'fighter', species: 'human', lineage: '', ancestry: 'red', giant: 'stone', bg: 'soldier', level: 1,
      base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 }, bgPlus: { str: 2, con: 1 }, asi: {},
      skills: [], expertise: [], keen: 'perception', humanFeat: 'tough', choices: {},
      mi: { cantrips: [], spell: '' }, cantrips: [], spells: [],
      armor: 'chainmail', shield: false, acBonus: 0, mageArmor: false,
      weapons: ['greatsword'], items: '', inv: [], gold: 0,
      hp: { cur: null, temp: 0 }, hpBonus: 0, slots: {}, res: {}, toggles: {},
      death: { s: 0, f: 0 }, cond: [], insp: false, notes: '', pers: {},
      avatar: { kind: 'gen', skin: 2, hair: 1, hairColor: 1, eyes: 0, mouth: 0, beard: 0, bg: 0 },
      v: 1
    };
  };

  // ---------- Büyü slotları ----------
  const SLOTS = {
    full: [{ 1: 2 }, { 1: 3 }, { 1: 4, 2: 2 }, { 1: 4, 2: 3 }, { 1: 4, 2: 3, 3: 2 }],
    half: [{ 1: 2 }, { 1: 2 }, { 1: 3 }, { 1: 3 }, { 1: 4, 2: 2 }],
    pact: [{ 1: 1 }, { 1: 2 }, { 2: 2 }, { 2: 2 }, { 3: 2 }]
  };
  R.slotTable = (type, lvl) => Object.assign({}, (own(SLOTS, type) || [])[lvlOf(lvl) - 1]);
  R.maxSlotLevel = (type, lvl) => Math.max(0, ...Object.keys(R.slotTable(type, lvl)).map(Number));

  // Cantrip hasarı 5. seviyede bir zar artar. Ruhani Patlama'nın zarı değil, ışın sayısı artar.
  const isBeam = s => s.id === 'eldritch-blast' || !!s.beam;
  R.spellDice = function (s, lvl) {
    if (!s || !s.dmg) return '';
    if (s.lv !== 0 || isBeam(s) || lvlOf(lvl) < 5) return s.dmg;
    return s.dmg.replace(/^(\d*)d/, (m, n) => (+(n || 1) + 1) + 'd');
  };
  // Kaç ışın/ok atılır. up: slot büyünün seviyesinden kaç seviye yüksek
  R.spellCount = function (s, lvl, up) {
    if (!s) return 1;
    if (s.lv === 0 && isBeam(s)) return lvlOf(lvl) >= 5 ? 2 : 1;
    return (s.cnt || 1) + (s.upn ? s.upn * Math.max(0, up || 0) : 0);
  };

  // ---------- Ekipman: temel silah/zırh ya da D.ITEMS'daki büyülü eşya ----------
  // D.ITEMS başka dosyada; yüklenmemiş olabilir, o yüzden her seferinde bakılır.
  const itemOf = k => own(D.ITEMS, k);
  R.weaponOf = function (k) {
    let w = own(D.WEAPONS, k);
    if (w) return { key: k, base: k, w, plus: 0, xdmg: null, n: w[0], item: null };
    const it = itemOf(k); w = it && own(D.WEAPONS, it.w);
    return w ? { key: k, base: it.w, w, plus: +it.plus || 0, xdmg: it.xdmg || null, n: it.n || w[0], item: it } : null;
  };
  R.armorOf = function (k) {
    let a = own(D.ARMOR, k);
    if (a) return { key: k, base: k, a, plus: 0, n: a[0], item: null };
    const it = itemOf(k); a = it && own(D.ARMOR, it.a);
    return a ? { key: k, base: it.a, a, plus: +it.plus || 0, n: it.n || a[0], item: it } : null;
  };
  // c.shield: true ya da büyülü kalkanın anahtarı
  R.shieldOf = function (v) {
    if (!v) return null;
    const it = itemOf(v);
    return { key: it ? v : 'shield', plus: (it && +it.plus) || 0, n: (it && it.n) || 'Kalkan', item: it || null };
  };

  R.weaponProf = function (c, k) {
    const W = R.weaponOf(k); if (!W) return false;
    const w = W.w, ch = c.choices || {};
    const cl = own(D.CLASSES, c.cls) || D.CLASSES.fighter;
    if (w[2] === 's') return true;
    if (cl.martial) return true;
    if (c.cls === 'cleric' && ch.order === 'protector') return true;
    if (c.cls === 'druid' && ch.order === 'warden') return true;
    if (c.cls === 'warlock' && w[3] !== 'r' && arr(ch.inv).includes('blade')) return true;
    if (c.cls === 'rogue') return /[fl]/.test(w[6]);
    if (c.cls === 'monk') return /l/.test(w[6]);
    return false;
  };

  // Takılı eşyaların etkileri: envanterde "takılı" olanlar + kullanılan silah, zırh, kalkan
  function itemEffects(c) {
    const sum = { ac: 0, save: 0, speed: 0, init: 0, atk: 0, saves: {}, set: {}, list: [] };
    const worn = !!(c.armor && c.armor !== 'none');
    const keys = uniq([c.armor, typeof c.shield === 'string' ? c.shield : null, ...arr(c.weapons), ...arr(c.inv).filter(e => e && e.eq).map(e => e.k)]);
    keys.forEach(k => {
      const it = itemOf(k), fx = it && it.fx; if (!fx) return;
      const t = [];
      const sg = (n, l) => t.push(l + ' ' + (n > 0 ? '+' : '−') + String(Math.abs(n)).replace('.', ','));
      // "unarmored": yalnızca zırh ve kalkan yokken işleyen AC (ör. Savunma Bilekliği)
      if (+fx.ac && !(fx.unarmored && (worn || c.shield))) { sum.ac += +fx.ac; sg(+fx.ac, 'AC'); }
      if (fx.save && typeof fx.save === 'object') for (const a in fx.save) { const v = +fx.save[a] || 0; if (v && own(D.ABN, a)) { sum.saves[a] = (sum.saves[a] || 0) + v; sg(v, D.ABN[a] + ' kurtarması'); } }
      else if (+fx.save) { sum.save += +fx.save; sg(+fx.save, 'Kurtarma'); }
      if (+fx.speed) { sum.speed += +fx.speed; sg(+fx.speed, 'Hız'); t.push(t.pop() + ' m'); }
      if (+fx.init) { sum.init += +fx.init; sg(+fx.init, 'İnisiyatif'); }
      if (+fx.atk) { sum.atk += +fx.atk; sg(+fx.atk, 'Silah saldırısı'); }
      if (fx.set) for (const a in fx.set) { const v = +fx.set[a] || 0; if (v && own(D.ABN, a)) { sum.set[a] = Math.max(sum.set[a] || 0, v); t.push(D.ABN[a] + ' en az ' + v); } }
      if (t.length) sum.list.push({ k, n: it.n || k, text: t.join(', ') });
    });
    return sum;
  }

  // Yetenek Artışı (4. seviye): geçerli puanlar, toplam en çok 2
  function asiOf(c) {
    const out = {}; let left = 2;
    const src = c.asi && typeof c.asi === 'object' ? c.asi : {};
    for (const [a] of D.ABIL) {
      const v = clamp(Math.floor(+src[a]) || 0, 0, left);
      if (v) { out[a] = v; left -= v; }
    }
    return out;
  }

  // Ozan zarı gibi 5. seviyede değişen ya da yetenek kadar zar atılan özellikler
  // Kendi hakkıyla slotsuz yapılan sınıf büyüleri
  const FREE = { 'hunters-mark': 'fe', 'divine-smite': 'ps', 'find-steed': 'fst' };
  function rollOf(r, lvl, mod) {
    if (!r) return r;
    let dice = lvl >= 5 && r.dice5 ? r.dice5 : r.dice;
    if (r.diceMod) dice = String(dice).replace(/^\d*/, Math.max(1, mod[r.diceMod]));
    return Object.assign({}, r, { dice });
  }

  R.compute = function (c) {
    const o = {};
    const lvl = lvlOf(c.level); o.lvl = lvl;
    const cl = own(D.CLASSES, c.cls) || D.CLASSES.fighter; o.cl = cl;
    const sp = own(D.SPECIES, c.species) || D.SPECIES.human; o.sp = sp;
    const bg = own(D.BGS, c.bg) || D.BGS.soldier; o.bg = bg;
    const pb = R.pbOf(lvl); o.pb = pb;
    const ARM = R.armorOf(c.armor) || R.armorOf('none'), armored = ARM.base !== 'none';
    const SHD = cl.noShield ? null : R.shieldOf(c.shield);
    const fx = itemEffects(c); o.itemFx = fx.list;
    const asi = lvl >= 4 ? asiOf(c) : {}; o.asi = asi;
    o.score = {}; o.mod = {};
    for (const [a] of D.ABIL) {
      o.score[a] = clamp((+(c.base || {})[a] || 10) + (+(c.bgPlus || {})[a] || 0) + (asi[a] || 0), 1, 20);
      if (fx.set[a] > o.score[a]) o.score[a] = fx.set[a];
      o.mod[a] = R.mod(o.score[a]);
    }
    const ch = c.choices || {};
    // Beceriler
    const prof = new Set([...(bg.sk || []), ...arr(c.skills).filter(k => own(D.SKILLS, k))]);
    if (c.species === 'elf' && own(D.SKILLS, c.keen)) prof.add(c.keen);
    const exp = new Set(arr(c.expertise).filter(s => prof.has(s)));
    o.prof = prof; o.exp = exp;
    o.skill = {};
    for (const k in D.SKILLS) {
      const ab = D.SKILLS[k][1];
      let b = o.mod[ab];
      if (prof.has(k)) b += exp.has(k) ? pb * 2 : pb;
      else if (c.cls === 'bard' && lvl >= 2) b += Math.floor(pb / 2);
      if (((c.cls === 'cleric' && ch.order === 'thaumaturge') && (k === 'arcana' || k === 'religion')) ||
        ((c.cls === 'druid' && ch.order === 'magician') && (k === 'arcana' || k === 'nature'))) b += Math.max(1, o.mod.wis);
      o.skill[k] = b;
    }
    o.save = {};
    for (const [a] of D.ABIL) o.save[a] = o.mod[a] + (cl.saves.includes(a) ? pb : 0) + fx.save + (fx.saves[a] || 0);
    o.saveProf = new Set(cl.saves);
    // Yetenekler (feat)
    o.featKeys = [bg.feat];
    if (c.species === 'human' && c.humanFeat) o.featKeys.push(c.humanFeat);
    const has = f => o.featKeys.includes(f);
    o.init = o.mod.dex + (has('alert') ? pb : 0) + fx.init;
    o.initAdv = c.cls === 'fighter' && lvl >= 3;
    // HP
    const hd = cl.hd;
    let hp = hd + o.mod.con + (lvl - 1) * (hd / 2 + 1 + o.mod.con);
    if (sp.hpPerLv) hp += lvl;
    if (has('tough')) hp += 2 * lvl;
    if (c.cls === 'sorcerer' && lvl >= 3) hp += lvl;
    hp += +c.hpBonus || 0;
    o.maxHp = Math.max(lvl, Math.round(hp));
    o.hd = hd;
    // AC
    const ar = ARM.a;
    let ac; o.acNote = '';
    if (armored) {
      const dexCap = ar[4] === null ? o.mod.dex : ar[4] === 0 ? 0 : Math.min(ar[4], o.mod.dex);
      ac = ar[3] + dexCap + ARM.plus; o.acNote = ARM.n;
    } else {
      const opts = [[10 + o.mod.dex, 'Zırhsız']];
      if (cl.unarmored === 'con') opts.push([10 + o.mod.dex + o.mod.con, 'Zırhsız Savunma']);
      if (cl.unarmored === 'wis' && !c.shield) opts.push([10 + o.mod.dex + o.mod.wis, 'Zırhsız Savunma']);
      if (c.cls === 'sorcerer' && lvl >= 3) opts.push([10 + o.mod.dex + o.mod.cha, 'Ejder Dayanıklılığı']);
      if (c.mageArmor) opts.push([13 + o.mod.dex, 'Büyü Zırhı']);
      const best = opts.reduce((a, b) => b[0] > a[0] ? b : a);
      ac = best[0]; o.acNote = best[1];
    }
    if (SHD) ac += 2 + SHD.plus;
    if (ch.fs === 'defense' && armored) ac += 1;
    ac += (+c.acBonus || 0) + fx.ac;
    o.armor = ARM; o.shield = SHD;
    o.ac = ac;
    // Hız, görüş
    o.speed = sp.speed;
    if (c.species === 'elf' && c.lineage === 'wood') o.speed = 10.5;
    if (c.cls === 'monk' && lvl >= 2 && !armored && !c.shield) o.speed += 3;
    if (c.cls === 'barbarian' && lvl >= 5 && ar[2] !== 'h') o.speed += 3;
    o.speed += fx.speed;
    o.dv = sp.dv; if (c.species === 'elf' && c.lineage === 'drow') o.dv = 36;
    o.passive = 10 + o.skill.perception;

    // Saldırılar
    o.attacks = [];
    const isMonk = c.cls === 'monk';
    const crit = (cl.crit19 && lvl >= cl.crit19) ? 19 : 20; o.crit = crit;
    const wm = ['barbarian', 'fighter', 'paladin', 'ranger', 'rogue'].includes(c.cls);
    const monkDie = lvl >= 5 ? '1d8' : '1d6'; if (isMonk) o.monkDie = monkDie;
    const inv = arr(ch.inv);
    // Saldırı aksiyonunda kaç saldırı (Susamış Bıçak yalnızca pakt silahıyla)
    o.extraAttack = lvl >= 5 && (['barbarian', 'fighter', 'monk', 'paladin', 'ranger'].includes(c.cls) || (c.cls === 'warlock' && inv.includes('thirst') && inv.includes('blade'))) ? 2 : 1;
    const size = d => +String(d).split('d')[1] || 0;
    uniq(arr(c.weapons)).forEach(k => {
      const W = R.weaponOf(k); if (!W) return;
      const w = W.w;
      const ranged = w[3] === 'r', fin = w[6].includes('f');
      let ab = ranged ? 'dex' : (fin ? (o.mod.dex > o.mod.str ? 'dex' : 'str') : 'str');
      const monkW = isMonk && (w[2] === 's' || w[6].includes('l')) && !ranged;
      if (monkW && o.mod.dex > o.mod.str) ab = 'dex';
      if (!ranged && c.cls === 'warlock' && inv.includes('blade') && o.mod.cha > o.mod[ab]) ab = 'cha';
      const p = R.weaponProf(c, k);
      const atk = o.mod[ab] + (p ? pb : 0) + (ranged && ch.fs === 'archery' ? 2 : 0) + W.plus + fx.atk;
      let die = w[4], vers = w[9];
      if (monkW && size(die) < size(monkDie)) die = monkDie;
      if (monkW && vers && size(vers) <= size(die)) vers = null;
      let dm = o.mod[ab] + W.plus;
      const two = w[6].includes('2');
      if (ch.fs === 'dueling' && !ranged && !two) dm += 2;
      const a = { k, base: W.base, n: W.n, en: w[1], atk, die, dm, dt: w[5], ab, ranged, fin: ranged || fin, props: w[6], range: w[8] || (w[6].includes('r') ? '3 m' : '1,5 m'), mastery: wm ? w[7] : null, prof: p, gwf: ch.fs === 'gwf' && two, plus: W.plus };
      if (vers) a.vers = vers;
      if (W.xdmg) a.xdmg = W.xdmg;
      if (W.item) a.item = W.item;
      o.attacks.push(a);
    });
    // Silahsız vuruş
    if (isMonk) {
      const ab = o.mod.dex > o.mod.str ? 'dex' : 'str';
      o.attacks.push({ k: 'unarmed', n: 'Silahsız Vuruş', atk: o.mod[ab] + pb, die: monkDie, dm: o.mod[ab], dt: 'bludgeoning', ab, range: '1,5 m', prof: true });
    } else {
      o.attacks.push({ k: 'unarmed', n: 'Yumruk', atk: o.mod.str + pb, die: '', flat: 1 + o.mod.str, dm: 0, dt: 'bludgeoning', ab: 'str', range: '1,5 m', prof: true });
    }

    // Kaynaklar (sınırlı kullanım)
    o.res = [];
    o.feats = [];
    o.extraSpells = []; // tür soyundan gelen, hep hazır seviyeli büyüler
    o.free = {}; // büyü id -> slotsuz yapma hakkının kaynak anahtarı
    cl.feats.forEach(f => {
      if (f.lv > lvl) return;
      const F = Object.assign({ src: cl.n }, f);
      if (f.roll) F.roll = rollOf(f.roll, lvl, o.mod);
      if (f.asi && Object.keys(asi).length) F.d += ' Seçimin: ' + Object.keys(asi).map(a => D.ABN[a] + ' +' + asi[a]).join(', ') + '.';
      o.feats.push(F);
      if (f.res) o.res.push({ k: f.res.k, n: bare(f.n), max: f.res.max(lvl, o), rest: lvl >= 5 && f.res.rest5 ? f.res.rest5 : f.res.rest, short: f.res.short, pool: f.res.pool });
    });
    (cl.choices || []).forEach(q => {
      if (q.lv > lvl) return;
      const v = ch[q.k];
      const vals = Array.isArray(v) ? v : (v ? [v] : []);
      vals.forEach(x => { const opt = q.o.find(y => y[0] === x); if (opt) o.feats.push({ n: q.n.replace(/ \(.*\)/, '') + ': ' + opt[1], d: opt[2], src: cl.n }); });
    });
    // Tür özellikleri
    sp.t.forEach(t => o.feats.push({ n: t[0], d: t[1], src: sp.n }));
    const lineage = own(sp.lineages, c.lineage);
    if (lineage) {
      const L = lineage; o.feats.push({ n: L[0], d: L[1], src: sp.n });
      // Soyun 3. ve 5. seviye büyüleri: hep hazır, uzun dinlenmede bir kez slotsuz
      arr(L[3]).forEach(([L2, id, uses]) => {
        const s = own(D.SPELLS, id); if (L2 > lvl || !s) return;
        o.extraSpells.push(id); o.free[id] = 'lin-' + id;
        o.res.push({ k: 'lin-' + id, n: s.n + ' (soy)', max: uses === 'pb' ? pb : 1, rest: 'long' });
      });
    }
    arr(sp.later).forEach(f => {
      if (f.lv > lvl) return;
      o.feats.push({ n: f.n, d: f.d, src: sp.n });
      o.res.push({ k: f.k, n: f.n, max: 1, rest: 'long' });
    });
    if (c.species === 'dragonborn') {
      const A = own(D.DRAGON, c.ancestry) || D.DRAGON.red;
      o.breath = { dt: A[1], dc: 8 + o.mod.con + pb, dice: lvl >= 5 ? '2d10' : '1d10' };
      o.res.push({ k: 'breath', n: 'Nefes Silahı', max: pb, rest: 'long' });
    }
    if (c.species === 'goliath') {
      const G = own(D.GIANT, c.giant) || D.GIANT.stone;
      o.giant = G; o.res.push({ k: 'giant', n: 'Dev Soyu: ' + G[0], max: pb, rest: 'long' });
      o.feats.push({ n: 'Dev Soyu: ' + G[0], d: G[1], src: sp.n, roll: G[2] ? { dice: G[2].dice, dt: G[2].dt, label: G[0] + ' gücü' } : null });
    }
    if (c.species === 'orc') { o.res.push({ k: 'adren', n: 'Adrenalin Patlaması', max: pb, rest: 'short' }); o.res.push({ k: 'relent', n: 'Yılmaz Dayanıklılık', max: 1, rest: 'long' }); }
    if (c.species === 'dwarf') o.res.push({ k: 'stone', n: 'Taş Bilgisi', max: pb, rest: 'long' });
    if (c.species === 'human') o.res.push({ k: 'hinsp', n: 'Kahramanlık İlhamı', max: 1, rest: 'long' });
    o.featKeys.forEach(f => { const F = own(D.FEATS, f); if (F) o.feats.push({ n: F[0], d: F[1], src: f === bg.feat ? bg.n : sp.n }); });
    if (has('lucky')) o.res.push({ k: 'luck', n: 'Şans Puanı', max: pb, rest: 'long' });
    if (has('magic')) o.res.push({ k: 'mi', n: 'Büyüye Giriş (1. seviye büyü)', max: 1, rest: 'long' });

    // Büyü
    const cast = cl.cast;
    o.cast = null;
    const innateAb = ['int', 'wis', 'cha'].reduce((b, a) => (o.mod[a] > o.mod[b] ? a : b), 'int');
    o.innateAb = innateAb;
    const extraCantrips = [];
    const mi = c.mi || {};
    if (lineage) extraCantrips.push(...arr(lineage[2]));
    if (has('magic')) extraCantrips.push(...arr(mi.cantrips));
    o.bonusCantrips = uniq(extraCantrips).filter(id => own(D.SPELLS, id));
    o.miSpell = has('magic') && own(D.SPELLS, mi.spell) ? mi.spell : null;
    if (o.miSpell) o.free[o.miSpell] = 'mi';
    o.miList = has('magic') ? bg.list : null;
    if (cast) {
      const ab = cast.ab;
      let nC = cast.cantrips[lvl - 1];
      if ((c.cls === 'cleric' && ch.order === 'thaumaturge') || (c.cls === 'druid' && ch.order === 'magician')) nC += 1;
      const always = [];
      Object.keys(cl.always || {}).forEach(L => { if (+L <= lvl) always.push(...cl.always[L]); });
      const land = c.cls === 'druid' && own(cl.landSpells, ch.land);
      if (land) Object.keys(land).forEach(L => { if (+L <= lvl) always.push(...land[L]); });
      o.cast = {
        ab, dc: 8 + pb + o.mod[ab], atk: pb + o.mod[ab], type: cast.type,
        nCantrips: nC, nPrep: cast.prep[lvl - 1], maxLv: R.maxSlotLevel(cast.type, lvl),
        slots: R.slotTable(cast.type, lvl), always: uniq(always).filter(id => own(D.SPELLS, id))
      };
      Object.keys(FREE).forEach(id => { if (o.res.some(r => r.k === FREE[id])) o.free[id] = FREE[id]; });
    }
    o.innate = { ab: innateAb, dc: 8 + pb + o.mod[innateAb], atk: pb + o.mod[innateAb] };
    // Uzmanlık hakkı
    o.nExpertise = cl.feats.filter(f => f.lv <= lvl && f.expertise).reduce((s, f) => s + f.expertise, 0);
    // Seçilebilir beceri sayısı
    o.nSkills = cl.skills[0] + (sp.extraSkill || 0) + (has('skilled') ? 3 : 0) + cl.feats.filter(f => f.lv <= lvl && f.extraSkills).reduce((s, f) => s + f.extraSkills, 0) + (c.cls === 'barbarian' && lvl >= 3 ? 1 : 0);
    o.skillFrom = cl.skills[1] === 'any' || has('skilled') || sp.extraSkill || (c.cls === 'bard' && lvl >= 3) ? Object.keys(D.SKILLS) : cl.skills[1];
    o.sneak = c.cls === 'rogue' ? Math.ceil(lvl / 2) + 'd6' : null;
    o.rageDmg = c.cls === 'barbarian' ? 2 : 0;
    return o;
  };

  // Bir büyü için hangi yetenekle atılacağı (sınıf büyüsü mü, tür/feat büyüsü mü)
  R.spellCaster = function (c, o, id) {
    if (o.cast && (arr(c.cantrips).includes(id) || arr(c.spells).includes(id) || o.cast.always.includes(id))) return o.cast;
    return o.innate;
  };

  // ---------- Öneriler ve eksikler ----------
  const multiOf = (q, lvl) => (typeof q.multi === 'function' ? q.multi(lvl) : q.multi) || 0;
  const optOk = (q, lvl) => k => q.o.some(x => x[0] === k && (!x[3] || x[3] <= lvl));
  // Seçilebilecek listeler ve şu an geçerli seçimler (sihirbaz, eksik listesi ve otomatik doldurma aynı yerden bakar)
  R.pools = function (c, o) {
    o = o || R.compute(c);
    const P = {};
    const lock = o.bg.sk.concat(c.species === 'elf' && own(D.SKILLS, c.keen) ? [c.keen] : []);
    P.skills = o.skillFrom.filter(k => !lock.includes(k));
    P.skillsOn = uniq(arr(c.skills)).filter(k => P.skills.includes(k)).slice(0, o.nSkills);
    P.expertise = uniq([...lock, ...P.skillsOn]);
    P.expertiseOn = uniq(arr(c.expertise)).filter(k => P.expertise.includes(k)).slice(0, o.nExpertise);
    const all = Object.values(D.SPELLS);
    P.cantrips = []; P.cantripsOn = []; P.spells = []; P.spellsOn = [];
    if (o.cast) {
      P.cantrips = all.filter(s => s.lv === 0 && s.cls.includes(c.cls) && !o.bonusCantrips.includes(s.id) && !o.cast.always.includes(s.id)).map(s => s.id);
      P.cantripsOn = uniq(arr(c.cantrips)).filter(k => P.cantrips.includes(k)).slice(0, o.cast.nCantrips);
      P.spells = all.filter(s => s.lv >= 1 && s.lv <= o.cast.maxLv && s.cls.includes(c.cls) && !o.cast.always.includes(s.id) && s.id !== o.miSpell).map(s => s.id);
      P.spellsOn = uniq(arr(c.spells)).filter(k => P.spells.includes(k)).slice(0, o.cast.nPrep);
    }
    P.miCantrips = []; P.miCantripsOn = []; P.miSpells = []; P.miSpellOn = '';
    if (o.miList) {
      const mi = c.mi || {};
      P.miCantrips = all.filter(s => s.lv === 0 && s.cls.includes(o.miList)).map(s => s.id);
      P.miCantripsOn = uniq(arr(mi.cantrips)).filter(k => P.miCantrips.includes(k)).slice(0, 2);
      P.miSpells = all.filter(s => s.lv === 1 && s.cls.includes(o.miList)).map(s => s.id);
      P.miSpellOn = P.miSpells.includes(mi.spell) ? mi.spell : '';
    }
    return P;
  };

  // Henüz seçilmemiş şeyler, kısa Türkçe metinler. noName: ad kontrolü yapma
  R.missing = function (c, noName) {
    const o = R.compute(c), P = R.pools(c, o), m = [];
    const need = (max, pool, on, label) => { const n = Math.min(max, pool.length) - on.length; if (n > 0) m.push(n + ' ' + label); };
    if (!noName && !String(c.name || '').trim()) m.push('ad');
    if (o.sp.lineages && !own(o.sp.lineages, c.lineage)) m.push('soy');
    if (c.species === 'human' && (!D.HUMAN_FEATS.includes(c.humanFeat) || c.humanFeat === o.bg.feat)) m.push('insan yeteneği');
    if (o.lvl >= 4 && Object.values(o.asi).reduce((s, v) => s + v, 0) < 2) m.push('yetenek artışı');
    need(o.nSkills, P.skills, P.skillsOn, 'beceri');
    need(o.nExpertise, P.expertise, P.expertiseOn, 'uzmanlık');
    if (o.miList) {
      need(2, P.miCantrips, P.miCantripsOn, 'Büyüye Giriş cantrip\'i');
      if (!P.miSpellOn) m.push('Büyüye Giriş büyüsü');
    }
    if (o.cast) {
      need(o.cast.nCantrips, P.cantrips, P.cantripsOn, 'cantrip');
      need(o.cast.nPrep, P.spells, P.spellsOn, 'büyü');
    }
    (o.cl.choices || []).forEach(q => {
      if (q.lv > o.lvl) return;
      const name = bare(q.n).toLocaleLowerCase('tr'), v = (c.choices || {})[q.k], max = multiOf(q, o.lvl);
      if (!max) { if (!optOk(q, o.lvl)(v)) m.push(name); return; }
      const n = max - uniq(arr(v)).filter(optOk(q, o.lvl)).length;
      if (n > 0) m.push(n === max ? name : name + ' (' + n + ' eksik)');
    });
    return m;
  };

  // 4. seviye için önerilen yetenek artışı, ör. {str:2} ya da {str:1,con:1}
  R.defaultAsi = function (c) {
    const cl = own(D.CLASSES, c.cls) || D.CLASSES.fighter;
    const sc = {};
    for (const [a] of D.ABIL) sc[a] = (+(c.base || {})[a] || 10) + (+(c.bgPlus || {})[a] || 0);
    const order = Object.keys(cl.rec).sort((x, y) => cl.rec[y] - cl.rec[x]);
    let main = cl.cast && cl.cast.type !== 'half' ? cl.cast.ab : order[0];
    if (cl === D.CLASSES.fighter && sc.dex > sc.str) main = 'dex';
    const rest = order.filter(a => a !== main && sc[a] < 20);
    if (sc[main] >= 20) return rest.length ? (sc[rest[0]] <= 18 ? { [rest[0]]: 2 } : { [rest[0]]: 1, [rest[1] || rest[0]]: 1 }) : {};
    // Tek sayıya +1 yeter; kalan +1 başka bir tek sayıyı çifte tamamlar
    const odd = rest.find(a => sc[a] % 2);
    if (sc[main] % 2 && odd) return { [main]: 1, [odd]: 1 };
    if (sc[main] === 19) return { [main]: 1, [rest[0]]: 1 };
    return { [main]: 2 };
  };

  R.recommend = c => own(D.REC, c.cls) || D.REC.fighter;

  // Yalnızca eksikleri doldurur, geçerli seçimlere dokunmaz. c'yi değiştirir ve döndürür.
  R.autoFill = function (c) {
    const rec = R.recommend(c);
    const fill = (on, max, ...lists) => { const out = on.slice(); lists.forEach(l => l.forEach(k => { if (out.length < max && !out.includes(k)) out.push(k); })); return out; };
    const among = (list, pool) => arr(list).filter(k => pool.includes(k));
    c.choices = Object.assign({}, c.choices);
    let o = R.compute(c);
    // Tür seçimleri
    const lin = o.sp.lineages;
    if (lin && !own(lin, c.lineage)) c.lineage = arr(rec.lineage).find(k => own(lin, k)) || Object.keys(lin)[0];
    if (c.species === 'elf' && !D.SPECIES.elf.keen.includes(c.keen)) c.keen = 'perception';
    if (c.species === 'dragonborn' && !own(D.DRAGON, c.ancestry)) c.ancestry = 'red';
    if (c.species === 'goliath' && !own(D.GIANT, c.giant)) c.giant = 'stone';
    if (c.species === 'human' && (!D.HUMAN_FEATS.includes(c.humanFeat) || c.humanFeat === o.bg.feat)) c.humanFeat = arr(rec.humanFeat).concat(D.HUMAN_FEATS).find(k => k !== o.bg.feat && D.HUMAN_FEATS.includes(k));
    // Yetenek artışı
    if (o.lvl >= 4 && Object.values(o.asi).reduce((s, v) => s + v, 0) < 2) {
      if (!Object.keys(o.asi).length) c.asi = R.defaultAsi(c);
      else { // bir puan verilmiş, biri boşta
        const order = Object.keys(o.cl.rec).sort((x, y) => o.cl.rec[y] - o.cl.rec[x]);
        const a = order.find(x => o.score[x] % 2 && o.score[x] < 20) || order.find(x => o.score[x] < 20) || order[0];
        c.asi = Object.assign({}, o.asi); c.asi[a] = (c.asi[a] || 0) + 1;
      }
    }
    // Sınıf seçimleri
    (o.cl.choices || []).forEach(q => {
      if (q.lv > o.lvl) return;
      const ok = optOk(q, o.lvl), max = multiOf(q, o.lvl), want = arr((rec.ch || {})[q.k]).concat((rec.ch || {})[q.k] || []).filter(ok);
      const every = q.o.map(x => x[0]).filter(ok);
      if (max) c.choices[q.k] = fill(uniq(arr(c.choices[q.k])).filter(ok).slice(0, max), max, want, every);
      else if (!ok(c.choices[q.k])) c.choices[q.k] = want[0] || every[0];
    });
    // Beceriler, uzmanlık
    o = R.compute(c);
    let P = R.pools(c, o);
    c.skills = fill(P.skillsOn, o.nSkills, among(rec.skills, P.skills), P.skills);
    P = R.pools(c, o);
    c.expertise = fill(P.expertiseOn, o.nExpertise, among(rec.exp, P.expertise), among(rec.skills, P.expertise), P.expertise);
    // Büyüye Giriş
    if (o.miList) {
      const M = own(D.REC_MI, o.miList) || {}, have = o.bonusCantrips.filter(k => !P.miCantripsOn.includes(k)).concat(arr(c.cantrips));
      const top = arr((rec.spells || {})[1]).slice(0, 3).concat(o.cast ? o.cast.always : [], arr(c.spells));
      const free = P.miCantrips.filter(k => !have.includes(k));
      c.mi = {
        cantrips: fill(P.miCantripsOn, 2, among(M.cantrips, free), free, P.miCantrips),
        spell: P.miSpellOn || among(M.spells, P.miSpells).find(k => !top.includes(k)) || P.miSpells.find(k => !top.includes(k)) || P.miSpells[0]
      };
      o = R.compute(c); P = R.pools(c, o);
    } else if (!c.mi) c.mi = { cantrips: [], spell: '' };
    // Büyüler
    c.cantrips = P.cantripsOn; c.spells = P.spellsOn;
    if (o.cast) {
      c.cantrips = fill(P.cantripsOn, o.cast.nCantrips, among(rec.cantrips, P.cantrips), P.cantrips);
      const out = P.spellsOn.slice(), lvOf = k => D.SPELLS[k].lv, usable = P.spells.filter(k => !o.extraSpells.includes(k));
      const byLv = L => among((rec.spells || {})[L], usable).concat(usable.filter(k => lvOf(k) === L && !arr((rec.spells || {})[L]).includes(k)));
      // Üst seviyelerden o seviyedeki slot kadar, kalanı 1. seviyeden
      for (let L = o.cast.maxLv; L >= 2; L--) {
        let n = Math.min(o.cast.slots[L] || 2, Math.ceil(o.cast.nPrep / 2)) - out.filter(k => lvOf(k) === L).length;
        for (const k of byLv(L)) { if (n <= 0 || out.length >= o.cast.nPrep) break; if (!out.includes(k)) { out.push(k); n--; } }
      }
      const rest = []; for (let L = 1; L <= o.cast.maxLv; L++) rest.push(...byLv(L));
      c.spells = fill(out, o.cast.nPrep, rest, P.spells);
    }
    return c;
  };

  // ---------- Zar ----------
  R.rnd = function (n) {
    if (window.crypto && crypto.getRandomValues) {
      const a = new Uint32Array(1); const lim = Math.floor(0x100000000 / n) * n; let x;
      do { crypto.getRandomValues(a); x = a[0]; } while (x >= lim);
      return (x % n) + 1;
    }
    return Math.floor(Math.random() * n) + 1;
  };

  // "2d6+3", "1d8+wis", "1d10+lvl", "sneak". ctx: {mod:{}, lvl, pb, sneak}
  R.parse = function (expr, ctx) {
    ctx = ctx || {};
    let e = String(expr || '').replace(/\s+/g, '').toLowerCase();
    if (e === 'sneak') e = ctx.sneak || '1d6';
    const terms = []; let flat = 0;
    const re = /([+-]?)([^+-]+)/g; let m;
    while ((m = re.exec(e))) {
      const sg = m[1] === '-' ? -1 : 1, t = m[2];
      let mm;
      if ((mm = t.match(/^(\d*)d(\d+)$/))) terms.push({ n: +(mm[1] || 1) * sg, d: +mm[2] });
      else if (/^\d+$/.test(t)) flat += sg * +t;
      else if (typeof own(ctx.mod, t) === 'number') flat += sg * ctx.mod[t];
      else if (t === 'lvl') flat += sg * (ctx.lvl || 1);
      else if (t === 'pb') flat += sg * (ctx.pb || 2);
    }
    return { terms, flat };
  };

  // Hasar/serbest atış. opts: {crit, gwf}
  R.rollDice = function (expr, ctx, opts) {
    opts = opts || {};
    const p = R.parse(expr, ctx);
    const dice = []; let total = p.flat;
    p.terms.forEach(t => {
      const cnt = Math.min(100, Math.abs(t.n) * (opts.crit ? 2 : 1));
      const rs = [];
      for (let i = 0; i < cnt; i++) {
        let r = R.rnd(t.d);
        if (opts.gwf && r < 3) r = 3;
        rs.push(r);
      }
      const s = rs.reduce((a, b) => a + b, 0) * (t.n < 0 ? -1 : 1);
      total += s; dice.push({ d: t.d, r: rs, neg: t.n < 0 });
    });
    return { total, dice, flat: p.flat, expr: R.exprText(expr, ctx, opts.crit) };
  };
  R.exprText = function (expr, ctx, crit) {
    const p = R.parse(expr, ctx);
    let s = p.terms.map(t => (t.n < 0 ? '−' : '') + Math.abs(t.n) * (crit ? 2 : 1) + 'd' + t.d).join('+');
    if (p.flat) s += (s ? (p.flat > 0 ? '+' : '−') : (p.flat < 0 ? '−' : '')) + Math.abs(p.flat);
    return s || '0';
  };

  // d20 atışı. adv: 'adv' | 'dis' | ''
  R.d20 = function (bonus, adv, critOn) {
    const a = R.rnd(20), b = adv ? R.rnd(20) : null;
    let k = a;
    if (adv === 'adv') k = Math.max(a, b);
    if (adv === 'dis') k = Math.min(a, b);
    return { nat: k, rolls: b === null ? [a] : [a, b], total: k + bonus, bonus, adv: adv || '', crit: k >= (critOn || 20), fumble: k === 1 };
  };

  window.R = R;
})();
