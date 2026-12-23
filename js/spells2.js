/* Büyü kitabı: data.js'teki listeyi SRD 5.2'nin tamamına tamamlar (1–3. seviye oynanır, 4–9. seviye okumalık).
   Kaynak: Systems Reference Document 5.2 (CC BY 4.0); açıklamalar kendi kısa anlatımımız. Mesafeler metre.
   Alanlar data.js ile aynı. Ek alanlar:
   sch   büyü okulu (D.SCHOOLS)          long  ne zaman kullanılır, tek cümle (cantrip ve 1–3. seviye)
   dts   hasar türü seçilebiliyorsa liste (dt öntanımlı olan)
   dmg2  ikinci hasar [zar, tür], save2 ona karşı ayrı kurtarma, up2 onun slot başına artışı
   beam  5. seviyede zar yerine ışın sayısı artar */
(function () {
  const D = window.D, SP = D.SPELLS;
  const CLS = { b: 'bard', c: 'cleric', d: 'druid', p: 'paladin', r: 'ranger', s: 'sorcerer', l: 'warlock', w: 'wizard' };
  // cls: sınıf harfleri, ör. 'sw' = sorcerer + wizard
  function S(id, n, en, lv, cls, sch, o, d, long) {
    SP[id] = Object.assign({ id, n, en, lv, cls: cls.split('').map(k => CLS[k]), sch, d }, o);
    if (long) SP[id].long = long;
  }

  D.SCHOOLS = {
    abj: ['Koruma', '#5b9bd5', 'Kalkanlar, engeller ve büyü bozma: zararı durdurur.'],
    con: ['Çağırma', '#e0a030', 'Yaratık ya da nesne çağırır, seni başka yere ışınlar.'],
    div: ['Kehanet', '#9fb4c7', 'Gizli bilgiyi, geleceği ya da saklananı gösterir.'],
    enc: ['Efsun', '#e77fb3', 'Zihinleri etkiler: büyüler, uyutur, emir verir.'],
    evo: ['Yıkım', '#e2573b', 'Ateş, şimşek, ışık gibi saf enerji: hasar ve şifa.'],
    ill: ['İllüzyon', '#a57be0', 'Olmayanı gösterir, olanı gizler.'],
    nec: ['Ölüm', '#6fa36b', 'Yaşam enerjisi ve ölülerle oynar.'],
    tra: ['Dönüşüm', '#3fb5a3', 'Bir şeyi başka bir şeye çevirir ya da güçlendirir.']
  };

  // Cantrip
  S('elementalism', 'Element Oyunu', 'Elementalism', 0, 'dsw', 'tra', { ct: 'A', r: '9 m' },
    'Hava, toprak, ateş ya da suyla küçük etkiler yaratırsın: esinti, toz, zararsız kıvılcım, serin sis.',
    'Hasar vermez; sahneyi renklendirmek ve küçük dikkat dağıtmalar için.');
  S('sorcerous-burst', 'Büyü Patlaması', 'Sorcerous Burst', 0, 's', 'evo', { ct: 'A', r: '36 m', atk: 'r', dmg: '1d8', dt: 'fire', dts: ['acid', 'cold', 'fire', 'lightning', 'poison', 'psychic', 'thunder'] },
    'Türünü seçtiğin bir enerji topu atarsın. Zarda 8 gelirse bir d8 daha eklersin.',
    'Düşmanın dirençli olmadığı hasar türünü seçebildiğin için hep işe yarar.');
  S('starry-wisp', 'Yıldız Kıvılcımı', 'Starry Wisp', 0, 'bd', 'evo', { ct: 'A', r: '18 m', atk: 'r', dmg: '1d8', dt: 'radiant' },
    'Işık zerresi atarsın; vurulan hedef parlar ve görünmezlikten yararlanamaz.',
    'Görünmez ya da karanlıkta saklanan düşmanı ortaya çıkarmak için.');

  // 1. seviye
  S('alarm', 'Alarm', 'Alarm', 1, 'rw', 'abj', { ct: '1 dk', r: '9 m', rit: 1 },
    'Bir kapıyı ya da 6 m küplük alanı 8 saat korursun; biri girince zil çalar ya da zihninde uyarı duyarsın.',
    'Kamp kurarken ritüel yap: slot harcamaz, gece baskınını önler.');
  S('animal-friendship', 'Hayvan Dostluğu', 'Animal Friendship', 1, 'bdr', 'enc', { ct: 'A', r: '9 m', save: 'wis' },
    'Bir hayvan kurtaramazsa 24 saat seni dostu sayar.',
    'Kurt ya da ayı gibi bir hayvanla dövüşmek yerine onu yatıştır.');
  S('chromatic-orb', 'Renkli Küre', 'Chromatic Orb', 1, 'sw', 'evo', { ct: 'A', r: '27 m', atk: 'r', dmg: '3d8', dt: 'fire', dts: ['acid', 'cold', 'fire', 'lightning', 'poison', 'thunder'], up: '1d8' },
    'Türünü seçtiğin enerji küresini fırlatırsın. İki d8 aynı gelirse küre 9 m içindeki başka bir hedefe sıçrar.',
    'Tek hedefe güçlü hasar; düşmanın zayıf olduğu türü seç.');
  S('color-spray', 'Renk Saçılması', 'Color Spray', 1, 'bsw', 'ill', { ct: 'A', r: '4,5 m koni', save: 'con' },
    'Göz alan renkler: konideki kurtaramayanlar sonraki turunun sonuna kadar kör olur.',
    'Kalabalığa karşı kaçış ya da takıma avantaj sağlar.');
  S('create-or-destroy-water', 'Su Yarat ya da Yok Et', 'Create or Destroy Water', 1, 'cd', 'tra', { ct: 'A', r: '9 m' },
    'Yaklaşık 40 litre temiz su yaratır ya da yok edersin. Yağmur gibi yağdırıp ateş de söndürebilirsin.',
    'Yangın söndürmek, susuz kalmamak ya da sis dağıtmak için.');
  S('detect-evil-and-good', 'İyi ve Kötüyü Sez', 'Detect Evil and Good', 1, 'cp', 'div', { ct: 'A', r: 'Kendin', c: 1 },
    '10 dk boyunca 9 m içindeki iblis, ölü, peri, elemental gibi varlıkların yerini sezersin.',
    'Aranızda insan kılığında biri olduğundan şüpheleniyorsan.');
  S('detect-poison-and-disease', 'Zehir ve Hastalık Sez', 'Detect Poison and Disease', 1, 'cdpr', 'div', { ct: 'A', r: 'Kendin', c: 1, rit: 1 },
    '10 dk boyunca 9 m içindeki zehirleri, zehirli yaratıkları ve büyülü hastalıkları sezersin.',
    'Şüpheli bir ziyafetten önce ritüel olarak yap.');
  S('dissonant-whispers', 'Uyumsuz Fısıltılar', 'Dissonant Whispers', 1, 'b', 'enc', { ct: 'A', r: '18 m', save: 'wis', dmg: '3d6', dt: 'psychic', up: '1d6', half: 1 },
    'Zihninde rahatsız bir ezgi duyan hedef hasar alır ve tepkisiyle senden kaçar. Kurtaran yarı hasar alır, kaçmaz.',
    'Kaçan düşman dostlarının yanından geçerse fırsat saldırısı yer.');
  S('ensnaring-strike', 'Dolayan Vuruş', 'Ensnaring Strike', 1, 'r', 'con', { ct: 'B', r: 'Kendin', c: 1, save: 'str', dmg: '1d6', dt: 'piercing', up: '1d6' },
    'Vuruşundan hemen sonra sarmaşıklar hedefi sarar: kurtaramazsa bağlanır ve her turunun başında hasar alır.',
    'Kaçan ya da güçlü tek bir düşmanı yerinde tutar.');
  S('floating-disk', 'Süzülen Disk', 'Floating Disk', 1, 'w', 'con', { ct: 'A', r: '9 m', rit: 1 },
    '1 m çapında görünmez bir disk 1 saat peşinden gelir ve 225 kg taşır.',
    'Hazineyi ya da baygın arkadaşını taşımak için; ritüel olarak bedava.');
  S('grease', 'Yağ', 'Grease', 1, 'sw', 'con', { ct: 'A', r: '18 m', save: 'dex' },
    '3 m karelik zemini kaygan yağ kaplar; içindekiler, girenler ve turunu orada bitirenler kurtaramazsa yere düşer.',
    'Dar koridoru ya da kapı önünü kapatmak için; konsantrasyon istemez.');
  S('hex', 'Uğursuzluk', 'Hex', 1, 'l', 'enc', { ct: 'B', r: '27 m', c: 1, dmg: '1d6', dt: 'necrotic' },
    'Bir hedefi lanetlersin: ona her saldırı isabetinde +1d6 nekrotik hasar. Seçtiğin bir yetenekteki kontrolleri de dezavantajlı olur.',
    'Dövüşün başında yap; hedef ölünce bonus aksiyonla başkasına geçer.');
  S('hideous-laughter', 'Kontrolsüz Kahkaha', 'Hideous Laughter', 1, 'blw', 'enc', { ct: 'A', r: '9 m', c: 1, save: 'wis' },
    'Hedef kurtaramazsa gülmekten yere düşer ve hiçbir şey yapamaz. Her turunun sonunda ve hasar aldıkça yeniden dener.',
    'Bir düşmanı saf dışı bırak, önce diğerleriyle ilgilen.');
  S('ice-knife', 'Buz Bıçağı', 'Ice Knife', 1, 'dsw', 'con', { ct: 'A', r: '18 m', atk: 'r', dmg: '1d10', dt: 'piercing', dmg2: ['2d6', 'cold'], save2: 'dex', up2: '1d6' },
    'Buz parçası fırlatırsın: isabet ederse 1d10 delici. Iskalasa bile patlar: hedef ve 1,5 m yanındakiler Çeviklik kurtarmasını geçemezse 2d6 soğuk hasar alır.',
    'Yan yana duran düşmanlara iyi; dostlarını da vurur, dikkat et.');
  S('illusory-script', 'Gizli Yazı', 'Illusory Script', 1, 'blw', 'ill', { ct: '1 dk', r: 'Dokunma', rit: 1 },
    '10 gün boyunca yalnızca seçtiklerinin okuyabildiği bir yazı yazarsın; başkaları anlamsız ya da farklı bir metin görür.',
    'Gizli mesaj ya da sahte belge için.');
  S('jump', 'Zıplama', 'Jump', 1, 'drsw', 'tra', { ct: 'B', r: 'Dokunma' },
    'Gönüllü biri 1 dk boyunca turda bir kez 3 m hareket harcayıp 9 m\'ye kadar zıplar.',
    'Uçurum, duvar ya da düşman hattını aşmak için.');
  S('longstrider', 'Uzun Adım', 'Longstrider', 1, 'bdrw', 'tra', { ct: 'A', r: 'Dokunma' },
    'Dokunduğun kişinin hızı 1 saat boyunca +3 m olur.',
    'Konsantrasyon istemez; keşiften önce yap, saatlerce unut.');
  S('purify-food-and-drink', 'Yiyecek ve İçeceği Arındır', 'Purify Food and Drink', 1, 'cdp', 'tra', { ct: 'A', r: '3 m', rit: 1 },
    '1,5 m yarıçaptaki yiyecek ve içecekten zehri ve çürümeyi giderirsin.',
    'Yolculukta ve şüpheli sofralarda; ritüel olarak bedava.');
  S('ray-of-sickness', 'Hastalık Işını', 'Ray of Sickness', 1, 'sw', 'nec', { ct: 'A', r: '18 m', atk: 'r', dmg: '2d8', dt: 'poison', up: '1d8' },
    'Yeşil bir ışın: vurulan hedef hasar alır ve sonraki turunun sonuna kadar zehirlenir.',
    'Hem hasar hem zayıflatma; ölülere ve yapılara zehir çoğunlukla işlemez.');
  S('silent-image', 'Sessiz Görüntü', 'Silent Image', 1, 'bsw', 'ill', { ct: 'A', r: '18 m', c: 1 },
    '4,5 m küpe sığan, sessiz bir hayali görüntü yaratırsın ve aksiyonla hareket ettirirsin. 10 dk sürer.',
    'Sahte duvar arkasına saklan ya da nöbetçiyi oyala.');
  S('unseen-servant', 'Görünmez Hizmetçi', 'Unseen Servant', 1, 'blw', 'con', { ct: 'A', r: '18 m', rit: 1 },
    '1 saat boyunca basit işler yapan görünmez bir güç çağırırsın. Saldıramaz.',
    'Şüpheli sandığı ya da kolu ona açtır, tuzak ona patlasın.');

  // 2. seviye
  S('alter-self', 'Kendini Değiştir', 'Alter Self', 2, 'sw', 'tra', { ct: 'A', r: 'Kendin', c: 1 },
    '1 saat boyunca biri: solungaç ve yüzme hızı, bambaşka bir görünüş ya da 1d6 hasarlı pençeler.',
    'Aksiyonla seçeneği değiştirebilirsin; sızma görevlerine uygun.');
  S('animal-messenger', 'Hayvan Ulak', 'Animal Messenger', 2, 'bdr', 'enc', { ct: 'A', r: '9 m', rit: 1, save: 'cha' },
    'Minik bir hayvan 25 kelimelik mesajını tanıdığın bir yere götürür (24 saatte yaklaşık 40 km).',
    'Uzaktaki bir müttefike haber salmak için.');
  S('arcane-lock', 'Büyülü Kilit', 'Arcane Lock', 2, 'w', 'abj', { ct: 'A', r: 'Dokunma' },
    'Bir kapı, sandık ya da pencereyi büyüyle kilitlersin; yalnızca seçtiklerin ya da şifreyi bilenler açar.',
    'Peşindekileri durdurmak ya da güvenle dinlenmek için.');
  S('arcanists-magic-aura', 'Sahte Büyü Aurası', 'Arcanist\'s Magic Aura', 2, 'w', 'ill', { ct: 'A', r: 'Dokunma' },
    '24 saat boyunca bir yaratığın türünü ya da bir eşyanın büyüsünü algılama büyülerine karşı yanlış gösterirsin.',
    'Büyülü eşyayı sıradan göstererek kaçırmak için.');
  S('augury', 'Kehanet', 'Augury', 2, 'cdw', 'div', { ct: '1 dk', r: 'Kendin', rit: 1 },
    'Önümüzdeki 30 dakikada yapacağın bir işin sonucu için işaret alırsın: iyi, kötü, ikisi birden ya da hiçbiri.',
    'Hangi kapıya gireceğinize karar veremediğinizde GM\'den ipucu almanın yolu.');
  S('blindnessdeafness', 'Körlük ya da Sağırlık', 'Blindness/Deafness', 2, 'bcsw', 'tra', { ct: 'A', r: '36 m', save: 'con' },
    'Bir hedef kurtaramazsa 1 dk kör ya da sağır olur; her turunun sonunda yeniden dener.',
    'Konsantrasyon istemez. Kör düşman hedef görmesi gereken büyüleri yapamaz.');
  S('calm-emotions', 'Duyguları Yatıştır', 'Calm Emotions', 2, 'bc', 'enc', { ct: 'A', r: '18 m', c: 1, save: 'cha' },
    '6 m yarıçaptaki insansılar ya korku ve büyülenmeden korunur ya da düşmanlıklarını bırakır.',
    'Kavga çıkmadan durdurmak ya da korkmuş takımı toparlamak için.');
  S('continual-flame', 'Sönmeyen Alev', 'Continual Flame', 2, 'cdw', 'evo', { ct: 'A', r: 'Dokunma' },
    'Bir nesnede ısı vermeyen, hiç sönmeyen bir alev yakarsın (6 m parlak, 6 m loş ışık).',
    'Bir kez yap, meşale derdin bitsin.');
  S('darkvision', 'Karanlıkta Görüş', 'Darkvision', 2, 'drsw', 'tra', { ct: 'A', r: 'Dokunma' },
    'Dokunduğun gönüllü kişi 8 saat boyunca karanlıkta 45 m görür.',
    'İnsan ya da buçukluk arkadaşın mağarada kör kalmasın.');
  S('detect-thoughts', 'Düşünce Oku', 'Detect Thoughts', 2, 'bsw', 'div', { ct: 'A', r: 'Kendin', c: 1, save: 'wis' },
    '9 m içindeki düşünen varlıkları sezersin ya da birinin yüzeydeki düşüncelerini okursun. Kurtaramazsa daha derine inersin.',
    'Sorguda ve yalan yakalamada çok işe yarar.');
  S('dragons-breath', 'Ejder Nefesi', 'Dragon\'s Breath', 2, 'sw', 'tra', { ct: 'B', r: 'Dokunma', c: 1, save: 'dex', dmg: '3d6', dt: 'fire', dts: ['acid', 'cold', 'fire', 'lightning', 'poison'], up: '1d6', half: 1 },
    'Bir dosta ejder nefesi verirsin: 1 dk boyunca aksiyonuyla 4,5 m koniye 3d6 hasar püskürtür.',
    'Ruh hayvanına ya da büyüsü biten arkadaşına ver.');
  S('enlargereduce', 'Büyüt ya da Küçült', 'Enlarge/Reduce', 2, 'bdsw', 'tra', { ct: 'A', r: '9 m', c: 1, save: 'con' },
    'Hedefi bir boy büyütürsün (Güç avantajı, silahına +1d4) ya da küçültürsün (Güç dezavantajı, silahından −1d4). 1 dk.',
    'Barbarı büyüt ya da güçlü düşmanı küçült. Gönüllü hedef kurtarma atmaz.');
  S('enthrall', 'Dikkat Çekme', 'Enthrall', 2, 'bl', 'enc', { ct: 'A', r: '18 m', c: 1, save: 'wis' },
    'Sözlerinle dinleyenleri oyalarsın; kurtaramayanların Algı kontrolü ve pasif algısı −10 olur.',
    'Sen konuşurken düzenbaz arkadan geçsin.');
  S('find-steed', 'Binek Çağır', 'Find Steed', 2, 'p', 'con', { ct: 'A', r: '9 m' },
    'Sana sadık, ruhani bir binek çağırırsın; sırtında gezer ve birlikte dövüşürsünüz.',
    'Bir kez çağır, ölene ya da gönderene kadar kalır.');
  S('find-traps', 'Tuzak Sez', 'Find Traps', 2, 'cdr', 'div', { ct: 'A', r: '36 m' },
    'Görüş hattında tuzak olup olmadığını ve genel tehlikesini sezersin; yerini söylemez.',
    'Hazine odasına girmeden önce.');
  S('flame-blade', 'Alev Kılıcı', 'Flame Blade', 2, 'ds', 'evo', { ct: 'B', r: 'Kendin', c: 1, atk: 'm', dmg: '3d6', dm: 1, dt: 'fire', up: '1d6' },
    'Elinde 10 dk yanan bir kılıç belirir; aksiyonla büyü saldırısı yaparsın.',
    'Tek slotla uzun dövüş boyunca iyi hasar; aynı zamanda ışık verir.');
  S('gentle-repose', 'Huzurlu Uyku', 'Gentle Repose', 2, 'cpw', 'nec', { ct: 'A', r: 'Dokunma', rit: 1 },
    'Bir cesedi 10 gün çürümekten ve ölüye dönüşmekten korursun; diriltme süresi de durur.',
    'Arkadaşın öldüyse ve diriltecek kimse yakında değilse.');
  S('gust-of-wind', 'Rüzgâr Hamlesi', 'Gust of Wind', 2, 'drsw', 'evo', { ct: 'A', r: '18 m çizgi', c: 1, save: 'str' },
    '18 m uzun, 3 m geniş güçlü rüzgâr: kurtaramayanlar 4,5 m itilir, sana yaklaşmak iki kat hareket ister.',
    'Koridorda düşmanı uzak tutar, gazı ve sisi dağıtır.');
  S('knock', 'Kilit Aç', 'Knock', 2, 'bsw', 'tra', { ct: 'A', r: '18 m' },
    'Bir kilidi, sürgüyü ya da kelepçeyi açarsın. 90 m\'den duyulan gürültülü bir tık sesi çıkar.',
    'Düzenbaz yoksa kapıyı aç, ama sessiz olmaz.');
  S('levitate', 'Havada Süzülme', 'Levitate', 2, 'sw', 'tra', { ct: 'A', r: '18 m', c: 1, save: 'con' },
    'Bir yaratığı ya da nesneyi 6 m\'ye kadar havaya kaldırırsın (10 dk). İstemeyen hedef kurtarma atar.',
    'Yalnızca yakın dövüşen bir düşman havada çaresiz kalır.');
  S('locate-animals-or-plants', 'Hayvan ya da Bitki Bul', 'Locate Animals or Plants', 2, 'bdr', 'div', { ct: 'A', r: 'Kendin', rit: 1 },
    '8 km içindeki en yakın istediğin tür hayvan ya da bitkinin yönünü ve uzaklığını öğrenirsin.',
    'İz sürmede ve şifalı bitki aramada; ritüel olarak bedava.');
  S('locate-object', 'Nesne Bul', 'Locate Object', 2, 'bcdprw', 'div', { ct: 'A', r: 'Kendin', c: 1 },
    '10 dk boyunca tanıdığın bir nesnenin ya da türünün yönünü sezersin (300 m içinde).',
    'Çalınan eşyayı ya da kayıp anahtarı bulmak için. Kurşun engeller.');
  S('magic-mouth', 'Büyülü Ağız', 'Magic Mouth', 2, 'bw', 'ill', { ct: '1 dk', r: '9 m', rit: 1 },
    'Bir nesneye 25 kelimelik mesaj saklarsın; belirlediğin şey olunca senin sesinle söyler.',
    'Alarm, şaka ya da şifreli kapı için.');
  S('mind-spike', 'Zihin Dikeni', 'Mind Spike', 2, 'lsw', 'div', { ct: 'A', r: '36 m', c: 1, save: 'wis', dmg: '3d8', dt: 'psychic', up: '1d8', half: 1 },
    'Zihinsel hasar verirsin; kurtaramayanın yerini 1 saat boyunca bilirsin ve senden saklanamaz.',
    'Kaçacak ya da görünmez olacak düşmanı işaretlemek için.');
  S('phantasmal-force', 'Hayali Tehlike', 'Phantasmal Force', 2, 'bsw', 'ill', { ct: 'A', r: '18 m', c: 1, save: 'int', dmg: '2d8', dt: 'psychic' },
    'Yalnızca hedefin gördüğü bir hayal yaratırsın. Kurtaramazsa gerçek sanır; hayal ona zarar verebiliyorsa her turunda 2d8 zihinsel hasar alır.',
    'Zekâsı düşük, iri düşmanlara karşı çok iyi.');
  S('protection-from-poison', 'Zehirden Korunma', 'Protection from Poison', 2, 'cdpr', 'abj', { ct: 'A', r: 'Dokunma' },
    'Zehirlenmeyi bitirirsin; hedef 1 saat zehre dirençli ve kurtarmalarda avantajlı olur.',
    'Örümcek, yılan ya da zehirli tuzak beklerken önceden yap.');
  S('ray-of-enfeeblement', 'Zayıflatma Işını', 'Ray of Enfeeblement', 2, 'lw', 'nec', { ct: 'A', r: '18 m', c: 1, save: 'con' },
    'Kurtaramayan hedef Güç atışlarında dezavantajlı olur ve her hasarından 1d8 düşer. Kurtaran, sıradaki saldırısını dezavantajla yapar.',
    'Güçle vuran iri düşmana karşı.');
  S('rope-trick', 'İp Numarası', 'Rope Trick', 2, 'w', 'tra', { ct: 'A', r: 'Dokunma' },
    'Dikilen ipin tepesinde 8 kişilik gizli bir boşluk açılır; 1 saat kimse sizi içeride bulamaz.',
    'Zindanın ortasında güvenli kısa dinlenme.');
  S('see-invisibility', 'Görünmezi Gör', 'See Invisibility', 2, 'bsw', 'div', { ct: 'A', r: 'Kendin' },
    '1 saat boyunca görünmez yaratık ve nesneleri görürsün.',
    'Görünmez düşman dezavantajını senin için kaldırır.');
  S('shining-smite', 'Parlayan Darbe', 'Shining Smite', 2, 'p', 'tra', { ct: 'B', r: 'Kendin', c: 1, dmg: '2d6', dt: 'radiant', up: '1d6' },
    'Vuruşundan sonra +2d6 ışıltılı hasar; hedef 1 dk parlar ve ona yapılan saldırılar avantajlı olur.',
    'Güçlü tek düşmana vur, bütün takım avantaj kazansın.');
  S('spider-climb', 'Örümcek Tırmanışı', 'Spider Climb', 2, 'lsw', 'tra', { ct: 'A', r: 'Dokunma', c: 1 },
    'Bir gönüllü 1 saat boyunca duvarda ve tavanda elleri boş yürür.',
    'Tavandan ok atan bir okçuya yakın dövüşçüler ulaşamaz.');
  S('warding-bond', 'Koruma Bağı', 'Warding Bond', 2, 'cp', 'abj', { ct: 'A', r: 'Dokunma' },
    'Bağlandığın dost 18 m içindeyken AC ve kurtarmalarına +1 alır, her hasarın yarısını alır; aldığı hasar kadar sen de alırsın.',
    'Canı düşük ama önemli arkadaşı korumak için. Kendi canına dikkat et.');
  S('zone-of-truth', 'Doğruluk Alanı', 'Zone of Truth', 2, 'bcp', 'enc', { ct: 'A', r: '18 m', save: 'cha' },
    '4,5 m yarıçapta kurtaramayanlar 10 dk bilerek yalan söyleyemez. Kimin kurtardığını bilirsin.',
    'Sorguda harika; susmak ya da lafı dolandırmak serbesttir.');

  // 3. seviye
  S('animate-dead', 'Ölüyü Canlandır', 'Animate Dead', 3, 'cw', 'nec', { ct: '1 dk', r: '3 m' },
    'Bir kemik yığını ya da cesetten sana itaat eden iskelet ya da zombi yaratırsın. 24 saat sonra büyüyü yenilemezsen kontrolün biter.',
    'Bonus aksiyonla emir verirsin. Köyde yapmak hoş karşılanmaz.');
  S('beacon-of-hope', 'Umut Işığı', 'Beacon of Hope', 3, 'c', 'abj', { ct: 'A', r: '9 m', c: 1 },
    'Seçtiklerin 1 dk boyunca Bilgelik ve ölüm kurtarmalarında avantajlı olur; her iyileşmeleri en yüksek zardan sayılır.',
    'Büyük bir iyileştirmeden hemen önce yap.');
  S('bestow-curse', 'Lanetle', 'Bestow Curse', 3, 'bcw', 'nec', { ct: 'A', r: 'Dokunma', c: 1, save: 'wis' },
    'Kurtaramayan lanetlenir, etkiyi sen seçersin: bir yetenekte dezavantaj, sana saldırılarda dezavantaj, turunu boşa geçirme riski ya da vuruşlarından +1d8 nekrotik.',
    'Bölüm sonu düşmanını zayıflatmak için; 5. seviye slotla konsantrasyon istemez.');
  S('blink', 'Göz Kırpma', 'Blink', 3, 'sw', 'tra', { ct: 'A', r: 'Kendin', roll: '1d6' },
    '1 dk boyunca her turunun sonunda d6 at: 4–6 gelirse sonraki turuna kadar başka düzleme kaybolursun.',
    'Vur ve kaybol: yarı ihtimalle sana kimse dokunamaz, konsantrasyon istemez.');
  S('call-lightning', 'Yıldırım Çağır', 'Call Lightning', 3, 'd', 'con', { ct: 'A', r: '36 m', c: 1, save: 'dex', dmg: '3d10', dt: 'lightning', up: '1d10', half: 1 },
    'Fırtına bulutu çağırırsın. Hemen ve sonraki her turda aksiyonla bir noktaya yıldırım düşürürsün (1,5 m).',
    'Tek slotla 10 dk boyunca her tur hasar. Açık havada fırtına varsa +1d10.');
  S('clairvoyance', 'Uzağı Görme', 'Clairvoyance', 3, 'bcsw', 'div', { ct: '10 dk', r: '1,6 km', c: 1 },
    'Bildiğin ya da belli bir yere görünmez bir algılayıcı koyar, 10 dk oradan görür ya da duyarsın.',
    'Kapının arkasını açmadan önce öğren.');
  S('conjure-animals', 'Hayvan Ruhları Çağır', 'Conjure Animals', 3, 'dr', 'con', { ct: 'A', r: '18 m', c: 1, save: 'dex', dmg: '3d10', dt: 'slashing', up: '1d10' },
    'Büyük bir ruhani sürü belirir ve seninle 9 m hareket eder. 3 m yakınına gelen düşman kurtaramazsa hasar alır.',
    'Sürüyü her tur düşmanların üstüne kaydır; yanındayken Güç kurtarmaların avantajlı.');
  S('counterspell', 'Karşı Büyü', 'Counterspell', 3, 'lsw', 'abj', { ct: 'T', r: '18 m', save: 'con' },
    'Büyü yapan birini tepkiyle durdurursun: kurtaramazsa büyüsü boşa gider (slotu harcanmaz).',
    'Düşman büyücü "büyü yapıyorum" dediği anda söyle.');
  S('create-food-and-water', 'Yiyecek ve Su Yarat', 'Create Food and Water', 3, 'cp', 'con', { ct: 'A', r: '9 m' },
    'Yaklaşık 20 kg yiyecek ve 110 litre su yaratırsın; yiyecek 24 saatte bozulur.',
    'Uzun yolculukta 15 kişiyi doyurur.');
  S('daylight', 'Gün Işığı', 'Daylight', 3, 'cdprs', 'evo', { ct: 'A', r: '18 m' },
    '18 m yarıçapı 1 saat güneş ışığı doldurur; 3. seviye ve altı büyülü karanlığı yok eder.',
    'Güneşten zarar gören vampir ve benzerlerine karşı.');
  S('dispel-magic', 'Büyü Boz', 'Dispel Magic', 3, 'bcdlprsw', 'abj', { ct: 'A', r: '36 m' },
    'Bir hedefteki 3. seviye ve altı büyüyü bitirirsin. Daha yükseği için büyü yeteneğinle DC 10 + büyü seviyesi kontrolü atarsın.',
    'Lanetli kapı, büyülü engel ya da takım arkadaşındaki kötü büyü için.');
  S('fear', 'Korku Sal', 'Fear', 3, 'blsw', 'ill', { ct: 'A', r: '9 m koni', c: 1, save: 'wis' },
    'Konideki kurtaramayanlar elindekini düşürür, korkar ve senden kaçar.',
    'Kalabalığı dağıtır; silahını düşüren düşman geri dönünce de zayıftır.');
  S('fireball', 'Ateş Topu', 'Fireball', 3, 'sw', 'evo', { ct: 'A', r: '45 m', save: 'dex', dmg: '8d6', dt: 'fire', up: '1d6', half: 1 },
    'Seçtiğin noktada 6 m yarıçaplı patlama: herkes yanar, yanıcı eşyalar tutuşur.',
    'Kalabalığa karşı en iyi büyü. Dostların alanda mı, önce sor!');
  S('fly', 'Uçma', 'Fly', 3, 'lsw', 'tra', { ct: 'A', r: 'Dokunma', c: 1 },
    'Bir gönüllü 10 dk boyunca 18 m hızla uçar.',
    'Konsantrasyonun bozulursa uçan kişi düşer; yanında Tüy Düşüşü olsun.');
  S('gaseous-form', 'Gaz Şekli', 'Gaseous Form', 3, 'lsw', 'tra', { ct: 'A', r: 'Dokunma', c: 1 },
    'Bir gönüllü 1 saat sis bulutuna döner: 3 m hızla uçar, küçük deliklerden geçer, saldıramaz ve büyü yapamaz.',
    'Kilitli kapının altından ya da parmaklıktan geçmek için.');
  S('glyph-of-warding', 'Koruyucu Yazıt', 'Glyph of Warding', 3, 'bcw', 'abj', { ct: '1 sa', r: 'Dokunma', save: 'dex', dmg: '5d8', dt: 'fire', dts: ['acid', 'cold', 'fire', 'lightning', 'thunder'], up: '1d8', half: 1 },
    'Bir yüzeye gizli yazıt çizersin; belirlediğin şey olunca 6 m yarıçapta patlar ya da içine sakladığın büyüyü salar.',
    'Kampın girişine ya da hazine sandığına tuzak kur.');
  S('haste', 'Hızlandırma', 'Haste', 3, 'sw', 'tra', { ct: 'A', r: '9 m', c: 1 },
    'Bir dostun hızı iki katına çıkar, AC\'si +2 olur ve her tur bir ek aksiyon alır (tek saldırı, koşma, saklanma gibi). 1 dk.',
    'Savaşçıya ya da düzenbaza ver. Bitince hedef bir tur hiçbir şey yapamaz.');
  S('hypnotic-pattern', 'Hipnotik Desen', 'Hypnotic Pattern', 3, 'blsw', 'ill', { ct: 'A', r: '36 m', c: 1, save: 'wis' },
    '9 m küpteki kurtaramayanlar büyülenir, donup kalır. Hasar alan ya da dürtülen uyanır.',
    'Yarısını dondur, kalanıyla dövüş. Donmuşlara vurmayın.');
  S('lightning-bolt', 'Şimşek', 'Lightning Bolt', 3, 'sw', 'evo', { ct: 'A', r: '30 m çizgi', save: 'dex', dmg: '8d6', dt: 'lightning', up: '1d6', half: 1 },
    'Senden çıkan 30 m uzun, 1,5 m geniş şimşek çizgideki herkesi çarpar.',
    'Koridorda ya da sıraya dizilmiş düşmanlara.');
  S('magic-circle', 'Büyü Çemberi', 'Magic Circle', 3, 'clpw', 'abj', { ct: '1 dk', r: '3 m' },
    '3 m yarıçaplı çember 1 saat boyunca seçtiğin tür varlıkları (iblis, ölü, peri...) dışarıda ya da içeride tutar.',
    'Ters kurup çağırdığın iblisi hapsedebilirsin.');
  S('major-image', 'Büyük Görüntü', 'Major Image', 3, 'blsw', 'ill', { ct: 'A', r: '36 m', c: 1 },
    '6 m küpe sığan, sesi, kokusu ve sıcaklığı olan hayali bir görüntü yaratırsın (10 dk).',
    'Sahte ejder, köprü ya da asker: düşman dokunana kadar inanır.');
  S('mass-healing-word', 'Toplu İyileştiren Söz', 'Mass Healing Word', 3, 'bc', 'abj', { ct: 'B', r: '18 m', heal: '2d4', hm: 1, up: '1d4' },
    'Gördüğün 6 kişiye kadar herkes 2d4 + büyü değerin kadar iyileşir.',
    'Birkaç arkadaşın birden yere düştüyse hepsini kaldırır.');
  S('meld-into-stone', 'Taşa Karış', 'Meld into Stone', 3, 'cdr', 'tra', { ct: 'A', r: 'Dokunma', rit: 1 },
    'Eşyalarınla birlikte bir taşın içine girer, 8 saate kadar saklanırsın.',
    'Güvenle dinlenmek ya da pusu kurmak için.');
  S('nondetection', 'İzlenmezlik', 'Nondetection', 3, 'brw', 'abj', { ct: 'A', r: 'Dokunma' },
    'Bir kişi, yer ya da nesne 8 saat boyunca kehanet büyüleriyle bulunamaz ve izlenemez.',
    'Sizi büyüyle takip eden biri varsa.');
  S('phantom-steed', 'Hayalet At', 'Phantom Steed', 3, 'w', 'ill', { ct: '1 dk', r: '9 m', rit: 1 },
    '1 saat boyunca 30 m hızla koşan hayalet bir at çağırırsın.',
    'Ritüel olarak bedava; uzun yolu kısaltır.');
  S('plant-growth', 'Bitki Büyüt', 'Plant Growth', 3, 'bdr', 'tra', { ct: 'A', r: '45 m' },
    '30 m yarıçaptaki bitkiler gürleşir: her 1,5 m için 6 m hareket harcanır. 8 saatlik sürümü tarlayı bir yıl bereketlendirir.',
    'Ormanda kovalanıyorsan düşman neredeyse durur; konsantrasyon istemez.');
  S('protection-from-energy', 'Enerjiden Korunma', 'Protection from Energy', 3, 'cdrsw', 'abj', { ct: 'A', r: 'Dokunma', c: 1 },
    'Bir gönüllü 1 saat boyunca asit, soğuk, ateş, yıldırım ya da gök gürültüsünden birine dirençli olur.',
    'Ejderle dövüşmeden önce onun nefes türünü seç.');
  S('remove-curse', 'Laneti Kaldır', 'Remove Curse', 3, 'clpw', 'abj', { ct: 'A', r: 'Dokunma' },
    'Dokunduğun kişi ya da nesnedeki bütün lanetler biter; lanetli eşya çıkarılabilir.',
    'O yüzüğü takmayacaktın...');
  S('revivify', 'Hayata Döndür', 'Revivify', 3, 'cdpr', 'nec', { ct: 'A', r: 'Dokunma' },
    'Son 1 dakikada ölmüş birini 1 HP ile diriltirsin (300 altınlık elmas harcar).',
    'Elması önceden satın alın; dövüşte ölen arkadaş için tek şans.');
  S('sending', 'Uzağa Mesaj', 'Sending', 3, 'bcw', 'div', { ct: 'A', r: 'Sınırsız' },
    'Tanıdığın birine 25 kelimelik mesaj yollarsın; o da hemen cevap verebilir.',
    'Başka şehirdeki müttefike ya da kötü adama laf atmak için.');
  S('sleet-storm', 'Karla Karışık Fırtına', 'Sleet Storm', 3, 'dsw', 'con', { ct: 'A', r: '45 m', c: 1, save: 'dex' },
    '6 m yarıçapta görüş kapanır, zemin buz tutar. İçeride kurtaramayan düşer ve konsantrasyonunu kaybeder.',
    'Düşman büyücülerin üstüne bırak.');
  S('slow', 'Yavaşlatma', 'Slow', 3, 'bsw', 'tra', { ct: 'A', r: '36 m', c: 1, save: 'wis' },
    '6 hedefe kadar: hızları yarıya iner, AC −2, tepki yok, turda tek saldırı ve ya aksiyon ya bonus aksiyon.',
    'Çok saldırılı güçlü düşmanı ciddi biçimde yavaşlatır.');
  S('speak-with-dead', 'Ölüyle Konuş', 'Speak with Dead', 3, 'bcw', 'nec', { ct: 'A', r: '3 m' },
    'Ağzı olan bir cesede 5 soru sorarsın; yaşarken bildiklerini kısa ve bulmaca gibi yanıtlar.',
    'Cinayet çözmenin en kısa yolu.');
  S('speak-with-plants', 'Bitkilerle Konuş', 'Speak with Plants', 3, 'bdr', 'tra', { ct: 'A', r: 'Kendin' },
    '10 dk boyunca 9 m içindeki bitkilerle konuşur, son bir günde olanları sorarsın; zorlu araziyi açtırabilirsin.',
    'Ormanda iz sürerken tanık bol olur.');
  S('spirit-guardians', 'Ruhani Muhafızlar', 'Spirit Guardians', 3, 'c', 'con', { ct: 'A', r: 'Kendin (4,5 m)', c: 1, save: 'wis', dmg: '3d8', dt: 'radiant', dts: ['radiant', 'necrotic'], up: '1d8', half: 1 },
    'Çevrende koruyucu ruhlar döner: 4,5 m içindeki düşmanlar yavaşlar ve kurtaramazsa 3d8 hasar alır.',
    'Rahibin en güçlü büyüsü: yap ve düşmanların arasına yürü.');
  S('stinking-cloud', 'Kokuşmuş Bulut', 'Stinking Cloud', 3, 'bsw', 'con', { ct: 'A', r: '27 m', c: 1, save: 'con' },
    '6 m yarıçaplı mide bulandıran gaz: içinde tura başlayan kurtaramazsa zehirlenir ve o tur aksiyon yapamaz.',
    'Kapı ağzına koy, düşman ya bekler ya turunu kaybeder.');
  S('tiny-hut', 'Küçük Sığınak', 'Tiny Hut', 3, 'bw', 'evo', { ct: '1 dk', r: 'Kendin', rit: 1 },
    '3 m yarıçaplı kubbe 8 saat sizi hava koşullarından, yaratıklardan ve büyülerden korur.',
    'Zindanda uzun dinlenmenin güvenli yolu; ritüel olarak bedava.');
  S('tongues', 'Diller', 'Tongues', 3, 'bclsw', 'div', { ct: 'A', r: 'Dokunma' },
    'Bir kişi 1 saat boyunca her dili anlar ve onu herkes anlar.',
    'Pazarlık ve sorgu için; canavarlarla konuşmayı da dene.');
  S('vampiric-touch', 'Vampir Dokunuşu', 'Vampiric Touch', 3, 'lsw', 'nec', { ct: 'A', r: 'Kendin', c: 1, atk: 'm', dmg: '3d6', dt: 'necrotic', up: '1d6' },
    'Dokunuşun 3d6 nekrotik hasar verir ve hasarın yarısı kadar iyileşirsin. 1 dk boyunca her tur yinelersin.',
    'Yakında sıkışan büyücü için hem hasar hem can.');
  S('water-breathing', 'Su Altında Nefes', 'Water Breathing', 3, 'drsw', 'tra', { ct: 'A', r: '9 m', rit: 1 },
    '10 kişiye kadar herkes 24 saat su altında nefes alır.',
    'Batık tapınağa inmeden önce; ritüel olarak bedava.');
  S('water-walk', 'Su Üstünde Yürü', 'Water Walk', 3, 'cdrs', 'tra', { ct: 'A', r: '9 m', rit: 1 },
    '10 kişiye kadar herkes 1 saat su, çamur, kar ya da lav üstünde yürür (lav yine yakar).',
    'Nehri ya da bataklığı köprüsüz geçin.');
  S('wind-wall', 'Rüzgâr Duvarı', 'Wind Wall', 3, 'dr', 'evo', { ct: 'A', r: '36 m', c: 1, save: 'str', dmg: '4d8', dt: 'bludgeoning', half: 1 },
    '15 m uzun, 4,5 m yüksek rüzgâr duvarı: çıktığı yerdekilere hasar verir; oklar ve küçük uçan yaratıklar geçemez.',
    'Okçulara karşı tam koruma.');

  // 4. seviye
  S('arcane-eye', 'Gizemli Göz', 'Arcane Eye', 4, 'w', 'div', { ct: 'A', r: '9 m', c: 1 },
    'Uçan görünmez bir göz yaratır, 1 saat boyunca gördüklerini zihninde izlersin. Küçük deliklerden geçer.');
  S('aura-of-life', 'Yaşam Aurası', 'Aura of Life', 4, 'cp', 'abj', { ct: 'A', r: 'Kendin (9 m)', c: 1 },
    'Çevrendeki dostlar nekrotik hasara dirençli olur; 0 HP\'deki dost auranda tura başlarsa 1 HP kazanır.');
  S('banishment', 'Sürgün', 'Banishment', 4, 'clpsw', 'abj', { ct: 'A', r: '9 m', c: 1, save: 'cha' },
    'Kurtaramayan hedef 1 dk başka bir düzleme gider. Başka düzlemden gelen biri süre dolunca geri dönemez.');
  S('black-tentacles', 'Kara Dokunaçlar', 'Black Tentacles', 4, 'w', 'con', { ct: 'A', r: '27 m', c: 1, save: 'str', dmg: '3d6', dt: 'bludgeoning' },
    '6 m karelik zeminden dokunaçlar çıkar: kurtaramayan hasar alır ve bağlanır.');
  S('blight', 'Çürütme', 'Blight', 4, 'dlsw', 'nec', { ct: 'A', r: '9 m', save: 'con', dmg: '8d8', dt: 'necrotic', up: '1d8', half: 1 },
    'Bir yaratığın yaşam özünü kurutursun. Bitki yaratıklar kurtaramaz.');
  S('charm-monster', 'Canavar Büyüleme', 'Charm Monster', 4, 'bdlsw', 'enc', { ct: 'A', r: '9 m', save: 'wis' },
    'Herhangi bir yaratık kurtaramazsa 1 saat sana dostça davranır.');
  S('compulsion', 'Zorlama', 'Compulsion', 4, 'b', 'enc', { ct: 'A', r: '9 m', c: 1, save: 'wis' },
    'Kurtaramayanlar her tur senin seçtiğin yöne yürümek zorunda kalır.');
  S('confusion', 'Şaşkınlık', 'Confusion', 4, 'bdsw', 'enc', { ct: 'A', r: '27 m', c: 1, save: 'wis' },
    '3 m yarıçaptaki kurtaramayanlar ne yapacağını şaşırır; davranışlarını her tur zar belirler.');
  S('conjure-minor-elementals', 'Küçük Elemental Çağır', 'Conjure Minor Elementals', 4, 'dw', 'con', { ct: 'A', r: 'Kendin (4,5 m)', c: 1, dmg: '2d8', dt: 'fire', dts: ['acid', 'cold', 'fire', 'lightning'], up: '1d8' },
    'Çevrende element ruhları döner; içindeki düşmanlara her isabetin +2d8 hasar verir.');
  S('conjure-woodland-beings', 'Orman Ruhları Çağır', 'Conjure Woodland Beings', 4, 'dr', 'con', { ct: 'A', r: 'Kendin (3 m)', c: 1, save: 'wis', dmg: '5d8', dt: 'force', up: '1d8', half: 1 },
    'Çevrende doğa ruhları döner ve yaklaşan düşmanlara hasar verir. Bonus aksiyonla uzaklaşabilirsin.');
  S('control-water', 'Suya Hükmet', 'Control Water', 4, 'cdw', 'tra', { ct: 'A', r: '90 m', c: 1 },
    'Büyük bir su kütlesini yükseltir, yarar, yönünü değiştirir ya da girdap yaparsın.');
  S('death-ward', 'Ölüm Koruması', 'Death Ward', 4, 'cp', 'abj', { ct: 'A', r: 'Dokunma' },
    '8 saat içinde hedef ilk kez 0 HP\'ye düşecek olduğunda 1 HP\'de kalır.');
  S('dimension-door', 'Boyut Kapısı', 'Dimension Door', 4, 'blsw', 'con', { ct: 'A', r: '150 m' },
    'Sen ve yanındaki bir gönüllü 150 m içindeki istediğin noktaya ışınlanırsınız.');
  S('divination', 'Kutsal Kehanet', 'Divination', 4, 'cdw', 'div', { ct: 'A', r: 'Kendin', rit: 1 },
    'Tanrısal bir varlığa 7 gün içinde olacak bir şeyi sorarsın; GM doğru ama kısa bir cevap verir.');
  S('dominate-beast', 'Hayvana Hükmet', 'Dominate Beast', 4, 'drs', 'enc', { ct: 'A', r: '18 m', c: 1, save: 'wis' },
    'Kurtaramayan bir hayvanı zihninden yönetirsin. Hasar aldıkça yeniden dener.');
  S('fabricate', 'Üretme', 'Fabricate', 4, 'w', 'tra', { ct: '10 dk', r: '36 m' },
    'Ham maddeyi bitmiş ürüne çevirirsin: ağaçtan köprü, yünden giysi.');
  S('faithful-hound', 'Sadık Tazı', 'Faithful Hound', 4, 'w', 'con', { ct: 'A', r: '9 m', save: 'dex', dmg: '4d8', dt: 'force' },
    'Görünmez bir hayalet köpek 8 saat nöbet tutar, yabancıya havlar ve yaklaşanı ısırır.');
  S('fire-shield', 'Ateş Kalkanı', 'Fire Shield', 4, 'dsw', 'evo', { ct: 'A', r: 'Kendin', auto: 1, dmg: '2d8', dt: 'fire', dts: ['fire', 'cold'] },
    '10 dk soğuğa ya da ateşe dirençli olursun; yakından sana vuran 2d8 hasar yer.');
  S('freedom-of-movement', 'Özgür Hareket', 'Freedom of Movement', 4, 'bcdr', 'abj', { ct: 'A', r: 'Dokunma' },
    'Bir gönüllü 1 saat boyunca zorlu araziden etkilenmez; büyüyle yavaşlatılamaz, bağlanamaz, felç edilemez.');
  S('giant-insect', 'Dev Böcek', 'Giant Insect', 4, 'd', 'con', { ct: 'A', r: '18 m', c: 1 },
    'Senin için dövüşen dev bir kırkayak, örümcek ya da eşek arısı çağırırsın.');
  S('greater-invisibility', 'Üstün Görünmezlik', 'Greater Invisibility', 4, 'bsw', 'ill', { ct: 'A', r: 'Dokunma', c: 1 },
    'Dokunduğun kişi 1 dk görünmez olur ve saldırsa bile görünmez kalır.');
  S('guardian-of-faith', 'İnanç Muhafızı', 'Guardian of Faith', 4, 'c', 'con', { ct: 'A', r: '9 m', save: 'dex', dmg: '20', dt: 'radiant', half: 1 },
    'Ruhani bir muhafız 8 saat bir yeri korur; 3 m yakınına gelen düşmana 20 ışıltılı hasar verir (toplam 60\'a kadar).');
  S('hallucinatory-terrain', 'Hayali Arazi', 'Hallucinatory Terrain', 4, 'bdlw', 'ill', { ct: '10 dk', r: '90 m' },
    '45 m küplük doğal araziyi bambaşka gösterirsin: yol bataklık gibi, uçurum çayır gibi.');
  S('ice-storm', 'Buz Fırtınası', 'Ice Storm', 4, 'dsw', 'evo', { ct: 'A', r: '90 m', save: 'dex', dmg: '2d10', dt: 'bludgeoning', dmg2: ['4d6', 'cold'], up: '1d10', half: 1 },
    '6 m yarıçapa dolu yağar: 2d10 ezici ve 4d6 soğuk hasar; zemin zorlu arazi olur.');
  S('locate-creature', 'Yaratık Bul', 'Locate Creature', 4, 'bcdprw', 'div', { ct: 'A', r: 'Kendin', c: 1 },
    '1 saat boyunca tanıdığın bir yaratığın yönünü sezersin (300 m içinde).');
  S('phantasmal-killer', 'Hayali Katil', 'Phantasmal Killer', 4, 'bw', 'ill', { ct: 'A', r: '36 m', c: 1, save: 'wis', dmg: '4d10', dt: 'psychic', up: '1d10', half: 1 },
    'Hedefe en büyük korkusunu gösterirsin; kurtaramazsa her tur zihinsel hasar alabilir ve atışları dezavantajlı olur.');
  S('polymorph', 'Şekil Değiştirme', 'Polymorph', 4, 'bdsw', 'tra', { ct: 'A', r: '18 m', c: 1, save: 'wis' },
    'Bir yaratığı hayvana dönüştürürsün: düşmanı koyuna, dostunu dev maymuna.');
  S('private-sanctum', 'Gizli Mabet', 'Private Sanctum', 4, 'w', 'abj', { ct: '10 dk', r: '36 m' },
    '30 m\'ye kadar bir alanı 24 saat ses, görüş, kehanet ve ışınlanmaya kapatırsın.');
  S('resilient-sphere', 'Dayanıklı Küre', 'Resilient Sphere', 4, 'w', 'abj', { ct: 'A', r: '9 m', c: 1, save: 'dex' },
    'Bir yaratığı hiçbir şeyin geçemediği parlak bir küreye kapatırsın. Dostunu korumak için de olur.');
  S('secret-chest', 'Gizli Sandık', 'Secret Chest', 4, 'w', 'con', { ct: 'A', r: 'Dokunma' },
    'Bir sandığı başka düzleme saklar, küçük kopyasına dokunarak geri çağırırsın.');
  S('stone-shape', 'Taşa Şekil Ver', 'Stone Shape', 4, 'cdw', 'tra', { ct: 'A', r: 'Dokunma' },
    'Taşı hamur gibi biçimlendirirsin: duvarda geçit aç, kapıyı mühürle, silah yap.');
  S('stoneskin', 'Taş Deri', 'Stoneskin', 4, 'drsw', 'tra', { ct: 'A', r: 'Dokunma', c: 1 },
    'Bir gönüllü 1 saat ezici, delici ve kesici hasarın yarısını alır.');
  S('vitriolic-sphere', 'Yakıcı Asit Küresi', 'Vitriolic Sphere', 4, 'sw', 'evo', { ct: 'A', r: '45 m', save: 'dex', dmg: '10d4', dt: 'acid', up: '2d4', half: 1 },
    '6 m yarıçapta asit patlar; kurtaramayan sonraki turunun sonunda 5d4 daha alır.');
  S('wall-of-fire', 'Ateş Duvarı', 'Wall of Fire', 4, 'dsw', 'evo', { ct: 'A', r: '36 m', c: 1, save: 'dex', dmg: '5d8', dt: 'fire', up: '1d8', half: 1 },
    '18 m uzun ateş duvarı: çıktığı anda, içinden geçince ve sıcak yanında kalınca yakar.');

  // 5. seviye
  S('animate-objects', 'Nesneleri Canlandır', 'Animate Objects', 5, 'bsw', 'tra', { ct: 'A', r: '36 m', c: 1 },
    'Sandalye, kılıç, heykel gibi eşyalar canlanır ve senin için dövüşür.');
  S('antilife-shell', 'Yaşam Engeli', 'Antilife Shell', 5, 'd', 'abj', { ct: 'A', r: 'Kendin (3 m)', c: 1 },
    '1 saat boyunca yapı ve ölüler dışında hiçbir yaratık auranın içine giremez.');
  S('arcane-hand', 'Büyülü Dev El', 'Arcane Hand', 5, 'sw', 'evo', { ct: 'A', r: '36 m', c: 1, atk: 'm', dmg: '5d8', dt: 'force', up: '2d8' },
    'Dev bir güç eli yaratırsın: yumruklar, iter, tutar ya da sana siper olur.');
  S('awaken', 'Uyandırma', 'Awaken', 5, 'bd', 'tra', { ct: '8 sa', r: 'Dokunma' },
    'Bir hayvan ya da ağaca zekâ ve konuşma verirsin; 30 gün boyunca sana dost kalır.');
  S('cloudkill', 'Ölüm Bulutu', 'Cloudkill', 5, 'sw', 'con', { ct: 'A', r: '36 m', c: 1, save: 'con', dmg: '5d8', dt: 'poison', up: '1d8', half: 1 },
    '6 m yarıçaplı zehirli sis: içindekiler her tur hasar alır, bulut senden uzaklaşarak ilerler.');
  S('commune', 'Tanrıya Danış', 'Commune', 5, 'c', 'div', { ct: '1 dk', r: 'Kendin', rit: 1 },
    'Tanrına evet ya da hayır ile yanıtlanacak 3 soru sorarsın.');
  S('commune-with-nature', 'Doğaya Danış', 'Commune with Nature', 5, 'dr', 'div', { ct: '1 dk', r: 'Kendin', rit: 1 },
    'Çevrendeki 5 km hakkında (su, köy, güçlü yaratık, portal gibi) üç bilgi öğrenirsin.');
  S('cone-of-cold', 'Soğuk Konisi', 'Cone of Cold', 5, 'dsw', 'evo', { ct: 'A', r: '18 m koni', save: 'con', dmg: '8d8', dt: 'cold', up: '1d8', half: 1 },
    'Dondurucu bir rüzgâr üflersin; bu büyüyle ölen buz heykeline döner.');
  S('conjure-elemental', 'Elemental Çağır', 'Conjure Elemental', 5, 'dw', 'con', { ct: 'A', r: '18 m', c: 1, save: 'dex', dmg: '8d8', dt: 'fire', dts: ['cold', 'fire', 'lightning', 'thunder'], up: '1d8' },
    'Büyük bir element ruhu çağırırsın; yanına gelen kurtaramazsa hasar alır ve tutulur.');
  S('contact-other-plane', 'Öte Düzleme Sor', 'Contact Other Plane', 5, 'lw', 'div', { ct: '1 dk', r: 'Kendin', rit: 1 },
    'Çok eski bir varlığa 5 soru sorarsın; önce Zekâ kurtarması (DC 15) geçemezsen zihnin zarar görür.');
  S('contagion', 'Bulaşıcı Hastalık', 'Contagion', 5, 'cd', 'nec', { ct: 'A', r: 'Dokunma', save: 'con', dmg: '11d8', dt: 'necrotic' },
    'Dokunuşun hastalık bulaştırır: kurtaramayan ağır hasar alır ve zehirlenir.');
  S('creation', 'Yaratma', 'Creation', 5, 'sw', 'ill', { ct: '1 dk', r: '9 m' },
    'Gölgeden 1,5 m küpe sığan bir nesne yaratırsın; ne kadar kalacağı malzemesine bağlıdır.');
  S('dispel-evil-and-good', 'Kötülüğü Kov', 'Dispel Evil and Good', 5, 'cp', 'abj', { ct: 'A', r: 'Kendin', c: 1 },
    'İblis, ölü, peri gibi varlıklar sana dezavantajla saldırır; dokunarak birini geri yollayabilir ya da etkisinden kurtarabilirsin.');
  S('dominate-person', 'Kişiye Hükmet', 'Dominate Person', 5, 'bsw', 'enc', { ct: 'A', r: '18 m', c: 1, save: 'wis' },
    'Kurtaramayan bir insansıyı 1 dk zihninden yönetirsin. Hasar aldıkça yeniden dener.');
  S('dream', 'Rüya', 'Dream', 5, 'blw', 'ill', { ct: '1 dk', r: 'Özel' },
    'Uyuyan birinin rüyasına girip konuşursun; istersen kâbusa çevirip dinlenmesini bozarsın.');
  S('flame-strike', 'Alev Sütunu', 'Flame Strike', 5, 'c', 'evo', { ct: 'A', r: '18 m', save: 'dex', dmg: '5d6', dt: 'fire', dmg2: ['5d6', 'radiant'], up: '1d6', up2: '1d6', half: 1 },
    'Gökten 3 m yarıçaplı kutsal ateş iner: 5d6 ateş ve 5d6 ışıltılı hasar.');
  S('geas', 'Yemin Zinciri', 'Geas', 5, 'bcdpw', 'enc', { ct: '1 dk', r: '18 m', save: 'wis' },
    'Bir yaratığa 30 günlük bir görev yüklersin; karşı gelirse günde bir kez 5d10 zihinsel hasar alır.');
  S('greater-restoration', 'Büyük Onarım', 'Greater Restoration', 5, 'bcdpr', 'abj', { ct: 'A', r: 'Dokunma' },
    'Taşlaşmayı, büyülenmeyi, laneti, 1 bitkinlik seviyesini ya da düşen puanları giderirsin.');
  S('hallow', 'Kutsama Alanı', 'Hallow', 5, 'c', 'abj', { ct: '24 sa', r: 'Dokunma' },
    '18 m yarıçaplı bir yeri kutsal ya da lanetli yapar, seçtiğin tür varlıkları dışarıda tutarsın.');
  S('hold-monster', 'Canavar Tutma', 'Hold Monster', 5, 'blsw', 'enc', { ct: 'A', r: '27 m', c: 1, save: 'wis' },
    'Herhangi bir yaratık kurtaramazsa felç olur; yakından vuruşlar kritik olur.');
  S('insect-plague', 'Böcek Salgını', 'Insect Plague', 5, 'cds', 'con', { ct: 'A', r: '90 m', c: 1, save: 'con', dmg: '4d10', dt: 'piercing', up: '1d10', half: 1 },
    '6 m yarıçapı ısıran çekirgeler doldurur; içinde kalan her tur hasar alır.');
  S('legend-lore', 'Efsane Bilgisi', 'Legend Lore', 5, 'bcw', 'div', { ct: '10 dk', r: 'Kendin' },
    'Ünlü bir kişi, yer ya da eşya hakkındaki önemli bilgileri öğrenirsin.');
  S('mass-cure-wounds', 'Toplu Yara İyileştirme', 'Mass Cure Wounds', 5, 'bcd', 'abj', { ct: 'A', r: '18 m', heal: '5d8', hm: 1, up: '1d8' },
    '9 m yarıçapta 6 kişiye kadar herkes 5d8 + büyü değerin kadar iyileşir.');
  S('mislead', 'Yanıltma', 'Mislead', 5, 'blw', 'ill', { ct: 'A', r: 'Kendin', c: 1 },
    'Görünmez olursun, yerinde sahte bir kopyan kalır; onu yönetir ve gözünden görürsün.');
  S('modify-memory', 'Hafıza Değiştirme', 'Modify Memory', 5, 'bw', 'enc', { ct: 'A', r: '9 m', c: 1, save: 'wis' },
    'Kurtaramayanın son 24 saatteki 10 dakikalık bir anısını siler ya da değiştirirsin.');
  S('passwall', 'Duvardan Geçit', 'Passwall', 5, 'w', 'tra', { ct: 'A', r: '9 m' },
    'Ahşap, sıva ya da taş duvarda 1 saatliğine 6 m derinliğe kadar bir geçit açarsın.');
  S('planar-binding', 'Düzlem Bağı', 'Planar Binding', 5, 'bcdlw', 'abj', { ct: '1 sa', r: '18 m', save: 'cha' },
    'Bir iblis, elemental, peri ya da göksel varlığı 24 saat hizmetine bağlarsın.');
  S('raise-dead', 'Ölüyü Dirilt', 'Raise Dead', 5, 'bcp', 'nec', { ct: '1 sa', r: 'Dokunma' },
    'En çok 10 gün önce ölmüş birini 1 HP ile diriltirsin (500 altınlık elmas harcar).');
  S('reincarnate', 'Yeniden Doğuş', 'Reincarnate', 5, 'd', 'nec', { ct: '1 sa', r: 'Dokunma' },
    'En çok 10 gün önce ölmüş bir insansı yepyeni bir bedende dirilir; türünü zar belirler.');
  S('scrying', 'Uzaktan İzleme', 'Scrying', 5, 'bcdlw', 'div', { ct: '10 dk', r: 'Kendin', c: 1, save: 'wis' },
    'Aynı düzlemdeki bir yaratığı 10 dk uzaktan görür ve duyarsın; onu ne kadar tanırsan o kadar kolay.');
  S('seeming', 'Toplu Kılık', 'Seeming', 5, 'bsw', 'ill', { ct: 'A', r: '9 m', save: 'cha' },
    'Seçtiğin herkesin görünüşünü 8 saat boyunca değiştirirsin.');
  S('summon-dragon', 'Ejder Çağır', 'Summon Dragon', 5, 'w', 'con', { ct: 'A', r: '18 m', c: 1 },
    '1 saat boyunca senin için dövüşen bir ejder ruhu çağırırsın.');
  S('telekinesis', 'Telekinezi', 'Telekinesis', 5, 'sw', 'tra', { ct: 'A', r: '18 m', c: 1, save: 'str' },
    '10 dk boyunca yaratıkları ve ağır nesneleri zihninle 9 m\'ye kadar hareket ettirirsin.');
  S('telepathic-bond', 'Zihin Bağı', 'Telepathic Bond', 5, 'bw', 'div', { ct: 'A', r: '9 m', rit: 1 },
    '8 kişiye kadar herkes 1 saat boyunca zihinden konuşur.');
  S('teleportation-circle', 'Işınlanma Çemberi', 'Teleportation Circle', 5, 'blsw', 'con', { ct: '1 dk', r: '3 m' },
    'Bildiğin kalıcı bir çembere kapı açarsın; içine giren herkes oraya çıkar.');
  S('tree-stride', 'Ağaçtan Ağaca', 'Tree Stride', 5, 'dr', 'con', { ct: 'A', r: 'Kendin', c: 1 },
    'Bir ağaca girip 150 m içindeki aynı tür başka bir ağaçtan çıkarsın.');
  S('wall-of-force', 'Güç Duvarı', 'Wall of Force', 5, 'w', 'evo', { ct: 'A', r: '36 m', c: 1 },
    'Hiçbir şeyin geçemediği, hasar almayan görünmez bir duvar ya da kubbe yaratırsın.');
  S('wall-of-stone', 'Taş Duvar', 'Wall of Stone', 5, 'dsw', 'evo', { ct: 'A', r: '36 m', c: 1, save: 'dex' },
    'Gerçek taştan bir duvar örersin; 10 dk konsantre kalırsan kalıcı olur.');

  // 6. seviye
  S('blade-barrier', 'Bıçak Duvarı', 'Blade Barrier', 6, 'c', 'evo', { ct: 'A', r: '27 m', c: 1, save: 'dex', dmg: '6d10', dt: 'force', half: 1 },
    'Dönen bıçaklardan 30 m\'ye kadar bir duvar: içinden geçen doğranır.');
  S('chain-lightning', 'Zincir Şimşek', 'Chain Lightning', 6, 'sw', 'evo', { ct: 'A', r: '45 m', save: 'dex', dmg: '10d8', dt: 'lightning', half: 1 },
    'Şimşek bir hedefe vurur ve 9 m içindeki üç hedefe daha sıçrar.');
  S('circle-of-death', 'Ölüm Çemberi', 'Circle of Death', 6, 'lsw', 'nec', { ct: 'A', r: '45 m', save: 'con', dmg: '8d8', dt: 'necrotic', up: '2d8', half: 1 },
    '18 m yarıçapta ölüm enerjisi yayılır.');
  S('conjure-fey', 'Peri Çağır', 'Conjure Fey', 6, 'd', 'con', { ct: 'A', r: '18 m', c: 1, atk: 'm', dmg: '3d12', dm: 1, dt: 'psychic', up: '1d12' },
    'Bir peri ruhu çağırırsın; bonus aksiyonla ışınlanıp vurur ve hedefi korkutur.');
  S('contingency', 'Koşullu Büyü', 'Contingency', 6, 'w', 'abj', { ct: '10 dk', r: 'Kendin' },
    'Kendine 5. seviyeye kadar bir büyü saklarsın; belirlediğin olay olunca kendiliğinden çalışır.');
  S('create-undead', 'Ölümsüz Yarat', 'Create Undead', 6, 'clw', 'nec', { ct: '1 dk', r: '3 m' },
    'Gece, üç cesede kadarını sana itaat eden gulyabanilere çevirirsin.');
  S('disintegrate', 'Parçalara Ayır', 'Disintegrate', 6, 'sw', 'tra', { ct: 'A', r: '18 m', save: 'dex', dmg: '10d6+40', dt: 'force', up: '3d6' },
    'Yeşil ışın: kurtaramayan çok ağır hasar alır; 0 HP\'ye düşerse toza döner.');
  S('eyebite', 'Lanetli Bakış', 'Eyebite', 6, 'blsw', 'nec', { ct: 'A', r: 'Kendin (18 m)', c: 1, save: 'wis' },
    'Her tur baktığın bir yaratığı uyutur, korkutur ya da hasta edersin.');
  S('find-the-path', 'Yolu Bul', 'Find the Path', 6, 'bcd', 'div', { ct: '1 dk', r: 'Kendin', c: 1 },
    'Bildiğin bir yere giden en kısa yolu 1 gün boyunca sezersin.');
  S('flesh-to-stone', 'Taşa Çevir', 'Flesh to Stone', 6, 'dsw', 'tra', { ct: 'A', r: '18 m', c: 1, save: 'con' },
    'Hedef önce bağlanır; üç kez kurtaramazsa taş heykele döner.');
  S('forbiddance', 'Yasak Bölge', 'Forbiddance', 6, 'c', 'abj', { ct: '10 dk', r: 'Dokunma', rit: 1 },
    'Büyük bir alanı ışınlanmaya kapatır; seçtiğin tür varlıklara girince 5d10 hasar verirsin.');
  S('freezing-sphere', 'Dondurucu Küre', 'Freezing Sphere', 6, 'sw', 'evo', { ct: 'A', r: '90 m', save: 'con', dmg: '10d6', dt: 'cold', up: '1d6', half: 1 },
    '18 m yarıçaplı buz patlaması; suyu da dondurur.');
  S('globe-of-invulnerability', 'Dokunulmazlık Küresi', 'Globe of Invulnerability', 6, 'sw', 'abj', { ct: 'A', r: 'Kendin (3 m)', c: 1 },
    '1 dk boyunca 5. seviye ve altı büyüler kürenin içini etkileyemez.');
  S('guards-and-wards', 'Kale Koruması', 'Guards and Wards', 6, 'bw', 'abj', { ct: '1 sa', r: 'Dokunma' },
    'Bir binayı 24 saat sis, kilit, ağ ve hayallerle korunan bir labirente çevirirsin.');
  S('harm', 'Zarar Ver', 'Harm', 6, 'c', 'nec', { ct: 'A', r: '18 m', save: 'con', dmg: '14d6', dt: 'necrotic', half: 1 },
    'Korkunç bir hastalık: kurtaramayanın maksimum canı da düşer.');
  S('heal', 'Şifa', 'Heal', 6, 'cd', 'abj', { ct: 'A', r: '18 m', heal: '70', up: '10' },
    'Bir hedef 70 HP iyileşir; körlük, sağırlık ve zehirlenmesi biter.');
  S('heroes-feast', 'Kahramanlar Ziyafeti', 'Heroes\' Feast', 6, 'bcd', 'con', { ct: '10 dk', r: 'Kendin' },
    '12 kişilik ziyafet: 24 saat zehre direnç, korkmama ve +2d10 maksimum HP verir.');
  S('instant-summons', 'Anında Çağır', 'Instant Summons', 6, 'w', 'con', { ct: '1 dk', r: 'Dokunma', rit: 1 },
    'Bir eşyayı işaretlersin; nerede olursa olsun safiri kırınca eline gelir.');
  S('irresistible-dance', 'Karşı Konulmaz Dans', 'Irresistible Dance', 6, 'bw', 'enc', { ct: 'A', r: '9 m', c: 1, save: 'wis' },
    'Hedef dans etmeye başlar: yerinden ayrılamaz, saldırıları dezavantajlı, ona saldırılar avantajlı.');
  S('magic-jar', 'Ruh Kavanozu', 'Magic Jar', 6, 'w', 'nec', { ct: '1 dk', r: 'Kendin', save: 'cha' },
    'Ruhunu bir kaba geçirir, oradan bir insansının bedenini ele geçirmeyi denersin.');
  S('mass-suggestion', 'Toplu Telkin', 'Mass Suggestion', 6, 'bsw', 'enc', { ct: 'A', r: '18 m', save: 'wis' },
    '12 kişiye kadar herkese 24 saat sürecek makul bir şey telkin edersin.');
  S('move-earth', 'Toprağı Oynat', 'Move Earth', 6, 'dsw', 'tra', { ct: 'A', r: '36 m', c: 1 },
    '12 m karelik toprağı 2 saat boyunca şekillendirirsin: hendek, tepe, duvar.');
  S('planar-ally', 'Düzlem Müttefiki', 'Planar Ally', 6, 'c', 'con', { ct: '10 dk', r: '18 m' },
    'Tanıdığın büyük bir güç sana bir göksel, elemental ya da iblis yollar; yardımın bedelini pazarlıkla ödersin.');
  S('programmed-illusion', 'Programlı İllüzyon', 'Programmed Illusion', 6, 'bw', 'ill', { ct: 'A', r: '36 m' },
    'Belirlediğin olay olunca başlayan, 5 dakikaya kadar süren sesli bir gösteri hazırlarsın.');
  S('sunbeam', 'Güneş Işını', 'Sunbeam', 6, 'cdsw', 'evo', { ct: 'A', r: '18 m çizgi', c: 1, save: 'con', dmg: '6d8', dt: 'radiant', half: 1 },
    'Kör eden ışık çizgisi; 1 dk boyunca her tur yeniden atarsın.');
  S('transport-via-plants', 'Bitkiden Geçiş', 'Transport via Plants', 6, 'd', 'con', { ct: 'A', r: '3 m' },
    'Büyük bir bitkiyi, gördüğün uzak bir bitkiye bağlayan 1 dakikalık kapı yaparsın.');
  S('true-seeing', 'Gerçek Görüş', 'True Seeing', 6, 'bclsw', 'div', { ct: 'A', r: 'Dokunma' },
    'Bir gönüllü 1 saat boyunca 36 m içinde görünmezi, hayalleri ve şekil değiştirenlerin gerçek hâlini görür.');
  S('wall-of-ice', 'Buz Duvarı', 'Wall of Ice', 6, 'w', 'evo', { ct: 'A', r: '36 m', c: 1, save: 'dex', dmg: '10d6', dt: 'cold', up: '2d6', half: 1 },
    'Buzdan duvar ya da kubbe; çıktığı yerdekilere hasar verir, kırılınca da dondurucu hava bırakır.');
  S('wall-of-thorns', 'Diken Duvarı', 'Wall of Thorns', 6, 'd', 'con', { ct: 'A', r: '36 m', c: 1, save: 'dex', dmg: '7d8', dt: 'piercing', up: '1d8', half: 1 },
    'Görüşü kapatan dikenli çit; içinden geçmek çok yavaş ve acılıdır.');
  S('wind-walk', 'Rüzgârla Yürü', 'Wind Walk', 6, 'd', 'tra', { ct: '1 dk', r: '9 m' },
    'Sen ve 10 kişiye kadar dostun 8 saat bulut olup 90 m hızla uçarsınız.');
  S('word-of-recall', 'Eve Dönüş', 'Word of Recall', 6, 'c', 'con', { ct: 'A', r: '1,5 m' },
    'Sen ve yanındaki 5 kişi önceden hazırladığın sığınağa anında dönersiniz.');

  // 7. seviye
  S('arcane-sword', 'Büyülü Kılıç', 'Arcane Sword', 7, 'bw', 'evo', { ct: 'A', r: '27 m', c: 1, atk: 'm', dmg: '4d12', dm: 1, dt: 'force' },
    'Havada süzülen güç kılıcı; sonraki turlarda bonus aksiyonla yeniden saldırırsın.');
  S('conjure-celestial', 'Göksel Varlık Çağır', 'Conjure Celestial', 7, 'c', 'con', { ct: 'A', r: '27 m', c: 1, save: 'dex', dmg: '6d12', dt: 'radiant', up: '1d12', half: 1 },
    '3 m yarıçaplı ışık sütunu: dostları 4d12 + büyü değerin kadar iyileştirir, düşmanları yakar.');
  S('delayed-blast-fireball', 'Gecikmeli Ateş Topu', 'Delayed Blast Fireball', 7, 'sw', 'evo', { ct: 'A', r: '45 m', c: 1, save: 'dex', dmg: '12d6', dt: 'fire', up: '1d6', half: 1 },
    'Parlayan boncuk bekledikçe güçlenir (her tur +1d6); konsantrasyon bitince patlar.');
  S('divine-word', 'Tanrısal Söz', 'Divine Word', 7, 'c', 'evo', { ct: 'B', r: '9 m', save: 'cha' },
    'Canı 50 ve altı olan kurtaramayanlar sağır, kör, sersem olur ya da ölür; başka düzlemden gelenler geri döner.');
  S('etherealness', 'Ruhanileşme', 'Etherealness', 7, 'bclsw', 'con', { ct: 'A', r: 'Kendin' },
    '8 saate kadar hayalet düzleme geçer, duvarlardan geçersin.');
  S('finger-of-death', 'Ölüm Parmağı', 'Finger of Death', 7, 'lsw', 'nec', { ct: 'A', r: '18 m', save: 'con', dmg: '7d8+30', dt: 'necrotic', half: 1 },
    'Tek hedefe ölüm enerjisi; bu büyüyle ölen insansı senin zombin olur.');
  S('fire-storm', 'Ateş Fırtınası', 'Fire Storm', 7, 'cds', 'evo', { ct: 'A', r: '45 m', save: 'dex', dmg: '7d10', dt: 'fire', half: 1 },
    'On tane 3 m\'lik küpü istediğin gibi dizer, hepsini ateşle doldurursun.');
  S('forcecage', 'Güç Kafesi', 'Forcecage', 7, 'blw', 'evo', { ct: 'A', r: '30 m', c: 1 },
    'Kırılmaz, görünmez bir hapishane; ışınlanarak çıkmak isteyen Karizma kurtarması atar.');
  S('magnificent-mansion', 'Görkemli Konak', 'Magnificent Mansion', 7, 'bw', 'con', { ct: '1 dk', r: '90 m' },
    '24 saatlik büyülü bir konak açarsın: odalar, 100 kişilik yemek, görünmez hizmetçiler.');
  S('mirage-arcane', 'Büyük Serap', 'Mirage Arcane', 7, 'bdw', 'ill', { ct: '10 dk', r: 'Görüş' },
    '1,6 km karelik araziyi 10 gün boyunca başka bir yer gibi gösterir ve hissettirirsin.');
  S('plane-shift', 'Düzlem Geçişi', 'Plane Shift', 7, 'cdlsw', 'con', { ct: 'A', r: 'Dokunma' },
    'Sen ve el ele tutuşan 8 kişi başka bir varoluş düzlemine geçersiniz.');
  S('prismatic-spray', 'Gökkuşağı Işınları', 'Prismatic Spray', 7, 'bsw', 'evo', { ct: 'A', r: '18 m koni', save: 'dex' },
    'Konideki her hedef için d8 atılır: 12d6 hasar, taşlaşma ya da başka düzleme gitme.');
  S('project-image', 'Görüntü Yansıt', 'Project Image', 7, 'bw', 'ill', { ct: 'A', r: '800 km', c: 1 },
    'Uzakta, gördüğün bir yerde sahte bir kopyanı yaratır, onun gözünden görür ve konuşursun.');
  S('regenerate', 'Yenilenme', 'Regenerate', 7, 'bcd', 'tra', { ct: '1 dk', r: 'Dokunma', heal: '4d8+15' },
    'Hedef iyileşir, 1 saat boyunca her tur 1 HP kazanır ve kopan uzuvları geri çıkar.');
  S('resurrection', 'Diriliş', 'Resurrection', 7, 'bc', 'nec', { ct: '1 sa', r: 'Dokunma' },
    '100 yıla kadar ölü birini tam canla diriltirsin (1.000 altınlık elmas harcar).');
  S('reverse-gravity', 'Yerçekimini Ters Çevir', 'Reverse Gravity', 7, 'dsw', 'tra', { ct: 'A', r: '30 m', c: 1, save: 'dex' },
    '15 m yarıçapta her şey yukarı düşer; bir yere tutunan kurtulur.');
  S('sequester', 'Gizleme', 'Sequester', 7, 'w', 'tra', { ct: 'A', r: 'Dokunma' },
    'Bir nesneyi ya da gönüllüyü görünmez ve bulunamaz yaparsın; kişi uyur ve yaşlanmaz.');
  S('simulacrum', 'Kar Kopyası', 'Simulacrum', 7, 'w', 'ill', { ct: '12 sa', r: 'Dokunma' },
    'Kar ya da buzdan, sana itaat eden bir kopya yaratırsın; canı aslının yarısıdır.');
  S('symbol', 'Lanetli Sembol', 'Symbol', 7, 'bcdw', 'abj', { ct: '1 dk', r: 'Dokunma' },
    'Tetiklenince 18 m içindekilere ölüm, korku, acı, uyku ya da kavga saçan gizli bir işaret çizersin.');
  S('teleport', 'Işınlanma', 'Teleport', 7, 'bsw', 'con', { ct: 'A', r: '3 m' },
    'Sen ve 8 kişiye kadar dostun bildiğin bir yere ışınlanır; yeri az tanıyorsan sapma olabilir.');

  // 8. seviye
  S('animal-shapes', 'Toplu Hayvan Şekli', 'Animal Shapes', 8, 'd', 'tra', { ct: 'A', r: '9 m' },
    'Gönüllü dostlarını 24 saat boyunca istediğin hayvanlara çevirirsin (zorluk 4\'e kadar).');
  S('antimagic-field', 'Büyüsüz Alan', 'Antimagic Field', 8, 'cw', 'abj', { ct: 'A', r: 'Kendin (3 m)', c: 1 },
    'Çevrende hiçbir büyü ve büyülü eşya çalışmaz.');
  S('antipathysympathy', 'İtme ya da Çekme', 'Antipathy/Sympathy', 8, 'bdw', 'enc', { ct: '1 sa', r: '18 m', save: 'wis' },
    'Bir yer ya da nesne 10 gün boyunca seçtiğin tür yaratığı kaçırır ya da kendine çeker.');
  S('befuddlement', 'Zihin Çökertme', 'Befuddlement', 8, 'bdlw', 'enc', { ct: 'A', r: '45 m', save: 'int', dmg: '10d12', dt: 'psychic', half: 1 },
    'Kurtaramayan hedef ağır hasar alır ve büyü yapamaz hâle gelir.');
  S('clone', 'Klon', 'Clone', 8, 'w', 'nec', { ct: '1 sa', r: 'Dokunma' },
    '120 günde büyüyen yedek bir beden hazırlarsın; ölürsen ruhun ona geçer.');
  S('control-weather', 'Havaya Hükmet', 'Control Weather', 8, 'cdw', 'tra', { ct: '10 dk', r: 'Kendin', c: 1 },
    '8 km çevrendeki havayı 8 saat boyunca adım adım değiştirirsin.');
  S('demiplane', 'Cep Boyutu', 'Demiplane', 8, 'lsw', 'con', { ct: 'A', r: '18 m' },
    'Bir duvarda, 9 m\'lik gizli bir odaya açılan kapı yaratırsın (1 saat).');
  S('dominate-monster', 'Canavara Hükmet', 'Dominate Monster', 8, 'blsw', 'enc', { ct: 'A', r: '18 m', c: 1, save: 'wis' },
    'Kurtaramayan herhangi bir yaratığı 1 saat zihninden yönetirsin.');
  S('earthquake', 'Deprem', 'Earthquake', 8, 'cds', 'tra', { ct: 'A', r: '150 m', c: 1, save: 'dex' },
    '30 m yarıçapta yer sarsılır: kurtaramayan düşer, yarıklar açılır, binalar yıkılır.');
  S('glibness', 'Tatlı Dil', 'Glibness', 8, 'bl', 'enc', { ct: 'A', r: 'Kendin' },
    '1 saat boyunca Karizma kontrollerinde zarın yerine 15 sayabilirsin; büyüler seni hep doğru söylüyor sanır.');
  S('holy-aura', 'Kutsal Aura', 'Holy Aura', 8, 'c', 'abj', { ct: 'A', r: 'Kendin (9 m)', c: 1, save: 'con' },
    'Seçtiğin dostlar her kurtarmada avantajlı olur, onlara saldırılar dezavantajlı; vuran iblis ve ölüler kör olabilir.');
  S('incendiary-cloud', 'Kor Bulutu', 'Incendiary Cloud', 8, 'dsw', 'con', { ct: 'A', r: '45 m', c: 1, save: 'dex', dmg: '10d8', dt: 'fire', half: 1 },
    '6 m yarıçaplı kor ve duman bulutu; içindekileri her tur yakar ve senden uzaklaşır.');
  S('maze', 'Labirent', 'Maze', 8, 'w', 'con', { ct: 'A', r: '18 m', c: 1 },
    'Hedefi kurtarma atmadan bir labirente yollarsın; çıkmak için DC 20 Araştırma kontrolü gerekir.');
  S('mind-blank', 'Zihin Kalkanı', 'Mind Blank', 8, 'bw', 'abj', { ct: 'A', r: 'Dokunma' },
    'Bir gönüllü 24 saat zihinsel hasara, büyülenmeye ve düşünce okunmasına tamamen kapanır.');
  S('power-word-stun', 'Güç Sözü: Sersemlet', 'Power Word Stun', 8, 'blsw', 'enc', { ct: 'A', r: '18 m' },
    'Canı 150 ve altı olan hedef kurtarma atmadan sersemler.');
  S('sunburst', 'Güneş Patlaması', 'Sunburst', 8, 'cdsw', 'evo', { ct: 'A', r: '45 m', save: 'con', dmg: '12d6', dt: 'radiant', half: 1 },
    '18 m yarıçapta göz kamaştıran patlama; kurtaramayan 1 dk kör olur.');
  S('tsunami', 'Tsunami', 'Tsunami', 8, 'd', 'con', { ct: '1 dk', r: '1,6 km', c: 1, save: 'str', dmg: '6d10', dt: 'bludgeoning', half: 1 },
    '90 m\'lik dev bir su duvarı her tur ilerler ve önüne geleni sürükler.');

  // 9. seviye
  S('astral-projection', 'Astral Yolculuk', 'Astral Projection', 9, 'clw', 'nec', { ct: '1 sa', r: '3 m' },
    'Sen ve 8 kişinin ruhu astral düzleme çıkar; bedenleriniz geride uyur.');
  S('foresight', 'Öngörü', 'Foresight', 9, 'bdlw', 'div', { ct: '1 dk', r: 'Dokunma' },
    '8 saat boyunca hedefin her d20 atışı avantajlı, ona yapılan saldırılar dezavantajlı olur.');
  S('gate', 'Geçit', 'Gate', 9, 'clsw', 'con', { ct: 'A', r: '18 m', c: 1 },
    'Başka bir düzleme açılan kapı yaratırsın; adını bildiğin bir varlığı içinden çekebilirsin.');
  S('imprisonment', 'Hapsetme', 'Imprisonment', 9, 'lw', 'abj', { ct: '1 dk', r: '9 m', save: 'wis' },
    'Kurtaramayanı sonsuza dek hapsedersin: yerin altına, bir mücevhere ya da bitmeyen uykuya.');
  S('mass-heal', 'Toplu Şifa', 'Mass Heal', 9, 'c', 'abj', { ct: 'A', r: '18 m' },
    'Toplam 700 HP\'yi gördüğün kişilere dağıtırsın; körlük, sağırlık ve zehirlenme de biter.');
  S('meteor-swarm', 'Meteor Yağmuru', 'Meteor Swarm', 9, 'sw', 'evo', { ct: 'A', r: '1,6 km', save: 'dex', dmg: '20d6', dt: 'fire', dmg2: ['20d6', 'bludgeoning'], half: 1 },
    'Dört noktaya 12 m yarıçaplı meteorlar düşer: 20d6 ateş ve 20d6 ezici hasar.');
  S('power-word-heal', 'Güç Sözü: Şifa', 'Power Word Heal', 9, 'bc', 'enc', { ct: 'A', r: '18 m' },
    'Bir hedef tüm canını geri kazanır; korku, felç, zehir, sersemlik ve büyülenme biter.');
  S('power-word-kill', 'Güç Sözü: Ölüm', 'Power Word Kill', 9, 'blsw', 'enc', { ct: 'A', r: '18 m', auto: 1, dmg: '12d12', dt: 'psychic' },
    'Canı 100 ve altı olan hedef anında ölür; daha fazlaysa 12d12 zihinsel hasar alır.');
  S('prismatic-wall', 'Gökkuşağı Duvarı', 'Prismatic Wall', 9, 'bw', 'abj', { ct: 'A', r: '18 m' },
    'Yedi renkli, yedi katmanlı duvar: her katman başka bir hasar verir ve başka yolla yıkılır.');
  S('shapechange', 'Şekilden Şekle', 'Shapechange', 9, 'dw', 'tra', { ct: 'A', r: 'Kendin', c: 1 },
    '1 saat boyunca gördüğün neredeyse her yaratığa dönüşebilirsin (zorluğu seviyene kadar).');
  S('storm-of-vengeance', 'İntikam Fırtınası', 'Storm of Vengeance', 9, 'd', 'con', { ct: 'A', r: '1,6 km', c: 1, save: 'con', dmg: '2d6', dt: 'thunder' },
    '90 m yarıçaplı dev fırtına her tur büyür: asit yağmuru, yıldırımlar, dolu, buz.');
  S('time-stop', 'Zamanı Durdur', 'Time Stop', 9, 'sw', 'tra', { ct: 'A', r: 'Kendin', roll: '1d4+1' },
    'Zaman herkes için durur; sen art arda 1d4 + 1 tur oynarsın.');
  S('true-polymorph', 'Gerçek Dönüşüm', 'True Polymorph', 9, 'blw', 'tra', { ct: 'A', r: '9 m', c: 1, save: 'wis' },
    'Yaratığı nesneye, nesneyi yaratığa ya da yaratığı bambaşka bir yaratığa çevirirsin; 1 saat sürdürürsen kalıcı olur.');
  S('true-resurrection', 'Gerçek Diriliş', 'True Resurrection', 9, 'cd', 'nec', { ct: '1 sa', r: 'Dokunma' },
    '200 yıla kadar ölü birini, bedeni olmasa bile tam canla diriltirsin (25.000 altınlık elmas harcar).');
  S('weird', 'Dehşet', 'Weird', 9, 'lw', 'ill', { ct: 'A', r: '36 m', c: 1, save: 'wis', dmg: '10d10', dt: 'psychic', half: 1 },
    '9 m yarıçaptakiler en büyük korkularını görür: hasar alır ve korkar.');
  S('wish', 'Dilek', 'Wish', 9, 'sw', 'con', { ct: 'A', r: 'Kendin' },
    'En güçlü büyü: 8. seviyeye kadar herhangi bir büyüyü yaparsın ya da gerçekliği değiştirirsin; büyük dileğin bedeli de büyüktür.');

  // data.js'teki büyülerin okulları
  const SCH = {
    abj: 'aid cure-wounds healing-word lesser-restoration mage-armor pass-without-trace prayer-of-healing protection-from-evil-and-good resistance sanctuary shield shield-of-faith',
    con: 'entangle find-familiar flaming-sphere fog-cloud goodberry mage-hand misty-step produce-flame web',
    div: 'comprehend-languages detect-magic guidance hunters-mark identify speak-with-animals true-strike',
    enc: 'bane bless charm-person command heroism hold-person sleep suggestion vicious-mockery',
    evo: 'acid-arrow acid-splash burning-hands darkness divine-smite eldritch-blast faerie-fire fire-bolt guiding-bolt hellish-rebuke light magic-missile moonbeam ray-of-frost sacred-flame scorching-ray searing-smite shatter shocking-grasp spiritual-weapon thunderous-smite thunderwave',
    ill: 'blur dancing-lights disguise-self invisibility minor-illusion mirror-image silence',
    nec: 'chill-touch false-life inflict-wounds poison-spray spare-the-dying',
    tra: 'barkskin divine-favor druidcraft enhance-ability expeditious-retreat feather-fall heat-metal magic-weapon mending message prestidigitation shillelagh spike-growth thaumaturgy'
  };
  for (const k in SCH) SCH[k].split(' ').forEach(id => { if (SP[id]) SP[id].sch = k; });
  SP['eldritch-blast'].beam = 1;

  // data.js'teki büyüler için: ne zaman kullanılır
  const LONG = {
    'acid-splash': 'İki düşman yan yanaysa ikisini birden vurur.',
    'chill-touch': 'Kendini iyileştiren düşmanlara karşı; yakına girmen gerekir.',
    'eldritch-blast': 'Cadının ana saldırısı: her tur kullan. 5. seviyede iki ışın olur ve farklı hedeflere atılabilir.',
    'fire-bolt': 'Uzaktan güvenilir hasar; kuru ot ya da yağ yakmak için de kullan.',
    'poison-spray': 'Hasar zarı büyük ama ölüler ve yapılar zehirden etkilenmez.',
    'produce-flame': 'Önce meşale gibi yak, dövüş başlayınca fırlat.',
    'ray-of-frost': 'Sana koşan yakın dövüşçüyü yavaşlatır.',
    'sacred-flame': 'Siper arkasındaki ya da AC\'si yüksek düşmana; zar atan sen değil, o olur.',
    'shocking-grasp': 'Yanına giren düşmandan güvenle uzaklaşmak için önce bunu yap.',
    'vicious-mockery': 'Hasarı az ama düşmanın saldırısını bozar; hakareti kendin uydur!',
    'shillelagh': 'Bilgeliği yüksek druid sopayla iyi vurur; dövüşün ilk turunda yap. 5. seviyede zar 1d10 olur.',
    'true-strike': 'Güç ya da Çeviklik düşükse büyü değerinle vur. 5. seviyede +1d6 ışıltılı hasar ekler.',
    'guidance': 'Dövüş dışında her kontrol öncesi "Rehberlik veriyorum" de.',
    'resistance': 'Tuzaklı bir yerden geçerken öndeki arkadaşına ver.',
    'light': 'Karanlıkta göremeyenlerin silahına ya da bir taşa yap, elin boş kalsın.',
    'mage-hand': 'Şüpheli kolu ya da sandığı uzaktan aç.',
    'minor-illusion': 'Arkasına saklanacağın sahte bir kutu ya da nöbetçiyi çeken bir ses yarat.',
    'prestidigitation': 'Hasarsız küçük numaralar; rol yaparken çok eğlenceli.',
    'thaumaturgy': 'Tehdit ederken ya da kehanet verirken etkileyici görünmek için.',
    'druidcraft': 'Yarınki havayı öğren, ateş yak ya da söndür.',
    'spare-the-dying': 'İyileştirme slotun bittiyse yerdeki arkadaşın ölmesin. 5. seviyede menzil 9 m olur.',
    'message': 'Sessizce plan yapın; düşman duymaz.',
    'mending': 'Kopan ipi, yırtılan haritayı, kırılan anahtarı düzelt.',
    'dancing-lights': 'Uzağı aydınlat ya da düşmanı ışıkla kandır.',
    'bane': 'Güçlü düşmanlara karşı; Karizması düşük olanlar genelde kurtaramaz.',
    'bless': 'Dövüşün ilk turunda en iyi destek: üç kişinin her atışı güçlenir.',
    'burning-hands': 'Önünde iki-üç düşman toplandıysa; dostların konide olmasın.',
    'charm-person': 'Dövüşten önce, konuşurken dene. Büyü bitince hedef büyülendiğini anlar.',
    'command': '"Yat!" dersen hedef yere düşer, dostların avantajla vurur.',
    'cure-wounds': 'Dövüş dışında ya da yanındaki arkadaşına; bol iyileştirir.',
    'detect-magic': 'Vaktin varsa ritüel yap (10 dk uzar), slot harcama.',
    'disguise-self': 'Nöbetçi kılığına gir; dokunulursa anlaşılır.',
    'divine-favor': 'Çok saldırı yapacağın uzun dövüşün başında; konsantrasyon istemez.',
    'divine-smite': 'Kritik vurunca kullan: zarlar iki katına çıkar!',
    'entangle': 'Kalabalığı ilk turda yerinde tut.',
    'faerie-fire': 'Bütün takım avantaj kazanır; görünmezleri de ortaya çıkarır.',
    'false-life': 'Maceraya çıkmadan önce yap; ekstra can gibi düşün.',
    'feather-fall': 'Uçurum ya da tuzak çukuru olan yerde hep hazır olsun.',
    'fog-cloud': 'Okçulardan saklanmak ya da kaçmak için.',
    'goodberry': 'Kalan slotu akşam böğürtlene çevir; bir böğürtlen yerdeki arkadaşını ayağa kaldırır.',
    'guiding-bolt': 'Yüksek hasar; ardından en güçlü vuran arkadaşın aynı hedefe saldırsın.',
    'healing-word': 'Yere düşen arkadaşı uzaktan kaldır, aksiyonunla da saldır ya da cantrip yap.',
    'hellish-rebuke': 'Sana vurulduğu anda "tepki!" de.',
    'heroism': 'Öndeki savaşçıya ver; her tur can yastığı yenilenir.',
    'hunters-mark': 'Dövüşün başında en güçlü hedefe; ölünce bonus aksiyonla başkasına geçir.',
    'inflict-wounds': 'Yakındaysan güçlü tek hedef hasarı.',
    'mage-armor': 'Sabah yap, bütün gün yeter. Zırh giyen işine yaramaz.',
    'magic-missile': 'Az canı kalan düşmanı kesin bitirir; okları farklı hedeflere bölebilirsin.',
    'protection-from-evil-and-good': 'İblis ya da ölülerle dövüşürken öndekini koru.',
    'sanctuary': 'Baygın ya da şifacı arkadaşını koru; korunan kişi saldırırsa büyü biter.',
    'shield': 'AC\'ni 5 geçmeyen her isabeti ıskaya çevirir; slotunun birini buna sakla.',
    'shield-of-faith': 'Öndeki savaşçının AC\'si zaten yüksekse daha da iyi.',
    'sleep': 'Güçlü bir kontrol büyüsü; uyuyanı vurursan uyanır.',
    'thunderwave': 'Etrafın sarıldıysa düşmanları savur. Sesi 90 m\'den duyulur.',
    'expeditious-retreat': 'Kaçmak ya da birine hemen yetişmek için.',
    'speak-with-animals': 'Köyün köpeği her şeyi görmüştür; ritüel olarak bedava.',
    'comprehend-languages': 'Eski yazıt ya da yabancı dilde konuşma için; ritüel olarak bedava.',
    'identify': 'Bulduğunuz büyülü eşyayı güvenle tanı; ritüel olarak bedava.',
    'find-familiar': 'Baykuşun keşif yapar, dövüşte arkadaşına yardım edip avantaj verir.',
    'searing-smite': 'Hedef her turunun başında yanar; Dayanıklılık kurtarmasını geçince söner.',
    'thunderous-smite': 'Uçurum ya da merdiven kenarında çok eğlenceli.',
    'aid': 'Maceranın başında yap; yerde yatan arkadaşı da kaldırır.',
    'blur': 'Yakın dövüşe girecek büyücüye iyi savunma.',
    'darkness': 'Bir taşa yapıp cebine koy, istediğinde çıkar. Dostların da göremez.',
    'flaming-sphere': 'Bonus aksiyonla sürdüğün için her tur başka büyü de yapabilirsin.',
    'heat-metal': 'Ağır zırhlı düşmana: çıkarması dakikalar sürer, her tur yanar.',
    'hold-person': 'Güçlü insansı düşmanı dondur, yakından vuran herkes kritik yapsın.',
    'invisibility': 'Keşif ve hırsızlık için; saldırı planlıyorsan ilk vuruş avantajlı olur.',
    'lesser-restoration': 'Zehirlenen ya da kör olan arkadaşa bonus aksiyonla.',
    'magic-weapon': 'Sıradan silaha dirençli yaratıklara karşı.',
    'mirror-image': 'Konsantrasyon istemez; başka bir büyüyle birlikte kullan.',
    'misty-step': 'Sıkıştığında kaç; aksiyonun boşta kalır.',
    'moonbeam': 'Işını düşmanların geçmek zorunda olduğu yere koy.',
    'prayer-of-healing': 'Dövüşten sonra: 10 dakikada hem can hem kısa dinlenme kazandırır.',
    'scorching-ray': 'Işınları tek hedefe topla ya da üç düşmana böl.',
    'shatter': 'Kalabalığa karşı; golem gibi yapılar kurtarmada dezavantajlı, eşyalar da kırılır.',
    'spiritual-weapon': 'Bir kez çağır, her tur bonus aksiyonla vur; aksiyonun başka büyüye kalır.',
    'suggestion': 'Cümleni "Şu işi bırak, eve git" gibi makul kur.',
    'web': 'Dar geçitte kalabalığı durdurur; ateşle yakarsan içindekiler hasar alır.',
    'spike-growth': 'Düşmanı dikenlerin üstünden it ya da çek: her 1,5 m hasar.',
    'barkskin': 'Zırhı zayıf dosta; AC\'si zaten 17\'den yüksekse işe yaramaz.',
    'pass-without-trace': 'Ağır zırhlı arkadaşınız bile sessiz olur; baskın öncesi yap.',
    'silence': 'Düşman büyücünün üstüne: sözlü büyüleri biter.',
    'enhance-ability': 'Zor bir kontrol öncesi: tırmanış, pazarlık, kilit açma.',
    'acid-arrow': 'Iskalasan bile yarı hasar verir.'
  };
  for (const id in LONG) if (SP[id]) SP[id].long = LONG[id];
})();
