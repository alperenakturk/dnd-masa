/* Karakter hesapları ve zar motoru */
(function () {
  const D = window.D;
  const R = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  R.mod = s => Math.floor((s - 10) / 2);
  R.sign = n => (n >= 0 ? '+' + n : '−' + Math.abs(n));
  R.PB = 2;

  R.blankChar = function () {
    return {
      id: 'c' + Math.random().toString(36).slice(2, 9), owner: null, ownerName: '', name: '', npc: false,
      cls: 'fighter', species: 'human', lineage: '', ancestry: 'red', giant: 'stone', bg: 'soldier', level: 1,
      base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 }, bgPlus: { str: 2, con: 1 },
      skills: [], expertise: [], keen: 'perception', humanFeat: 'tough', choices: {},
      mi: { cantrips: [], spell: '' }, cantrips: [], spells: [],
      armor: 'chainmail', shield: false, acBonus: 0, mageArmor: false,
      weapons: ['greatsword'], items: '', gold: 0,
      hp: { cur: null, temp: 0 }, hpBonus: 0, slots: {}, res: {}, toggles: {},
      death: { s: 0, f: 0 }, cond: [], insp: false, notes: '',
      avatar: { kind: 'gen', skin: 2, hair: 1, hairColor: 1, eyes: 0, mouth: 0, beard: 0, bg: 0 },
      v: 1
    };
  };

  function maxSlotLevel(type, lvl) {
    if (!type) return 0;
    if (type === 'full') return lvl >= 3 ? 2 : 1;
    if (type === 'half') return 1;
    if (type === 'pact') return lvl >= 3 ? 2 : 1;
    return 0;
  }
  R.slotTable = function (type, lvl) {
    if (type === 'full') return [null, { 1: 2 }, { 1: 3 }, { 1: 4, 2: 2 }][lvl];
    if (type === 'half') return [null, { 1: 2 }, { 1: 2 }, { 1: 3 }][lvl];
    if (type === 'pact') return [null, { 1: 1 }, { 1: 2 }, { 2: 2 }][lvl];
    return {};
  };

  R.weaponProf = function (c, k) {
    const w = D.WEAPONS[k]; if (!w) return false;
    const cl = D.CLASSES[c.cls];
    if (w[2] === 's') return true;
    if (cl.martial) return true;
    if (c.cls === 'cleric' && c.choices.order === 'protector') return true;
    if (c.cls === 'druid' && c.choices.order === 'warden') return true;
    if (c.cls === 'rogue') return /[fl]/.test(w[6]);
    if (c.cls === 'monk') return /l/.test(w[6]);
    return false;
  };

  R.compute = function (c) {
    const o = {};
    const lvl = clamp(+c.level || 1, 1, 3); o.lvl = lvl;
    const cl = D.CLASSES[c.cls] || D.CLASSES.fighter; o.cl = cl;
    const sp = D.SPECIES[c.species] || D.SPECIES.human; o.sp = sp;
    const bg = D.BGS[c.bg] || D.BGS.soldier; o.bg = bg;
    const pb = R.PB; o.pb = pb;
    o.score = {}; o.mod = {};
    for (const [a] of D.ABIL) {
      o.score[a] = clamp((+c.base[a] || 10) + (+(c.bgPlus || {})[a] || 0), 1, 20);
      o.mod[a] = R.mod(o.score[a]);
    }
    const ch = c.choices || {};
    // Beceriler
    const prof = new Set([...(bg.sk || []), ...(c.skills || [])]);
    if (c.species === 'elf' && c.keen) prof.add(c.keen);
    const exp = new Set((c.expertise || []).filter(s => prof.has(s)));
    o.prof = prof; o.exp = exp;
    o.skill = {};
    for (const k in D.SKILLS) {
      const ab = D.SKILLS[k][1];
      let b = o.mod[ab];
      if (prof.has(k)) b += exp.has(k) ? pb * 2 : pb;
      else if (c.cls === 'bard' && lvl >= 2) b += 1;
      if (((c.cls === 'cleric' && ch.order === 'thaumaturge') && (k === 'arcana' || k === 'religion')) ||
        ((c.cls === 'druid' && ch.order === 'magician') && (k === 'arcana' || k === 'nature'))) b += Math.max(1, o.mod.wis);
      o.skill[k] = b;
    }
    o.save = {};
    for (const [a] of D.ABIL) o.save[a] = o.mod[a] + (cl.saves.includes(a) ? pb : 0);
    o.saveProf = new Set(cl.saves);
    // Yetenekler (feat)
    o.featKeys = [bg.feat];
    if (c.species === 'human' && c.humanFeat) o.featKeys.push(c.humanFeat);
    const has = f => o.featKeys.includes(f);
    o.init = o.mod.dex + (has('alert') ? pb : 0);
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
    const ar = D.ARMOR[c.armor] || D.ARMOR.none;
    let ac; o.acNote = '';
    if (c.armor && c.armor !== 'none') {
      const dexCap = ar[4] === null ? o.mod.dex : ar[4] === 0 ? 0 : Math.min(ar[4], o.mod.dex);
      ac = ar[3] + dexCap; o.acNote = ar[0];
    } else {
      const opts = [[10 + o.mod.dex, 'Zırhsız']];
      if (cl.unarmored === 'con') opts.push([10 + o.mod.dex + o.mod.con, 'Zırhsız Savunma']);
      if (cl.unarmored === 'wis' && !c.shield) opts.push([10 + o.mod.dex + o.mod.wis, 'Zırhsız Savunma']);
      if (c.cls === 'sorcerer' && lvl >= 3) opts.push([10 + o.mod.dex + o.mod.cha, 'Ejder Dayanıklılığı']);
      if (c.mageArmor) opts.push([13 + o.mod.dex, 'Büyü Zırhı']);
      const best = opts.reduce((a, b) => b[0] > a[0] ? b : a);
      ac = best[0]; o.acNote = best[1];
    }
    if (c.shield && !cl.noShield) ac += 2;
    if (ch.fs === 'defense' && c.armor && c.armor !== 'none') ac += 1;
    ac += +c.acBonus || 0;
    o.ac = ac;
    // Hız, görüş
    o.speed = sp.speed;
    if (c.species === 'elf' && c.lineage === 'wood') o.speed = 10.5;
    if (c.cls === 'monk' && lvl >= 2 && (!c.armor || c.armor === 'none') && !c.shield) o.speed += 3;
    o.dv = sp.dv; if (c.species === 'elf' && c.lineage === 'drow') o.dv = 36;
    o.passive = 10 + o.skill.perception;

    // Saldırılar
    o.attacks = [];
    const isMonk = c.cls === 'monk';
    const crit = (cl.crit19 && lvl >= cl.crit19) ? 19 : 20; o.crit = crit;
    const wm = ['barbarian', 'fighter', 'paladin', 'ranger', 'rogue'].includes(c.cls);
    const seen = {};
    (c.weapons || []).forEach(k => {
      const w = D.WEAPONS[k]; if (!w || seen[k]) return; seen[k] = 1;
      const ranged = w[3] === 'r', fin = w[6].includes('f');
      let ab = ranged ? 'dex' : (fin ? (o.mod.dex > o.mod.str ? 'dex' : 'str') : 'str');
      const monkW = isMonk && (w[2] === 's' || w[6].includes('l')) && !ranged;
      if (monkW && o.mod.dex > o.mod.str) ab = 'dex';
      if (!ranged && (ch.inv || []).includes('blade') && o.mod.cha > o.mod[ab]) ab = 'cha';
      const p = R.weaponProf(c, k);
      let atk = o.mod[ab] + (p ? pb : 0) + (ranged && ch.fs === 'archery' ? 2 : 0);
      let die = w[4];
      if (monkW && (die === '1d4' || die === '1d6' && false)) die = '1d6';
      let dm = o.mod[ab];
      const two = w[6].includes('2');
      if (ch.fs === 'dueling' && !ranged && !two) dm += 2;
      const a = { k, n: w[0], en: w[1], atk, die, dm, dt: w[5], ab, ranged, range: w[8] || (w[6].includes('r') ? '3 m' : '1,5 m'), mastery: wm ? w[7] : null, prof: p, gwf: ch.fs === 'gwf' && two };
      if (w[9]) a.vers = w[9];
      o.attacks.push(a);
    });
    // Silahsız vuruş
    if (isMonk) {
      const ab = o.mod.dex > o.mod.str ? 'dex' : 'str';
      o.attacks.push({ k: 'unarmed', n: 'Silahsız Vuruş', atk: o.mod[ab] + pb, die: '1d6', dm: o.mod[ab], dt: 'bludgeoning', ab, range: '1,5 m', prof: true });
    } else {
      o.attacks.push({ k: 'unarmed', n: 'Yumruk', atk: o.mod.str + pb, die: '', flat: 1 + o.mod.str, dm: 0, dt: 'bludgeoning', ab: 'str', range: '1,5 m', prof: true });
    }

    // Kaynaklar (sınırlı kullanım)
    o.res = [];
    o.feats = [];
    cl.feats.forEach(f => {
      if (f.lv > lvl) return;
      o.feats.push(Object.assign({ src: cl.n }, f));
      if (f.res) o.res.push({ k: f.res.k, n: f.n.replace(/ \(.*\)/, ''), max: f.res.max(lvl, o), rest: f.res.rest, short: f.res.short, pool: f.res.pool });
    });
    (cl.choices || []).forEach(q => {
      if (q.lv > lvl) return;
      const v = ch[q.k];
      const vals = Array.isArray(v) ? v : (v ? [v] : []);
      vals.forEach(x => { const opt = q.o.find(y => y[0] === x); if (opt) o.feats.push({ n: q.n.replace(/ \(.*\)/, '') + ': ' + opt[1], d: opt[2], src: cl.n }); });
    });
    // Tür özellikleri
    sp.t.forEach(t => o.feats.push({ n: t[0], d: t[1], src: sp.n }));
    if (sp.lineages && c.lineage && sp.lineages[c.lineage]) {
      const L = sp.lineages[c.lineage]; o.feats.push({ n: L[0], d: L[1], src: sp.n });
    }
    if (c.species === 'dragonborn') {
      const A = D.DRAGON[c.ancestry] || D.DRAGON.red;
      o.breath = { dt: A[1], dc: 8 + o.mod.con + pb };
      o.res.push({ k: 'breath', n: 'Nefes Silahı', max: pb, rest: 'long' });
    }
    if (c.species === 'goliath') {
      const G = D.GIANT[c.giant] || D.GIANT.stone;
      o.giant = G; o.res.push({ k: 'giant', n: 'Dev Soyu: ' + G[0], max: pb, rest: 'long' });
      o.feats.push({ n: 'Dev Soyu: ' + G[0], d: G[1], src: sp.n, roll: G[2] ? { dice: G[2].dice, dt: G[2].dt, label: G[0] + ' gücü' } : null });
    }
    if (c.species === 'orc') { o.res.push({ k: 'adren', n: 'Adrenalin Patlaması', max: pb, rest: 'short' }); o.res.push({ k: 'relent', n: 'Yılmaz Dayanıklılık', max: 1, rest: 'long' }); }
    if (c.species === 'dwarf') o.res.push({ k: 'stone', n: 'Taş Bilgisi', max: pb, rest: 'long' });
    if (c.species === 'human') o.res.push({ k: 'hinsp', n: 'Kahramanlık İlhamı', max: 1, rest: 'long' });
    o.featKeys.forEach(f => { const F = D.FEATS[f]; if (F) o.feats.push({ n: F[0], d: F[1], src: f === bg.feat ? bg.n : sp.n }); });
    if (has('lucky')) o.res.push({ k: 'luck', n: 'Şans Puanı', max: pb, rest: 'long' });
    if (has('magic')) o.res.push({ k: 'mi', n: 'Büyüye Giriş (1. seviye büyü)', max: 1, rest: 'long' });

    // Büyü
    const cast = cl.cast;
    o.cast = null;
    const innateAb = ['int', 'wis', 'cha'].reduce((b, a) => (o.mod[a] > o.mod[b] ? a : b), 'int');
    o.innateAb = innateAb;
    const extraCantrips = [];
    if (sp.lineages && c.lineage && sp.lineages[c.lineage]) extraCantrips.push(...sp.lineages[c.lineage][2]);
    if (has('magic')) extraCantrips.push(...(c.mi.cantrips || []));
    o.bonusCantrips = [...new Set(extraCantrips)].filter(id => D.SPELLS[id]);
    o.miSpell = has('magic') && c.mi.spell && D.SPELLS[c.mi.spell] ? c.mi.spell : null;
    o.miList = has('magic') ? bg.list : null;
    if (cast) {
      const ab = cast.ab;
      let nC = cast.cantrips[lvl - 1];
      if ((c.cls === 'cleric' && ch.order === 'thaumaturge') || (c.cls === 'druid' && ch.order === 'magician')) nC += 1;
      const always = [];
      Object.keys(cl.always || {}).forEach(L => { if (+L <= lvl) always.push(...cl.always[L]); });
      if (c.cls === 'druid' && lvl >= 3 && ch.land) always.push(...(cl.landSpells[ch.land] || []));
      o.cast = {
        ab, dc: 8 + pb + o.mod[ab], atk: pb + o.mod[ab], type: cast.type,
        nCantrips: nC, nPrep: cast.prep[lvl - 1], maxLv: maxSlotLevel(cast.type, lvl),
        slots: R.slotTable(cast.type, lvl), always: always.filter(id => D.SPELLS[id])
      };
    }
    o.innate = { ab: innateAb, dc: 8 + pb + o.mod[innateAb], atk: pb + o.mod[innateAb] };
    // Uzmanlık hakkı
    o.nExpertise = cl.feats.filter(f => f.lv <= lvl && f.expertise).reduce((s, f) => s + f.expertise, 0);
    // Seçilebilir beceri sayısı
    o.nSkills = cl.skills[0] + (sp.extraSkill || 0) + (has('skilled') ? 3 : 0) + cl.feats.filter(f => f.lv <= lvl && f.extraSkills).reduce((s, f) => s + f.extraSkills, 0) + (c.cls === 'barbarian' && lvl >= 3 ? 1 : 0);
    o.skillFrom = cl.skills[1] === 'any' || has('skilled') || sp.extraSkill || (c.cls === 'bard' && lvl >= 3) ? Object.keys(D.SKILLS) : cl.skills[1];
    o.sneak = c.cls === 'rogue' ? (lvl >= 3 ? '2d6' : '1d6') : null;
    return o;
  };

  // Bir büyü için hangi yetenekle atılacağı (sınıf büyüsü mü, tür/feat büyüsü mü)
  R.spellCaster = function (c, o, id) {
    if (o.cast && (c.cantrips.includes(id) || c.spells.includes(id) || o.cast.always.includes(id))) return o.cast;
    return o.innate;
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

  // "2d6+3", "1d8+wis", "1d10+lvl", "sneak". ctx: {mod:{}, lvl, sneak}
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
      else if (ctx.mod && t in ctx.mod) flat += sg * ctx.mod[t];
      else if (t === 'lvl') flat += sg * (ctx.lvl || 1);
      else if (t === 'pb') flat += sg * 2;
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
