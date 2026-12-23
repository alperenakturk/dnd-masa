/* Kural verisi: D&D 2024 (SRD 5.2, CC BY 4.0) temel alınarak kısa, kendi cümlelerimizle yazıldı.
   Mesafeler metre: 1 kare = 1,5 m. Karakter seviyesi 1–5 (D.MAX_LEVEL). Yeterlik bonusu 1–4'te +2, 5'te +3 (R.pbOf).
   Özelliklerde: roll.dice5 / res.rest5 = 5. seviyeden itibaren geçerli değer. */
(function () {
  const D = {};
  D.MAX_LEVEL = 5;

  D.ABIL = [
    ['str', 'Güç', 'GÜÇ', 'Kas gücü: yakın dövüş, kaldırma, itme.'],
    ['dex', 'Çeviklik', 'ÇEV', 'Hız ve denge: menzilli silahlar, kaçma, gizlenme.'],
    ['con', 'Dayanıklılık', 'DAY', 'Sağlık ve dayanma gücü: daha çok can (HP).'],
    ['int', 'Zekâ', 'ZEK', 'Bilgi ve mantık: Sihirbaz büyüleri, araştırma.'],
    ['wis', 'Bilgelik', 'BİL', 'Sezgi ve algı: Rahip/Druid/Korucu büyüleri, fark etme.'],
    ['cha', 'Karizma', 'KAR', 'Kişilik gücü: ikna, Ozan/Paladin/Büyücü/Cadı büyüleri.']
  ];
  D.ABN = Object.fromEntries(D.ABIL.map(a => [a[0], a[1]]));
  D.ABS = Object.fromEntries(D.ABIL.map(a => [a[0], a[2]]));

  D.SKILLS = {
    acrobatics: ['Akrobasi', 'dex', 'Takla atma, dengede durma, kaçıp sıyrılma.'],
    animal: ['Hayvanlarla İlgilenme', 'wis', 'Hayvanı sakinleştirme, ata binme.'],
    arcana: ['Gizem Bilgisi (Arcana)', 'int', 'Büyüler ve büyülü şeyler hakkında bilgi.'],
    athletics: ['Atletizm', 'str', 'Tırmanma, yüzme, zıplama, güreşme.'],
    deception: ['Aldatma', 'cha', 'Yalan söyleme, kandırma.'],
    history: ['Tarih', 'int', 'Geçmiş olaylar, krallıklar, efsaneler.'],
    insight: ['Sezgi (Insight)', 'wis', 'Birinin yalan söyleyip söylemediğini anlama.'],
    intimidation: ['Gözdağı', 'cha', 'Korkutarak bir şey yaptırma.'],
    investigation: ['Araştırma', 'int', 'İpucu bulma, tuzağı çözme.'],
    medicine: ['Tıp', 'wis', 'Yaralıyı dengeye getirme, hastalığı anlama.'],
    nature: ['Doğa', 'int', 'Bitkiler, hayvanlar, hava hakkında bilgi.'],
    perception: ['Algı', 'wis', 'Görme, duyma, fark etme. En çok atılan zar.'],
    performance: ['Gösteri', 'cha', 'Şarkı, dans, oyunculuk.'],
    persuasion: ['İkna', 'cha', 'Kibarca ikna etme, pazarlık.'],
    religion: ['Din', 'int', 'Tanrılar, ayinler, kutsal semboller.'],
    sleight: ['El Çabukluğu', 'dex', 'Yankesicilik, gizlice bir şey alma.'],
    stealth: ['Gizlilik', 'dex', 'Sessizce hareket etme, saklanma.'],
    survival: ['Hayatta Kalma', 'wis', 'İz sürme, yön bulma, avlanma.']
  };

  D.DT = {
    acid: 'asit', bludgeoning: 'ezici', cold: 'soğuk', fire: 'ateş', force: 'kuvvet',
    lightning: 'yıldırım', necrotic: 'nekrotik', piercing: 'delici', poison: 'zehir',
    psychic: 'psişik', radiant: 'ışıltılı', slashing: 'kesici', thunder: 'gök gürültüsü', heal: 'iyileşme'
  };

  D.MASTERY = {
    cleave: ['Yarma', 'Vurunca yanındaki ikinci düşmana da silah zarı kadar hasar verebilirsin (turda 1).'],
    graze: ['Sıyırma', 'Iskalasan bile yetenek değerin kadar hasar verirsin.'],
    nick: ['Çentik', 'Hafif ikinci silahla ekstra saldırıyı bonus aksiyon harcamadan yaparsın.'],
    push: ['İtme', 'Vurduğun hedefi 3 m geri itebilirsin.'],
    sap: ['Sersemletme', 'Vurduğun hedef bir sonraki saldırısını dezavantajla yapar.'],
    slow: ['Yavaşlatma', 'Vurduğun hedefin hızı senin sıradaki turuna kadar 3 m düşer.'],
    topple: ['Devirme', 'Vurduğun hedef Dayanıklılık kurtarmasını geçemezse yere düşer.'],
    vex: ['Rahatsız Etme', 'Vurunca, aynı hedefe bir sonraki saldırın avantajlı olur.']
  };

  // k: kategori (s basit / m savaş), t: tür (m yakın / r menzilli)
  // p: özellikler: f finesse(çeviklik kullanılabilir) l hafif h ağır 2 iki el t fırlatılabilir v çok yönlü(iki elle daha güçlü) r uzun erim a cephane
  D.WEAPONS = {
    club: ['Sopa', 'Club', 's', 'm', '1d4', 'bludgeoning', 'l', 'slow'],
    dagger: ['Hançer', 'Dagger', 's', 'm', '1d4', 'piercing', 'flt', 'nick', '6/18 m'],
    greatclub: ['Büyük Sopa', 'Greatclub', 's', 'm', '1d8', 'bludgeoning', '2', 'push'],
    handaxe: ['El Baltası', 'Handaxe', 's', 'm', '1d6', 'slashing', 'lt', 'vex', '6/18 m'],
    javelin: ['Cirit', 'Javelin', 's', 'm', '1d6', 'piercing', 't', 'slow', '9/36 m'],
    lighthammer: ['Hafif Çekiç', 'Light Hammer', 's', 'm', '1d4', 'bludgeoning', 'lt', 'nick', '6/18 m'],
    mace: ['Topuz', 'Mace', 's', 'm', '1d6', 'bludgeoning', '', 'sap'],
    quarterstaff: ['Asa', 'Quarterstaff', 's', 'm', '1d6', 'bludgeoning', 'v', 'topple', null, '1d8'],
    sickle: ['Orak', 'Sickle', 's', 'm', '1d4', 'slashing', 'l', 'nick'],
    spear: ['Mızrak', 'Spear', 's', 'm', '1d6', 'piercing', 'tv', 'sap', '6/18 m', '1d8'],
    dart: ['Dart', 'Dart', 's', 'r', '1d4', 'piercing', 'ft', 'vex', '6/18 m'],
    lightcrossbow: ['Hafif Arbalet', 'Light Crossbow', 's', 'r', '1d8', 'piercing', '2a', 'slow', '24/96 m'],
    shortbow: ['Kısa Yay', 'Shortbow', 's', 'r', '1d6', 'piercing', '2a', 'vex', '24/96 m'],
    sling: ['Sapan', 'Sling', 's', 'r', '1d4', 'bludgeoning', 'a', 'slow', '9/36 m'],
    battleaxe: ['Savaş Baltası', 'Battleaxe', 'm', 'm', '1d8', 'slashing', 'v', 'topple', null, '1d10'],
    flail: ['Döven', 'Flail', 'm', 'm', '1d8', 'bludgeoning', '', 'sap'],
    glaive: ['Teber', 'Glaive', 'm', 'm', '1d10', 'slashing', 'h2r', 'graze'],
    greataxe: ['Büyük Balta', 'Greataxe', 'm', 'm', '1d12', 'slashing', 'h2', 'cleave'],
    greatsword: ['Büyük Kılıç', 'Greatsword', 'm', 'm', '2d6', 'slashing', 'h2', 'graze'],
    halberd: ['Kargı-Balta', 'Halberd', 'm', 'm', '1d10', 'slashing', 'h2r', 'cleave'],
    longsword: ['Uzun Kılıç', 'Longsword', 'm', 'm', '1d8', 'slashing', 'v', 'sap', null, '1d10'],
    maul: ['Gürz', 'Maul', 'm', 'm', '2d6', 'bludgeoning', 'h2', 'topple'],
    morningstar: ['Çivili Topuz', 'Morningstar', 'm', 'm', '1d8', 'piercing', '', 'sap'],
    rapier: ['Meç', 'Rapier', 'm', 'm', '1d8', 'piercing', 'f', 'vex'],
    scimitar: ['Pala', 'Scimitar', 'm', 'm', '1d6', 'slashing', 'fl', 'nick'],
    shortsword: ['Kısa Kılıç', 'Shortsword', 'm', 'm', '1d6', 'piercing', 'fl', 'vex'],
    warhammer: ['Savaş Çekici', 'Warhammer', 'm', 'm', '1d8', 'bludgeoning', 'v', 'push', null, '1d10'],
    warpick: ['Savaş Kazması', 'War Pick', 'm', 'm', '1d8', 'piercing', 'v', 'sap', null, '1d10'],
    whip: ['Kamçı', 'Whip', 'm', 'm', '1d4', 'slashing', 'fr', 'slow'],
    handcrossbow: ['El Arbaleti', 'Hand Crossbow', 'm', 'r', '1d6', 'piercing', 'la', 'vex', '9/36 m'],
    heavycrossbow: ['Ağır Arbalet', 'Heavy Crossbow', 'm', 'r', '1d10', 'piercing', 'h2a', 'push', '30/120 m'],
    longbow: ['Uzun Yay', 'Longbow', 'm', 'r', '1d8', 'piercing', 'h2a', 'slow', '45/180 m']
  };

  // [ad, ing, tür(l hafif/m orta/h ağır), taban AC, çeviklik sınırı(null=sınırsız, 0=yok)]
  D.ARMOR = {
    none: ['Zırh yok', '', '', 10, null],
    padded: ['Dolgulu Zırh', 'Padded', 'l', 11, null],
    leather: ['Deri Zırh', 'Leather', 'l', 11, null],
    studded: ['Çivili Deri Zırh', 'Studded Leather', 'l', 12, null],
    hide: ['Post Zırh', 'Hide', 'm', 12, 2],
    chainshirt: ['Zincir Gömlek', 'Chain Shirt', 'm', 13, 2],
    scale: ['Pul Zırh', 'Scale Mail', 'm', 14, 2],
    breastplate: ['Göğüslük', 'Breastplate', 'm', 14, 2],
    halfplate: ['Yarım Plaka', 'Half Plate', 'm', 15, 2],
    ringmail: ['Halka Zırh', 'Ring Mail', 'h', 14, 0],
    chainmail: ['Zincir Zırh', 'Chain Mail', 'h', 16, 0],
    splint: ['Lama Zırh', 'Splint', 'h', 17, 0],
    plate: ['Plaka Zırh', 'Plate', 'h', 18, 0]
  };

  const FS = [
    ['archery', 'Okçuluk', 'Menzilli silah saldırılarına +2.'],
    ['defense', 'Savunma', 'Zırh giyerken AC +1.'],
    ['dueling', 'Düello', 'Tek elle tek yakın dövüş silahı kullanırken hasara +2.'],
    ['gwf', 'Büyük Silah Dövüşü', 'İki elli silahla hasar zarında 1 veya 2 gelirse 3 sayılır.'],
    ['twf', 'İki Silah Dövüşü', 'İkinci hafif silahla yaptığın ekstra saldırıya da yetenek değerini eklersin.'],
    ['protection', 'Koruma', 'Kalkan tutarken yanındaki dosta yapılan saldırıyı tepkiyle zorlaştırırsın.']
  ];

  const tab = (...a) => lvl => a[Math.min(a.length, Math.max(1, lvl)) - 1]; // seviyeye göre değer
  const ASI = { lv: 4, n: 'Yetenek Artışı', d: 'Bir yeteneğine +2 ya da iki yeteneğine +1 eklersin (en çok 20).', asi: true };
  const XATK = { lv: 5, n: 'Ek Saldırı', d: 'Saldırı aksiyonunda bir yerine iki kez saldırırsın.' };

  D.CLASSES = {
    barbarian: {
      n: 'Barbar', en: 'Barbarian', hd: 12, saves: ['str', 'con'],
      d: 'Öfkeyle savaşan, çok canlı ve dayanıklı yakın dövüşçü.',
      skills: [2, ['animal', 'athletics', 'intimidation', 'nature', 'perception', 'survival']],
      prof: 'Hafif ve orta zırh, kalkan. Basit ve savaş silahları.', martial: true, armorMax: 'm',
      rec: { str: 15, con: 14, dex: 13, wis: 12, cha: 10, int: 8 },
      equip: { armor: 'none', shield: false, weapons: ['greataxe', 'handaxe'], items: ['4 El baltası', 'Kâşif çantası (ip, meşale, erzak)'], gold: 15 },
      unarmored: 'con',
      feats: [
        { lv: 1, n: 'Öfke (Rage)', d: 'Bonus aksiyonla öfkelen: Güç saldırılarına +2 hasar, kesici/delici/ezici hasarın yarısını alırsın. Büyü yapamazsın.', res: { k: 'rage', max: tab(2, 2, 3, 3, 3), rest: 'long', short: 1 }, toggle: 'raging' },
        { lv: 1, n: 'Zırhsız Savunma', d: 'Zırh giymezken AC = 10 + Çeviklik + Dayanıklılık (kalkan olabilir).' },
        { lv: 1, n: 'Silah Ustalığı', d: '2 silahın özel ustalık etkisini kullanırsın (silah satırında yazar). 4. seviyede 3 silah.' },
        { lv: 2, n: 'Tehlike Sezgisi', d: 'Çeviklik kurtarma atışlarında avantajın var.' },
        { lv: 2, n: 'Pervasız Saldırı', d: 'Bu tur Güç saldırıların avantajlı olur ama sana yapılan saldırılar da avantajlı olur.' },
        { lv: 3, n: 'İlkel Bilgi', d: 'Bir beceri daha seçersin; öfkeliyken bazı becerilerde Güç kullanabilirsin.' },
        { lv: 3, n: 'Çılgınlık (Berserker)', d: 'Öfkeliyken Pervasız Saldırı yaptığın turda ilk isabetine +2d6 hasar eklersin.', roll: { dice: '2d6', label: 'Çılgınlık hasarı' } },
        ASI, XATK,
        { lv: 5, n: 'Hızlı Hareket', d: 'Ağır zırh giymezken hızın +3 m.' }
      ],
      sub: 'Çılgın Yolu (Path of the Berserker)', wm: 2
    },
    bard: {
      n: 'Ozan', en: 'Bard', hd: 8, saves: ['dex', 'cha'],
      d: 'Müzik ve sözle büyü yapan, dostlarına ilham veren her işin ustası.',
      skills: [3, 'any'], prof: 'Hafif zırh. Basit silahlar. 3 müzik aleti.', armorMax: 'l',
      rec: { cha: 15, dex: 14, con: 13, wis: 12, int: 10, str: 8 },
      equip: { armor: 'leather', shield: false, weapons: ['dagger', 'dagger'], items: ['Müzik aleti (lavta)', 'Eğlence çantası'], gold: 19 },
      cast: { ab: 'cha', type: 'full', cantrips: [2, 2, 2, 3, 3], prep: [4, 5, 6, 7, 9] },
      feats: [
        { lv: 1, n: 'Ozan İlhamı', d: 'Bonus aksiyonla bir dosta ilham zarı (d6, 5. seviyede d8) verirsin; başarısız olan bir d20 atışına ekler.', res: { k: 'binsp', max: (l, c) => Math.max(1, c.mod.cha), rest: 'long', rest5: 'short' }, roll: { dice: '1d6', dice5: '1d8', label: 'Ozan İlhamı' } },
        { lv: 2, n: 'Uzmanlık', d: 'Seçtiğin 2 becerinde yeterlik bonusu iki kat sayılır.', expertise: 2 },
        { lv: 2, n: 'Her İşten Biraz', d: 'Yetkin olmadığın yetenek kontrollerine +1 eklersin.' },
        { lv: 3, n: 'Bilgi Koleji: Ek Beceriler', d: '3 beceri daha seçersin.', extraSkills: 3 },
        { lv: 3, n: 'Kesici Sözler', d: 'Tepkiyle bir Ozan İlhamı harcayıp düşmanın atışından ya da hasarından ilham zarını düşersin.', roll: { dice: '1d6', dice5: '1d8', label: 'Kesici Sözler' } },
        ASI,
        { lv: 5, n: 'İlham Kaynağı', d: 'Ozan İlhamı hakların kısa dinlenmede de dolar. İstersen bir büyü slotu harcayıp 1 hak geri alırsın.' }
      ],
      sub: 'Bilgi Koleji (College of Lore)'
    },
    cleric: {
      n: 'Rahip', en: 'Cleric', hd: 8, saves: ['wis', 'cha'],
      d: 'Tanrısının gücüyle iyileştiren ve koruyan, zırhlı büyücü.',
      skills: [2, ['history', 'insight', 'medicine', 'persuasion', 'religion']],
      prof: 'Hafif ve orta zırh, kalkan. Basit silahlar.', armorMax: 'm',
      rec: { wis: 15, con: 14, str: 13, cha: 12, dex: 10, int: 8 },
      equip: { armor: 'chainshirt', shield: true, weapons: ['mace'], items: ['Kutsal sembol', 'Rahip çantası'], gold: 7 },
      cast: { ab: 'wis', type: 'full', cantrips: [3, 3, 3, 4, 4], prep: [4, 5, 6, 7, 9] },
      choices: [{ lv: 1, k: 'order', n: 'Kutsal Düzen', o: [['protector', 'Koruyucu', 'Ağır zırh ve savaş silahları kullanabilirsin.'], ['thaumaturge', 'Mucizeci', '+1 cantrip; Gizem Bilgisi ve Din kontrollerine Bilgelik eklersin.']] }],
      feats: [
        { lv: 2, n: 'Kutsal Güç Kanalı', d: 'Tanrısal Kıvılcım (1d8+BİL iyileştir ya da hasar ver) veya Ölüleri Kovma. Kısa dinlenmede 1 geri gelir.', res: { k: 'cd', max: () => 2, rest: 'long', short: 1 }, roll: { dice: '1d8+wis', label: 'Tanrısal Kıvılcım', dt: 'radiant' } },
        { lv: 3, n: 'Yaşamın Müridi', d: 'İyileştirme büyülerin ekstra 2 + büyü seviyesi kadar iyileştirir.' },
        { lv: 3, n: 'Yaşamı Koru', d: 'Güç Kanalı harcayıp 9 m içindeki yaralı dostlara toplam 5 × seviye HP dağıtırsın (en fazla yarı canlarına kadar).' },
        ASI,
        { lv: 5, n: 'Ölüleri Yak', d: 'Ölüleri Kovma\'da başarısız olan ölüler Bilgelik değerin kadar d8 ışıltılı hasar da alır.', roll: { dice: '1d8', diceMod: 'wis', label: 'Ölüleri Yak', dt: 'radiant' } }
      ],
      sub: 'Yaşam Alanı (Life Domain)',
      always: { 3: ['aid', 'bless', 'cure-wounds', 'lesser-restoration'], 5: ['mass-healing-word', 'revivify'] }
    },
    druid: {
      n: 'Druid', en: 'Druid', hd: 8, saves: ['int', 'wis'],
      d: 'Doğanın büyüsünü kullanan, hayvan şekline girebilen bilge.',
      skills: [2, ['arcana', 'animal', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival']],
      prof: 'Hafif zırh, kalkan. Basit silahlar. Şifalı ot takımı.', armorMax: 'l',
      rec: { wis: 15, con: 14, dex: 13, int: 12, cha: 10, str: 8 },
      equip: { armor: 'leather', shield: true, weapons: ['sickle', 'quarterstaff'], items: ['Druid odağı', 'Şifalı ot takımı', 'Kâşif çantası'], gold: 9 },
      cast: { ab: 'wis', type: 'full', cantrips: [2, 2, 2, 3, 3], prep: [4, 5, 6, 7, 9] },
      choices: [
        { lv: 1, k: 'order', n: 'İlkel Düzen', o: [['magician', 'Büyücü', '+1 cantrip; Gizem Bilgisi ve Doğa kontrollerine Bilgelik eklersin.'], ['warden', 'Bekçi', 'Savaş silahları ve orta zırh kullanabilirsin.']] },
        { lv: 3, k: 'land', n: 'Toprak Türü', o: [['arid', 'Çöl', 'Her zaman hazır: Bulanıklık, Yakan Eller, Ateş Oku. 5. seviyede Ateş Topu.'], ['polar', 'Kutup', 'Her zaman hazır: Sis Bulutu, Kişi Tutma, Buz Işını. 5. seviyede Karla Karışık Fırtına.'], ['temperate', 'Ilıman', 'Her zaman hazır: Sisli Adım, Şok Dokunuşu, Uyku. 5. seviyede Şimşek.'], ['tropical', 'Tropik', 'Her zaman hazır: Asit Sıçratma, Hastalık Işını, Ağ. 5. seviyede Kokuşmuş Bulut.']] }
      ],
      feats: [
        { lv: 1, n: 'Druidce', d: 'Druidlerin gizli dilini bilirsin; Hayvanlarla Konuşma hep hazırdır.' },
        { lv: 2, n: 'Vahşi Şekil', d: 'Bonus aksiyonla bildiğin bir hayvana dönüşürsün. Kısa dinlenmede 1 geri gelir.', res: { k: 'ws', max: () => 2, rest: 'long', short: 1 } },
        { lv: 2, n: 'Vahşi Yoldaş', d: 'Vahşi Şekil hakkı harcayıp ruh hayvanı (familiar) çağırırsın.' },
        { lv: 3, n: 'Toprağın Yardımı', d: 'Vahşi Şekil hakkı harcayıp 3 m alanda düşmanlara 2d6 nekrotik hasar verir, bir dostu 2d6 iyileştirirsin.', roll: { dice: '2d6', label: 'Toprağın Yardımı', dt: 'necrotic' } },
        ASI,
        { lv: 4, n: 'Gelişmiş Vahşi Şekil', d: 'Artık 6 hayvan şekli bilirsin ve zorluğu (CR) ½ olanlara da dönüşebilirsin.' },
        { lv: 5, n: 'Vahşi Diriliş', d: 'Vahşi Şekil hakkın bittiyse büyü slotu harcayıp 1 hak alırsın. Günde 1 kez de bir hak karşılığı 1. seviye slot alırsın.', res: { k: 'wr', max: () => 1, rest: 'long' } }
      ],
      sub: 'Toprak Çemberi (Circle of the Land)',
      always: { 1: ['speak-with-animals'] },
      landSpells: {
        arid: { 3: ['blur', 'burning-hands', 'fire-bolt'], 5: ['fireball'] }, polar: { 3: ['fog-cloud', 'hold-person', 'ray-of-frost'], 5: ['sleet-storm'] },
        temperate: { 3: ['misty-step', 'shocking-grasp', 'sleep'], 5: ['lightning-bolt'] }, tropical: { 3: ['acid-splash', 'ray-of-sickness', 'web'], 5: ['stinking-cloud'] }
      }
    },
    fighter: {
      n: 'Savaşçı', en: 'Fighter', hd: 10, saves: ['str', 'con'],
      d: 'Her silahı ve zırhı kullanan, savaşın ustası. Başlamak için en kolay sınıf.',
      skills: [2, ['acrobatics', 'animal', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival']],
      prof: 'Tüm zırhlar, kalkan. Basit ve savaş silahları.', martial: true, armorMax: 'h',
      rec: { str: 15, con: 14, dex: 13, wis: 12, int: 10, cha: 8 },
      equip: { armor: 'chainmail', shield: false, weapons: ['greatsword', 'flail', 'javelin'], items: ['8 Cirit', 'Zindan çantası'], gold: 4 },
      choices: [{ lv: 1, k: 'fs', n: 'Dövüş Stili', o: FS }],
      feats: [
        { lv: 1, n: 'İkinci Soluk', d: 'Bonus aksiyonla 1d10 + seviye kadar iyileşirsin. Kısa dinlenmede 1 geri gelir.', res: { k: 'sw', max: tab(2, 2, 2, 3, 3), rest: 'long', short: 1 }, roll: { dice: '1d10+lvl', label: 'İkinci Soluk', heal: true } },
        { lv: 1, n: 'Silah Ustalığı', d: '3 silahın özel ustalık etkisini kullanırsın (4. seviyede 4 silah).' },
        { lv: 2, n: 'Atılım (Action Surge)', d: 'Turunda bir aksiyon daha yaparsın. Kısa dinlenmede yenilenir.', res: { k: 'as', max: () => 1, rest: 'short' } },
        { lv: 2, n: 'Taktik Zihin', d: 'Başarısız bir yetenek kontrolüne İkinci Soluk harcayıp 1d10 eklersin.', roll: { dice: '1d10', label: 'Taktik Zihin' } },
        { lv: 3, n: 'Gelişmiş Kritik', d: 'Saldırıda 19 veya 20 atınca kritik vuruş olur.' },
        { lv: 3, n: 'Olağanüstü Atlet', d: 'İnisiyatif ve Atletizm atışlarında avantajın var.' },
        ASI, XATK,
        { lv: 5, n: 'Taktik Kayma', d: 'İkinci Soluk kullanınca, fırsat saldırısı yemeden hızının yarısı kadar yürüyebilirsin.' }
      ],
      sub: 'Şampiyon (Champion)', crit19: 3
    },
    monk: {
      n: 'Keşiş', en: 'Monk', hd: 8, saves: ['str', 'dex'],
      d: 'Çıplak elle hızlı vuran, zırhsız ama çevik dövüş sanatçısı.',
      skills: [2, ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth']],
      prof: 'Zırh yok. Basit silahlar ve hafif savaş silahları.', armorMax: '',
      rec: { dex: 15, wis: 14, con: 13, str: 12, int: 10, cha: 8 },
      equip: { armor: 'none', shield: false, weapons: ['spear', 'dagger'], items: ['5 Hançer', 'Kâşif çantası'], gold: 11 },
      unarmored: 'wis', noShield: true,
      feats: [
        { lv: 1, n: 'Dövüş Sanatları', d: 'Silahsız vuruşun 1d6 (5. seviyede 1d8) + Çeviklik. Saldırdıktan sonra bonus aksiyonla bir silahsız vuruş daha yaparsın.' },
        { lv: 1, n: 'Zırhsız Savunma', d: 'Zırh ve kalkan yokken AC = 10 + Çeviklik + Bilgelik.' },
        { lv: 2, n: 'Keşiş Odağı', d: 'Odak puanı harca: Darbe Yağmuru (2 vuruş), Sabırlı Savunma, Rüzgâr Adımı. Kısa dinlenmede dolar.', res: { k: 'focus', max: l => l, rest: 'short' } },
        { lv: 2, n: 'Zırhsız Hareket', d: 'Zırhsızken hızın +3 m.' },
        { lv: 2, n: 'Doğaüstü Metabolizma', d: 'İnisiyatif atarken odak puanların dolar ve 1d6 + seviye iyileşirsin (uzun dinlenmede 1).', res: { k: 'um', max: () => 1, rest: 'long' }, roll: { dice: '1d6+lvl', label: 'Doğaüstü Metabolizma', heal: true } },
        { lv: 3, n: 'Saldırı Saptırma', d: 'Tepkiyle aldığın hasarı 1d10 + Çeviklik + seviye kadar azaltırsın.', roll: { dice: '1d10+dex+lvl', label: 'Saldırı Saptırma' } },
        { lv: 3, n: 'Açık El Tekniği', d: 'Darbe Yağmuru vuruşları hedefi devirebilir, itebilir ya da tepki almasını engelleyebilir.' },
        ASI,
        { lv: 4, n: 'Yavaş Düşüş', d: 'Düşünce tepkiyle düşme hasarını 5 × seviye kadar azaltırsın.' },
        XATK,
        { lv: 5, n: 'Sersemleten Vuruş', d: 'Turda bir kez isabet edince 1 odak puanı harca: hedef Dayanıklılık kurtarmasını geçemezse sıradaki turuna kadar sersemler. Geçerse hızı yarıya iner ve ona yapılan sonraki saldırı avantajlı olur.' }
      ],
      sub: 'Açık El Savaşçısı (Warrior of the Open Hand)'
    },
    paladin: {
      n: 'Paladin', en: 'Paladin', hd: 10, saves: ['wis', 'cha'],
      d: 'Yeminine bağlı, ağır zırhlı kutsal savaşçı. Vurur, iyileştirir.',
      skills: [2, ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion']],
      prof: 'Tüm zırhlar, kalkan. Basit ve savaş silahları.', martial: true, armorMax: 'h',
      rec: { str: 15, cha: 14, con: 13, wis: 12, dex: 10, int: 8 },
      equip: { armor: 'chainmail', shield: true, weapons: ['longsword', 'javelin'], items: ['6 Cirit', 'Kutsal sembol', 'Rahip çantası'], gold: 9 },
      cast: { ab: 'cha', type: 'half', cantrips: [0, 0, 0, 0, 0], prep: [2, 3, 4, 5, 6] },
      choices: [{ lv: 2, k: 'fs', n: 'Dövüş Stili', o: FS.filter(f => f[0] !== 'archery') }],
      feats: [
        { lv: 1, n: 'Şifa Eli', d: 'Bonus aksiyonla dokunduğun kişiyi havuzdan istediğin kadar iyileştirirsin (havuz: 5 × seviye).', res: { k: 'loh', max: l => 5 * l, rest: 'long', pool: true } },
        { lv: 1, n: 'Silah Ustalığı', d: '2 silahın özel ustalık etkisini kullanırsın.' },
        { lv: 2, n: 'Paladin Darbesi', d: 'Tanrısal Darbe her zaman hazır; günde 1 kez slotsuz yaparsın.', res: { k: 'ps', max: () => 1, rest: 'long' } },
        { lv: 3, n: 'Kutsal Güç Kanalı', d: 'Kutsal Algı veya Kutsal Silah için kullanılır (2 hak, kısa dinlenmede 1).', res: { k: 'cd', max: () => 2, rest: 'long', short: 1 } },
        { lv: 3, n: 'Kutsal Silah (Bağlılık)', d: 'Güç Kanalı ile silahın 10 dk parlar: saldırılarına Karizma eklersin.' },
        ASI, XATK,
        { lv: 5, n: 'Sadık Binek', d: 'Binek Çağır her zaman hazır; günde 1 kez slotsuz çağırırsın.', res: { k: 'fst', max: () => 1, rest: 'long' } }
      ],
      sub: 'Bağlılık Yemini (Oath of Devotion)',
      always: { 2: ['divine-smite'], 3: ['protection-from-evil-and-good', 'shield-of-faith'], 5: ['find-steed', 'aid', 'zone-of-truth'] }
    },
    ranger: {
      n: 'Korucu', en: 'Ranger', hd: 10, saves: ['str', 'dex'],
      d: 'Vahşi doğada iz süren, yay ve kılıçla avlanan, biraz büyü bilen avcı.',
      skills: [3, ['animal', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival']],
      prof: 'Hafif ve orta zırh, kalkan. Basit ve savaş silahları.', martial: true, armorMax: 'm',
      rec: { dex: 15, wis: 14, con: 13, str: 12, int: 10, cha: 8 },
      equip: { armor: 'studded', shield: false, weapons: ['scimitar', 'shortsword', 'longbow'], items: ['20 Ok, sadak', 'Druid odağı', 'Kâşif çantası'], gold: 7 },
      cast: { ab: 'wis', type: 'half', cantrips: [0, 0, 0, 0, 0], prep: [2, 3, 4, 5, 6] },
      choices: [
        { lv: 2, k: 'fs', n: 'Dövüş Stili', o: FS },
        { lv: 3, k: 'prey', n: 'Avcının Avı', o: [['colossus', 'Dev Avcısı', 'Canı eksik hedefe turda bir kez +1d8 hasar.'], ['horde', 'Sürü Kıran', 'Turda bir kez, hedefin yanındaki başka düşmana da saldırırsın.']] }
      ],
      feats: [
        { lv: 1, n: 'Gözde Düşman', d: 'Avcının İşareti her zaman hazır; 2 kez (5. seviyede 3) slotsuz yaparsın.', res: { k: 'fe', max: tab(2, 2, 2, 2, 3), rest: 'long' } },
        { lv: 1, n: 'Silah Ustalığı', d: '2 silahın özel ustalık etkisini kullanırsın.' },
        { lv: 2, n: 'Usta Kâşif', d: 'Bir becerinde uzmanlık kazanırsın, 2 dil daha bilirsin.', expertise: 1 },
        { lv: 3, n: 'Avcı Bilgisi', d: 'İşaretlediğin düşmanın bağışıklık, direnç ve zayıflıklarını bilirsin; GM\'e sor.' },
        ASI, XATK
      ],
      sub: 'Avcı (Hunter)',
      always: { 1: ['hunters-mark'] }
    },
    rogue: {
      n: 'Düzenbaz', en: 'Rogue', hd: 8, saves: ['dex', 'int'],
      d: 'Gizlenen, kilit açan ve fırsat bulunca ağır sinsi vuruş yapan becerikli.',
      skills: [4, ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'persuasion', 'sleight', 'stealth']],
      prof: 'Hafif zırh. Basit silahlar, hafif ya da finesse savaş silahları. Hırsız aletleri.', armorMax: 'l',
      rec: { dex: 15, con: 14, int: 13, wis: 12, cha: 10, str: 8 },
      equip: { armor: 'leather', shield: false, weapons: ['shortsword', 'dagger', 'shortbow'], items: ['20 Ok, sadak', 'Hırsız aletleri', 'Hırsız çantası'], gold: 8 },
      feats: [
        { lv: 1, n: 'Uzmanlık', d: 'Seçtiğin 2 becerinde yeterlik bonusu iki kat sayılır.', expertise: 2 },
        { lv: 1, n: 'Sinsi Saldırı', d: 'Avantajlıyken ya da hedefin yanında dostun varken finesse/menzilli silahla turda bir kez ekstra hasar.', roll: { dice: 'sneak', label: 'Sinsi Saldırı' } },
        { lv: 1, n: 'Hırsız Argosu', d: 'Suçluların gizli işaret dilini bilirsin.' },
        { lv: 1, n: 'Silah Ustalığı', d: '2 silahın özel ustalık etkisini kullanırsın.' },
        { lv: 2, n: 'Kurnaz Hareket', d: 'Koşma, Uzaklaşma veya Saklanma\'yı bonus aksiyonla yaparsın.' },
        { lv: 3, n: 'Sabit Nişan', d: 'Bu tur hiç hareket etmediysen bonus aksiyonla sonraki saldırını avantajlı yaparsın.' },
        { lv: 3, n: 'Hızlı Eller (Hırsız)', d: 'El Çabukluğu ve eşya kullanmayı bonus aksiyonla yaparsın; tırmanırken yavaşlamazsın.' },
        ASI,
        { lv: 5, n: 'Kurnaz Vuruş', d: 'Sinsi Saldırı\'dan 1d6 eksiltip bir etki eklersin: Zehirle (Dayanıklılık kurtarması, zehir takımı gerekir), Çelme (Çeviklik kurtarması ya da yere düşer) veya Geri Çekil (hızının yarısı, fırsat saldırısı yok). DC = 8 + Çeviklik + yeterlik.' },
        { lv: 5, n: 'Esrarengiz Kaçış', d: 'Gördüğün biri sana isabet edince tepkiyle hasarı yarıya indirirsin.' }
      ],
      sub: 'Hırsız (Thief)'
    },
    sorcerer: {
      n: 'Büyücü', en: 'Sorcerer', hd: 6, saves: ['con', 'cha'],
      d: 'Büyü kanında olan, büyülerini şekillendirebilen doğuştan büyücü.',
      skills: [2, ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion']],
      prof: 'Zırh yok. Basit silahlar.', armorMax: '',
      rec: { cha: 15, con: 14, dex: 13, wis: 12, int: 10, str: 8 },
      equip: { armor: 'none', shield: false, weapons: ['spear', 'dagger'], items: ['2 Hançer', 'Büyü odağı (kristal)', 'Zindan çantası'], gold: 28 },
      cast: { ab: 'cha', type: 'full', cantrips: [4, 4, 4, 5, 5], prep: [2, 4, 6, 7, 9] },
      choices: [{ lv: 2, k: 'meta', n: 'Metabüyü (2 seç)', multi: 2, o: [['quick', 'Hızlı Büyü', 'Aksiyonluk büyüyü bonus aksiyonla yaparsın (2 puan).'], ['twin', 'İkiz Büyü', 'Tek hedefli büyüyü ikinci hedefe de yaparsın (1 puan).'], ['careful', 'Dikkatli Büyü', 'Alan büyünden dostlarını korursun (1 puan).'], ['distant', 'Uzak Büyü', 'Büyünün menzilini ikiye katlarsın (1 puan).'], ['empower', 'Güçlü Büyü', 'Birkaç hasar zarını yeniden atarsın (1 puan).'], ['subtle', 'Sessiz Büyü', 'Büyüyü söz ve hareket olmadan yaparsın (1 puan).'], ['extended', 'Uzun Büyü', 'Süren büyünün süresini ikiye katlarsın; konsantrasyon kurtarmasında avantajlısın (1 puan).'], ['heightened', 'Yoğun Büyü', 'Bir hedef büyüne karşı kurtarmasını dezavantajla atar (2 puan).'], ['seeking', 'Arayan Büyü', 'Iskalayan büyü saldırını yeniden atarsın (1 puan).'], ['transmuted', 'Dönüşen Büyü', 'Hasar türünü asit, soğuk, ateş, yıldırım, zehir ya da gök gürültüsü yaparsın (1 puan).']] }],
      feats: [
        { lv: 1, n: 'Doğuştan Büyü', d: 'Bonus aksiyonla 1 dk boyunca büyü DC\'n +1 olur ve büyü saldırıların avantajlı olur.', res: { k: 'is', max: () => 2, rest: 'long' } },
        { lv: 2, n: 'Büyü Kaynağı', d: 'Büyü puanların var (seviye kadar). Puanı slota, slotu puana çevirebilirsin.', res: { k: 'sp', max: l => l, rest: 'long' } },
        { lv: 3, n: 'Ejder Dayanıklılığı', d: 'Her seviyede +1 HP. Zırhsızken AC = 10 + Çeviklik + Karizma.' },
        ASI,
        { lv: 5, n: 'Büyüsel Yenilenme', d: 'Kısa dinlenmede seviyenin yarısı kadar (2) büyü puanını geri alırsın (uzun dinlenmede 1).', res: { k: 'sr', max: () => 1, rest: 'long' } }
      ],
      sub: 'Ejder Büyücülüğü (Draconic Sorcery)',
      always: { 3: ['alter-self', 'chromatic-orb', 'command', 'dragons-breath'], 5: ['fear', 'fly'] }
    },
    warlock: {
      n: 'Cadı', en: 'Warlock', hd: 8, saves: ['wis', 'cha'],
      d: 'Güçlü bir varlıkla anlaşma yapmış; az ama kısa dinlenmede yenilenen büyüsü var.',
      skills: [2, ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion']],
      prof: 'Hafif zırh. Basit silahlar.', armorMax: 'l',
      rec: { cha: 15, con: 14, dex: 13, wis: 12, int: 10, str: 8 },
      equip: { armor: 'leather', shield: false, weapons: ['sickle', 'dagger'], items: ['2 Hançer', 'Büyü odağı (küre)', 'Kitap', 'Bilgin çantası'], gold: 15 },
      cast: { ab: 'cha', type: 'pact', cantrips: [2, 2, 2, 3, 3], prep: [2, 3, 4, 5, 6] },
      choices: [{
        lv: 1, k: 'inv', n: 'Ruhani Çağrılar', multi: tab(1, 3, 3, 3, 5), o: [
          ['agonizing', 'Acı Veren Patlama', 'Ruhani Patlama hasarına Karizma eklersin. (Seviye 2+)', 2],
          ['armor', 'Gölge Zırhı', 'İstediğin zaman Büyü Zırhı: AC 13 + Çeviklik.'],
          ['repelling', 'İten Patlama', 'Ruhani Patlama vurunca hedefi 3 m itersin. (Seviye 2+)', 2],
          ['devilsight', 'Şeytan Görüşü', 'Büyülü karanlıkta bile 36 m görürsün. (Seviye 2+)', 2],
          ['mind', 'Ruhani Zihin', 'Konsantrasyon kurtarmalarında avantajlısın.'],
          ['blade', 'Bıçak Paktı', 'Büyülü silah çağırırsın; saldırıda Karizma kullanırsın.'],
          ['chain', 'Zincir Paktı', 'Özel bir ruh hayvanı (familiar) çağırırsın.'],
          ['tome', 'Kitap Paktı', 'Gölgeler Kitabı: 3 cantrip ve 2 ritüel büyü daha.'],
          ['spear', 'Ruhani Mızrak', 'Ruhani Patlama\'nın menzili çok uzar (seviye başına +9 m). (Seviye 2+)', 2],
          ['vigor', 'İblis Dinçliği', 'Sahte Yaşam\'ı kendine slotsuz yaparsın; geçici HP hep en yüksek (12) gelir. (Seviye 2+)', 2],
          ['masks', 'Bin Yüzün Maskesi', 'Kılık Değiştirme\'yi slotsuz yaparsın. (Seviye 2+)', 2],
          ['visions', 'Sisli Görüntüler', 'Sessiz Görüntü\'yü slotsuz yaparsın. (Seviye 2+)', 2],
          ['leap', 'Öte Dünya Sıçrayışı', 'Zıplama\'yı kendine slotsuz yaparsın. (Seviye 2+)', 2],
          ['thirst', 'Susamış Bıçak', 'Pakt silahınla Saldırı aksiyonunda 2 kez saldırırsın. (Seviye 5+, Bıçak Paktı gerekir)', 5],
          ['smite', 'Ruhani Darbe', 'Pakt silahın vurunca pakt slotu harcayıp 1d8 + slot seviyesi kadar d8 kuvvet hasarı eklersin; hedef yere düşebilir. (Seviye 5+, Bıçak Paktı gerekir)', 5],
          ['ascend', 'Yükselen Adım', 'Havada Süzülme\'yi kendine slotsuz yaparsın. (Seviye 5+)', 5],
          ['shadows', 'Gölgelerle Bir', 'Loş ışıkta ya da karanlıkta Görünmezlik\'i kendine slotsuz yaparsın. (Seviye 5+)', 5],
          ['depths', 'Derinliklerin Armağanı', 'Su altında nefes alırsın, hızın kadar yüzersin. (Seviye 5+)', 5],
          ['forms', 'Sayısız Şeklin Ustası', 'Kendini Değiştir\'i slotsuz yaparsın. (Seviye 5+)', 5]
        ]
      }],
      feats: [
        { lv: 2, n: 'Büyülü Kurnazlık', d: '1 dakikalık ritüelle harcanan pakt slotlarının yarısını geri alırsın (uzun dinlenmede 1).', res: { k: 'mc', max: () => 1, rest: 'long' } },
        { lv: 3, n: 'Karanlığın Lütfu (İblis)', d: 'Bir düşmanı 0 HP\'ye indirince Karizma + seviye kadar geçici HP alırsın.' },
        ASI
      ],
      sub: 'İblis Patronu (Fiend Patron)',
      always: { 3: ['burning-hands', 'command', 'scorching-ray', 'suggestion'], 5: ['fireball', 'stinking-cloud'] }
    },
    wizard: {
      n: 'Sihirbaz', en: 'Wizard', hd: 6, saves: ['int', 'wis'],
      d: 'Büyüyü kitaplardan öğrenen, en geniş büyü listesine sahip bilgin.',
      skills: [2, ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion']],
      prof: 'Zırh yok. Basit silahlar.', armorMax: '',
      rec: { int: 15, con: 14, dex: 13, wis: 12, cha: 10, str: 8 },
      equip: { armor: 'none', shield: false, weapons: ['quarterstaff', 'dagger'], items: ['2 Hançer', 'Büyü kitabı', 'Cübbe', 'Bilgin çantası'], gold: 5 },
      cast: { ab: 'int', type: 'full', cantrips: [3, 3, 3, 4, 4], prep: [4, 5, 6, 7, 9] },
      feats: [
        { lv: 1, n: 'Ritüel Ustası', d: 'Ritüel büyülerini kitabından, hazırlamadan ve slot harcamadan yapabilirsin.' },
        { lv: 1, n: 'Büyüsel İyileşme', d: 'Kısa dinlenmede toplam seviyesi en fazla yarı seviyen (yukarı yuvarla) kadar slotu geri alırsın (günde 1).', res: { k: 'ar', max: () => 1, rest: 'long' } },
        { lv: 2, n: 'Bilgin', d: 'Bir bilgi becerisinde uzmanlık kazanırsın.', expertise: 1 },
        { lv: 3, n: 'Yıkım Bilgini', d: 'Yıkım (evocation) büyülerini kitabına daha kolay eklersin.' },
        { lv: 3, n: 'Güçlü Cantrip', d: 'Hasar cantrip\'in ıskalasa ya da hedef kurtarsa bile yarı hasar verir.' },
        ASI,
        { lv: 5, n: 'Büyü Ezberleme', d: 'Kısa dinlenmede hazır büyülerinden birini kitabındaki başka bir büyüyle değiştirirsin.' }
      ],
      sub: 'Yıkımcı (Evoker)'
    }
  };

  D.DRAGON = {
    black: ['Siyah', 'acid'], blue: ['Mavi', 'lightning'], brass: ['Pirinç', 'fire'], bronze: ['Bronz', 'lightning'],
    copper: ['Bakır', 'acid'], gold: ['Altın', 'fire'], green: ['Yeşil', 'poison'], red: ['Kırmızı', 'fire'],
    silver: ['Gümüş', 'cold'], white: ['Beyaz', 'cold']
  };

  D.GIANT = {
    cloud: ['Bulut', 'Bonus aksiyonla 9 m ışınlanırsın.', null],
    fire: ['Ateş', 'Vurduğun hedefe +1d10 ateş hasarı.', { dice: '1d10', dt: 'fire' }],
    frost: ['Buz', 'Vurduğun hedefe +1d6 soğuk hasar, hızı 3 m düşer.', { dice: '1d6', dt: 'cold' }],
    hill: ['Tepe', 'Vurduğun (Büyük ya da küçük) hedefi yere düşürürsün.', null],
    stone: ['Taş', 'Tepkiyle aldığın hasarı 1d12 + Dayanıklılık azaltırsın.', { dice: '1d12+con' }],
    storm: ['Fırtına', 'Sana vurana tepkiyle 1d8 gök gürültüsü hasarı.', { dice: '1d8', dt: 'thunder' }]
  };

  D.SPECIES = {
    human: {
      n: 'İnsan', en: 'Human', speed: 9, dv: 0, size: 'Orta',
      d: 'Her işe uyum sağlayan, çok yönlü ve hırslı.',
      t: [['Becerikli', 'Her uzun dinlenmeden sonra Kahramanlık İlhamı alırsın (bir atışı yeniden at).'], ['Yetenekli', 'Bir beceri daha seçersin.'], ['Çok Yönlü', 'Bir başlangıç yeteneği (feat) daha seçersin.']],
      extraSkill: 1, extraFeat: true
    },
    elf: {
      n: 'Elf', en: 'Elf', speed: 9, dv: 18, size: 'Orta',
      d: 'Uzun ömürlü, zarif, büyüye yakın orman ya da yeraltı halkı.',
      t: [['Karanlıkta Görme', 'Karanlıkta 18 m görürsün (renkleri gri görürsün).'], ['Peri Soyu', 'Büyülenmeye karşı kurtarmalarda avantajlısın.'], ['Keskin Duyular', 'Sezgi, Algı ya da Hayatta Kalma\'dan birinde yetkinsin.'], ['Trans', 'Uyumazsın; 4 saat meditasyon uzun dinlenme sayılır.']],
      lineages: { high: ['Yüce Elf', 'Hokkabazlık cantrip\'ini bilirsin. 3. seviyede Büyü Algıla, 5. seviyede Sisli Adım.', ['prestidigitation'], [[3, 'detect-magic'], [5, 'misty-step']]], wood: ['Orman Elfi', 'Hızın 10,5 m; Druid Sanatı cantrip\'ini bilirsin. 3. seviyede Uzun Adım, 5. seviyede İz Bırakmadan.', ['druidcraft'], [[3, 'longstrider'], [5, 'pass-without-trace']]], drow: ['Drow', 'Karanlıkta görmen 36 m; Dans Eden Işıklar\'ı bilirsin. 3. seviyede Peri Ateşi, 5. seviyede Karanlık.', ['dancing-lights'], [[3, 'faerie-fire'], [5, 'darkness']]] },
      keen: ['insight', 'perception', 'survival']
    },
    dwarf: {
      n: 'Cüce', en: 'Dwarf', speed: 9, dv: 36, size: 'Orta',
      d: 'Taş kadar sağlam, dağların altında yaşayan inatçı zanaatkâr.',
      t: [['Karanlıkta Görme', 'Karanlıkta 36 m görürsün.'], ['Cüce Direnci', 'Zehir hasarının yarısını alırsın; zehirlenmeye karşı avantajlısın.'], ['Cüce Sağlamlığı', 'Her seviyede +1 HP.'], ['Taş Bilgisi', 'Bonus aksiyonla 18 m içindeki taştan titreşimleri hissedersin (yeterlik bonusun kadar hak).']],
      hpPerLv: 1
    },
    halfling: {
      n: 'Buçukluk', en: 'Halfling', speed: 9, dv: 0, size: 'Küçük',
      d: 'Küçük, neşeli ve şaşırtıcı derecede şanslı.',
      t: [['Cesur', 'Korkmaya karşı kurtarmalarda avantajlısın.'], ['Çeviklik', 'Senden büyük yaratıkların arasından geçebilirsin.'], ['Şans', 'd20\'de 1 atarsan yeniden atarsın.'], ['Doğal Gizlilik', 'Senden büyük birinin arkasında saklanabilirsin.']]
    },
    gnome: {
      n: 'Gnom', en: 'Gnome', speed: 9, dv: 18, size: 'Küçük',
      d: 'Meraklı, mucit ve hilekâr küçük halk.',
      t: [['Karanlıkta Görme', 'Karanlıkta 18 m görürsün.'], ['Gnom Kurnazlığı', 'Zekâ, Bilgelik ve Karizma kurtarmalarında avantajlısın.']],
      lineages: { forest: ['Orman Gnomu', 'Küçük İllüzyon\'u bilirsin; hayvanlarla konuşabilirsin.', ['minor-illusion'], [[1, 'speak-with-animals', 'pb']]], rock: ['Kaya Gnomu', 'Onarma ve Hokkabazlık\'ı bilirsin; küçük mekanik oyuncaklar yaparsın.', ['mending', 'prestidigitation']] }
    },
    dragonborn: {
      n: 'Ejderdoğan', en: 'Dragonborn', speed: 9, dv: 18, size: 'Orta',
      d: 'Ejder kanı taşıyan, nefesiyle element püskürten gururlu savaşçı.',
      t: [['Ejder Soyu', 'Seçtiğin ejder türü nefesinin ve direncinin elementini belirler.'], ['Nefes Silahı', 'Bir saldırın yerine 4,5 m koni ya da 9 m çizgi: Çeviklik kurtarması, 1d10 hasar (5. seviyede 2d10; yeterlik bonusun kadar hak).'], ['Hasar Direnci', 'Soyunun elementinden yarı hasar alırsın.'], ['Karanlıkta Görme', 'Karanlıkta 18 m görürsün.']],
      later: [{ lv: 5, k: 'dfly', n: 'Ejder Uçuşu', d: 'Bonus aksiyonla 10 dk boyunca ruhani kanatların olur ve hızın kadar uçarsın (uzun dinlenmede 1).' }],
      ancestry: true
    },
    goliath: {
      n: 'Goliat', en: 'Goliath', speed: 10.5, dv: 0, size: 'Orta',
      d: 'Dev soyundan gelen, iri ve güçlü dağ halkı.',
      t: [['Dev Soyu', 'Seçtiğin dev türünün gücünü yeterlik bonusun kadar kullanırsın.'], ['Güçlü Yapı', 'Taşıma kapasiten büyüktür; tutulmaktan kurtulmada avantajlısın.']],
      later: [{ lv: 5, k: 'large', n: 'Dev Boyutu', d: 'Bonus aksiyonla 10 dk boyunca Büyük boya çıkarsın: Güç kontrollerinde avantaj, hız +3 m (uzun dinlenmede 1).' }],
      giant: true
    },
    orc: {
      n: 'Ork', en: 'Orc', speed: 9, dv: 36, size: 'Orta',
      d: 'Dayanıklı, kararlı ve yılmaz savaşçı halk.',
      t: [['Adrenalin Patlaması', 'Bonus aksiyonla koşarsın ve yeterlik bonusun kadar geçici HP alırsın (yeterlik bonusun kadar hak, kısa dinlenmede dolar).'], ['Karanlıkta Görme', 'Karanlıkta 36 m görürsün.'], ['Yılmaz Dayanıklılık', '0 HP\'ye düşünce 1 HP ile ayakta kalırsın (günde 1).']]
    },
    tiefling: {
      n: 'Tiefling', en: 'Tiefling', speed: 9, dv: 18, size: 'Orta',
      d: 'Alt düzlemlerin mirasını taşıyan, boynuzlu ve kuyruklu gizemli halk.',
      t: [['Karanlıkta Görme', 'Karanlıkta 18 m görürsün.'], ['Öteki Dünya Varlığı', 'Mucize İşaretleri cantrip\'ini bilirsin.']],
      lineages: { infernal: ['Cehennemî', 'Ateşe dirençlisin; Ateş Oku\'nu bilirsin. 3. seviyede Cehennem Karşılığı, 5. seviyede Karanlık.', ['fire-bolt', 'thaumaturgy'], [[3, 'hellish-rebuke'], [5, 'darkness']]], abyssal: ['Uçurum', 'Zehre dirençlisin; Zehir Püskürtme\'yi bilirsin. 3. seviyede Hastalık Işını, 5. seviyede Kişi Tutma.', ['poison-spray', 'thaumaturgy'], [[3, 'ray-of-sickness'], [5, 'hold-person']]], chthonic: ['Ölüler Diyarı', 'Nekrotik hasara dirençlisin; Ölü Dokunuşu\'nu bilirsin. 3. seviyede Sahte Yaşam, 5. seviyede Zayıflatma Işını.', ['chill-touch', 'thaumaturgy'], [[3, 'false-life'], [5, 'ray-of-enfeeblement']]] }
    }
  };

  D.FEATS = {
    alert: ['Uyanık', 'İnisiyatife yeterlik bonusunu eklersin; inisiyatifini istekli bir dostla değişebilirsin.'],
    magic: ['Büyüye Giriş', '2 cantrip ve 1 tane 1. seviye büyü öğrenirsin (o büyüyü günde 1 slotsuz yaparsın).'],
    savage: ['Vahşi Saldırgan', 'Turda bir kez silah hasar zarını iki kez atıp yükseğini seçersin.'],
    tough: ['Dayanıklı', 'Her seviyede +2 HP.'],
    lucky: ['Şanslı', 'Yeterlik bonusun kadar şans puanın var: bir d20 atışını avantajlı yap ya da sana saldırana dezavantaj ver.'],
    skilled: ['Becerikli', '3 beceri daha seçersin.']
  };
  D.HUMAN_FEATS = ['alert', 'tough', 'lucky', 'skilled', 'savage'];

  D.BGS = {
    acolyte: { n: 'Tapınak Yamağı', en: 'Acolyte', ab: ['int', 'wis', 'cha'], sk: ['insight', 'religion'], feat: 'magic', list: 'cleric', d: 'Bir tapınakta yetiştin; dualar ve ayinler bildiğin şeyler.', weapons: [], items: ['Kutsal sembol', 'Dua kitabı', 'Cübbe', 'Hat takımı'], gold: 8 },
    criminal: { n: 'Suçlu', en: 'Criminal', ab: ['dex', 'con', 'int'], sk: ['sleight', 'stealth'], feat: 'alert', d: 'Sokaklarda hırsızlıkla, kaçakçılıkla geçindin.', weapons: ['dagger'], items: ['2 Hançer', 'Hırsız aletleri', 'Levye', 'Gezgin kıyafeti'], gold: 16 },
    sage: { n: 'Bilge', en: 'Sage', ab: ['con', 'int', 'wis'], sk: ['arcana', 'history'], feat: 'magic', list: 'wizard', d: 'Yıllarını kütüphanelerde, eski kitaplarla geçirdin.', weapons: ['quarterstaff'], items: ['Tarih kitabı', 'Parşömen', 'Cübbe', 'Hat takımı'], gold: 8 },
    soldier: { n: 'Asker', en: 'Soldier', ab: ['str', 'dex', 'con'], sk: ['athletics', 'intimidation'], feat: 'savage', d: 'Bir orduda eğitim aldın, savaş meydanını tanırsın.', weapons: ['spear', 'shortbow'], items: ['20 Ok, sadak', 'Şifacı çantası', 'Oyun takımı', 'Gezgin kıyafeti'], gold: 14 }
  };

  // Büyüler. ct: A aksiyon, B bonus aksiyon, T tepki, D dakika. c: konsantrasyon.
  // atk: m yakın / r menzilli büyü saldırısı; save: kurtarma; dmg/dt hasar; heal iyileşme (+büyü değeri eğer hm);
  // up: slot başına artış; n: birden fazla ışın/ok; auto: otomatik isabet; th: geçici HP
  const SP = {};
  function S(id, n, en, lv, cls, o, d) { SP[id] = Object.assign({ id, n, en, lv, cls, d }, o); }
  // Cantrips
  S('acid-splash', 'Asit Sıçratma', 'Acid Splash', 0, ['sorcerer', 'wizard'], { ct: 'A', r: '18 m', save: 'dex', dmg: '1d6', dt: 'acid' }, '1,5 m yarıçaplı alana asit fırlatırsın. Kurtaramayan herkes hasar alır.');
  S('chill-touch', 'Ölü Dokunuşu', 'Chill Touch', 0, ['sorcerer', 'warlock', 'wizard'], { ct: 'A', r: 'Dokunma', atk: 'm', dmg: '1d10', dt: 'necrotic' }, 'Vurduğun hedef bir sonraki turuna kadar iyileşemez.');
  S('eldritch-blast', 'Ruhani Patlama', 'Eldritch Blast', 0, ['warlock'], { ct: 'A', r: '36 m', atk: 'r', dmg: '1d10', dt: 'force' }, 'Cadının imza büyüsü: uzağa saf güç ışını yollarsın. 5. seviyede 2 ışın.');
  S('fire-bolt', 'Ateş Oku', 'Fire Bolt', 0, ['sorcerer', 'wizard'], { ct: 'A', r: '36 m', atk: 'r', dmg: '1d10', dt: 'fire' }, 'Bir hedefe alev fırlatırsın. Yanıcı eşyaları tutuşturur.');
  S('poison-spray', 'Zehir Püskürtme', 'Poison Spray', 0, ['druid', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m', atk: 'r', dmg: '1d12', dt: 'poison' }, 'Zehirli bir sis bulutu fırlatırsın.');
  S('produce-flame', 'Alev Yarat', 'Produce Flame', 0, ['druid'], { ct: 'B', r: '18 m', atk: 'r', dmg: '1d8', dt: 'fire' }, 'Elinde ışık veren bir alev belirir; istersen onu bir hedefe fırlatırsın.');
  S('ray-of-frost', 'Buz Işını', 'Ray of Frost', 0, ['sorcerer', 'wizard'], { ct: 'A', r: '18 m', atk: 'r', dmg: '1d8', dt: 'cold' }, 'Buz gibi bir ışın: vurulan hedefin hızı 3 m düşer.');
  S('sacred-flame', 'Kutsal Alev', 'Sacred Flame', 0, ['cleric'], { ct: 'A', r: '18 m', save: 'dex', dmg: '1d8', dt: 'radiant' }, 'Hedefin üstüne ışıktan alev iner. Siper işe yaramaz.');
  S('shocking-grasp', 'Şok Dokunuşu', 'Shocking Grasp', 0, ['sorcerer', 'wizard'], { ct: 'A', r: 'Dokunma', atk: 'm', dmg: '1d8', dt: 'lightning' }, 'Elektrikli dokunuş: hedef bu tur fırsat saldırısı yapamaz.');
  S('vicious-mockery', 'Acımasız Alay', 'Vicious Mockery', 0, ['bard'], { ct: 'A', r: '18 m', save: 'wis', dmg: '1d6', dt: 'psychic' }, 'Büyülü bir hakaret: hedef bir sonraki saldırısını dezavantajla yapar.');
  S('shillelagh', 'Şillelah', 'Shillelagh', 0, ['druid'], { ct: 'B', r: 'Kendin' }, 'Sopan ya da asan 1 dk büyülenir: hasarı 1d8 (5. seviyede 1d10) olur ve saldırıda Bilgelik kullanırsın.');
  S('true-strike', 'Kesin Vuruş', 'True Strike', 0, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: 'Kendin' }, 'Silahınla saldırırken Güç/Çeviklik yerine büyü değerini kullanırsın. 5. seviyede +1d6 ışıltılı hasar.');
  S('guidance', 'Rehberlik', 'Guidance', 0, ['cleric', 'druid'], { ct: 'A', r: 'Dokunma', c: 1, roll: '1d4' }, 'Bir dost seçtiği beceriyle yaptığı kontrollere +1d4 ekler (1 dk).');
  S('resistance', 'Direnç', 'Resistance', 0, ['cleric', 'druid'], { ct: 'A', r: 'Dokunma', c: 1, roll: '1d4' }, 'Bir dost seçtiğin türden aldığı hasarı 1d4 azaltır (1 dk).');
  S('light', 'Işık', 'Light', 0, ['bard', 'cleric', 'sorcerer', 'wizard'], { ct: 'A', r: 'Dokunma' }, 'Bir nesne 1 saat boyunca meşale gibi parlar.');
  S('mage-hand', 'Büyülü El', 'Mage Hand', 0, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m' }, 'Havada süzülen hayalet bir el küçük eşyaları taşır, kapı açar.');
  S('minor-illusion', 'Küçük İllüzyon', 'Minor Illusion', 0, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m' }, 'Kısa bir ses ya da küçük bir hayali nesne yaratırsın.');
  S('prestidigitation', 'Hokkabazlık', 'Prestidigitation', 0, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '3 m' }, 'Küçük numaralar: mum yakma, temizleme, ısıtma, kıvılcım.');
  S('thaumaturgy', 'Mucize İşaretleri', 'Thaumaturgy', 0, ['cleric'], { ct: 'A', r: '9 m' }, 'Sesini gürleştirir, alevleri titretir, kapıları çarparsın.');
  S('druidcraft', 'Druid Sanatı', 'Druidcraft', 0, ['druid'], { ct: 'A', r: '9 m' }, 'Hava durumunu sezer, çiçek açtırır, küçük doğa etkileri yaratırsın.');
  S('spare-the-dying', 'Ölmekte Olanı Kurtar', 'Spare the Dying', 0, ['cleric', 'druid'], { ct: 'A', r: '4,5 m' }, '0 HP\'deki bir kişiyi dengeye getirirsin; artık ölüm zarı atmaz.');
  S('message', 'Mesaj', 'Message', 0, ['bard', 'druid', 'sorcerer', 'wizard'], { ct: 'A', r: '36 m' }, 'Uzaktaki birine fısıltıyla mesaj yollarsın; o da cevap verebilir.');
  S('mending', 'Onarma', 'Mending', 0, ['bard', 'cleric', 'druid', 'sorcerer', 'wizard'], { ct: '1 dk', r: 'Dokunma' }, 'Kırık bir eşyayı (zincir halkası, yırtık pelerin) tamir edersin.');
  S('dancing-lights', 'Dans Eden Işıklar', 'Dancing Lights', 0, ['bard', 'sorcerer', 'wizard'], { ct: 'A', r: '36 m', c: 1 }, 'Havada süzülen 4 ışık topu yaratırsın.');
  // 1. seviye
  S('bane', 'Lanet', 'Bane', 1, ['bard', 'cleric', 'warlock'], { ct: 'A', r: '9 m', c: 1, save: 'cha', roll: '1d4' }, '3 düşman, kurtaramazsa saldırı ve kurtarma atışlarından 1d4 düşer.');
  S('bless', 'Kutsama', 'Bless', 1, ['cleric', 'paladin'], { ct: 'A', r: '9 m', c: 1, roll: '1d4' }, '3 dost, saldırı ve kurtarma atışlarına +1d4 ekler (1 dk).');
  S('burning-hands', 'Yakan Eller', 'Burning Hands', 1, ['sorcerer', 'wizard'], { ct: 'A', r: '4,5 m koni', save: 'dex', dmg: '3d6', dt: 'fire', up: '1d6', half: 1 }, 'Parmak uçlarından alev yelpazesi: konideki herkes yanar. Kurtaran yarı hasar alır.');
  S('charm-person', 'Kişi Büyüleme', 'Charm Person', 1, ['bard', 'druid', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m', save: 'wis' }, 'Bir insansı kurtaramazsa 1 saat seni dostu sanır.');
  S('command', 'Emir', 'Command', 1, ['bard', 'cleric', 'paladin'], { ct: 'A', r: '18 m', save: 'wis' }, 'Tek kelimelik bir emir verirsin: "Kaç!", "Yat!", "Bırak!"');
  S('cure-wounds', 'Yara İyileştirme', 'Cure Wounds', 1, ['bard', 'cleric', 'druid', 'paladin', 'ranger'], { ct: 'A', r: 'Dokunma', heal: '2d8', hm: 1, up: '2d8' }, 'Dokunduğun kişi 2d8 + büyü değerin kadar iyileşir.');
  S('detect-magic', 'Büyü Algıla', 'Detect Magic', 1, ['bard', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: 'Kendin', c: 1, rit: 1 }, '9 m içindeki büyüleri sezersin. Ritüel olarak slotsuz yapılabilir.');
  S('disguise-self', 'Kılık Değiştirme', 'Disguise Self', 1, ['bard', 'sorcerer', 'wizard'], { ct: 'A', r: 'Kendin' }, '1 saat boyunca görünüşünü başka biri gibi değiştirirsin.');
  S('divine-favor', 'Tanrısal Lütuf', 'Divine Favor', 1, ['paladin'], { ct: 'B', r: 'Kendin', dmg: '1d4', dt: 'radiant' }, '1 dk boyunca silah vuruşlarına +1d4 ışıltılı hasar eklersin.');
  S('divine-smite', 'Tanrısal Darbe', 'Divine Smite', 1, ['paladin'], { ct: 'B', r: 'Kendin', dmg: '2d8', dt: 'radiant', up: '1d8' }, 'Bir yakın dövüş isabetinden hemen sonra: +2d8 ışıltılı hasar (ölü ve iblise +1d8).');
  S('entangle', 'Dolaşma', 'Entangle', 1, ['druid', 'ranger'], { ct: 'A', r: '27 m', c: 1, save: 'str' }, '6 m karelik alanda sarmaşıklar çıkar; kurtaramayanlar bağlanır.');
  S('faerie-fire', 'Peri Ateşi', 'Faerie Fire', 1, ['bard', 'druid'], { ct: 'A', r: '18 m', c: 1, save: 'dex' }, 'Alandaki yaratıklar parlar; onlara yapılan saldırılar avantajlı olur.');
  S('false-life', 'Sahte Yaşam', 'False Life', 1, ['sorcerer', 'wizard'], { ct: 'A', r: 'Kendin', th: '2d4+4', up: '5' }, 'Kendine 2d4 + 4 geçici HP verirsin.');
  S('feather-fall', 'Tüy Düşüşü', 'Feather Fall', 1, ['bard', 'sorcerer', 'wizard'], { ct: 'T', r: '18 m' }, 'Düşen 5 kişi tüy gibi yavaşça süzülür, hasar almaz.');
  S('fog-cloud', 'Sis Bulutu', 'Fog Cloud', 1, ['druid', 'ranger', 'sorcerer', 'wizard'], { ct: 'A', r: '36 m', c: 1 }, '6 m yarıçaplı yoğun bir sis yaratırsın; içerisi görünmez.');
  S('goodberry', 'Bereketli Böğürtlen', 'Goodberry', 1, ['druid', 'ranger'], { ct: 'A', r: 'Kendin' }, '10 böğürtlen: her biri 1 HP iyileştirir ve bir günlük besindir.');
  S('guiding-bolt', 'Yol Gösteren Işık', 'Guiding Bolt', 1, ['cleric'], { ct: 'A', r: '36 m', atk: 'r', dmg: '4d6', dt: 'radiant', up: '1d6' }, 'Işık oku: vurulan hedefe yapılan sonraki saldırı avantajlı olur.');
  S('healing-word', 'İyileştiren Söz', 'Healing Word', 1, ['bard', 'cleric', 'druid'], { ct: 'B', r: '18 m', heal: '2d4', hm: 1, up: '2d4' }, 'Uzaktaki bir dostu bonus aksiyonla 2d4 + büyü değerin kadar iyileştirirsin.');
  S('hellish-rebuke', 'Cehennem Karşılığı', 'Hellish Rebuke', 1, ['warlock'], { ct: 'T', r: '18 m', save: 'dex', dmg: '2d10', dt: 'fire', up: '1d10', half: 1 }, 'Sana hasar verene tepkiyle alevler fırlatırsın.');
  S('heroism', 'Kahramanlık', 'Heroism', 1, ['bard', 'paladin'], { ct: 'A', r: 'Dokunma', c: 1 }, 'Bir dost korkmaz ve her turu büyü değerin kadar geçici HP alır.');
  S('hunters-mark', 'Avcının İşareti', "Hunter's Mark", 1, ['ranger'], { ct: 'B', r: '27 m', c: 1, dmg: '1d6', dt: 'force' }, 'Bir hedefi işaretlersin: ona her vuruşunda +1d6 kuvvet hasarı.');
  S('inflict-wounds', 'Yara Açma', 'Inflict Wounds', 1, ['cleric'], { ct: 'A', r: 'Dokunma', save: 'con', dmg: '2d10', dt: 'necrotic', up: '1d10', half: 1 }, 'Dokunduğun hedefe ölüm enerjisi akıtırsın.');
  S('mage-armor', 'Büyü Zırhı', 'Mage Armor', 1, ['sorcerer', 'wizard'], { ct: 'A', r: 'Dokunma' }, 'Zırhsız biri 8 saat boyunca AC 13 + Çeviklik olur. (Kağıtta AC ayarından aç.)');
  S('magic-missile', 'Büyülü Ok', 'Magic Missile', 1, ['sorcerer', 'wizard'], { ct: 'A', r: '36 m', auto: 1, cnt: 3, dmg: '1d4+1', dt: 'force', upn: 1 }, '3 parlak ok asla ıskalamaz; her biri 1d4 + 1 kuvvet hasarı.');
  S('protection-from-evil-and-good', 'Kötülükten Korunma', 'Protection from Evil and Good', 1, ['cleric', 'druid', 'paladin', 'warlock', 'wizard'], { ct: 'A', r: 'Dokunma', c: 1 }, 'İblis, ölü, peri gibi yaratıkların saldırıları dokunduğun kişiye dezavantajlı olur.');
  S('sanctuary', 'Sığınak', 'Sanctuary', 1, ['cleric'], { ct: 'B', r: '9 m', save: 'wis' }, 'Korunan kişiye saldırmak isteyen önce Bilgelik kurtarması geçmeli.');
  S('shield', 'Kalkan', 'Shield', 1, ['sorcerer', 'wizard'], { ct: 'T', r: 'Kendin' }, 'Vurulmak üzereyken tepkiyle AC\'ne +5 (sonraki turuna kadar).');
  S('shield-of-faith', 'İnanç Kalkanı', 'Shield of Faith', 1, ['cleric', 'paladin'], { ct: 'B', r: '18 m', c: 1 }, 'Bir dostun AC\'si 10 dk boyunca +2 olur.');
  S('sleep', 'Uyku', 'Sleep', 1, ['bard', 'sorcerer', 'wizard'], { ct: 'A', r: '18 m', c: 1, save: 'wis' }, '1,5 m alandaki yaratıklar kurtaramazsa sersemler, sonra uykuya dalar.');
  S('thunderwave', 'Gök Gürültüsü Dalgası', 'Thunderwave', 1, ['bard', 'druid', 'sorcerer', 'wizard'], { ct: 'A', r: '4,5 m küp', save: 'con', dmg: '2d8', dt: 'thunder', up: '1d8', half: 1 }, 'Gürleyen bir dalga: kurtaramayanlar hasar alır ve 3 m itilir.');
  S('expeditious-retreat', 'Hızlı Kaçış', 'Expeditious Retreat', 1, ['sorcerer', 'warlock', 'wizard'], { ct: 'B', r: 'Kendin', c: 1 }, '10 dk boyunca her tur bonus aksiyonla koşabilirsin.');
  S('speak-with-animals', 'Hayvanlarla Konuşma', 'Speak with Animals', 1, ['bard', 'druid', 'ranger', 'warlock'], { ct: 'A', r: 'Kendin', rit: 1 }, '10 dk boyunca hayvanlarla konuşabilirsin.');
  S('comprehend-languages', 'Dilleri Anlama', 'Comprehend Languages', 1, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: 'Kendin', rit: 1 }, '1 saat boyunca duyduğun ve okuduğun her dili anlarsın.');
  S('identify', 'Tanımlama', 'Identify', 1, ['bard', 'wizard'], { ct: '1 dk', r: 'Dokunma', rit: 1 }, 'Dokunduğun büyülü eşyanın ne işe yaradığını öğrenirsin.');
  S('find-familiar', 'Ruh Hayvanı Çağır', 'Find Familiar', 1, ['wizard'], { ct: '1 sa', r: '3 m', rit: 1 }, 'Kedi, baykuş gibi sana yardım eden bir ruh hayvanı çağırırsın.');
  S('searing-smite', 'Kavurucu Darbe', 'Searing Smite', 1, ['paladin'], { ct: 'B', r: 'Kendin', dmg: '1d6', dt: 'fire', up: '1d6' }, 'Vuruşundan sonra: +1d6 ateş hasarı ve hedef her tur yanmaya devam eder.');
  S('thunderous-smite', 'Gürleyen Darbe', 'Thunderous Smite', 1, ['paladin'], { ct: 'B', r: 'Kendin', dmg: '2d6', dt: 'thunder', up: '1d6' }, 'Vuruşundan sonra: +2d6 gök gürültüsü hasarı; hedef 3 m itilip yere düşebilir.');
  // 2. seviye
  S('aid', 'Yardım', 'Aid', 2, ['bard', 'cleric', 'druid', 'paladin', 'ranger'], { ct: 'A', r: '9 m' }, '3 dostun hem maksimum hem mevcut HP\'si 8 saat boyunca +5 olur.');
  S('blur', 'Bulanıklık', 'Blur', 2, ['sorcerer', 'wizard'], { ct: 'A', r: 'Kendin', c: 1 }, 'Bedenin bulanıklaşır; sana yapılan saldırılar dezavantajlı olur.');
  S('darkness', 'Karanlık', 'Darkness', 2, ['sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '18 m', c: 1 }, '4,5 m yarıçaplı büyülü karanlık; normal görüş işlemez.');
  S('flaming-sphere', 'Alevli Küre', 'Flaming Sphere', 2, ['druid', 'sorcerer', 'wizard'], { ct: 'A', r: '18 m', c: 1, save: 'dex', dmg: '2d6', dt: 'fire', up: '1d6', half: 1 }, 'Yuvarlanan bir ateş küresi: yanına gelenleri yakar, bonus aksiyonla yönetirsin.');
  S('heat-metal', 'Metali Isıt', 'Heat Metal', 2, ['bard', 'druid'], { ct: 'A', r: '18 m', c: 1, dmg: '2d8', dt: 'fire', up: '1d8', auto: 1 }, 'Bir metal eşyayı kızgın hale getirirsin; tutan ya da giyen yanar.');
  S('hold-person', 'Kişi Tutma', 'Hold Person', 2, ['bard', 'cleric', 'druid', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '18 m', c: 1, save: 'wis' }, 'Bir insansı kurtaramazsa felç olur; ona yakından vuruşlar kritik olur.');
  S('invisibility', 'Görünmezlik', 'Invisibility', 2, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: 'Dokunma', c: 1 }, 'Dokunduğun kişi 1 saat görünmez olur; saldırınca ya da büyü yapınca biter.');
  S('lesser-restoration', 'Küçük Onarım', 'Lesser Restoration', 2, ['bard', 'cleric', 'druid', 'paladin', 'ranger'], { ct: 'B', r: 'Dokunma' }, 'Körlük, sağırlık, felç ya da zehirlenmeyi sona erdirirsin.');
  S('magic-weapon', 'Büyülü Silah', 'Magic Weapon', 2, ['paladin', 'ranger', 'sorcerer', 'wizard'], { ct: 'B', r: 'Dokunma' }, 'Bir silah 1 saat boyunca +1 büyülü olur (saldırı ve hasara +1).');
  S('mirror-image', 'Ayna Görüntüsü', 'Mirror Image', 2, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: 'Kendin' }, '3 hayali kopyan belirir; saldırılar onlara gidebilir.');
  S('misty-step', 'Sisli Adım', 'Misty Step', 2, ['sorcerer', 'warlock', 'wizard'], { ct: 'B', r: 'Kendin' }, 'Gümüş bir sisle 9 m uzağa, görebildiğin bir yere ışınlanırsın.');
  S('moonbeam', 'Ay Işını', 'Moonbeam', 2, ['druid'], { ct: 'A', r: '36 m', c: 1, save: 'con', dmg: '2d10', dt: 'radiant', up: '1d10', half: 1 }, 'Gökten soluk bir ışık sütunu iner; içindekiler yanar. Işığı her tur kaydırabilirsin.');
  S('prayer-of-healing', 'İyileşme Duası', 'Prayer of Healing', 2, ['cleric', 'paladin'], { ct: '10 dk', r: '9 m', heal: '2d8', up: '1d8' }, '5 dosta kadar herkes 2d8 iyileşir ve kısa dinlenme yapmış sayılır (kişi başı günde 1).');
  S('scorching-ray', 'Kavurucu Işın', 'Scorching Ray', 2, ['sorcerer', 'wizard'], { ct: 'A', r: '36 m', atk: 'r', cnt: 3, dmg: '2d6', dt: 'fire', upn: 1 }, '3 ateş ışını fırlatırsın; her biri ayrı saldırı, 2d6 ateş hasarı.');
  S('shatter', 'Parçala', 'Shatter', 2, ['bard', 'sorcerer', 'wizard'], { ct: 'A', r: '18 m', save: 'con', dmg: '3d8', dt: 'thunder', up: '1d8', half: 1 }, 'Kulakları sağır eden bir patlama: 3 m yarıçaptaki herkes hasar alır.');
  S('spiritual-weapon', 'Ruhani Silah', 'Spiritual Weapon', 2, ['cleric'], { ct: 'B', r: '18 m', c: 1, atk: 'm', dmg: '1d8', dm: 1, dt: 'force', up: '1d8' }, 'Havada süzülen bir silah yaratırsın; bonus aksiyonla onunla saldırırsın.');
  S('suggestion', 'Telkin', 'Suggestion', 2, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m', c: 1, save: 'wis' }, 'Makul görünen bir şeyi yapmasını büyüyle telkin edersin.');
  S('web', 'Ağ', 'Web', 2, ['sorcerer', 'wizard'], { ct: 'A', r: '18 m', c: 1, save: 'dex' }, '6 m küplük yapışkan ağ: içindekiler kurtaramazsa bağlanır.');
  S('spike-growth', 'Diken Bahçesi', 'Spike Growth', 2, ['druid', 'ranger'], { ct: 'A', r: '45 m', c: 1, dmg: '2d4', dt: 'piercing', auto: 1 }, 'Zemin dikenlenir: içinde her 1,5 m yürüyen 2d4 hasar alır.');
  S('barkskin', 'Ağaç Kabuğu Deri', 'Barkskin', 2, ['druid', 'ranger'], { ct: 'B', r: 'Dokunma' }, 'Bir dostun derisi sertleşir: AC en az 17 olur (1 saat).');
  S('pass-without-trace', 'İz Bırakmadan', 'Pass without Trace', 2, ['druid', 'ranger'], { ct: 'A', r: 'Kendin', c: 1 }, 'Sen ve yakınındaki dostların Gizlilik\'e +10 alırsınız.');
  S('silence', 'Sessizlik', 'Silence', 2, ['bard', 'cleric', 'ranger'], { ct: 'A', r: '36 m', c: 1, rit: 1 }, '6 m yarıçapta hiç ses çıkmaz; içeride sözlü büyü yapılamaz.');
  S('enhance-ability', 'Yetenek Güçlendirme', 'Enhance Ability', 2, ['bard', 'cleric', 'druid', 'ranger', 'sorcerer', 'wizard'], { ct: 'A', r: 'Dokunma', c: 1 }, 'Bir dost seçtiğin yetenekteki kontrollerde avantajlı olur.');
  S('acid-arrow', 'Asit Oku', 'Acid Arrow', 2, ['wizard'], { ct: 'A', r: '27 m', atk: 'r', dmg: '4d4', dt: 'acid', up: '1d4' }, 'Yeşil bir asit oku: 4d4 asit hasarı, bir sonraki tur 2d4 daha.');
  D.SPELLS = SP;

  D.CONDITIONS = {
    blinded: ['Kör', 'Göremez; saldırıları dezavantajlı, ona saldırılar avantajlı.'],
    charmed: ['Büyülenmiş', 'Büyüleyene saldıramaz; büyüleyen onunla sosyal işlerde avantajlı.'],
    frightened: ['Korkmuş', 'Korku kaynağını görürken atışları dezavantajlı, ona yaklaşamaz.'],
    grappled: ['Tutulmuş', 'Hızı 0; tutan dışındakilere saldırıları dezavantajlı.'],
    incapacitated: ['Aciz', 'Aksiyon, bonus aksiyon ve tepki yapamaz.'],
    invisible: ['Görünmez', 'Görülemez; saldırıları avantajlı, ona saldırılar dezavantajlı.'],
    paralyzed: ['Felçli', 'Kımıldayamaz; yakından ona vuruşlar kritik olur.'],
    poisoned: ['Zehirli', 'Saldırı ve yetenek kontrolleri dezavantajlı.'],
    prone: ['Yerde', 'Kalkmak hızın yarısını yer; yakından ona saldırılar avantajlı.'],
    restrained: ['Bağlı', 'Hızı 0; saldırıları dezavantajlı, ona saldırılar avantajlı.'],
    stunned: ['Sersem', 'Aciz; ona saldırılar avantajlı, Güç/Çeviklik kurtarmaları başarısız.'],
    unconscious: ['Baygın', 'Yere düşer, hiçbir şey yapamaz; yakından ona vuruşlar kritik.'],
    concentrating: ['Konsantre', 'Bir büyüyü sürdürüyor. Hasar alırsa Dayanıklılık kurtarması.'],
    exhaustion: ['Bitkin', 'Her seviye d20 atışlarına -2 ve hıza -1,5 m.']
  };

  // Sınıf başına öneriler (R.autoFill ve sihirbazdaki "Önerilen" bunları kullanır). Listeler öncelik sırasıyla.
  // ch: sınıf seçimi -> değer ya da sıralı liste. style: melee|ranged|magic|heal|sneak. ease: 1 kolay, 2 orta, 3 zor.
  // Büyü listeleri spells2.js'teki büyüleri de içerir.
  const w = t => t.split(' ');
  D.REC = {
    barbarian: {
      skills: w('perception athletics intimidation survival animal nature acrobatics insight stealth'), exp: w('athletics perception'), cantrips: [], spells: {},
      ch: {}, style: ['melee'], ease: 1, species: w('goliath orc dwarf'), bg: 'soldier', humanFeat: w('tough alert'), lineage: w('wood forest infernal')
    },
    bard: {
      skills: w('persuasion performance perception stealth deception insight acrobatics investigation sleight arcana'), exp: w('persuasion performance perception stealth deception'),
      cantrips: w('vicious-mockery minor-illusion mage-hand starry-wisp light prestidigitation message mending'),
      spells: {
        1: w('healing-word dissonant-whispers faerie-fire heroism charm-person thunderwave cure-wounds sleep hideous-laughter disguise-self'),
        2: w('shatter suggestion heat-metal invisibility hold-person aid mirror-image lesser-restoration'),
        3: w('hypnotic-pattern mass-healing-word fear dispel-magic major-image tongues')
      },
      ch: {}, style: ['magic', 'heal'], ease: 3, species: w('halfling elf tiefling'), bg: 'acolyte', humanFeat: w('lucky alert tough'), lineage: w('high forest infernal')
    },
    cleric: {
      skills: w('medicine persuasion insight history religion perception athletics survival'), exp: w('insight medicine persuasion'),
      cantrips: w('sacred-flame guidance light thaumaturgy spare-the-dying resistance mending'),
      spells: {
        1: w('healing-word guiding-bolt bless shield-of-faith cure-wounds command sanctuary inflict-wounds detect-magic'),
        2: w('spiritual-weapon hold-person aid prayer-of-healing lesser-restoration silence warding-bond'),
        3: w('spirit-guardians dispel-magic revivify mass-healing-word beacon-of-hope daylight remove-curse')
      },
      ch: { order: 'protector' }, style: ['heal', 'magic', 'melee'], ease: 2, species: w('dwarf human goliath'), bg: 'acolyte', humanFeat: w('tough alert'), lineage: w('wood forest infernal')
    },
    druid: {
      skills: w('perception nature survival medicine animal insight arcana religion'), exp: w('perception nature'),
      cantrips: w('produce-flame shillelagh guidance starry-wisp druidcraft poison-spray mending message'),
      spells: {
        1: w('healing-word entangle faerie-fire thunderwave goodberry cure-wounds ice-knife longstrider fog-cloud'),
        2: w('moonbeam spike-growth flaming-sphere pass-without-trace heat-metal lesser-restoration hold-person'),
        3: w('call-lightning conjure-animals dispel-magic sleet-storm plant-growth revivify wind-wall')
      },
      ch: { order: 'magician', land: 'arid' }, style: ['magic', 'heal'], ease: 3, species: w('elf gnome human'), bg: 'sage', humanFeat: w('tough alert'), lineage: w('wood forest infernal')
    },
    fighter: {
      skills: w('perception athletics survival acrobatics insight intimidation animal history persuasion'), exp: w('athletics perception'), cantrips: [], spells: {},
      ch: { fs: 'defense' }, style: ['melee', 'ranged'], ease: 1, species: w('human orc dwarf'), bg: 'soldier', humanFeat: w('alert tough'), lineage: w('wood forest infernal')
    },
    monk: {
      skills: w('acrobatics stealth insight athletics history religion perception survival'), exp: w('acrobatics stealth'), cantrips: [], spells: {},
      ch: {}, style: ['melee', 'sneak'], ease: 2, species: w('elf human halfling'), bg: 'criminal', humanFeat: w('tough lucky'), lineage: w('wood forest infernal')
    },
    paladin: {
      skills: w('persuasion athletics insight medicine intimidation religion perception history'), exp: w('persuasion athletics'), cantrips: [],
      spells: {
        1: w('bless cure-wounds shield-of-faith heroism command searing-smite divine-favor protection-from-evil-and-good detect-magic'),
        2: w('shining-smite lesser-restoration aid magic-weapon prayer-of-healing warding-bond')
      },
      ch: { fs: 'defense' }, style: ['melee', 'heal'], ease: 2, species: w('human dragonborn dwarf'), bg: 'soldier', humanFeat: w('tough alert'), lineage: w('wood forest infernal')
    },
    ranger: {
      skills: w('perception stealth survival nature animal athletics investigation insight'), exp: w('perception stealth survival'), cantrips: [],
      spells: {
        1: w('cure-wounds goodberry ensnaring-strike entangle longstrider fog-cloud speak-with-animals jump'),
        2: w('pass-without-trace spike-growth lesser-restoration aid silence barkskin')
      },
      ch: { fs: 'archery', prey: 'colossus' }, style: ['ranged', 'sneak'], ease: 2, species: w('elf human halfling'), bg: 'criminal', humanFeat: w('tough lucky'), lineage: w('wood forest infernal')
    },
    rogue: {
      skills: w('stealth perception sleight acrobatics investigation deception persuasion insight athletics intimidation'), exp: w('stealth sleight perception acrobatics'), cantrips: [], spells: {},
      ch: {}, style: ['sneak', 'ranged', 'melee'], ease: 2, species: w('halfling elf human'), bg: 'criminal', humanFeat: w('lucky tough'), lineage: w('wood forest infernal')
    },
    sorcerer: {
      skills: w('persuasion arcana deception insight intimidation religion perception investigation'), exp: w('persuasion arcana'),
      cantrips: w('fire-bolt ray-of-frost mage-hand light minor-illusion sorcerous-burst shocking-grasp prestidigitation'),
      spells: {
        1: w('magic-missile shield burning-hands mage-armor sleep thunderwave chromatic-orb feather-fall ice-knife'),
        2: w('scorching-ray misty-step mirror-image web hold-person invisibility shatter'),
        3: w('fireball haste counterspell hypnotic-pattern lightning-bolt dispel-magic')
      },
      ch: { meta: w('quick empower careful twin heightened') }, style: ['magic'], ease: 2, species: w('dragonborn tiefling elf'), bg: 'acolyte', humanFeat: w('tough alert'), lineage: w('high forest infernal')
    },
    warlock: {
      skills: w('deception arcana intimidation investigation history nature religion persuasion'), exp: w('deception arcana'),
      cantrips: w('eldritch-blast minor-illusion mage-hand prestidigitation chill-touch poison-spray true-strike'),
      spells: {
        1: w('hex hellish-rebuke charm-person expeditious-retreat hideous-laughter bane protection-from-evil-and-good'),
        2: w('misty-step mirror-image hold-person invisibility darkness spider-climb'),
        3: w('hypnotic-pattern counterspell fly fear vampiric-touch dispel-magic')
      },
      ch: { inv: w('agonizing repelling vigor devilsight mind armor masks spear') }, style: ['magic', 'ranged'], ease: 2, species: w('tiefling human elf'), bg: 'acolyte', humanFeat: w('tough alert'), lineage: w('high forest infernal')
    },
    wizard: {
      skills: w('arcana investigation history insight medicine nature religion perception'), exp: w('arcana investigation history'),
      cantrips: w('fire-bolt mage-hand light ray-of-frost minor-illusion prestidigitation message shocking-grasp'),
      spells: {
        1: w('magic-missile shield mage-armor sleep burning-hands thunderwave detect-magic find-familiar feather-fall grease'),
        2: w('misty-step scorching-ray web mirror-image invisibility hold-person flaming-sphere shatter'),
        3: w('fireball counterspell fly hypnotic-pattern haste dispel-magic lightning-bolt')
      },
      ch: {}, style: ['magic'], ease: 3, species: w('gnome elf human'), bg: 'sage', humanFeat: w('tough alert'), lineage: w('high forest infernal')
    }
  };
  // Büyüye Giriş (feat) için öneriler, büyü listesine göre
  D.REC_MI = {
    cleric: { cantrips: w('guidance light sacred-flame thaumaturgy resistance'), spells: w('healing-word bless cure-wounds shield-of-faith sanctuary') },
    druid: { cantrips: w('guidance starry-wisp druidcraft produce-flame'), spells: w('goodberry healing-word faerie-fire longstrider') },
    wizard: { cantrips: w('mage-hand light fire-bolt minor-illusion prestidigitation'), spells: w('find-familiar shield mage-armor magic-missile feather-fall') }
  };

  D.NAMES_ROOM = ['ejder', 'zindan', 'kale', 'orman', 'mağara', 'kule', 'tapınak', 'taverna', 'liman', 'harabe', 'gölge', 'yıldız'];

  window.D = D;
})();
