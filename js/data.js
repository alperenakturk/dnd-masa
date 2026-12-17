/* Kural verisi: D&D 2024 (SRD 5.2, CC BY 4.0) temel alınarak kısa, kendi cümlelerimizle yazıldı.
   Mesafeler metre: 1 kare = 1,5 m. Seviye 1–3 için. Yeterlik bonusu bu seviyelerde hep +2. */
(function () {
  const D = {};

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

  const lv3 = (a, b, c) => lvl => [a, b, c][Math.min(3, Math.max(1, lvl)) - 1];

  D.CLASSES = {
    barbarian: {
      n: 'Barbar', en: 'Barbarian', hd: 12, saves: ['str', 'con'], icon: '🪓',
      d: 'Öfkeyle savaşan, çok canlı ve dayanıklı yakın dövüşçü.',
      skills: [2, ['animal', 'athletics', 'intimidation', 'nature', 'perception', 'survival']],
      prof: 'Hafif ve orta zırh, kalkan. Basit ve savaş silahları.', martial: true, armorMax: 'm',
      rec: { str: 15, con: 14, dex: 13, wis: 12, cha: 10, int: 8 },
      equip: { armor: 'none', shield: false, weapons: ['greataxe', 'handaxe'], items: ['4 El baltası', 'Kâşif çantası (ip, meşale, erzak)'], gold: 15 },
      unarmored: 'con',
      feats: [
        { lv: 1, n: 'Öfke (Rage)', d: 'Bonus aksiyonla öfkelen: Güç saldırılarına +2 hasar, kesici/delici/ezici hasarın yarısını alırsın. Büyü yapamazsın.', res: { k: 'rage', max: lv3(2, 2, 3), rest: 'long', short: 1 }, toggle: 'raging' },
        { lv: 1, n: 'Zırhsız Savunma', d: 'Zırh giymezken AC = 10 + Çeviklik + Dayanıklılık (kalkan olabilir).' },
        { lv: 1, n: 'Silah Ustalığı', d: '2 silahın özel ustalık etkisini kullanırsın (silah satırında yazar).' },
        { lv: 2, n: 'Tehlike Sezgisi', d: 'Çeviklik kurtarma atışlarında avantajın var.' },
        { lv: 2, n: 'Pervasız Saldırı', d: 'Bu tur Güç saldırıların avantajlı olur ama sana yapılan saldırılar da avantajlı olur.' },
        { lv: 3, n: 'İlkel Bilgi', d: 'Bir beceri daha seçersin; öfkeliyken bazı becerilerde Güç kullanabilirsin.' },
        { lv: 3, n: 'Çılgınlık (Berserker)', d: 'Öfkeliyken Pervasız Saldırı yaptığın turda ilk isabetine +2d6 hasar eklersin.', roll: { dice: '2d6', label: 'Çılgınlık hasarı' } }
      ],
      sub: 'Çılgın Yolu (Path of the Berserker)', wm: 2
    },
    bard: {
      n: 'Ozan', en: 'Bard', hd: 8, saves: ['dex', 'cha'], icon: '🎻',
      d: 'Müzik ve sözle büyü yapan, dostlarına ilham veren her işin ustası.',
      skills: [3, 'any'], prof: 'Hafif zırh. Basit silahlar. 3 müzik aleti.', armorMax: 'l',
      rec: { cha: 15, dex: 14, con: 13, wis: 12, int: 10, str: 8 },
      equip: { armor: 'leather', shield: false, weapons: ['dagger', 'dagger'], items: ['Müzik aleti (lavta)', 'Eğlence çantası'], gold: 19 },
      cast: { ab: 'cha', type: 'full', cantrips: [2, 2, 2], prep: [4, 5, 6] },
      feats: [
        { lv: 1, n: 'Ozan İlhamı', d: 'Bonus aksiyonla bir dosta d6 verirsin; bir d20 atışına ekler.', res: { k: 'binsp', max: (l, c) => Math.max(1, c.mod.cha), rest: 'long' }, roll: { dice: '1d6', label: 'Ozan İlhamı' } },
        { lv: 2, n: 'Uzmanlık', d: 'Seçtiğin 2 becerinde yeterlik bonusu iki kat sayılır.', expertise: 2 },
        { lv: 2, n: 'Her İşten Biraz', d: 'Yetkin olmadığın yetenek kontrollerine +1 eklersin.' },
        { lv: 3, n: 'Bilgi Koleji: Ek Beceriler', d: '3 beceri daha seçersin.', extraSkills: 3 },
        { lv: 3, n: 'Kesici Sözler', d: 'Tepkiyle bir Ozan İlhamı harcayıp düşmanın atışından d6 düşersin.', roll: { dice: '1d6', label: 'Kesici Sözler' } }
      ],
      sub: 'Bilgi Koleji (College of Lore)'
    },
    cleric: {
      n: 'Rahip', en: 'Cleric', hd: 8, saves: ['wis', 'cha'], icon: '✨',
      d: 'Tanrısının gücüyle iyileştiren ve koruyan, zırhlı büyücü.',
      skills: [2, ['history', 'insight', 'medicine', 'persuasion', 'religion']],
      prof: 'Hafif ve orta zırh, kalkan. Basit silahlar.', armorMax: 'm',
      rec: { wis: 15, con: 14, str: 13, cha: 12, dex: 10, int: 8 },
      equip: { armor: 'chainshirt', shield: true, weapons: ['mace'], items: ['Kutsal sembol', 'Rahip çantası'], gold: 7 },
      cast: { ab: 'wis', type: 'full', cantrips: [3, 3, 3], prep: [4, 5, 6] },
      choices: [{ lv: 1, k: 'order', n: 'Kutsal Düzen', o: [['protector', 'Koruyucu', 'Ağır zırh ve savaş silahları kullanabilirsin.'], ['thaumaturge', 'Mucizeci', '+1 cantrip; Gizem Bilgisi ve Din kontrollerine Bilgelik eklersin.']] }],
      feats: [
        { lv: 2, n: 'Kutsal Güç Kanalı', d: 'Tanrısal Kıvılcım (1d8+BİL iyileştir ya da hasar ver) veya Ölüleri Kovma. Kısa dinlenmede 1 geri gelir.', res: { k: 'cd', max: () => 2, rest: 'long', short: 1 }, roll: { dice: '1d8+wis', label: 'Tanrısal Kıvılcım', dt: 'radiant' } },
        { lv: 3, n: 'Yaşamın Müridi', d: 'İyileştirme büyülerin ekstra 2 + büyü seviyesi kadar iyileştirir.' },
        { lv: 3, n: 'Yaşamı Koru', d: 'Güç Kanalı harcayıp 9 m içindeki dostlara toplam 15 HP dağıtırsın (en fazla yarı canlarına kadar).' }
      ],
      sub: 'Yaşam Alanı (Life Domain)',
      always: { 3: ['aid', 'bless', 'cure-wounds', 'lesser-restoration'] }
    },
    druid: {
      n: 'Druid', en: 'Druid', hd: 8, saves: ['int', 'wis'], icon: '🌿',
      d: 'Doğanın büyüsünü kullanan, hayvan şekline girebilen bilge.',
      skills: [2, ['arcana', 'animal', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival']],
      prof: 'Hafif zırh, kalkan. Basit silahlar. Şifalı ot takımı.', armorMax: 'l',
      rec: { wis: 15, con: 14, dex: 13, int: 12, cha: 10, str: 8 },
      equip: { armor: 'leather', shield: true, weapons: ['sickle', 'quarterstaff'], items: ['Druid odağı', 'Şifalı ot takımı', 'Kâşif çantası'], gold: 9 },
      cast: { ab: 'wis', type: 'full', cantrips: [2, 2, 2], prep: [4, 5, 6] },
      choices: [
        { lv: 1, k: 'order', n: 'İlkel Düzen', o: [['magician', 'Büyücü', '+1 cantrip; Gizem Bilgisi ve Doğa kontrollerine Bilgelik eklersin.'], ['warden', 'Bekçi', 'Savaş silahları ve orta zırh kullanabilirsin.']] },
        { lv: 3, k: 'land', n: 'Toprak Türü', o: [['arid', 'Çöl', 'Her zaman hazır: Bulanıklık, Yakan Eller, Ateş Oku.'], ['polar', 'Kutup', 'Her zaman hazır: Sis Bulutu, Kişi Tutma, Buz Işını.'], ['temperate', 'Ilıman', 'Her zaman hazır: Sisli Adım, Şok Dokunuşu, Uyku.'], ['tropical', 'Tropik', 'Her zaman hazır: Asit Sıçratma, Ağ.']] }
      ],
      feats: [
        { lv: 1, n: 'Druidce', d: 'Druidlerin gizli dilini bilirsin.' },
        { lv: 2, n: 'Vahşi Şekil', d: 'Bonus aksiyonla bildiğin bir hayvana dönüşürsün. Kısa dinlenmede 1 geri gelir.', res: { k: 'ws', max: () => 2, rest: 'long', short: 1 } },
        { lv: 2, n: 'Vahşi Yoldaş', d: 'Vahşi Şekil hakkı harcayıp ruh hayvanı (familiar) çağırırsın.' },
        { lv: 3, n: 'Toprağın Yardımı', d: 'Vahşi Şekil hakkı harcayıp 3 m alanda düşmanlara 2d6 nekrotik hasar verir, bir dostu 2d6 iyileştirirsin.', roll: { dice: '2d6', label: 'Toprağın Yardımı', dt: 'necrotic' } }
      ],
      sub: 'Toprak Çemberi (Circle of the Land)',
      landSpells: { arid: ['blur', 'burning-hands', 'fire-bolt'], polar: ['fog-cloud', 'hold-person', 'ray-of-frost'], temperate: ['misty-step', 'shocking-grasp', 'sleep'], tropical: ['acid-splash', 'web'] }
    },
    fighter: {
      n: 'Savaşçı', en: 'Fighter', hd: 10, saves: ['str', 'con'], icon: '⚔️',
      d: 'Her silahı ve zırhı kullanan, savaşın ustası. Başlamak için en kolay sınıf.',
      skills: [2, ['acrobatics', 'animal', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival']],
      prof: 'Tüm zırhlar, kalkan. Basit ve savaş silahları.', martial: true, armorMax: 'h',
      rec: { str: 15, con: 14, dex: 13, wis: 12, int: 10, cha: 8 },
      equip: { armor: 'chainmail', shield: false, weapons: ['greatsword', 'flail', 'javelin'], items: ['8 Cirit', 'Zindan çantası'], gold: 4 },
      choices: [{ lv: 1, k: 'fs', n: 'Dövüş Stili', o: FS }],
      feats: [
        { lv: 1, n: 'İkinci Soluk', d: 'Bonus aksiyonla 1d10 + seviye kadar iyileşirsin. Kısa dinlenmede 1 geri gelir.', res: { k: 'sw', max: () => 2, rest: 'long', short: 1 }, roll: { dice: '1d10+lvl', label: 'İkinci Soluk', heal: true } },
        { lv: 1, n: 'Silah Ustalığı', d: '3 silahın özel ustalık etkisini kullanırsın.' },
        { lv: 2, n: 'Atılım (Action Surge)', d: 'Turunda bir aksiyon daha yaparsın. Kısa dinlenmede yenilenir.', res: { k: 'as', max: () => 1, rest: 'short' } },
        { lv: 2, n: 'Taktik Zihin', d: 'Başarısız bir yetenek kontrolüne İkinci Soluk harcayıp 1d10 eklersin.', roll: { dice: '1d10', label: 'Taktik Zihin' } },
        { lv: 3, n: 'Gelişmiş Kritik', d: 'Saldırıda 19 veya 20 atınca kritik vuruş olur.' },
        { lv: 3, n: 'Olağanüstü Atlet', d: 'İnisiyatif ve Atletizm atışlarında avantajın var.' }
      ],
      sub: 'Şampiyon (Champion)', crit19: 3
    },
    monk: {
      n: 'Keşiş', en: 'Monk', hd: 8, saves: ['str', 'dex'], icon: '👊',
      d: 'Çıplak elle hızlı vuran, zırhsız ama çevik dövüş sanatçısı.',
      skills: [2, ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth']],
      prof: 'Zırh yok. Basit silahlar ve hafif savaş silahları.', armorMax: '',
      rec: { dex: 15, wis: 14, con: 13, str: 12, int: 10, cha: 8 },
      equip: { armor: 'none', shield: false, weapons: ['spear', 'dagger'], items: ['5 Hançer', 'Kâşif çantası'], gold: 11 },
      unarmored: 'wis', noShield: true,
      feats: [
        { lv: 1, n: 'Dövüş Sanatları', d: 'Silahsız vuruşun 1d6 + Çeviklik. Saldırdıktan sonra bonus aksiyonla bir silahsız vuruş daha yaparsın.' },
        { lv: 1, n: 'Zırhsız Savunma', d: 'Zırh ve kalkan yokken AC = 10 + Çeviklik + Bilgelik.' },
        { lv: 2, n: 'Keşiş Odağı', d: 'Odak puanı harca: Darbe Yağmuru (2 vuruş), Sabırlı Savunma, Rüzgâr Adımı. Kısa dinlenmede dolar.', res: { k: 'focus', max: l => l, rest: 'short' } },
        { lv: 2, n: 'Zırhsız Hareket', d: 'Zırhsızken hızın +3 m.' },
        { lv: 2, n: 'Doğaüstü Metabolizma', d: 'İnisiyatif atarken odak puanların dolar ve 1d6 + seviye iyileşirsin (uzun dinlenmede 1).', res: { k: 'um', max: () => 1, rest: 'long' }, roll: { dice: '1d6+lvl', label: 'Doğaüstü Metabolizma', heal: true } },
        { lv: 3, n: 'Saldırı Saptırma', d: 'Tepkiyle aldığın hasarı 1d10 + Çeviklik + seviye kadar azaltırsın.', roll: { dice: '1d10+dex+lvl', label: 'Saldırı Saptırma' } },
        { lv: 3, n: 'Açık El Tekniği', d: 'Darbe Yağmuru vuruşları hedefi devirebilir, itebilir ya da tepki almasını engelleyebilir.' }
      ],
      sub: 'Açık El Savaşçısı (Warrior of the Open Hand)'
    },
    paladin: {
      n: 'Paladin', en: 'Paladin', hd: 10, saves: ['wis', 'cha'], icon: '🛡️',
      d: 'Yeminine bağlı, ağır zırhlı kutsal savaşçı. Vurur, iyileştirir.',
      skills: [2, ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion']],
      prof: 'Tüm zırhlar, kalkan. Basit ve savaş silahları.', martial: true, armorMax: 'h',
      rec: { str: 15, cha: 14, con: 13, wis: 12, dex: 10, int: 8 },
      equip: { armor: 'chainmail', shield: true, weapons: ['longsword', 'javelin'], items: ['6 Cirit', 'Kutsal sembol', 'Rahip çantası'], gold: 9 },
      cast: { ab: 'cha', type: 'half', cantrips: [0, 0, 0], prep: [2, 3, 4] },
      choices: [{ lv: 2, k: 'fs', n: 'Dövüş Stili', o: FS.filter(f => f[0] !== 'archery') }],
      feats: [
        { lv: 1, n: 'Şifa Eli', d: 'Bonus aksiyonla dokunduğun kişiyi havuzdan istediğin kadar iyileştirirsin (havuz: 5 × seviye).', res: { k: 'loh', max: l => 5 * l, rest: 'long', pool: true } },
        { lv: 1, n: 'Silah Ustalığı', d: '2 silahın özel ustalık etkisini kullanırsın.' },
        { lv: 2, n: 'Paladin Darbesi', d: 'Tanrısal Darbe her zaman hazır; günde 1 kez slotsuz yaparsın.' },
        { lv: 3, n: 'Kutsal Güç Kanalı', d: 'Kutsal Algı veya Kutsal Silah için kullanılır (2 hak, kısa dinlenmede 1).', res: { k: 'cd', max: () => 2, rest: 'long', short: 1 } },
        { lv: 3, n: 'Kutsal Silah (Bağlılık)', d: 'Güç Kanalı ile silahın 10 dk parlar: saldırılarına Karizma eklersin.' }
      ],
      sub: 'Bağlılık Yemini (Oath of Devotion)',
      always: { 2: ['divine-smite'], 3: ['protection-from-evil-and-good', 'shield-of-faith'] }
    },
    ranger: {
      n: 'Korucu', en: 'Ranger', hd: 10, saves: ['str', 'dex'], icon: '🏹',
      d: 'Vahşi doğada iz süren, yay ve kılıçla avlanan, biraz büyü bilen avcı.',
      skills: [3, ['animal', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival']],
      prof: 'Hafif ve orta zırh, kalkan. Basit ve savaş silahları.', martial: true, armorMax: 'm',
      rec: { dex: 15, wis: 14, con: 13, str: 12, int: 10, cha: 8 },
      equip: { armor: 'studded', shield: false, weapons: ['scimitar', 'shortsword', 'longbow'], items: ['20 Ok, sadak', 'Druid odağı', 'Kâşif çantası'], gold: 7 },
      cast: { ab: 'wis', type: 'half', cantrips: [0, 0, 0], prep: [2, 3, 4] },
      choices: [
        { lv: 2, k: 'fs', n: 'Dövüş Stili', o: FS },
        { lv: 3, k: 'prey', n: 'Avcının Avı', o: [['colossus', 'Dev Avcısı', 'Canı eksik hedefe turda bir kez +1d8 hasar.'], ['horde', 'Sürü Kıran', 'Turda bir kez, hedefin yanındaki başka düşmana da saldırırsın.']] }
      ],
      feats: [
        { lv: 1, n: 'Gözde Düşman', d: 'Avcının İşareti her zaman hazır; 2 kez slotsuz yaparsın.', res: { k: 'fe', max: () => 2, rest: 'long' } },
        { lv: 1, n: 'Silah Ustalığı', d: '2 silahın özel ustalık etkisini kullanırsın.' },
        { lv: 2, n: 'Usta Kâşif', d: 'Bir becerinde uzmanlık kazanırsın, 2 dil daha bilirsin.', expertise: 1 },
        { lv: 3, n: 'Avcı Bilgisi', d: 'İşaretlediğin düşmanın zayıflıklarını GM\'e sorabilirsin.' }
      ],
      sub: 'Avcı (Hunter)',
      always: { 1: ['hunters-mark'] }
    },
    rogue: {
      n: 'Düzenbaz', en: 'Rogue', hd: 8, saves: ['dex', 'int'], icon: '🗡️',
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
        { lv: 3, n: 'Hızlı Eller (Hırsız)', d: 'El Çabukluğu ve eşya kullanmayı bonus aksiyonla yaparsın; tırmanırken yavaşlamazsın.' }
      ],
      sub: 'Hırsız (Thief)'
    },
    sorcerer: {
      n: 'Büyücü', en: 'Sorcerer', hd: 6, saves: ['con', 'cha'], icon: '🔥',
      d: 'Büyü kanında olan, büyülerini şekillendirebilen doğuştan büyücü.',
      skills: [2, ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion']],
      prof: 'Zırh yok. Basit silahlar.', armorMax: '',
      rec: { cha: 15, con: 14, dex: 13, wis: 12, int: 10, str: 8 },
      equip: { armor: 'none', shield: false, weapons: ['spear', 'dagger'], items: ['2 Hançer', 'Büyü odağı (kristal)', 'Zindan çantası'], gold: 28 },
      cast: { ab: 'cha', type: 'full', cantrips: [4, 4, 4], prep: [2, 4, 6] },
      choices: [{ lv: 2, k: 'meta', n: 'Metabüyü (2 seç)', multi: 2, o: [['quick', 'Hızlı Büyü', 'Aksiyonluk büyüyü bonus aksiyonla yaparsın (2 puan).'], ['twin', 'İkiz Büyü', 'Tek hedefli büyüyü ikinci hedefe de yaparsın (1 puan).'], ['careful', 'Dikkatli Büyü', 'Alan büyünden dostlarını korursun (1 puan).'], ['distant', 'Uzak Büyü', 'Büyünün menzilini ikiye katlarsın (1 puan).'], ['empower', 'Güçlü Büyü', 'Birkaç hasar zarını yeniden atarsın (1 puan).'], ['subtle', 'Sessiz Büyü', 'Büyüyü söz ve hareket olmadan yaparsın (1 puan).']] }],
      feats: [
        { lv: 1, n: 'Doğuştan Büyü', d: 'Bonus aksiyonla 1 dk boyunca büyü DC\'n +1 olur ve büyü saldırıların avantajlı olur.', res: { k: 'is', max: () => 2, rest: 'long' } },
        { lv: 2, n: 'Büyü Kaynağı', d: 'Büyü puanların var (seviye kadar). Puanı slota, slotu puana çevirebilirsin.', res: { k: 'sp', max: l => l, rest: 'long' } },
        { lv: 3, n: 'Ejder Dayanıklılığı', d: 'Her seviyede +1 HP. Zırhsızken AC = 10 + Çeviklik + Karizma.' }
      ],
      sub: 'Ejder Büyücülüğü (Draconic Sorcery)',
      always: { 3: ['command'] }
    },
    warlock: {
      n: 'Cadı', en: 'Warlock', hd: 8, saves: ['wis', 'cha'], icon: '👁️',
      d: 'Güçlü bir varlıkla anlaşma yapmış; az ama kısa dinlenmede yenilenen büyüsü var.',
      skills: [2, ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion']],
      prof: 'Hafif zırh. Basit silahlar.', armorMax: 'l',
      rec: { cha: 15, con: 14, dex: 13, wis: 12, int: 10, str: 8 },
      equip: { armor: 'leather', shield: false, weapons: ['sickle', 'dagger'], items: ['2 Hançer', 'Büyü odağı (küre)', 'Kitap', 'Bilgin çantası'], gold: 15 },
      cast: { ab: 'cha', type: 'pact', cantrips: [2, 2, 2], prep: [2, 3, 4] },
      choices: [{
        lv: 1, k: 'inv', n: 'Ruhani Çağrılar', multi: l => (l === 1 ? 1 : 3), o: [
          ['agonizing', 'Acı Veren Patlama', 'Ruhani Patlama hasarına Karizma eklersin. (Seviye 2+)', 2],
          ['armor', 'Gölge Zırhı', 'İstediğin zaman Büyü Zırhı: AC 13 + Çeviklik.'],
          ['repelling', 'İten Patlama', 'Ruhani Patlama vurunca hedefi 3 m itersin. (Seviye 2+)', 2],
          ['devilsight', 'Şeytan Görüşü', 'Büyülü karanlıkta bile 36 m görürsün. (Seviye 2+)', 2],
          ['mind', 'Ruhani Zihin', 'Konsantrasyon kurtarmalarında avantajlısın.'],
          ['blade', 'Bıçak Paktı', 'Büyülü silah çağırırsın; saldırıda Karizma kullanırsın.'],
          ['chain', 'Zincir Paktı', 'Özel bir ruh hayvanı (familiar) çağırırsın.'],
          ['tome', 'Kitap Paktı', 'Gölgeler Kitabı: 3 cantrip ve 2 ritüel büyü daha.']
        ]
      }],
      feats: [
        { lv: 2, n: 'Büyülü Kurnazlık', d: '1 dakikalık ritüelle harcanan pakt slotlarının yarısını geri alırsın (uzun dinlenmede 1).', res: { k: 'mc', max: () => 1, rest: 'long' } },
        { lv: 3, n: 'Karanlığın Lütfu (İblis)', d: 'Bir düşmanı 0 HP\'ye indirince Karizma + seviye kadar geçici HP alırsın.' }
      ],
      sub: 'İblis Patronu (Fiend Patron)',
      always: { 3: ['burning-hands', 'command', 'scorching-ray', 'suggestion'] }
    },
    wizard: {
      n: 'Sihirbaz', en: 'Wizard', hd: 6, saves: ['int', 'wis'], icon: '📖',
      d: 'Büyüyü kitaplardan öğrenen, en geniş büyü listesine sahip bilgin.',
      skills: [2, ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion']],
      prof: 'Zırh yok. Basit silahlar.', armorMax: '',
      rec: { int: 15, con: 14, dex: 13, wis: 12, cha: 10, str: 8 },
      equip: { armor: 'none', shield: false, weapons: ['quarterstaff', 'dagger'], items: ['2 Hançer', 'Büyü kitabı', 'Cübbe', 'Bilgin çantası'], gold: 5 },
      cast: { ab: 'int', type: 'full', cantrips: [3, 3, 3], prep: [4, 5, 6] },
      feats: [
        { lv: 1, n: 'Ritüel Ustası', d: 'Ritüel büyülerini kitabından, hazırlamadan ve slot harcamadan yapabilirsin.' },
        { lv: 1, n: 'Büyüsel İyileşme', d: 'Kısa dinlenmede toplam seviyesi en fazla yarı seviyen kadar slotu geri alırsın (günde 1).', res: { k: 'ar', max: () => 1, rest: 'long' } },
        { lv: 2, n: 'Bilgin', d: 'Bir bilgi becerisinde uzmanlık kazanırsın.', expertise: 1 },
        { lv: 3, n: 'Yıkım Bilgini', d: 'Yıkım (evocation) büyülerini kitabına daha kolay eklersin.' },
        { lv: 3, n: 'Güçlü Cantrip', d: 'Hasar cantrip\'in ıskalasa ya da hedef kurtarsa bile yarı hasar verir.' }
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
      lineages: { high: ['Yüce Elf', 'Hokkabazlık cantrip\'ini bilirsin.', ['prestidigitation']], wood: ['Orman Elfi', 'Hızın 10,5 m; Druid Sanatı cantrip\'ini bilirsin.', ['druidcraft']], drow: ['Drow', 'Karanlıkta görmen 36 m; Dans Eden Işıklar\'ı bilirsin.', ['dancing-lights']] },
      keen: ['insight', 'perception', 'survival']
    },
    dwarf: {
      n: 'Cüce', en: 'Dwarf', speed: 9, dv: 36, size: 'Orta',
      d: 'Taş kadar sağlam, dağların altında yaşayan inatçı zanaatkâr.',
      t: [['Karanlıkta Görme', 'Karanlıkta 36 m görürsün.'], ['Cüce Direnci', 'Zehir hasarının yarısını alırsın; zehirlenmeye karşı avantajlısın.'], ['Cüce Sağlamlığı', 'Her seviyede +1 HP.'], ['Taş Bilgisi', 'Bonus aksiyonla 18 m içindeki taştan titreşimleri hissedersin (2 hak).']],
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
      lineages: { forest: ['Orman Gnomu', 'Küçük İllüzyon\'u bilirsin; hayvanlarla konuşabilirsin.', ['minor-illusion']], rock: ['Kaya Gnomu', 'Onarma ve Hokkabazlık\'ı bilirsin; küçük mekanik oyuncaklar yaparsın.', ['mending', 'prestidigitation']] }
    },
    dragonborn: {
      n: 'Ejderdoğan', en: 'Dragonborn', speed: 9, dv: 18, size: 'Orta',
      d: 'Ejder kanı taşıyan, nefesiyle element püskürten gururlu savaşçı.',
      t: [['Ejder Soyu', 'Seçtiğin ejder türü nefesinin ve direncinin elementini belirler.'], ['Nefes Silahı', 'Bir saldırın yerine 4,5 m koni ya da 9 m çizgi: Çeviklik kurtarması, 1d10 hasar (2 hak).'], ['Hasar Direnci', 'Soyunun elementinden yarı hasar alırsın.'], ['Karanlıkta Görme', 'Karanlıkta 18 m görürsün.']],
      ancestry: true
    },
    goliath: {
      n: 'Goliat', en: 'Goliath', speed: 10.5, dv: 0, size: 'Orta',
      d: 'Dev soyundan gelen, iri ve güçlü dağ halkı.',
      t: [['Dev Soyu', 'Seçtiğin dev türünün gücünü 2 kez kullanırsın.'], ['Güçlü Yapı', 'Taşıma kapasiten büyüktür; tutulmaktan kurtulmada avantajlısın.']],
      giant: true
    },
    orc: {
      n: 'Ork', en: 'Orc', speed: 9, dv: 36, size: 'Orta',
      d: 'Dayanıklı, kararlı ve yılmaz savaşçı halk.',
      t: [['Adrenalin Patlaması', 'Bonus aksiyonla koşarsın ve 2 geçici HP alırsın (2 hak, kısa dinlenmede dolar).'], ['Karanlıkta Görme', 'Karanlıkta 36 m görürsün.'], ['Yılmaz Dayanıklılık', '0 HP\'ye düşünce 1 HP ile ayakta kalırsın (günde 1).']]
    },
    tiefling: {
      n: 'Tiefling', en: 'Tiefling', speed: 9, dv: 18, size: 'Orta',
      d: 'Alt düzlemlerin mirasını taşıyan, boynuzlu ve kuyruklu gizemli halk.',
      t: [['Karanlıkta Görme', 'Karanlıkta 18 m görürsün.'], ['Öteki Dünya Varlığı', 'Mucize İşaretleri cantrip\'ini bilirsin.']],
      lineages: { infernal: ['Cehennemî', 'Ateşe dirençlisin; Ateş Oku\'nu bilirsin.', ['fire-bolt', 'thaumaturgy']], abyssal: ['Uçurum', 'Zehre dirençlisin; Zehir Püskürtme\'yi bilirsin.', ['poison-spray', 'thaumaturgy']], chthonic: ['Ölüler Diyarı', 'Nekrotik hasara dirençlisin; Ölü Dokunuşu\'nu bilirsin.', ['chill-touch', 'thaumaturgy']] }
    }
  };

  D.FEATS = {
    alert: ['Uyanık', 'İnisiyatife +2 eklersin; inisiyatifini istekli bir dostla değişebilirsin.'],
    magic: ['Büyüye Giriş', '2 cantrip ve 1 tane 1. seviye büyü öğrenirsin (o büyüyü günde 1 slotsuz yaparsın).'],
    savage: ['Vahşi Saldırgan', 'Turda bir kez silah hasar zarını iki kez atıp yükseğini seçersin.'],
    tough: ['Dayanıklı', 'Her seviyede +2 HP.'],
    lucky: ['Şanslı', '2 şans puanın var: bir d20 atışını avantajlı yap ya da sana saldırana dezavantaj ver.'],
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
  S('eldritch-blast', 'Ruhani Patlama', 'Eldritch Blast', 0, ['warlock'], { ct: 'A', r: '36 m', atk: 'r', dmg: '1d10', dt: 'force' }, 'Cadının imza büyüsü: uzağa saf güç ışını yollarsın.');
  S('fire-bolt', 'Ateş Oku', 'Fire Bolt', 0, ['sorcerer', 'wizard'], { ct: 'A', r: '36 m', atk: 'r', dmg: '1d10', dt: 'fire' }, 'Bir hedefe alev fırlatırsın. Yanıcı eşyaları tutuşturur.');
  S('poison-spray', 'Zehir Püskürtme', 'Poison Spray', 0, ['druid', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m', atk: 'r', dmg: '1d12', dt: 'poison' }, 'Zehirli bir sis bulutu fırlatırsın.');
  S('produce-flame', 'Alev Yarat', 'Produce Flame', 0, ['druid'], { ct: 'B', r: '18 m', atk: 'r', dmg: '1d8', dt: 'fire' }, 'Elinde ışık veren bir alev belirir; istersen onu bir hedefe fırlatırsın.');
  S('ray-of-frost', 'Buz Işını', 'Ray of Frost', 0, ['sorcerer', 'wizard'], { ct: 'A', r: '18 m', atk: 'r', dmg: '1d8', dt: 'cold' }, 'Buz gibi bir ışın: vurulan hedefin hızı 3 m düşer.');
  S('sacred-flame', 'Kutsal Alev', 'Sacred Flame', 0, ['cleric'], { ct: 'A', r: '18 m', save: 'dex', dmg: '1d8', dt: 'radiant' }, 'Hedefin üstüne ışıktan alev iner. Siper işe yaramaz.');
  S('shocking-grasp', 'Şok Dokunuşu', 'Shocking Grasp', 0, ['sorcerer', 'wizard'], { ct: 'A', r: 'Dokunma', atk: 'm', dmg: '1d8', dt: 'lightning' }, 'Elektrikli dokunuş: hedef bu tur fırsat saldırısı yapamaz.');
  S('vicious-mockery', 'Acımasız Alay', 'Vicious Mockery', 0, ['bard'], { ct: 'A', r: '18 m', save: 'wis', dmg: '1d6', dt: 'psychic' }, 'Büyülü bir hakaret: hedef bir sonraki saldırısını dezavantajla yapar.');
  S('shillelagh', 'Şillelah', 'Shillelagh', 0, ['druid'], { ct: 'B', r: 'Kendin' }, 'Sopan ya da asan 1 dk büyülenir: hasarı 1d8 olur ve saldırıda Bilgelik kullanırsın.');
  S('true-strike', 'Kesin Vuruş', 'True Strike', 0, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: 'Kendin' }, 'Silahınla saldırırken Güç/Çeviklik yerine büyü değerini kullanırsın.');
  S('guidance', 'Rehberlik', 'Guidance', 0, ['cleric', 'druid'], { ct: 'A', r: 'Dokunma', c: 1, roll: '1d4' }, 'Bir dost seçtiği beceriyle yaptığı kontrollere +1d4 ekler (1 dk).');
  S('resistance', 'Direnç', 'Resistance', 0, ['cleric', 'druid'], { ct: 'A', r: 'Dokunma', c: 1, roll: '1d4' }, 'Bir dost seçtiğin türden aldığı hasarı 1d4 azaltır (1 dk).');
  S('light', 'Işık', 'Light', 0, ['bard', 'cleric', 'sorcerer', 'wizard'], { ct: 'A', r: 'Dokunma' }, 'Bir nesne 1 saat boyunca meşale gibi parlar.');
  S('mage-hand', 'Büyülü El', 'Mage Hand', 0, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m' }, 'Havada süzülen hayalet bir el küçük eşyaları taşır, kapı açar.');
  S('minor-illusion', 'Küçük İllüzyon', 'Minor Illusion', 0, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m' }, 'Kısa bir ses ya da küçük bir hayali nesne yaratırsın.');
  S('prestidigitation', 'Hokkabazlık', 'Prestidigitation', 0, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '3 m' }, 'Küçük numaralar: mum yakma, temizleme, ısıtma, kıvılcım.');
  S('thaumaturgy', 'Mucize İşaretleri', 'Thaumaturgy', 0, ['cleric'], { ct: 'A', r: '9 m' }, 'Sesini gürleştirir, alevleri titretir, kapıları çarparsın.');
  S('druidcraft', 'Druid Sanatı', 'Druidcraft', 0, ['druid'], { ct: 'A', r: '9 m' }, 'Hava durumunu sezer, çiçek açtırır, küçük doğa etkileri yaratırsın.');
  S('spare-the-dying', 'Ölmekte Olanı Kurtar', 'Spare the Dying', 0, ['cleric', 'druid'], { ct: 'B', r: '4,5 m' }, '0 HP\'deki bir kişiyi dengeye getirirsin; artık ölüm zarı atmaz.');
  S('message', 'Mesaj', 'Message', 0, ['bard', 'druid', 'sorcerer', 'wizard'], { ct: 'A', r: '36 m' }, 'Uzaktaki birine fısıltıyla mesaj yollarsın; o da cevap verebilir.');
  S('mending', 'Onarma', 'Mending', 0, ['bard', 'cleric', 'druid', 'sorcerer', 'wizard'], { ct: '1 dk', r: 'Dokunma' }, 'Kırık bir eşyayı (zincir halkası, yırtık pelerin) tamir edersin.');
  S('dancing-lights', 'Dans Eden Işıklar', 'Dancing Lights', 0, ['bard', 'sorcerer', 'wizard'], { ct: 'A', r: '36 m', c: 1 }, 'Havada süzülen 4 ışık topu yaratırsın.');
  // 1. seviye
  S('bane', 'Lanet', 'Bane', 1, ['bard', 'cleric'], { ct: 'A', r: '9 m', c: 1, save: 'cha', roll: '1d4' }, '3 düşman, kurtaramazsa saldırı ve kurtarma atışlarından 1d4 düşer.');
  S('bless', 'Kutsama', 'Bless', 1, ['cleric', 'paladin'], { ct: 'A', r: '9 m', c: 1, roll: '1d4' }, '3 dost, saldırı ve kurtarma atışlarına +1d4 ekler (1 dk).');
  S('burning-hands', 'Yakan Eller', 'Burning Hands', 1, ['sorcerer', 'wizard'], { ct: 'A', r: '4,5 m koni', save: 'dex', dmg: '3d6', dt: 'fire', up: '1d6', half: 1 }, 'Parmak uçlarından alev yelpazesi: konideki herkes yanar. Kurtaran yarı hasar alır.');
  S('charm-person', 'Kişi Büyüleme', 'Charm Person', 1, ['bard', 'druid', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m', save: 'wis' }, 'Bir insansı kurtaramazsa 1 saat seni dostu sanır.');
  S('command', 'Emir', 'Command', 1, ['bard', 'cleric', 'paladin'], { ct: 'A', r: '18 m', save: 'wis' }, 'Tek kelimelik bir emir verirsin: "Kaç!", "Yat!", "Bırak!"');
  S('cure-wounds', 'Yara İyileştirme', 'Cure Wounds', 1, ['bard', 'cleric', 'druid', 'paladin', 'ranger'], { ct: 'A', r: 'Dokunma', heal: '2d8', hm: 1, up: '2d8' }, 'Dokunduğun kişi 2d8 + büyü değerin kadar iyileşir.');
  S('detect-magic', 'Büyü Algıla', 'Detect Magic', 1, ['bard', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'wizard'], { ct: 'A', r: 'Kendin', c: 1, rit: 1 }, '9 m içindeki büyüleri sezersin. Ritüel olarak slotsuz yapılabilir.');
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
  S('protection-from-evil-and-good', 'Kötülükten Korunma', 'Protection from Evil and Good', 1, ['cleric', 'paladin', 'warlock', 'wizard'], { ct: 'A', r: 'Dokunma', c: 1 }, 'İblis, ölü, peri gibi yaratıkların saldırıları dokunduğun kişiye dezavantajlı olur.');
  S('sanctuary', 'Sığınak', 'Sanctuary', 1, ['cleric'], { ct: 'B', r: '9 m', save: 'wis' }, 'Korunan kişiye saldırmak isteyen önce Bilgelik kurtarması geçmeli.');
  S('shield', 'Kalkan', 'Shield', 1, ['sorcerer', 'wizard'], { ct: 'T', r: 'Kendin' }, 'Vurulmak üzereyken tepkiyle AC\'ne +5 (sonraki turuna kadar).');
  S('shield-of-faith', 'İnanç Kalkanı', 'Shield of Faith', 1, ['cleric', 'paladin'], { ct: 'B', r: '18 m', c: 1 }, 'Bir dostun AC\'si 10 dk boyunca +2 olur.');
  S('sleep', 'Uyku', 'Sleep', 1, ['bard', 'sorcerer', 'wizard'], { ct: 'A', r: '18 m', c: 1, save: 'wis' }, '1,5 m alandaki yaratıklar kurtaramazsa sersemler, sonra uykuya dalar.');
  S('thunderwave', 'Gök Gürültüsü Dalgası', 'Thunderwave', 1, ['bard', 'druid', 'sorcerer', 'wizard'], { ct: 'A', r: '4,5 m küp', save: 'con', dmg: '2d8', dt: 'thunder', up: '1d8', half: 1 }, 'Gürleyen bir dalga: kurtaramayanlar hasar alır ve 3 m itilir.');
  S('expeditious-retreat', 'Hızlı Kaçış', 'Expeditious Retreat', 1, ['sorcerer', 'warlock', 'wizard'], { ct: 'B', r: 'Kendin', c: 1 }, '10 dk boyunca her tur bonus aksiyonla koşabilirsin.');
  S('speak-with-animals', 'Hayvanlarla Konuşma', 'Speak with Animals', 1, ['bard', 'druid', 'ranger'], { ct: 'A', r: 'Kendin', rit: 1 }, '10 dk boyunca hayvanlarla konuşabilirsin.');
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
  S('prayer-of-healing', 'İyileşme Duası', 'Prayer of Healing', 2, ['cleric', 'paladin'], { ct: '10 dk', r: '9 m', heal: '2d8', hm: 1, up: '1d8' }, '5 dosta kadar herkes 2d8 + büyü değerin kadar iyileşir.');
  S('scorching-ray', 'Kavurucu Işın', 'Scorching Ray', 2, ['sorcerer', 'wizard'], { ct: 'A', r: '36 m', atk: 'r', cnt: 3, dmg: '2d6', dt: 'fire', upn: 1 }, '3 ateş ışını fırlatırsın; her biri ayrı saldırı, 2d6 ateş hasarı.');
  S('shatter', 'Parçala', 'Shatter', 2, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '18 m', save: 'con', dmg: '3d8', dt: 'thunder', up: '1d8', half: 1 }, 'Kulakları sağır eden bir patlama: 3 m yarıçaptaki herkes hasar alır.');
  S('spiritual-weapon', 'Ruhani Silah', 'Spiritual Weapon', 2, ['cleric'], { ct: 'B', r: '18 m', c: 1, atk: 'm', dmg: '1d8', dm: 1, dt: 'force', up: '1d8' }, 'Havada süzülen bir silah yaratırsın; bonus aksiyonla onunla saldırırsın.');
  S('suggestion', 'Telkin', 'Suggestion', 2, ['bard', 'sorcerer', 'warlock', 'wizard'], { ct: 'A', r: '9 m', c: 1, save: 'wis' }, 'Makul görünen bir şeyi yapmasını büyüyle telkin edersin.');
  S('web', 'Ağ', 'Web', 2, ['sorcerer', 'wizard'], { ct: 'A', r: '18 m', c: 1, save: 'dex' }, '6 m küplük yapışkan ağ: içindekiler kurtaramazsa bağlanır.');
  S('spike-growth', 'Diken Bahçesi', 'Spike Growth', 2, ['druid', 'ranger'], { ct: 'A', r: '45 m', c: 1, dmg: '2d4', dt: 'piercing', auto: 1 }, 'Zemin dikenlenir: içinde her 1,5 m yürüyen 2d4 hasar alır.');
  S('barkskin', 'Ağaç Kabuğu Deri', 'Barkskin', 2, ['druid', 'ranger'], { ct: 'B', r: 'Dokunma' }, 'Bir dostun derisi sertleşir: AC en az 17 olur (1 saat).');
  S('pass-without-trace', 'İz Bırakmadan', 'Pass without Trace', 2, ['druid', 'ranger'], { ct: 'A', r: 'Kendin', c: 1 }, 'Sen ve yakınındaki dostların Gizlilik\'e +10 alırsınız.');
  S('silence', 'Sessizlik', 'Silence', 2, ['bard', 'cleric', 'ranger'], { ct: 'A', r: '36 m', c: 1, rit: 1 }, '6 m yarıçapta hiç ses çıkmaz; içeride sözlü büyü yapılamaz.');
  S('enhance-ability', 'Yetenek Güçlendirme', 'Enhance Ability', 2, ['bard', 'cleric', 'druid', 'sorcerer', 'wizard'], { ct: 'A', r: 'Dokunma', c: 1 }, 'Bir dost seçtiğin yetenekteki kontrollerde avantajlı olur.');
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

  D.NAMES_ROOM = ['ejder', 'zindan', 'kale', 'orman', 'mağara', 'kule', 'tapınak', 'taverna', 'liman', 'harabe', 'gölge', 'yıldız'];

  window.D = D;
})();
