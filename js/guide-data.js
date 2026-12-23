/* Rehber verisi: kurallar, tür/sınıf/geçmiş hikâyeleri, hazır kahramanlar, fikirler, ipuçları.
   Kurallar SRD 5.2'ye (CC BY 4.0) dayanır, kendi cümlelerimizle anlatılmıştır. js/data.js'ten sonra çalışır. */
(function () {
  const D = window.D;

  D.RULE_CATS = [
    ["start", "İlk oyunun"], ["turn", "Sıran gelince"], ["fight", "Savaş"], ["magic", "Büyü"],
    ["world", "Keşif ve dünya"], ["talk", "Rol yapma"], ["gm", "GM için"]
  ];

  const R = [];
  // k: anahtar, t: başlık, s: tek cümlelik özet, b: bloklar, tags: arama kelimeleri, roll: örnek zar
  function cat(c, list) { list.forEach(function (r) { r.cat = c; R.push(r); }); }

  /* ---------- İLK OYUNUN ---------- */
  cat("start", [
    { k: "nedir", t: "Bu oyun nasıl oynanır?", s: "GM dünyayı anlatır, sen karakterinin ne yaptığını söylersin, belirsiz işlerde zar konuşur.",
      b: ["Oyun üç adımın tekrarıdır:", ["li", "GM sahneyi anlatır: nerede olduğunuzu, ne gördüğünüzü.", "Sen karakterinin ne yaptığını söylersin. Kural adı bilmen gerekmez.", "Sonuç belirsizse GM zar attırır ve ne olduğunu anlatır."],
        "Kazanan ya da kaybeden yok. Amaç birlikte iyi bir hikâye çıkarmak."], tags: "frp dnd d&d nedir başlangıç yeni oyuncu nasıl oynanır gm" },
    { k: "masada", t: "Masada ne lazım?", s: "Telefonun yeter: karakter kağıdın, zarların ve harita bu sitede.",
      b: [["li", "Telefonun ve biraz şarj.", "Bir karakter. Hazır kahramanlardan birini seçebilir ya da kendin yapabilirsin.", "Gerçek zarın varsa getir, yoksa sitedeki zarları kullan."], "Kuralları ezberleyerek gelmene gerek yok. Oynarken öğrenilir, takıldığında sor."], tags: "hazırlık telefon zar malzeme ne getireyim" },
    { k: "oneshot", t: "Tek oyunluk mu, kampanya mı?", s: "One-shot bir akşamda biter, kampanya haftalarca süren bir hikâyedir.",
      b: ["One-shot bir film gibidir: başı, ortası, sonu aynı akşamdadır. Yeni başlayanlar için en rahat yol budur.", "Kampanya bir dizi gibidir: karakterin gelişir, eski kararların geri döner. Devamlı gelmek önemlidir."], tags: "one shot oneshot kampanya campaign macera oturum" },
    { k: "karakter", t: "Karakterini nasıl seçersin?", s: "Önce “ne yapmak hoşuma gider?” diye sor, gerisi kendiliğinden gelir.",
      b: [["li", "Vurup kırmak: Barbar, Savaşçı.", "Koruyup iyileştirmek: Rahip, Paladin.", "Gizlice iş çevirmek: Düzenbaz, Korucu.", "Büyü patlatmak: Büyücü, Cadı, Sihirbaz.", "Konuşup ortamı yönetmek: Ozan."], "Sınıf ne yaptığını, tür nereden geldiğini ve nasıl göründüğünü, geçmiş ise maceradan önce kim olduğunu anlatır. Her türle her sınıf oynanır."], tags: "sınıf tür ırk geçmiş seçim class species kolay" },
    { k: "d20-testi", t: "d20 testi", s: "20 yüzlü zarı at, ilgili artını ekle; hedef sayıya ulaşırsan başarırsın.", roll: "1d20",
      b: ["Oyundaki neredeyse her belirsiz iş aynı zarla çözülür. Üç çeşidi vardır:", ["li", "Yetenek kontrolü: bir işi başarmaya çalışırsın (kapıyı omuzlamak, yalan söylemek).", "Saldırı atışı: birine vurmaya çalışırsın. Hedef sayı onun AC'sidir.", "Kurtarma atışı: başına gelen bir şeyden kurtulmaya çalışırsın (alevden kaçmak, zehre dayanmak)."],
        "Hedefe eşit atmak da başarıdır. 20 ve 1'in özel anlamı yalnızca saldırıda ve ölüm zarında vardır."], tags: "d20 zar test kontrol atış check temel kural yirmi" },
    { k: "zar-okuma", t: "Zar yazısı nasıl okunur?", s: "2d6+3, “iki tane altı yüzlü at, topla, 3 ekle” demektir.", roll: "2d6+3",
      b: ["Baştaki sayı kaç zar atılacağını, d'den sonraki sayı zarın kaç yüzlü olduğunu söyler. Oyunda d4, d6, d8, d10, d12, d20 ve d100 kullanılır.", "Bir şeyi ikiye bölmen gerekirse sonucu hep aşağı yuvarla."], tags: "zar notasyon d4 d6 d8 d10 d12 d100 yüzlük yuvarlama hesap" },
    { k: "avantaj", t: "Avantaj ve dezavantaj", s: "Avantajda iki d20 atıp yükseği, dezavantajda düşüğü alırsın.", roll: "1d20",
      b: ["Durum senin lehineyse avantaj, aleyhineyse dezavantaj alırsın. Sitede zarı atmadan önce seçmen yeter.", ["li", "Kaç yerden avantaj gelirse gelsin en fazla iki zar atılır.", "Hem avantajın hem dezavantajın varsa birbirini götürür, tek zar atarsın. Sayıları fark etmez."]], tags: "advantage disadvantage iki zar yüksek düşük" },
    { k: "dc", t: "Zorluk (DC)", s: "DC, zarının ulaşması gereken sayıdır; iş zorlaştıkça büyür.",
      b: [["li", "Çok kolay: 5", "Kolay: 10", "Orta: 15", "Zor: 20", "Çok zor: 25", "Neredeyse imkânsız: 30"], "DC'yi GM belirler ve sana söylemek zorunda değildir. İyi bir fikir ya da doğru alet işi kolaylaştırabilir."], tags: "dc zorluk hedef sayı difficulty class tablo" },
    { k: "yetenekler", t: "Altı yetenek ne işe yarar?", s: "Altı sayı karakterinin neye yatkın olduğunu gösterir; zara eklenen, yanındaki artıdır.",
      b: [["li", "Güç: kaldırmak, itmek, ağır silahla vurmak.", "Çeviklik: kaçmak, saklanmak, yay ve ince silah kullanmak.", "Dayanıklılık: can miktarın, zehre ve yorgunluğa direncin.", "Zekâ: bilgi, araştırma, Sihirbaz büyüleri.", "Bilgelik: fark etmek, sezmek, Rahip, Druid ve Korucu büyüleri.", "Karizma: ikna etmek, kandırmak, korkutmak, Ozan, Paladin, Büyücü ve Cadı büyüleri."],
        "Artının hesabı: puandan 10 çıkar, ikiye böl, aşağı yuvarla. 15 puan +2, 8 puan −1 eder."], tags: "güç çeviklik dayanıklılık zeka bilgelik karizma str dex con int wis cha modifikatör ability" },
    { k: "beceriler", t: "Beceriler", s: "Beceri, bir yeteneğin özel dalıdır; yetkin olduklarında zarına ek artı gelir.",
      b: ["GM “bana bir Algı at” dediğinde becerilerinden o satıra dokunman yeter. Yetkin olmadığın beceriyi de deneyebilirsin, yalnızca ek artın olmaz.",
        ["li", "Güç: Atletizm.", "Çeviklik: Akrobasi, El Çabukluğu, Gizlilik.", "Zekâ: Gizem Bilgisi, Tarih, Araştırma, Doğa, Din.", "Bilgelik: Hayvanlarla İlgilenme, Sezgi, Tıp, Algı, Hayatta Kalma.", "Karizma: Aldatma, Gözdağı, Gösteri, İkna."]], tags: "beceri skill algı gizlilik ikna atletizm akrobasi araştırma sezgi liste", roll: "1d20" },
    { k: "yeterlik", t: "Yeterlik bonusu", s: "İyi bildiğin işlerde zarına eklenen ve seviyeyle büyüyen artıdır.",
      b: ["1–4. seviyede +2, 5–8. seviyede +3'tür. Yetkin olduğun becerilere, kurtarma atışlarına ve silahlara eklenir. Site bunu senin yerine hesaplar.", "Uzmanlığın olan bir beceride bu bonus iki kat eklenir."], tags: "proficiency yetkin yeterlik uzmanlık expertise bonus" },
    { k: "kurtarma", t: "Kurtarma atışı", s: "Başına kötü bir şey gelirken “kurtuldun mu?” zarıdır.", roll: "1d20",
      b: ["GM hangi yetenekle atacağını söyler. Örnek: ateş topundan sıçramak Çeviklik, zehre dayanmak Dayanıklılık, zihnini korumak Bilgelik.", "Her sınıf iki kurtarmada yetkindir. Birçok tehlikede başarırsan hasarın yarısını alırsın. İstersen bilerek başarısız olabilirsin."], tags: "saving throw save kurtarma atışı direnmek kaçmak" },
    { k: "ilham", t: "Kahramanlık İlhamı", s: "Cebindeki “bir daha atayım” hakkıdır.",
      b: ["Herhangi bir zarını attıktan hemen sonra kullanır, o zarı yeniden atarsın. Yeni sonucu kabul etmen gerekir.", "En fazla bir tane taşırsın. Zaten varken bir tane daha kazanırsan, olmayan bir arkadaşına verebilirsin. GM bunu güzel bir rol, cesur bir hareket ya da masayı güldüren bir an için verir. İnsanlar her uzun dinlenmeden sonra bir tane alır."], tags: "inspiration ilham yeniden atma tekrar reroll" },
    { k: "seviye", t: "Seviye atlama", s: "Macera yaşadıkça güçlenirsin: daha çok can, yeni özellikler.",
      b: [["li", "Canın artar: sınıfının can zarını at ya da sabit değeri al, Dayanıklılık artını ekle.", "Sınıfının yeni özelliği gelir.", "3. seviyede alt sınıfını, 4. seviyede bir yetenek (feat) seçersin."],
        "Toplam deneyim puanı eşikleri: 2. seviye 300, 3. seviye 900, 4. seviye 2.700, 5. seviye 6.500. Birçok GM puan saymaz, hikâyenin önemli bir yerinde “seviye atladınız” der."], tags: "level seviye xp deneyim puanı atlama gelişme alt sınıf feat" }
  ]);

  /* ---------- SIRAN GELİNCE ---------- */
  cat("turn", [
    { k: "sira", t: "Sıranda neler var?", s: "Hareket et, bir aksiyon yap; varsa bir de bonus aksiyon.",
      b: [["li", "Hareket: hızın kadar yürü (çoğu karakter 9 m, yani 6 kare).", "Bir aksiyon: saldır, büyü yap, koş, saklan, yardım et…", "Bir bonus aksiyon: yalnızca bir özelliğin ya da büyün izin veriyorsa.", "Bir küçük iş: kapı açmak, yerden bir şey almak gibi. Birkaç kelime konuşmak da serbesttir."],
        "Sırayı sen seçersin. Yarısını yürü, saldır, kalanını yürü: olur. Hepsini kullanmak zorunda da değilsin."], tags: "tur sıra turn ne yapabilirim aksiyon hareket bonus" },
    { k: "hareket", t: "Hareket", s: "Hızını sıran boyunca istediğin gibi bölerek harcarsın.",
      b: ["Haritada 1 kare 1,5 metredir. 9 m hız 6 kare eder. Çapraz gitmek de bir karedir, ama duvar köşesinden çapraz geçilmez.", ["li", "Arkadaşlarının karesinden geçebilirsin, orada duramazsın.", "Düşmanın karesinden ancak senden en az iki boy büyük ya da küçükse, minicikse ya da aciz durumdaysa geçersin.", "Emeklemek hareketi iki kat harcar."]], tags: "hız kare metre yürümek speed movement çapraz emekleme" },
    { k: "zor-arazi", t: "Zor arazi", s: "Moloz, çalı, derin kar gibi yerlerde her kare iki kare sayılır.",
      b: ["Diz boyu su, mobilya yığını, buz, dik yamaç ve arkadaşın olmayan birinin karesi de zor arazidir. İki sebep üst üste gelse de bedel yine iki kattır."], tags: "difficult terrain moloz çalı su yavaş kar buz" },
    { k: "saldiri", t: "Saldırı aksiyonu", s: "Silahınla ya da yumruğunla bir kez vurursun.", roll: "1d20",
      b: ["Hedefi seç, d20 at, saldırı artını ekle. Sonuç hedefin AC'sine eşit ya da büyükse vurdun, hasar zarını at.", "Bu aksiyonda bir silah çekebilir ya da kaldırabilirsin. Bazı sınıflar 5. seviyede tek aksiyonla iki kez saldırır, vuruşların arasında yürüyebilirsin."], tags: "attack vurmak kılıç yay saldır aksiyon silah" },
    { k: "kosma", t: "Koşma", s: "Bu tur hızın kadar daha yürürsün.",
      b: ["9 m hızın varsa toplam 18 m gidersin. Yetişmek, kaçmak ya da bir kapıya önce varmak için iyidir. Düşmanın yanından koşarak geçersen fırsat saldırısı yiyebilirsin."], tags: "dash koş kaçmak hızlı aksiyon" },
    { k: "uzaklasma", t: "Uzaklaşma", s: "Bu tur yürürken kimse sana fırsat saldırısı yapamaz.",
      b: ["Düşmanla burun burunasın ve canın azsa: aksiyonunla Uzaklaş, sonra normal hareketinle geri çekil. Hızın artmaz, yalnızca güvenle çıkarsın."], tags: "disengage geri çekil kaçmak fırsat saldırısı aksiyon" },
    { k: "kacinma", t: "Kaçınma", s: "Sonraki turuna kadar sana vurmak zorlaşır.",
      b: ["Gördüğün herkesin sana saldırısı dezavantajlı olur, senin Çeviklik kurtarmaların avantajlı olur. Dar bir geçidi tutarken ya da ne yapacağını bilemediğinde iyi bir seçimdir.", "Hızın 0'a inerse ya da aciz kalırsan etkisi biter."], tags: "dodge savunma sakınma aksiyon korunmak" },
    { k: "yardim", t: "Yardım", s: "Bir arkadaşının zarını avantajlı yaparsın.",
      b: [["li", "Bir işte: yetkin olduğun bir beceri ya da aletle yardım edersin, arkadaşın o kontrolü avantajla atar.", "Savaşta: 1,5 m yakınındaki bir düşmanın dikkatini dağıtırsın, arkadaşlarından birinin ona sonraki saldırısı avantajlı olur.", "Yere düşen birine: DC 10 Tıp kontrolüyle durumunu dengeleyebilirsin."], "Yardım, senin sonraki turun başlayana kadar kullanılmazsa boşa gider."], tags: "help destek avantaj ilk yardım aksiyon takım" },
    { k: "saklanma", t: "Saklanma", s: "Görünmediğin bir yerde DC 15 Gizlilik atarsın; başarırsan izini kaybettirirsin.", roll: "1d20",
      b: ["Önce uygun bir yer gerekir: koyu karanlık, yoğun sis ya da seni en az dörtte üç örten bir siper. Düşmanın görüş hattında da olmamalısın.", "Başarınca Görünmez sayılırsın: saldırın avantajlı, sana saldırı dezavantajlıdır. Attığın sayı, seni aramaya kalkanın geçmesi gereken DC olur.", ["li", "Fısıltıdan yüksek ses çıkarınca,", "saldırınca,", "sözlü bir büyü yapınca,", "ya da biri seni bulunca biter."]], tags: "hide gizlilik saklan görünmez pusu aksiyon stealth" },
    { k: "etkileme", t: "Etkileme", s: "Birini konuşarak bir şeye razı etmeye çalışırsın.", roll: "1d20",
      b: ["Önce ne dediğini söyle ya da canlandır. Karşıdaki zaten istekliyse zar gerekmez, asla kabul etmeyecekse zar da kurtarmaz. Kararsızsa zar atılır.", ["li", "İkna: güzellikle.", "Aldatma: yalanla.", "Gözdağı: korkutarak.", "Gösteri: eğlendirerek.", "Hayvanlarla İlgilenme: bir hayvanı yatıştırarak."],
        "DC genelde 15'tir; karşıdakinin Zekâ puanı daha yüksekse o kullanılır. Olmadıysa aynı yolu yeniden denemek için genelde bir gün beklersin."], tags: "influence ikna aldatma gözdağı konuşma npc aksiyon sosyal" },
    { k: "buyu-aksiyonu", t: "Büyü aksiyonu", s: "Aksiyonunla bir büyü yapar ya da büyülü bir eşyayı çalıştırırsın.",
      b: ["Büyülerin çoğu bir aksiyon ister. Bazıları bonus aksiyon ya da tepkidir, büyünün kartında yazar.", "Bir turda en fazla bir büyü slotu harcayabilirsin. Bonus aksiyonla slotlu bir büyü yaptıysan aksiyonunla cantrip atabilirsin."], tags: "magic action büyü yapmak cast aksiyon slot" },
    { k: "hazirlanma", t: "Hazırlanma", s: "“Şu olursa bunu yaparım” der, o an gelince tepkinle yaparsın.",
      b: ["Bir tetikleyici ve bir hareket söyle: “Kapıdan biri çıkarsa oku bırakırım.” An gelince tepkini harcar, yaparsın ya da vazgeçersin. Yapmak yerine hızın kadar yürümeyi de hazırlayabilirsin.", "Büyü hazırlarsan slot hemen harcanır ve o âna kadar konsantre kalman gerekir. Tetikleyici gelmezse büyü boşa gider."], tags: "ready hazır bekle tetikleyici tepki aksiyon pusu" },
    { k: "arama", t: "Arama", s: "Gizli ya da gözden kaçan bir şeyi fark etmek için Bilgelik kontrolü yaparsın.", roll: "1d20",
      b: [["li", "Algı: saklanan biri, gizli kapı, tuzak.", "Sezgi: karşındakinin niyeti, yalanı.", "Tıp: hastalık ya da ölüm sebebi.", "Hayatta Kalma: iz sürmek, yiyecek bulmak."], "Nereye baktığını söyle. Doğru yere bakmıyorsan yüksek zar da işe yaramaz."], tags: "search algı sezgi aramak bulmak iz tuzak gizli kapı aksiyon" },
    { k: "inceleme", t: "İnceleme", s: "Bir ipucunu çözmek ya da bildiklerini hatırlamak için Zekâ kontrolü yaparsın.", roll: "1d20",
      b: [["li", "Araştırma: tuzak, şifre, bilmece, düzenek.", "Gizem Bilgisi: büyüler, büyülü eşya, tuhaf yaratıklar.", "Tarih: eski olaylar, devler, halklar.", "Doğa: bitki, hayvan, ejderha, hava.", "Din: tanrılar, ayinler, ölümsüzler, iblisler."], "Savaşta da işe yarar: “Bu canavarın zayıf yanını biliyor muyum?” diye sorabilirsin."], tags: "study araştırma gizem tarih doğa din bilgi hatırlamak aksiyon investigation" },
    { k: "kullanma", t: "Kullanma", s: "Aksiyon isteyen bir eşyayı ya da düzeneği kullanırsın.",
      b: ["Her tur bir basit etkileşim bedavadır: kapı açmak, yerden bir şey almak gibi. İkincisi ya da uğraş isteyen bir şey (sıkışmış kapı, köprü kolu, ip bağlamak) Kullanma aksiyonudur.", "İyileşme iksiri istisnadır: içmek ya da yanındakine içirmek bonus aksiyondur."], tags: "utilize eşya nesne kol kapı kullan aksiyon etkileşim iksir" },
    { k: "bonus-aksiyon", t: "Bonus aksiyon", s: "Turda en fazla bir tane, o da bir şey sana izin veriyorsa.",
      b: ["Kartında “bonus aksiyon” yazan işler içindir: Barbar'ın Öfke'si, Ozan İlhamı, bazı büyüler, iksir içmek, ikinci hafif silahla vuruş gibi.", "Aksiyonunu bonus aksiyona çeviremezsin. İkisi ayrı haktır."], tags: "bonus action ek aksiyon öfke ilham iksir" },
    { k: "tepki", t: "Tepki", s: "Başkasının sırasında bile yapabildiğin ani karşılıktır.",
      b: ["Sıran başladığında bir tepki hakkın yenilenir. En sık fırsat saldırısında, hazırladığın aksiyonda ve Kalkan gibi büyülerde kullanılır.", "Bir sonraki turuna kadar yalnızca bir tane var, iyi seç."], tags: "reaction karşılık fırsat kalkan" },
    { k: "firsat", t: "Fırsat saldırısı", s: "Yanındaki düşman uzaklaşmaya kalkarsa tepkinle bir kez vurabilirsin.", roll: "1d20",
      b: ["Gördüğün biri kendi hareketiyle erişiminden (çoğunlukla 1,5 m) çıkarken, çıkmadan hemen önce bir yakın dövüş saldırısı yaparsın. Aynı şey senin başına da gelir.", ["li", "Uzaklaşma aksiyonu bunu engeller.", "Işınlanan ya da itilen biri bunu tetiklemez.", "Düşmanın etrafında, erişiminden çıkmadan dönmek serbesttir."]], tags: "opportunity attack fırsat uzaklaşma tepki kaçış" },
    { k: "yerde", t: "Yere yatmak ve kalkmak", s: "Yatmak bedava, kalkmak hızının yarısıdır.",
      b: ["Yerdeyken sana 1,5 m içinden yapılan saldırılar avantajlı, uzaktan yapılanlar dezavantajlıdır. Senin saldırıların dezavantajlıdır ve ancak emeklersin.", "Okçulara karşı yere yatmak bazen akıllıcadır, yanında kılıçlı biri varken değildir."], tags: "prone yerde kalkmak yatmak düşmek emekleme" }
  ]);

  /* ---------- SAVAŞ ---------- */
  cat("fight", [
    { k: "savas-akisi", t: "Savaş nasıl ilerler?", s: "Herkes sırayla oynar; herkesin oynadığı bir tam dönüş yaklaşık 6 saniyedir.",
      b: [["li", "GM kimin nerede durduğunu gösterir.", "Herkes inisiyatif atar.", "Yüksekten düşüğe sırayla oynanır, herkes bitince başa dönülür."], "Savaş ille ölümle bitmez. Düşman kaçabilir, teslim olabilir, siz de konuşabilir ya da çekilebilirsiniz."], tags: "savaş combat tur round sıra 6 saniye" },
    { k: "inisiyatif", t: "İnisiyatif", s: "Savaşın başında kimin ne zaman oynayacağını belirleyen Çeviklik kontrolüdür.", roll: "1d20",
      b: ["Herkes bir kez atar, sıra savaş bitene kadar değişmez. Eşitlikte oyuncular kendi aralarında anlaşır, oyuncu ile canavar arasında GM karar verir. Aynı türden canavarlar için GM tek zar atabilir."], tags: "initiative sıra başlangıç çeviklik eşitlik" },
    { k: "surpriz", t: "Sürpriz", s: "Hazırlıksız yakalanan, inisiyatifini dezavantajla atar.",
      b: ["Pusuya düşen kişi turunu kaybetmez, yalnızca geç kalma ihtimali artar. Pusu kurmak istiyorsanız önce saklanın. Saklanan kişi inisiyatifi avantajla atar."], tags: "surprise pusu baskın gafil inisiyatif" },
    { k: "ac", t: "AC (Zırh Sınıfı)", s: "Sana vurmak için geçilmesi gereken sayıdır.",
      b: ["Zırhsız AC 10 + Çeviklik artındır.", ["li", "Hafif zırh: Çeviklik artının tamamı eklenir.", "Orta zırh: Çeviklikten en fazla +2 eklenir.", "Ağır zırh: Çeviklik eklenmez.", "Kalkan: +2."], "Eğitimin olmayan bir zırhı giyersen Güç ve Çeviklik zarların dezavantajlı olur ve büyü yapamazsın."], tags: "armor class zırh kalkan savunma ac" },
    { k: "can", t: "Can (HP)", s: "Ne kadar darbe kaldırabileceğini gösterir; 1 canla da tam güç savaşırsın.",
      b: ["Hasar alınca can düşer, iyileşince artar, en yüksek değerini geçemez. Canının yarısına ya da altına inersen “yaralı” sayılırsın. Bu tek başına bir ceza değildir.", "Can yalnızca et ve kemik değildir. Şans, nefes ve yaşama isteği de içindedir."], tags: "hp can hit points iyileşme yaralı bloodied" },
    { k: "gecici-can", t: "Geçici can", s: "Asıl canından önce eriyen bir tampondur.",
      b: ["Hasar önce buradan gider. Üst üste eklenmez: yenisi gelirse hangisini tutacağını seçersin. Uzun dinlenmeye kadar kalır, iyileştirmeyle dolmaz ve 0 candaki birini ayağa kaldırmaz."], tags: "temporary hit points geçici hp tampon kalkan" },
    { k: "hasar", t: "Hasar zarı", s: "Vurunca silahının zarını atar, yetenek artını eklersin.", roll: "1d8+2",
      b: ["Saldırıda hangi yeteneği kullandıysan hasara da onu eklersin. Büyülerde ne ekleneceği büyünün kartında yazar, çoğunda yalnızca zar vardır.", "Bir patlama birkaç kişiyi birden vurursa hasar bir kez atılır, herkese aynı sayı uygulanır."], tags: "damage hasar zar silah vuruş" },
    { k: "hasar-turleri", t: "Hasar türleri", s: "On üç tür vardır; bazı yaratıklar bazılarına daha dayanıklı ya da zayıftır.",
      b: [["li", "Silahlar: kesici, delici, ezici.", "Doğa: ateş, soğuk, yıldırım, gök gürültüsü, asit, zehir.", "Büyü: kuvvet (saf büyü), ışıltılı (kutsal ışık), nekrotik (yaşamı emer), psişik (zihne vurur)."], "Bir iskelete ok yerine sopa daha iyi gelebilir. Bir saldırı şaşırtıcı biçimde az ya da çok etki ettiyse not al."], tags: "ateş soğuk asit zehir kesici delici ezici yıldırım nekrotik ışıltılı psişik kuvvet damage type" },
    { k: "direnc", t: "Direnç, zayıflık, bağışıklık", s: "Direnç hasarı yarıya indirir, zayıflık iki katına çıkarır, bağışıklık sıfırlar.",
      b: ["Yarı hasarda aşağı yuvarla. Aynı türe iki yerden direncin olsa da hasar bir kez yarılanır.", "Önce varsa sabit artı ve eksiler, sonra direnç, en son zayıflık uygulanır."], tags: "resistance vulnerability immunity yarı iki kat direnç zayıflık" },
    { k: "kritik", t: "Kritik vuruş", s: "Saldırıda zar 20 gelirse kesin vurursun ve hasar zarlarını iki kat atarsın.", roll: "2d8+2",
      b: ["Yalnızca zarlar iki katına çıkar, artılar bir kez eklenir. 1d8+2 vuran bir silah kritikte 2d8+2 vurur. Sinsi Saldırı gibi ek zarlar da iki kat atılır.", "Zar 1 gelirse artın ne olursa olsun ıskalarsın. Ek bir ceza yoktur."], tags: "critical 20 doğal yirmi kritik iki kat 1 ıska" },
    { k: "menzil", t: "Yakın dövüş ve menzil", s: "Yakın silah 1,5 m'ye, menzilli silah kartında yazan uzaklığa kadar vurur.",
      b: [["li", "Menzil 24/96 m yazıyorsa 24 m'ye kadar normal, 96 m'ye kadar dezavantajlı atarsın, ötesine atamazsın.", "1,5 m yakınında seni gören bir düşman varken menzilli saldırın (büyü olsa da) dezavantajlıdır.", "Mızrak gibi uzun silahların bazıları 3 m'ye erişir."], "Okçuysan önce bir adım açıl, ama fırsat saldırısını unutma."], tags: "range yay ok uzak yakın erişim reach menzil melee" },
    { k: "siper", t: "Siper", s: "Bir şeyin arkasındaysan sana vurmak zorlaşır.",
      b: [["li", "Yarım siper (alçak duvar, başka biri): AC'ne ve Çeviklik kurtarmana +2.", "Dörtte üç siper (mazgal, kalın ağaç gövdesi): +5.", "Tam siper: doğrudan hedef alınamazsın."], "Birden çok siper varsa yalnızca en iyisi sayılır. Siper, saldıran öbür taraftaysa işe yarar."], tags: "cover duvar korunma yarım üç çeyrek tam siper" },
    { k: "gorunmeyen", t: "Göremediğine saldırmak", s: "Görmediğine dezavantajla, seni görmeyene avantajla vurursun.",
      b: ["Yerini tahmin ederek de saldırabilirsin, ama yanlış kareyi seçersen ıskalarsın. Saklanarak saldırdığında, vursan da ıskalasan da yerin belli olur."], tags: "görünmez karanlık kör saklı unseen attacker" },
    { k: "silahsiz", t: "Yumruk, tekme, kafa", s: "Silahın olmasa da vurabilir, tutabilir ya da itebilirsin.", roll: "1d20",
      b: ["Güç artın + yeterlik bonusunla saldırırsın, tutarsa 1 + Güç artın kadar ezici hasar verirsin. Keşişler bunu çok daha iyi yapar.", "Masa ayağı, tava gibi uydurma bir silah 1d4 vurur ve yeterlik bonusun eklenmez. 6 m'ye rahatça fırlatılabilir."], tags: "unarmed yumruk tekme doğaçlama silah improvised" },
    { k: "tutma-itme", t: "Tutma ve itme", s: "Saldırı yerine düşmanı yakalayabilir, itebilir ya da yere serebilirsin.",
      b: ["Hedef Güç ya da Çeviklik kurtarması yapar (hangisini isterse). DC: 8 + Güç artın + yeterlik bonusun. Hedef senden en fazla bir boy büyük olabilir.", ["li", "Tutma: bir elin boş olmalı. Hedefin hızı 0 olur, senden başkasına dezavantajla saldırır. Onu sürükleyebilirsin, hareketin iki kat harcanır.", "İtme: hedefi 1,5 m itersin ya da yere düşürürsün."],
        "Tutulan kişi aksiyonuyla Atletizm ya da Akrobasi atıp aynı DC'yi geçerek kurtulur."], tags: "grapple shove güreş yakala it devir tutulmuş" },
    { k: "iki-silah", t: "İki silahla dövüş", s: "İki hafif silahla bonus aksiyonunda bir kez daha vurursun.", roll: "1d6",
      b: ["Saldırı aksiyonunda hafif bir silahla vurduysan, aynı turda bonus aksiyonla başka bir hafif silahla bir ek saldırı yaparsın.", "Ek vuruşun hasarına yetenek artını eklemezsin (artın eksi ise eksilir). “Çentik” ustalığı olan silahta bu vuruş bonus aksiyonunu harcamaz."], tags: "two weapon dual hafif light çift silah hançer çentik" },
    { k: "silah-ustaligi", t: "Silah ustalığı", s: "Barbar, Savaşçı, Paladin, Korucu ve Düzenbaz silahlarının özel hünerini kullanır.",
      b: [["li", "Yarma: yandaki ikinci düşmana da vur.", "Sıyırma: ıskalasan da biraz hasar ver.", "Çentik: ikinci hafif silah vuruşu bedava.", "İtme: 3 m geri it.", "Sersemletme: hedefin sonraki saldırısı dezavantajlı.", "Yavaşlatma: hızı 3 m düşer.", "Devirme: Dayanıklılık kurtarmasını geçemezse yere düşer.", "Rahatsız Etme: ona sonraki saldırın avantajlı."]], tags: "weapon mastery cleave graze nick push sap slow topple vex ustalık" },
    { k: "silah-ozellikleri", t: "Silah özellikleri", s: "Silahın kartındaki kısa kelimelerin anlamı.",
      b: [["li", "İnce: Güç yerine Çeviklik kullanabilirsin.", "Hafif: iki silahla dövüşe uygundur.", "Ağır: yakın silahta Gücün, menzillide Çevikliğin 13'ün altındaysa saldırın dezavantajlıdır.", "İki elli: vururken iki elin de gerekir.", "Çok yönlü: iki elle tutarsan zarı büyür.", "Fırlatılabilir: atarken de aynı yetenekle saldırırsın.", "Uzun erişim: 1,5 m daha uzağa vurur.", "Doldurmalı: aksiyon başına bir atış yapabilirsin."]], tags: "finesse light heavy two-handed versatile thrown reach loading ince ağır silah özellik" },
    { k: "durumlar", t: "Durumlar", s: "Kör, zehirli, korkmuş gibi geçici hâllerdir; karakter kartında görünür.",
      b: [["li", "Zehirli: saldırı ve kontrollerin dezavantajlı.", "Korkmuş: korkunu gördükçe atışların dezavantajlı, ona yaklaşamazsın.", "Bağlı: hızın 0, saldırın ve Çeviklik kurtarman dezavantajlı, sana saldırı avantajlı.", "Sersem ya da felçli: aksiyon yapamazsın, Güç ve Çeviklik kurtarmaların kendiliğinden başarısız olur.", "Baygın ya da felçli: 1,5 m içinden gelen her vuruş kritiktir."], "Nasıl biteceğini, durumu veren büyü ya da canavar söyler."], tags: "condition durum kör zehirli korkmuş sersem felçli bağlı baygın büyülenmiş" },
    { k: "sifir-can", t: "Canın 0'a inerse", s: "Bayılırsın ama henüz ölmedin; arkadaşların seni kurtarabilir.",
      b: ["Yere düşer, elindekileri bırakırsın. Sıran geldikçe ölüm zarı atarsın. 1 can bile iyileşirsen hemen uyanır, sıran gelince oynamaya devam edersin.", "Tek darbede 0'a indikten sonra kalan hasar en yüksek canın kadar ya da fazlaysa karakter anında ölür. Bu yüksek seviyelerde çok nadirdir, 1. seviyede dikkat ister."], tags: "0 hp bayılma ölmek düşmek unconscious anında ölüm" },
    { k: "olum-zari", t: "Ölüm zarları", s: "0 candayken her sırada d20 at: 10 ve üstü başarı, altı başarısızlık.", roll: "1d20",
      b: [["li", "Üç başarı: dengelendin, artık zar atmazsın.", "Üç başarısızlık: karakter ölür.", "20 gelirse 1 canla ayağa kalkarsın.", "1 gelirse iki başarısızlık sayılır.", "0 candayken hasar almak bir başarısızlıktır, kritik darbeyse iki."], "Zara hiçbir artı eklenmez. Başarılar art arda gelmek zorunda değildir. Can alınca sayaç sıfırlanır."], tags: "death saving throw ölüm kurtarma üç başarı stabil" },
    { k: "kurtarmak", t: "Düşen arkadaşını kurtarmak", s: "En hızlı yol iyileştirmektir, yoksa ilk yardım yap.",
      b: [["li", "İyileşme iksiri içir (bonus aksiyon, yanında olmalısın).", "İyileştirme büyüsü ya da Şifa Eli kullan.", "Yardım aksiyonuyla DC 10 Tıp at: dengelenir ama uyanmaz."], "Dengelenen biri hiç iyileşmezse 1d4 saat sonra 1 canla uyanır."], tags: "stabilize ilk yardım iksir tıp iyileştirme dengeleme", roll: "1d20" },
    { k: "oldurmeden", t: "Öldürmeden yere sermek", s: "Yakın dövüşte son vuruşu bayıltmak için yapabilirsin.",
      b: ["Yakın bir saldırıyla düşmanı 0 cana indirecekken “öldürmüyorum” dersin. 1 canla baygın kalır. Sorguya çekmek ya da teslim almak için idealdir.", "Can kazanınca ya da biri DC 10 Tıp ile ilk yardım yapınca uyanır."], tags: "bayıltmak esir knock out sorgu yakalamak" },
    { k: "su-alti", t: "Su altında dövüş", s: "Su saldırıları zorlaştırır, ateşi zayıflatır.",
      b: [["li", "Yüzme hızın yoksa yakın dövüş saldırıların dezavantajlıdır. Delici silahlar bundan etkilenmez.", "Menzilli silahlar normal menzilde dezavantajlıdır, ötesinde hep ıskalar.", "Su altındaki herkes ateşe dirençlidir."]], tags: "underwater su yüzme deniz savaş" },
    { k: "binek", t: "Binek üstünde", s: "Binmek ve inmek hızının yarısını harcar.",
      b: ["Binek senden en az bir boy büyük ve istekli olmalı. Eğitimli bir at senin sıranda hareket eder ve yalnızca Koşma, Uzaklaşma ya da Kaçınma yapar.", "At ya da sen devrilirseniz düşmemek için DC 10 Çeviklik kurtarması yaparsın."], tags: "at mount binmek binek süvari" }
  ]);

  /* ---------- BÜYÜ ---------- */
  cat("magic", [
    { k: "buyu-nasil", t: "Büyü nasıl yapılır?", s: "Büyüyü seç, bedelini öde, kartında yazanı uygula.",
      b: [["li", "Kartı oku: süresi, menzili, ne istediği.", "Cantrip ise bedava, değilse bir slot harca.", "Saldırı yazıyorsa büyü saldırısı atarsın. Kurtarma yazıyorsa zarı hedef atar."], "Kullanman için büyünün hazır olması gerekir. Karakter kağıdında görünen büyüler hazır olanlardır."], tags: "büyü spell cast yapmak nasıl hazır" },
    { k: "cantrip", t: "Cantrip", s: "İstediğin kadar yapabildiğin küçük, bedava büyüdür.",
      b: ["Slot harcamaz. Ateş Oku ya da Kutsal Alev gibi saldırı cantrip'leri büyücülerin her tur kullandığı “silahıdır” ve 5. seviyede güçlenir."], tags: "cantrip bedava sıfırıncı seviye küçük büyü ateş oku" },
    { k: "slot", t: "Büyü slotu", s: "Güçlü büyüler için günlük yakıtındır.",
      b: ["1. seviye bir büyü, 1. seviye ya da daha yüksek bir slot harcar. Slotlar uzun dinlenmede geri gelir. Cadı'nınkiler kısa dinlenmede de dolar.", "Büyüyü yüksek slotla yaparsan çoğu kez güçlenir, kartında yazar.", "Bir turda en fazla bir slot harcayabilirsin."], tags: "spell slot yuva yakıt büyü hakkı yüksek seviye upcast" },
    { k: "hazir-buyu", t: "Hazır büyüler", s: "Bildiğin her büyüyü değil, o gün hazırladıklarını yaparsın.",
      b: ["Rahip, Druid ve Sihirbaz listesini uzun dinlenmeden sonra değiştirebilir. Ozan, Büyücü ve Cadı seviye atlayınca, Paladin ve Korucu uzun dinlenmede birer büyüsünü değiştirir.", "Kararsızsan bir hasar, bir savunma ve bir yardım büyüsü iyi bir üçlüdür."], tags: "prepared hazırlamak liste değiştirme büyü kitabı" },
    { k: "buyu-dc", t: "Büyüden kurtulmak", s: "Senin büyü DC'n: 8 + yeterlik bonusun + büyü yeteneğinin artısı.", roll: "1d20",
      b: ["Kartta “Çeviklik kurtarması” yazıyorsa zarı hedef atar ve senin DC'ni geçmeye çalışır. Geçemezse büyünün tam etkisini yer. Bazı büyüler başarılı kurtarmada da yarı hasar verir.", "Yakınındaki arkadaşların da alanın içindeyse onlar da atar. Patlatmadan önce haritaya bak."], tags: "spell save dc kurtarma büyü zorluğu" },
    { k: "buyu-saldirisi", t: "Büyü saldırısı", s: "Ateş Oku gibi büyüler normal bir saldırı gibi atılır.", roll: "1d20",
      b: ["d20 + yeterlik bonusun + büyü yeteneğinin artısı. Hedefin AC'sini geçersen vurur, 20 gelirse kritiktir. Düşman dibindeyken menzilli büyü saldırın dezavantajlıdır."], tags: "spell attack büyü vuruşu menzil ateş oku" },
    { k: "konsantrasyon", t: "Konsantrasyon", s: "Bazı büyüler sen odaklandıkça sürer; aynı anda yalnızca bir tane.",
      b: [["li", "Yeni bir konsantrasyon büyüsüne başlarsan eskisi biter.", "Hasar alırsan Dayanıklılık kurtarması yaparsın. DC 10 ya da hasarın yarısıdır, hangisi büyükse.", "Aciz kalır ya da ölürsen biter.", "İstediğin an bedavaya bırakabilirsin."], "Yürümek, saldırmak ve başka büyüler yapmak konsantrasyonu bozmaz."], tags: "concentration odak sürdürme hasar dayanıklılık", roll: "1d20" },
    { k: "rituel", t: "Ritüel", s: "Etiketi “ritüel” olan büyüyü 10 dakika fazladan uğraşıp slotsuz yaparsın.",
      b: ["Savaşta olmaz, sakin bir anda harikadır: büyü sezmek ya da bir dili anlamak için slot harcamazsın. Büyünün hazır olması gerekir. Sihirbaz kitabındaki ritüelleri hazırlamadan da yapabilir."], tags: "ritual ritüel on dakika slotsuz bedava" },
    { k: "alanlar", t: "Alan şekilleri", s: "Bazı büyüler tek kişiyi değil, bir alanı etkiler.",
      b: [["li", "Koni: elinden açılarak yayılır, uzaklaştıkça genişler.", "Küp: bir yüzü başlangıç noktasındadır.", "Silindir: yerden göğe bir sütun.", "Çizgi: dümdüz bir şerit.", "Küre: bir noktadan her yöne patlar.", "Yayılım: bir kişinin çevresini sarar ve onunla gezer."], "Tam siperin arkasında kalanlar etkilenmez."], tags: "area cone cube cylinder line sphere emanation koni küre çizgi alan" },
    { k: "bilesenler", t: "Söz, hareket, malzeme", s: "Büyünün istediği üç şey: konuşmak, el hareketi, bir nesne.",
      b: [["li", "Söz: normal sesle söylenir. Ağzın bağlıysa ya da sihirli sessizlikteysen yapamazsın.", "Hareket: en az bir elin boş olmalı.", "Malzeme: bileşen kesesi ya da odak eşyan (asa, kutsal sembol) yeter. Fiyatı yazan malzemeyi gerçekten bulman gerekir."]], tags: "component verbal somatic material v s m bileşen odak kese" },
    { k: "tomar", t: "Büyü tomarı", s: "Üzerinde tek kullanımlık bir büyü yazan parşömendir.",
      b: ["Büyü senin sınıfının listesindeyse okuyup slot harcamadan yaparsın, sonra yazı silinir. Senin yapabildiğinden yüksek seviyeli bir büyüyse kontrol gerekir (DC 10 + büyünün seviyesi). Başaramazsan tomar boşa gider."], tags: "scroll parşömen tomar tek kullanımlık" }
  ]);

  /* ---------- KEŞİF VE DÜNYA ---------- */
  cat("world", [
    { k: "kisa-dinlenme", t: "Kısa dinlenme", s: "1 saat soluklanır, can zarı harcayıp iyileşirsin.",
      b: ["Seviyen kadar can zarın vardır. İstediğin kadarını atarsın, her birine Dayanıklılık artını ekleyip o kadar can kazanırsın. Bazı özellikler de burada yenilenir.", "Savaş çıkarsa, hasar alırsan ya da cantrip dışında büyü yaparsan bölünür."], tags: "short rest dinlenme mola can zarı hit dice iyileşme", roll: "1d8+2" },
    { k: "uzun-dinlenme", t: "Uzun dinlenme", s: "8 saatlik uyku: canın, can zarların ve slotların tamamen dolar.",
      b: ["En az 6 saat uyur, kalan 2 saatte nöbet tutmak, sohbet etmek gibi hafif işler yaparsın. Bitkinliğin varsa bir seviye azalır.", "Sonraki uzun dinlenme için en az 16 saat geçmelidir. Dinlenmeye başlamak için en az 1 canın olmalı."], tags: "long rest uyku kamp gece dinlenme slot yenileme" },
    { k: "bitkinlik", t: "Bitkinlik", s: "Seviye seviye biriken yorgunluktur, 6'da ölürsün.",
      b: ["Her seviye d20 zarlarını 2, hızını 1,5 m düşürür. 2 bitkinlikle zarlarına −4, hızına −3 m uygulanır. Uzun dinlenme bir seviyesini alır. Açlık, susuzluk ve aşırı soğuk gibi şeyler bitkin düşürür."], tags: "exhaustion yorgunluk bitkin açlık susuzluk" },
    { k: "isik", t: "Işık ve karanlık", s: "Aydınlıkta sorun yok, loş ışıkta fark etmek zor, karanlıkta körsün.",
      b: [["li", "Loş ışık (alacakaranlık, hafif sis): görmeye dayalı Algı dezavantajlı.", "Karanlık (yoğun sis de böyledir): içini göremezsin, kör sayılırsın."], "Meşale 6 m parlak, 6 m daha loş ışık verir ve 1 saat yanar. Karanlıkta ışık taşımak seni de görünür yapar."], tags: "light dark karanlık loş meşale fener sis görüş" },
    { k: "karanlikta-gorme", t: "Karanlıkta görme", s: "Loş yeri aydınlık, karanlığı loş görürsün, ama siyah beyaz.",
      b: ["Elf, gnom, ejderdoğan ve tiefling 18 m; cüce ve ork 36 m; drow 36 m görür. Karanlık senin için loş sayıldığından Algı zarın yine dezavantajlıdır. Büyülü karanlığın içini göstermez."], tags: "darkvision gece görüşü elf cüce ork karanlık" },
    { k: "pasif-algi", t: "Pasif Algı", s: "Sen aramasan da neyi fark ettiğini gösteren sabit sayıdır.",
      b: ["10 + Algı artın. Avantajın varsa 5 ekle, dezavantajın varsa 5 çıkar. GM bunu gizlice kullanır: “Sen bir tıkırtı duydun.”"], tags: "passive perception algı fark etmek gizli" },
    { k: "dusme", t: "Düşme", s: "Her 3 metre için 1d6 ezici hasar alır ve yere yapışırsın.", roll: "2d6",
      b: ["Hasar en fazla 20d6 olur. Suya düşüyorsan tepkinle DC 15 Atletizm ya da Akrobasi atıp hasarı yarıya indirebilirsin. Hiç hasar almazsan ayakta kalırsın."], tags: "falling düşmek yükseklik uçurum hasar" },
    { k: "ziplama", t: "Zıplama", s: "Koşarak Güç puanının yaklaşık üçte biri kadar metre ileri atlarsın.",
      b: [["li", "Uzun atlama: Güç puanı × 0,3 m. Güç 15 ise 4,5 m.", "Yüksek atlama: 0,9 m + Güç artın × 0,3 m.", "İkisi için de önce 3 m koşman gerekir. Durduğun yerden yarısı kadar atlarsın."], "Atladığın mesafe hareketinden düşer. Zor araziye inersen düşmemek için DC 10 Akrobasi atarsın."], tags: "jump atlamak uzun yüksek çukur hendek" },
    { k: "tirmanma", t: "Tırmanma ve yüzme", s: "Hareketini iki kat harcar, çoğu zaman zar gerekmez.",
      b: ["9 m hızla 4,5 m tırmanır ya da yüzersin. Kaygan duvar, tutunacak yeri olmayan kaya ya da azgın su varsa GM DC 15 Atletizm isteyebilir. Tırmanma ya da yüzme hızın varsa ek bedel ödemezsin."], tags: "climb swim tırmanmak yüzmek duvar nehir ip" },
    { k: "bogulma", t: "Nefes tutma ve boğulma", s: "1 + Dayanıklılık artın kadar dakika nefesini tutarsın (en az 30 saniye).",
      b: ["Nefesin bitince her turunun sonunda bir bitkinlik seviyesi alırsın, 6'da ölürsün. Yeniden nefes alınca boğulmadan gelen bitkinliğin hepsi gider."], tags: "suffocation nefes su altı boğulmak hava" },
    { k: "yanma", t: "Alev almak", s: "Yanıyorsan her turunun başında 1d4 ateş hasarı alırsın.", roll: "1d4",
      b: ["Aksiyonunla yere yatıp yuvarlanarak söndürürsün. Suya girmek ya da üstünü örtmek de söndürür."], tags: "burning ateş yanmak alev söndürme" },
    { k: "yuk", t: "Ne kadar taşıyabilirsin?", s: "Güç puanı × 7 kg kadar; çoğu masada tek tek hesaplanmaz.",
      b: ["Güç 10 ise yaklaşık 70 kg taşırsın. İtmek, çekmek ya da kaldırmak bunun iki katıdır, ama taşıma sınırını aşınca hızın 1,5 m'ye düşer.", "GM genelde yalnızca “heykeli sırtlanıyorum” dediğinde sorar."], tags: "carrying capacity ağırlık çanta taşıma güç kilo" },
    { k: "para", t: "Para", s: "Altın temel paradır: 1 altın = 10 gümüş = 100 bakır.",
      b: [["li", "1 platin = 10 altın", "1 elektrum = 5 gümüş (nadir görülür)", "1 gümüş = 10 bakır"], "Fikir versin: meşale 1 bakır, sıradan bir gün 1 altın, iyileşme iksiri 50 altın."], tags: "altın gümüş bakır platin para coin fiyat" },
    { k: "yasam", t: "Yaşam giderleri", s: "Şehirde kalırken yemek ve yatak için günlük ödediğin para.",
      b: [["li", "Sefil: bedava", "Pis: 1 gümüş", "Yoksul: 2 gümüş", "Mütevazı: 1 altın", "Rahat: 2 altın", "Zengin: 4 altın", "Aristokrat: 10 altın"], "Nasıl yaşadığın insanların sana bakışını da değiştirir."], tags: "lifestyle han konaklama yemek günlük masraf" },
    { k: "iksir", t: "İyileşme iksiri", s: "Bonus aksiyonla iç, 2d4+2 can kazan.", roll: "2d4+2",
      b: ["Yanındaki birine içirmek de bonus aksiyondur, baygın olsa bile. Yaklaşık 50 altındır. Son iksiri saklayan değil, zamanında içen hayatta kalır."], tags: "potion healing iksir can iyileştirme bonus aksiyon" },
    { k: "buyulu-esya", t: "Büyülü eşyalar", s: "Nadirliği arttıkça gücü ve değeri artar.",
      b: [["li", "Yaygın: yaklaşık 100 altın", "Az bulunur: 400", "Nadir: 4.000", "Çok nadir: 40.000", "Efsanevi: 200.000"], "İksir gibi tek kullanımlıklar bunun yarısı eder (tomarların fiyatı ayrıdır). Kısa bir dinlenme boyunca eşyayla uğraşırsan ne işe yaradığını öğrenirsin."], tags: "magic item nadir efsanevi değer tanımlama rarity" },
    { k: "uyumlanma", t: "Uyumlanma", s: "Bazı büyülü eşyalar seninle bağ kurmadan çalışmaz; en fazla üç tane.",
      b: ["Kısa bir dinlenme boyunca eşyaya odaklanırsın. Dördüncüsü için birinden vazgeçmen gerekir, o da bir kısa dinlenme sürer. Ölürsen bağ kopar."], tags: "attunement bağ kurmak üç eşya büyülü" },
    { k: "nesne-kirma", t: "Nesne kırmak", s: "Kapının, sandığın da AC'si ve canı vardır.",
      b: [["li", "AC: ip ya da kumaş 11, cam 13, ahşap 15, taş 17, demir 19.", "Can: şişe ya da kilit 2–5, sandık 3–10, fıçı 4–18, araba 5–27 (narin–sağlam)."], "Zehir ve psişik hasar nesnelere işlemez. Doğru aleti seç: halatı topuzla kesemezsin. Gürültü de çıkar."], tags: "break object kapı sandık kırmak nesne ac can" },
    { k: "kilit", t: "Kilitli kapılar", s: "Hırsız aletlerin varsa DC 15 El Çabukluğu ile sıradan bir kilidi açarsın.", roll: "1d20",
      b: ["Aletin yoksa başka yollar var: kapıyı omuzlamak (Atletizm), anahtarı bulmak, menteşeyi sökmek, birini konuşturmak ya da pencereye bakmak. GM iyi fikri sever."], tags: "lock kilit hırsız aleti kapı maymuncuk el çabukluğu" },
    { k: "tuzak", t: "Tuzaklar", s: "Önce fark et, sonra nasıl çalıştığını çöz, sonra boz ya da etrafından dolaş.",
      b: [["li", "Fark etmek: Algı (gerilmiş ip, taşta çizik).", "Anlamak: Araştırma.", "Bozmak: çoğunlukla El Çabukluğu ve hırsız aletleri."], "Uzun bir sopayla yoklamak, taş atmak ya da üstünden atlamak da çözümdür."], tags: "trap tuzak ip çukur ok algı araştırma" },
    { k: "yolculuk", t: "Yolculuk hızı", s: "Normal tempoda günde yaklaşık 38 km yürürsünüz.",
      b: [["li", "Hızlı: 48 km. Algı, Hayatta Kalma ve Gizlilik dezavantajlı.", "Normal: 38 km. Gizlilik dezavantajlı.", "Yavaş: 29 km. Algı ve Hayatta Kalma avantajlı."], "Yola çıkarken kimin önde, kimin arkada yürüdüğünü söyleyin. Pusuda önemli olur."], tags: "travel pace yürüyüş yol harita gün km tempo" },
    { k: "hazine", t: "Hazine paylaşımı", s: "Para eşit bölünür, eşya en çok işine yarayana gider.",
      b: ["Üst aramak serbesttir, ama ne bulduğunuzu masaya söyleyin. Mücevher ve sanat eserleri şehirde altına çevrilir.", "Bir eşyayı iki kişi istiyorsa konuşun, olmazsa ikiniz de d20 atın. Bir sonraki güzel eşya öbürünün olsun."], tags: "loot ganimet hazine altın paylaşmak eşya" }
  ]);

  /* ---------- ROL YAPMA ---------- */
  cat("talk", [
    { k: "rol-yapma", t: "Rol yapma nasıl olur?", s: "Karakterinin ne yaptığını ve neden yaptığını söylemen yeter.",
      b: ["İki yol vardır, ikisi de doğrudur:", ["li", "Anlatarak: “Muhafıza gülümseyip geç kaldığımızı söylüyorum.”", "Canlandırarak: “Usta, bizi içeri al, sabahtan beri yoldayız!”"], "Ses yapmak, tiyatro oynamak zorunda değilsin. Çekiniyorsan anlatarak başla."], tags: "roleplay rol canlandırma oyunculuk utangaç konuşma" },
    { k: "kisilik", t: "Karakterine kişilik vermek", s: "Bir istek, bir korku ve bir tuhaf alışkanlık yeter.",
      b: ["Uzun bir geçmiş yazman gerekmez. “Kardeşimi arıyorum, karanlıktan korkarım, her şeyi listelerim” masada üç sayfalık hikâyeden çok iş görür.", "Aklına gelmezse karakter ekranındaki “Rastgele fikir ver” düğmesine bas."], tags: "kişilik karakter geçmiş hikaye amaç korku huy" },
    { k: "npc-tavri", t: "Karşındakinin tavrı", s: "Dost, kayıtsız ya da düşman: zarını tavrı etkiler.",
      b: [["li", "Dost: onu etkileme zarın avantajlı.", "Kayıtsız: normal zar.", "Düşman: dezavantajlı."], "Ne istediğini ya da neden korktuğunu öğren, teklifini ona göre yap. İyi bir teklif bazen zar bile attırmaz."], tags: "npc tavır attitude dost düşman kayıtsız konuşma" },
    { k: "grup-kontrolu", t: "Grup kontrolü", s: "Herkes birlikte atar; en az yarınız başarırsa grup başarır.", roll: "1d20",
      b: ["Birlikte sessizce geçmek ya da bataklığı aşmak gibi işlerde kullanılır. Böylece bir kişinin kötü zarı herkesi yakmaz, iyi olanlar ötekileri toparlar."], tags: "group check birlikte gizlilik takım yarısı" },
    { k: "ayni-fikir", t: "Karakterin ne biliyor?", s: "Senin bildiğin her şeyi karakterin bilmez.",
      b: ["Sen filmden canavarın zayıf noktasını biliyor olabilirsin, karakterin ilk kez görüyordur. “Karakterim bunu bilir mi?” diye sor, GM bir zar attırabilir.", "Arkadaşının yalnız gördüğü şeyi de sana anlatana kadar bilmiyormuş gibi oyna. Çoğu zaman daha eğlencelidir."], tags: "metagame bilgi oyuncu karakter ayrımı" },
    { k: "basarisizlik", t: "Kötü zar kötü oyun değildir", s: "En çok hatırlanan anlar çoğu zaman ıskalardan çıkar.",
      b: ["Zar tutmayınca “ne komik bir şey olmuş olabilir?” diye düşün ve bir cümle ekle. Karakterin beceriksiz değil, o an şanssızdı.", "Aynı zarı ısrarla yeniden istemek yerine başka bir yol dene."], tags: "ıska başarısız düşük zar moral" },
    { k: "iyi-oyuncu", t: "İyi oyuncu alışkanlıkları", s: "Sıranı düşünerek bekle, başkasına da sahne bırak.",
      b: [["li", "Sıran gelmeden ne yapacağını düşün.", "Az konuşan arkadaşına söz ver: “Sen ne diyorsun?”", "Başkasının karakteri adına karar verme.", "Grupla kalmak için bir sebep bul. “Karakterim olsa giderdi” demek yerine kalacağı sebebi yaz.", "Kural tartışmasını kısa tut, GM'in kararıyla devam et, sonra bakarsınız."]], tags: "adap masa görgü takım oyuncu alışkanlık" },
    { k: "karsi-karsiya", t: "Oyuncular anlaşamazsa", s: "Karakterler tartışabilir, oyuncular birbirini kırmaz.",
      b: ["Arkadaşının karakterine saldırmak, eşyasını çalmak ya da onu zorlamak ancak ikiniz de isterseniz olur. Önce masada sor.", "Karar çıkmıyorsa herkes bir cümleyle fikrini söylesin, oylayın, yürüyün."], tags: "pvp kavga anlaşmazlık karar oylama hırsızlık" }
  ]);

  /* ---------- GM İÇİN ---------- */
  cat("gm", [
    { k: "gm-ne-zaman-zar", t: "Ne zaman zar attırmalı?", s: "Sonuç belirsizse ve başarısızlık ilginçse zar iste, yoksa “olur” de.",
      b: ["Zar istemeden önce iki soru sor: Bu iş gerçekten ters gidebilir mi? Giderse hikâyeye bir şey katar mı? İkisine de evet diyemiyorsan zar istemeden anlat.", "Aynı iş için tekrar tekrar zar attırma. Tek zar, net sonuç."], tags: "gm zar ne zaman karar kontrol" },
    { k: "gm-dc", t: "Zorluk seçmek", s: "Kararsızsan 10, 15, 20: kolay, orta, zor.",
      b: ["1. seviye gruba çoğu iş için DC 10–13 iyi gelir. 15 uzman olmayan için yazı turadan zordur, 20'yi gerçekten zor işlere sakla.", "İyi fikre avantaj ver, DC ile oynamaktan kolaydır. Az farkla kaçan zara “oldu ama bir bedeli var” demek masayı canlı tutar."], tags: "gm dc zorluk belirleme bedelli başarı" },
    { k: "gm-karsilasma", t: "Karşılaşma dengesi", s: "Kişi başı XP bütçesini oyuncu sayısıyla çarp, canavarların XP'sini oradan harca.",
      b: ["Kişi başı düşük / orta / yüksek:", ["li", "1. seviye: 50 / 75 / 100", "2. seviye: 100 / 150 / 200", "3. seviye: 150 / 225 / 400", "4. seviye: 250 / 375 / 500", "5. seviye: 500 / 750 / 1.100"],
        "Canavarın XP'si: 1/8 = 25, 1/4 = 50, 1/2 = 100, 1 = 200, 2 = 450, 3 = 700, 4 = 1.100, 5 = 1.800.", "Kolay hesap: dört kişilik gruba, seviyelerine eşit güçte tek bir canavar genelde kolay bir savaştır.", "1. seviyede düşman sayısını oyuncu sayısının çok üstüne çıkarma ve tek vuruşta 12'den çok hasar verebilen canavardan kaçın. Karakterler çok kırılgandır."], tags: "gm encounter denge cr xp bütçe canavar zorluk" },
    { k: "gm-savas-ilginc", t: "Savaşı ilginç yapmak", s: "Haritaya yükselti, siper ve hareket etmek için bir sebep koy.",
      b: [["li", "Yükseklik: balkon, sandık yığını, kaya.", "Tehlike: ateş çukuru, sallanan köprü, devrilecek fıçı.", "Karışık düşman: önde kalkanlı, arkada okçu.", "Öldürmekten başka bir hedef: ayini durdur, rehineyi çıkar, kapıyı üç tur tut."], "Düşmanın da canı tatlıdır. Yarısı düşünce kaçmaları ya da teslim olmaları hem gerçekçi hem hızlıdır."], tags: "gm savaş harita taktik arazi hedef" },
    { k: "gm-tempo", t: "Tempo", s: "Sahne uzadıysa kes, yeni bir şey olsun.",
      b: [["li", "On dakikadır karar çıkmıyorsa dışarıdan bir ses gelsin.", "Savaşta sıradakini önceden haber ver: “Sıra sende, sonra sende.”", "Sonucu belli olan savaşı uzatma, nasıl bitirdiklerini anlattır.", "90 dakikada bir mola ver."], "Her sahnede ışığı bir kez herkese çevir. Susan oyuncuya doğrudan sor: “Sen bu sırada ne yapıyorsun?”"], tags: "gm hız tempo mola sahne sıkılma" },
    { k: "gm-yeni-oyuncu", t: "Yeni oyuncularla", s: "Kuralı lazım olunca anlat, önce oynat.",
      b: [["li", "Hazır kahraman ver, karakter yapımını sonraya bırak.", "İlk on dakikada herkese başarılı olacağı küçük bir an yaz.", "“Hangi beceriyi kullanıyorsun?” yerine “Ne yapıyorsun?” diye sor, zarı sen söyle.", "Seçenek sun: “Vurabilirsin, saklanabilirsin ya da konuşabilirsin.”", "İlk savaş küçük olsun, iki üç turda bitsin."]], tags: "gm yeni oyuncu başlangıç öğretmek ilk oyun" },
    { k: "gm-oturum-sifir", t: "Oyundan önce konuşun", s: "On dakikalık bir sohbet çoğu sorunu baştan çözer.",
      b: [["li", "Ton: komik mi, karanlık mı, epik mi?", "Süre: kaçta bitiyor, kaç hafta sürecek?", "Olmasını istemediğimiz konular neler? Sebep sormadan not al.", "Karakterler birbirini nereden tanıyor?"]], tags: "gm session zero oturum sıfır beklenti ton hazırlık" },
    { k: "gm-dur-karti", t: "Güvenlik ve “dur” kartı", s: "Biri rahatsız olursa “dur” der, sahne değişir, sebep sorulmaz.",
      b: ["Masanın ortasına bir kart koyun ya da bir kelime belirleyin. Oyuncu da GM de kullanabilir. Kart açılınca o konu hemen geçilir ya da “perde kapanır”, sonrasına atlanır.",
        ["li", "Oyundan önce kesinlikle olmayacak konuları belirleyin.", "Bir de “olabilir ama ayrıntısı anlatılmaz” listesi yapın.", "Bunları herkesin önünde isim vererek konuşmayın. Oyuncu isterse yalnızca sana yazsın."], "Kartı kullanan kişiye teşekkür edip devam etmek yeterlidir."], tags: "gm güvenlik dur kartı x card rahatsız tema sınır" },
    { k: "gm-ipucu", t: "İpuçlarını bol koy", s: "Oyuncuların bulması şart olan bilgiyi üç ayrı yere yerleştir.",
      b: ["Biri kaçar, biri yanlış anlaşılır, üçüncüsü yerini bulur. Hikâyenin ilerlemesi tek bir zara bağlı kalmasın. Zar tutmazsa bilgiyi yine ver, ama bir bedel ekle.", "Çözümü değil sorunu hazırla. Oyuncular senin aklına gelmeyen yolu bulacak, bırak bulsunlar."], tags: "gm ipucu gizem bilgi hazırlık senaryo" },
    { k: "gm-npc", t: "Akılda kalan karakterler", s: "Bir ad, bir istek, bir tuhaflık yeter.",
      b: ["“Marangoz Bimlo, borcunu ödemek istiyor, konuşurken hep tahta yontuyor.” Bu kadarı bir sahneyi taşır. Ses yapamıyorsan duruşunu ya da hızını değiştir.", "Yanında on boş isimlik bir liste tut, uydurduğun adı hemen not al."], tags: "gm npc karakter isim ses canlandırma" },
    { k: "gm-karar", t: "Kuralı bilmiyorsan", s: "Mantıklı bir karar ver, devam et, sonra bak.",
      b: ["Bir dakikadan uzun arama. “Şimdilik böyle oynuyoruz” de ve oyuncunun lehine yakın bir karar ver. Oyundan sonra doğrusunu öğren, bir dahaki sefere onu kullan.", "Rehber'deki arama kutusu çoğu soruyu birkaç saniyede bulur."], tags: "gm kural karar tartışma hakem" },
    { k: "gm-hazine", t: "Hazine dağıtmak", s: "Az ama anlamlı ver; tek kullanımlık eşyayla cömert ol.",
      b: ["Tek oyunluk macerada kişi başı bir iyileşme iksiri ve grup için bir ilginç eşya fazlasıyla yeter. İksir ve tomar gibi tükenen eşyalar dengeyi bozmaz.", "Eşyaya kısa bir geçmiş ekle: kimin kılıcıydı, neden orada? 1–4. seviyede “az bulunur” eşyayı aşma."], tags: "gm hazine ödül büyülü eşya altın iksir" },
    { k: "gm-oneshot", t: "Tek oyunluk macera planı", s: "Üç saat için bir giriş, bir engel, bir sürpriz ve bir final yeter.",
      b: [["li", "İlk 20 dakika: karakterler tanışsın, görev belli olsun.", "Sonraki 60 dakika: keşif ve konuşma, küçük bir savaş.", "Sonraki 40 dakika: beklenmedik bir şey, zor bir seçim.", "Son 45 dakika: büyük karşılaşma.", "Son 15 dakika: herkes karakterinin sonunu bir cümleyle anlatsın."], "Geride kalırsan ortadaki bir sahneyi sil, finali silme."], tags: "gm one shot oneshot plan süre senaryo final" }
  ]);
  D.RULES = R;

  D.CHEAT = [
    "Yürü: hızın kadar, bölerek de olur.",
    "Saldır: d20 at, AC'yi geç, hasarı at.",
    "Büyü yap: cantrip bedava, diğerleri slot ister.",
    "Koş: bir hızın kadar daha git.",
    "Uzaklaş: peşinden vuramasınlar.",
    "Kaçın: sana vurmak zorlaşsın.",
    "Yardım et ya da saklan: avantaj kazandır.",
    "Aklına başka bir şey mi geldi? GM'e söyle."
  ];

  /* ---------- TÜRLER ---------- */
  const species = {
    human: { who: "Her yerde yaşayan, her işe el atan insanlar. Ömürleri kısadır, bu yüzden büyük işlere erken atılırlar.",
      look: "Bildiğin gibi: her boydan, her tenden, her saçtan.", play: "Meraklı, inatçı ve çabuk öğrenen biri. Hangi sınıfı seçersen seç uyar.", like: "Sade başlamak ve ek beceri isteyenler",
      names: { e: ["Dovan", "Marek", "Tolan", "Yavar", "Orsan", "Erdik", "Salvan", "Korven", "Bertan", "Rovan", "Halden", "Timar"], k: ["Selna", "Mirava", "Tarin", "Yelda", "Orsina", "Belmira", "Kariya", "Lavena", "Dorina", "Sahra", "Nerima", "Alina"], s: ["Demirkapı", "Karayol", "Tuzcu", "Uzunköprü", "Akdeğirmen", "Fenerci", "Kıvılcım", "Bozdağlı", "Limanlı", "Yediçınar"] },
      h: [145, 205], fits: ["fighter", "sorcerer", "paladin", "rogue"] },
    elf: { who: "Yüzyıllarca yaşayan, büyüyle iç içe zarif bir halk. Uyumazlar, birkaç saat sessizce dalıp dinlenirler.",
      look: "İnce yapılı, sivri kulaklı, keskin bakışlı. Yüce elfler ışıltılı, orman elfleri bakır tenli, drowlar koyu tenli ve açık renk saçlıdır.", play: "Sakin, dikkatli, uzun vadeli düşünen biri. Kısa ömürlülerin acelesine şaşırır.", like: "Yay, büyü ve gizlilik sevenler",
      names: { e: ["Ilyan", "Serel", "Vaelin", "Miral", "Thalen", "Orelin", "Caelen", "Nuvar", "Eriven", "Lorin", "Saviel", "Halien"], k: ["Naelis", "Serine", "Yaleni", "Thessa", "Orielle", "Vianel", "Lunare", "Elisen", "Senya", "Amarel", "Niveli", "Sorelin"], s: ["Ayyaprağı", "Gümüşdal", "Sabahçiyi", "Yıldızgölgesi", "Sessizpınar", "Akmeşe", "Rüzgârtelli", "Uzunşarkı", "Geceçiçeği", "Mavikoru"] },
      h: [150, 185], fits: ["ranger", "wizard", "rogue", "druid"] },
    dwarf: { who: "Dağların altında şehirler kuran, sözüne sadık zanaatkârlar. Bir iyiliği de bir hakareti de nesiller boyu unutmazlar.",
      look: "Kısa, geniş omuzlu, kaya gibi sağlam. Örgülü saçlar ve özenle bakılan sakallar gurur kaynağıdır.", play: "Dürüst, inatçı ve sadık biri. Karnı doyunca keyfi yerine gelir.", like: "Kolay ölmeyen, sağlam karakter isteyenler",
      names: { e: ["Borgan", "Dorrik", "Hargun", "Kazrun", "Brumdar", "Ulgar", "Gorim", "Stenrik", "Morgrun", "Varduk", "Rungar", "Okmar"], k: ["Helga", "Brunda", "Dagrun", "Torga", "Marnild", "Ulfina", "Kazra", "Hildrun", "Grenda", "Runa", "Sigra", "Bornil"], s: ["Demirsakal", "Taşyürek", "Körükçü", "Çekiçel", "Altındamar", "Kömürgöz", "Granitomuz", "Derinocak", "Bakırkalkan", "Sağlamkemer"] },
      h: [120, 150], fits: ["cleric", "fighter", "barbarian", "paladin"] },
    halfling: { who: "Sofrayı, dostluğu ve sakin köyleri seven küçük insanlar. Başları derde girince şaşırtıcı ölçüde cesur olurlar.",
      look: "Bir insanın yarısı boyunda, yuvarlak yüzlü, çevik. Rahat ve renkli giyinirler.", play: "Neşeli, şanslı ve cesur biri. Kötü zarların bile çoğu zaman düzelir.", like: "Şanslı, sevimli ve gizlenmeyi seven karakterler",
      names: { e: ["Tobi", "Nilo", "Fenno", "Bodi", "Lindo", "Pako", "Tamo", "Rufo", "Osbo", "Hanno", "Jori", "Kipo"], k: ["Lila", "Pera", "Mina", "Tansi", "Nelli", "Bibi", "Roza", "Fenya", "Dori", "Poli", "Suri", "Vila"], s: ["Tepecik", "Çaydanlık", "Hızlıayak", "Ballıçörek", "Yeşilkapı", "Neşeliocak", "Fındıkdalı", "Güleryüz", "Uzunyol", "Kilerci"] },
      h: [70, 95], fits: ["rogue", "bard", "ranger", "monk"] },
    gnome: { who: "Merakı boyundan büyük, buluşları kimi zaman patlayan zeki bir halk. Orman gnomları hayvanlarla, kaya gnomları çarklarla konuşur.",
      look: "Küçücük, parlak gözlü, saçı başı dağınık. Cepleri hep dolu ve tıkırtılıdır.", play: "Her şeye “bu nasıl çalışıyor?” diye soran biri. Zihnine büyü işlemek zordur.", like: "Zeki, meraklı ve biraz çatlak karakterler",
      names: { e: ["Tikko", "Bimlo", "Zanzo", "Nimbur", "Vigo", "Pindel", "Kimbo", "Razzim", "Dabbo", "Filkin", "Orlim", "Tumbo"], k: ["Zizi", "Tilli", "Bimpa", "Fenni", "Marli", "Kiki", "Pimra", "Oriza", "Vinka", "Zelmi", "Tinka", "Dabra"], s: ["Vidacı", "Çarkçevir", "Parılfener", "Mantarşapka", "Tıkırsaat", "Cıvatagöz", "Dumanlıdeney", "Yosuncep", "Işıkbüken", "Fıçıtamir"] },
      h: [90, 120], fits: ["wizard", "druid", "bard", "warlock"] },
    dragonborn: { who: "Damarlarında ejderha kanı taşıyan gururlu bir halk. Şeref ve soy onlar için çok önemlidir.",
      look: "Pullu, ejder başlı, uzun boylu. Pullarının rengi atasını gösterir: altın, kızıl, mavi…", play: "Onurlu, gösterişli ve sözünün eri biri. Ağzından ateş, buz ya da yıldırım püskürtür.", like: "Ejderha olmak isteyen herkes",
      names: { e: ["Zorath", "Kharun", "Vraxim", "Drazen", "Tormak", "Azrahn", "Ragosh", "Belkrim", "Ormuz", "Saurik", "Varkesh", "Ignar"], k: ["Zhara", "Kairith", "Vessra", "Azmira", "Drusha", "Orvanna", "Thezra", "Rhasha", "Mirkesh", "Solakra", "Ignara", "Veyra"], s: ["Közkanat", "Fırtınapulu", "Altınnefes", "Karaboynuz", "Kışçenesi", "Alevyemini", "Bakırpençe", "Külmiras", "Parlakpul", "Derinkükreme"] },
      h: [155, 210], fits: ["paladin", "sorcerer", "fighter", "barbarian"] },
    goliath: { who: "Devlerin soyundan gelen dağ insanları. Yüksek zirvelerde yaşar, her şeyi dostça bir yarışa çevirirler.",
      look: "İki metreyi aşan, taş rengi tenli, iri yapılı. Teninde doğuştan koyu desenler olur.", play: "Rekabeti seven, hile bilmeyen, güçlü biri. Atası olan devden bir güç taşır.", like: "Masanın en iri kişisi olmak isteyenler",
      names: { e: ["Torgan", "Kavrok", "Brannok", "Orhum", "Maruk", "Halgar", "Dromak", "Stavrun", "Ugran", "Vadrok", "Kelmok", "Rondar"], k: ["Tavra", "Orhil", "Maruna", "Kavrin", "Helgra", "Yıldra", "Brenna", "Stova", "Dromira", "Ulmara", "Rankha", "Sevrun"], s: ["Zirvegezen", "Taşkıran", "Bulutdelen", "Buzyürüyen", "Uzungölge", "Kayaomuz", "Çığdurduran", "Kartalgözü", "Sarpgeçit", "Gökdeğen"] },
      h: [210, 245], fits: ["barbarian", "fighter", "paladin", "monk"] },
    orc: { who: "Bozkırların yorulmaz göçebeleri. Ailelerine ve yol arkadaşlarına sonuna kadar bağlıdırlar.",
      look: "Uzun, kaslı, yeşil ya da gri tenli. Alt dişleri hafifçe dışarı çıkar.", play: "Tutkulu, dayanıklı, hedefine koşan biri. Düşeceği anda bir kez ayakta kalmayı başarır.", like: "Öne atılmayı ve pes etmemeyi sevenler",
      names: { e: ["Drogan", "Kargu", "Muzgar", "Torgul", "Urgesh", "Rokar", "Brakan", "Zugmar", "Hargash", "Morduk", "Ulrok", "Gharun"], k: ["Shagra", "Murva", "Orsha", "Kazga", "Uldra", "Grisha", "Rogna", "Zurha", "Magra", "Tarka", "Varga", "Yazga"], s: ["Kırıkdiş", "Kızılbalta", "Uzunkoşan", "Demirçene", "Gürleyen", "Bozkırateşi", "Karayel", "Taşyumruk", "Sessizadım", "Kurtpostu"] },
      h: [180, 215], fits: ["barbarian", "fighter", "monk", "cleric"] },
    tiefling: { who: "Atalarından birinin karanlık diyarlarla işi olmuş, izi onlarda kalmış. Soyları kaderlerini belirlemez, kendi yollarını seçerler.",
      look: "Boynuzlu, uzun kuyruklu, kimi zaman kızıl ya da mor tenli. Gözleri tek renk parlayabilir.", play: "Ön yargıya alışkın, esprili ve kendi ayakları üstünde duran biri. Doğuştan biraz büyü bilir.", like: "Gizemli, havalı ve asi karakterler",
      names: { e: ["Zerith", "Malek", "Kasvar", "Ashur", "Dravin", "Lazar", "Veziar", "Morthan", "Sarkan", "Ildrak", "Nevrin", "Azkar"], k: ["Lilis", "Nyra", "Zaria", "Mezra", "Kalisa", "Razel", "Ashira", "Velmira", "Sivra", "Damira", "Yezra", "Noktara"], s: ["Umut", "Külrengi", "Geceyarısı", "Kızılgölge", "Sessizlik", "Sonşans", "Dumaniz", "Yedinci", "Korateş", "Kuzguni"] },
      h: [140, 205], fits: ["warlock", "sorcerer", "rogue", "bard"] }
  };

  /* ---------- SINIFLAR ---------- ease: 1 kolay, 3 daha çok okuma ister */
  const cls = {
    barbarian: { fantasy: "Öfkesini güce çeviren, darbelerden korkmayan yabani savaşçı.", play: "Öne koşar, öfkelenir, en iri düşmana vurursun. Öfkeliyken kılıç, ok ve sopa sana yarım hasar verir.", turn: "Yaklaş, vur, düşmanların sana bakmasını sağla.",
      good: ["Çok can", "Yüksek yakın dövüş hasarı", "Oynaması çok kolay"], hard: ["Uzaktan etkisiz kalır", "Öfkeliyken büyü yapamaz"], first: "Bonus aksiyonla Öfke'ye gir, en yakın düşmana koş ve baltanla vur.", like: "“Ben önden giderim” demeyi sevenler", ease: 1 },
    bard: { fantasy: "Şarkısı büyü olan, her kapıyı sözüyle açan sahne insanı.", play: "Arkadaşlarına ilham verir, büyüyle karıştırır, konuşmalarda öne çıkarsın. Her işten biraz anlarsın.", turn: "Birine ilham ver, sonra düşmanı şaşırtan bir büyü yap.",
      good: ["Konuşma sahnelerinin yıldızı", "Herkese yardım eder", "Çok beceri bilir"], hard: ["Tek başına az hasar verir", "Seçeneği çoktur"], first: "Bonus aksiyonla en güçlü arkadaşına Ozan İlhamı ver, aksiyonunla Acımasız Alay yap.", like: "Konuşmayı, şakayı ve takım oyununu sevenler", ease: 2 },
    cleric: { fantasy: "Tanrısının gücünü taşıyan, hem kalkan hem şifa olan inançlı kişi.", play: "Zırhla ön saflara yakın durur, iyileştirir, kutsar ve kutsal ışıkla vurursun.", turn: "Düşen var mı bak; yoksa kutsal alevle vur ya da grubu güçlendir.",
      good: ["En iyi iyileştiricilerden", "Zırhı sağlam", "Büyülerini her gün değiştirebilir"], hard: ["Hangi büyüyü seçeceğini düşünmek gerekir", "Herkes senden şifa bekler"], first: "Kutsama ile üç arkadaşını güçlendir. Sonraki turlarda Kutsal Alev at.", like: "Grubu ayakta tutmaktan keyif alanlar", ease: 2 },
    druid: { fantasy: "Ormanın dilini bilen, doğayı yardıma çağıran bilge.", play: "Sarmaşıklarla düşmanı tutar, iyileştirir, ateşle vurursun. 2. seviyede hayvana dönüşürsün.", turn: "Alanı sen yönet: düşmanı yavaşlat, arkadaşına yol aç.",
      good: ["Savaş alanını değiştirir", "Hayvanlarla konuşabilir", "İyileştirebilir"], hard: ["Konsantrasyonu takip etmek gerekir", "Hayvan biçimleri okuma ister"], first: "Düşmanlar bir aradaysa Dolaşma yap, değillerse Alev Yarat ile uzaktan vur.", like: "Doğayı, hayvanları ve yaratıcı çözümleri sevenler", ease: 3 },
    fighter: { fantasy: "Her silahın ustası, savaş meydanının soğukkanlı profesyoneli.", play: "Güvenilir biçimde vurur, iyi dayanır, yaralanınca kendi soluğuyla toparlanırsın.", turn: "Doğru düşmanı seç, vur, silahının ustalığını kullan.",
      good: ["Öğrenmesi kolay", "Hem sağlam hem güçlü", "Kendini iyileştirir"], hard: ["Büyüsü yoktur", "Savaş dışında yaratıcı olmak sana kalır"], first: "En tehlikeli düşmana yaklaş ve saldır. Canın yarıya inince bonus aksiyonla İkinci Soluk kullan.", like: "Net, güçlü ve sade bir başlangıç isteyenler", ease: 1 },
    monk: { fantasy: "Bedenini silaha çevirmiş, rüzgâr gibi hızlı dövüş ustası.", play: "Bir silah darbesi, ardından yumruk. Zırh giymez, çevikliğinle korunursun.", turn: "Gir, iki kez vur, gerekirse yer değiştir.",
      good: ["Her tur iki vuruş", "Zırhsız iyi korunur", "Seviye aldıkça çok hızlanır"], hard: ["Canı orta hâllidir", "Uzun süre ortada kalmamalı"], first: "Arkadaki zayıf düşmana koş, mızrağınla vur, bonus aksiyonla yumruk at.", like: "Hızlı ve akrobatik dövüş sahneleri sevenler", ease: 2 },
    paladin: { fantasy: "Yeminiyle güçlenen, ışıkla vuran zırhlı koruyucu.", play: "Ön safta durur, arkadaşlarını elinle iyileştirir, önemli vuruşları kutsal güçle patlatırsın.", turn: "Düşmanla arkadaşların arasına gir ve vur.",
      good: ["Çok sağlam", "Şifa Eli var", "Tek vuruşta büyük hasar"], hard: ["Slotları azdır", "Uzaktan pek etkili değildir"], first: "En iri düşmanın önüne geç ve kılıcınla vur. Vurunca bonus aksiyonla Tanrısal Darbe ekle.", like: "Kahraman, koruyucu ve sözünün eri karakterler", ease: 2 },
    ranger: { fantasy: "İzsiz yolları bilen, avını işaretleyip kaçırmayan yaban avcısı.", play: "Uzaktan okla ya da yakından iki kılıçla vurursun. Keşifte ve iz sürmede grubun gözüsün.", turn: "Hedefini işaretle, ona odaklan, mesafeni koru.",
      good: ["Uzaktan sürekli hasar", "Keşifte çok iyi", "Hem ok hem kılıç"], hard: ["Konsantrasyonunu koruman gerekir", "Yakında sıkışınca zorlanır"], first: "Bonus aksiyonla Avcının İşareti'ni en güçlü düşmana koy, uzun yayınla vur.", like: "Okçular, izciler ve doğa gezginleri", ease: 2 },
    rogue: { fantasy: "Gölgede yürüyen, kilidi de lafı da ustaca açan düzenbaz.", play: "Doğru anı bekler, tek vuruşta çok hasar verirsin. Kapı, tuzak ve gizlilik senin işin.", turn: "Bir arkadaşının dibindeki düşmanı seç, Sinsi Saldırı yap.",
      good: ["Sinsi Saldırı çok vurur", "En çok beceri", "Gizlilikte rakipsiz"], hard: ["Darbe kaldıramaz", "Konumunu düşünmen gerekir"], first: "Arkadaşının yanındaki bir düşmana kısa yayla at: Sinsi Saldırı zarın da eklenir. Sonra siperin arkasına çekil.", like: "Plan kurmayı, gizlenmeyi ve kurnazlığı sevenler", ease: 2 },
    sorcerer: { fantasy: "Büyüyü öğrenmemiş, onunla doğmuş kişi.", play: "Az büyü bilir ama güçlü atarsın. Bonus aksiyonla içindeki gücü açıp bir dakika daha keskin olursun.", turn: "Geride dur, gücünü aç, patlat.",
      good: ["Güçlü saldırı büyüleri", "Çok cantrip", "Konuşmada da iyi"], hard: ["Canı çok az", "Bildiği büyü azdır, iyi seçmek gerekir"], first: "Bonus aksiyonla Doğuştan Büyü'yü aç, sonra en öndeki düşmana Ateş Oku at.", like: "Havalı ve patlamalı büyüler isteyenler", ease: 2 },
    warlock: { fantasy: "Gizemli bir varlıkla anlaşıp güç almış, bedelini merak eden kişi.", play: "Her tur Ruhani Patlama atarsın. Slotun azdır ama kısa dinlenmede geri gelir.", turn: "Patlama at, gerektiğinde tek güçlü büyünü yap.",
      good: ["Her tur sağlam uzak hasar", "Slotları kısa dinlenmede dolar", "Harika hikâye malzemesi"], hard: ["Savaşta bir iki slotu olur", "Çağrıları seçmek okuma ister"], first: "Uzak dur, en tehlikeli düşmana Ruhani Patlama at. Kalabalıksa sipere geç.", like: "Karanlık sırları ve basit savaş turlarını sevenler", ease: 2 },
    wizard: { fantasy: "Büyüyü kitaplardan söküp çıkarmış, her soruna bir formülü olan bilgin.", play: "En geniş büyü listesi sende. Doğru büyüyü doğru anda yaparsan savaşı tek başına çevirirsin.", turn: "En arkada dur, durumu oku, en uygun büyüyü seç.",
      good: ["En çok büyü çeşidi", "Bilgi sahnelerinin yıldızı", "Ritüelleri hazırlamadan yapar"], hard: ["Canı çok az", "En çok okuma isteyen sınıf"], first: "Düşmanlar bir aradaysa Uyku yap, değillerse Büyülü Ok at: ıskalamaz.", like: "Plan yapmayı, okumayı ve çözüm bulmayı sevenler", ease: 3 }
  };

  const bg = {
    acolyte: { story: "Bir tapınakta büyüdün. Şafak dualarını, kandil yağının kokusunu ve insanların dertlerini dinlemeyi bilirsin.",
      hooks: ["Tapınağın kutsal emaneti çalındı ve suç sana kaldı.", "Bir ayinde yalnızca senin duyduğun bir ses adını söyledi.", "Seni büyüten rahip bir mektup bırakıp ortadan kayboldu."] },
    criminal: { story: "Karnını doyurmak için kuralların dışında yaşadın. Arka kapıları, sahte gülüşleri ve ne zaman kaçılacağını iyi bilirsin.",
      hooks: ["Son işte ortağın seni sattı, şimdi aynı şehirde.", "Çaldığın kutunun içinde kimsenin aramadığı bir harita vardı.", "Eski çeten borcunu altınla değil, bir iyilikle istiyor."] },
    sage: { story: "Yıllarını kitapların, haritaların ve tozlu rafların arasında geçirdin. Bir sorunun cevabını bulmadan uyuyamazsın.",
      hooks: ["Okuduğun kitabın son sayfası koparılmış, kalanı bu bölgeyi anlatıyor.", "Hocan çılgınca bir teori ortaya attı ve haklı çıktı.", "Yanlış çevirdiğin bir cümle bir şeyi uyandırdı."] },
    soldier: { story: "Bir orduda ya da muhafız birliğinde görev yaptın. Nöbeti, yorgunluğu ve yanındakine güvenmeyi orada öğrendin.",
      hooks: ["Birliğinden sağ kalan tek kişisin ve sebebini bilmiyorsun.", "Bir emre uymadın. Doğru olanı yaptın, ama aranıyorsun.", "Eski komutanın şimdi karşı tarafta."] }
  };
  D.LORE = { species: species, cls: cls, bg: bg };

  /* ---------- HAZIR KAHRAMANLAR ---------- */
  D.HEROES = [
    { k: "torgan", n: "Torgan Taşkıran", cls: "barbarian", species: "goliath", lineage: "", giant: "stone", bg: "soldier", blurb: "Yumuşak kalpli bir dağ devi, öfkelenmediği sürece.",
      story: "Dağ geçidini tek başına üç gün tuttu, dördüncü gün kimsenin geçmeye niyeti olmadığını öğrendi. Şimdi gerçekten korunmaya değer bir şey arıyor. Küçük hayvanları cebinde taşır.", trait: "Her şeyi dostça bir yarışa çevirir.", avatar: { skin: 0, hair: 0, hairColor: 0, eyes: 1, mouth: 0, beard: 2, bg: 3, h: 232, body: 2 } },
    { k: "tansi", n: "Tansi Ballıçörek", cls: "bard", species: "halfling", lineage: "", bg: "acolyte", blurb: "Tapınak korosundan atılmış, hanların en sevilen şarkıcısı.",
      story: "İlahilere kendi sözlerini ekleyince başrahip kapıyı gösterdi. O günden beri han han geziyor ve gerçek bir destana tanık olmak istiyor. Destan çıkmazsa çıkarmaya hazır.", trait: "Gergin anlarda mırıldanmaya başlar.", avatar: { skin: 1, hair: 6, hairColor: 3, eyes: 2, mouth: 2, beard: 0, bg: 1, h: 88, body: 1 } },
    { k: "dagrun", n: "Dagrun Derinocak", cls: "cleric", species: "dwarf", lineage: "", bg: "acolyte", blurb: "Yaraları da kalpleri de saran, eli ağır bir şifacı.",
      story: "Maden çöktüğünde herkes kaçarken o içeri girdi ve on iki kişiyle çıktı. İçeride bir ışık ona yol göstermişti. O ışığın kimin olduğunu bulmak için yollara düştü.", trait: "Kimseyi aç yola çıkarmaz.", avatar: { skin: 2, hair: 5, hairColor: 6, eyes: 0, mouth: 0, beard: 0, bg: 2, h: 138, body: 2 } },
    { k: "nimbur", n: "Nimbur Mantarşapka", cls: "druid", species: "gnome", lineage: "forest", bg: "sage", blurb: "Ormanın bütün dedikodusunu sincaplardan alan bilgin.",
      story: "Otuz yıldır tek bir mantar türünü araştırıyordu, geçen bahar o mantar ortadan kayboldu. Sincaplar kuzeyden gelen bir çürümeden söz ediyor. Not defterini kapıp yola çıktı.", trait: "Bitkilerden izin istemeden yaprak koparmaz.", avatar: { skin: 3, hair: 6, hairColor: 5, eyes: 2, mouth: 0, beard: 3, bg: 0, h: 108, body: 1 } },
    { k: "rovan", n: "Rovan Demirkapı", cls: "fighter", species: "human", lineage: "", bg: "soldier", blurb: "Emekli olmaya çalışıp bir türlü başaramayan eski muhafız.",
      story: "Şehrin kapısında on yıl nöbet tuttu ve bir gece yanlış arabayı içeri aldı. O arabadan ne çıktığını hâlâ bilmiyor, ama ertesi gün üç kişi kayıptı. Bu kez kapının öbür tarafında.", trait: "Girdiği her odanın çıkışlarını sayar.", avatar: { skin: 2, hair: 1, hairColor: 1, eyes: 0, mouth: 1, beard: 1, bg: 5, h: 178, body: 1 } },
    { k: "yazga", n: "Yazga Sessizadım", cls: "monk", species: "orc", lineage: "", bg: "criminal", blurb: "Yumruğunu konuşturmadan önce üç kez nefes alan eski yankesici.",
      story: "Bir keşişin kesesini çalmaya kalktı, keşiş ona çay ısmarladı. Yedi yıl sonra manastırdan ayrılırken yanında yalnızca o boş kese vardı. Şimdi eski borçlarını birer birer ödüyor.", trait: "Sinirlenince sesini alçaltır.", avatar: { skin: 1, hair: 3, hairColor: 0, eyes: 1, mouth: 1, beard: 0, bg: 4, h: 192, body: 1 } },
    { k: "azmira", n: "Azmira Altınnefes", cls: "paladin", species: "dragonborn", lineage: "", ancestry: "gold", bg: "soldier", blurb: "Verdiği sözü tutmak için dağ aşan altın pullu şövalye.",
      story: "Ölmek üzere olan bir yabancıya kızını bulacağına söz verdi, adını bile soramadan. Elinde yalnızca yarım bir madalyon var. Söz sözdür.", trait: "Yalan söylemeyi beceremez, denerse pulları parlar.", avatar: { skin: 2, hair: 0, hairColor: 4, eyes: 0, mouth: 0, beard: 0, bg: 1, h: 198, body: 2 } },
    { k: "thalen", n: "Thalen Akmeşe", cls: "ranger", species: "elf", lineage: "wood", bg: "soldier", blurb: "Az konuşan, okuyla cümlesini tamamlayan sınır gözcüsü.",
      story: "Seksen yıl boyunca aynı ormanın sınırını bekledi. Bir sabah ağaçların hepsi aynı yöne eğilmişti. O yöne yürüyor.", trait: "Cevap vermeden önce uzun uzun ufka bakar.", avatar: { skin: 3, hair: 2, hairColor: 2, eyes: 1, mouth: 1, beard: 0, bg: 0, h: 176, body: 0 } },
    { k: "nyra", n: "Nyra Kuzguni", cls: "rogue", species: "tiefling", lineage: "infernal", bg: "criminal", blurb: "Yalnızca hak edenden çalan, en azından öyle söyleyen hırsız.",
      story: "Zengin bir tüccarın kasasını açtığında içinden kendi çocukluk resmi çıktı. O günden beri altından çok cevap arıyor. Bulduğu altını da geri çevirmiyor.", trait: "Kilitli kapı görünce parmakları kaşınır.", avatar: { skin: 2, hair: 2, hairColor: 0, eyes: 1, mouth: 2, beard: 0, bg: 5, h: 170, body: 0 } },
    { k: "marel", n: "Marel Kıvılcım", cls: "sorcerer", species: "human", lineage: "", bg: "acolyte", blurb: "Hapşırınca perdeleri tutuşturan tapınak çırağı.",
      story: "Tapınakta mumları yakmakla görevliydi ve bir gün kibriti unuttuğunu fark etti. Mumlar yine de yanmıştı. Başrahip mucize dedi, Marel ise ne olduğunu gerçekten öğrenmek istiyor.", trait: "Heyecanlanınca saçından kıvılcım çıkar.", avatar: { skin: 0, hair: 6, hairColor: 6, eyes: 2, mouth: 0, beard: 0, bg: 1, h: 166, body: 0 } },
    { k: "serel", n: "Serel Geceçiçeği", cls: "warlock", species: "elf", lineage: "drow", bg: "acolyte", blurb: "Yıldızsız bir geceyle anlaşma yapmış kibar bir yabancı.",
      story: "Unutulmuş bir sunakta dua ederken ilk kez biri cevap verdi. Karşılığında tek bir şey istedi, ne zaman isteyeceğini söylemedi. Serel o günden önce iyi biri olmaya çalışıyor.", trait: "Boş bir köşeye arada bir başını sallar.", avatar: { skin: 5, hair: 2, hairColor: 5, eyes: 1, mouth: 1, beard: 0, bg: 4, h: 168, body: 0 } },
    { k: "orielle", n: "Orielle Uzunşarkı", cls: "wizard", species: "elf", lineage: "high", bg: "sage", blurb: "Kütüphaneden izin almadan ödünç aldığı kitabı geri götürmeye çalışan bilgin.",
      story: "Kitabı yalnızca bir geceliğine almıştı. Sabah olduğunda kütüphane yerinde yoktu, binasıyla birlikte. Şimdi hem kütüphaneyi hem gecikme cezasını dert ediyor.", trait: "Her tehlikeyi dipnot düşerek anlatır.", avatar: { skin: 1, hair: 3, hairColor: 4, eyes: 0, mouth: 0, beard: 0, bg: 2, h: 172, body: 0 } }
  ];

  D.IDEAS = {
    trait: ["Herkese lakap takar.", "Söz verdi mi mutlaka tutar.", "Sessizlikten rahatsız olur, hemen doldurur.", "En kötü durumda bile şaka yapar.", "Yabancılara kolay güvenir.", "Her kararı üç kez düşünür.", "Haksızlığa dayanamaz, hemen araya girer.", "Övgü duyunca ne yapacağını şaşırır.", "Yemeğini hep paylaşır.", "Kaybetmekten nefret eder.", "Dinlemeyi konuşmaktan çok sever.", "Kuralları ezbere bilir ve hatırlatır.", "Merakı aklından önce yürür.", "Özür dilemekte çok zorlanır.", "Çocuklara ve hayvanlara hep zaman ayırır.", "Her şeyin fiyatını bilir.", "Planı vardır, planın da planı.", "Duygusunu saklayamaz, yüzünden okunur.", "Kavga başlamadan önce mutlaka uyarır.", "Teşekkür etmeyi asla unutmaz."],
    goal: ["Kayıp kardeşini bulmak.", "Köyünü borçtan kurtarmak.", "Adını bir şarkıda duymak.", "Ailesinin çalınan kılıcını geri almak.", "Kendi hanını açmak.", "Bir ejderhayla konuşmak.", "Yapmadığı bir suçtan aklanmak.", "Hocasının yarım kalan haritasını tamamlamak.", "Eski dostundan özür dilemek.", "Denizin öbür yakasını görmek.", "Bir laneti bozmak.", "Gerçek anne babasını öğrenmek.", "Dünyanın en iyi çorbasının tarifini bulmak.", "Kimsenin açamadığı kapıyı açmak.", "Bir çocuğa verdiği sözü tutmak.", "Efsanedeki şehrin gerçek olduğunu kanıtlamak.", "Ustasını bir kez yenmek.", "Köyüne büyük bir kütüphane kurmak.", "Rüyasında gördüğü kuleyi bulmak.", "Artık kaçmadan yaşayabileceği bir yer bulmak."],
    fear: ["Karanlık ve dar yerler.", "Unutulmak.", "Derin su.", "Arkadaşlarını yarı yolda bırakmak.", "Örümcekler, özellikle küçük olanlar.", "Kendi gücünü kontrol edememek.", "Yükseklik.", "Eski patronuyla karşılaşmak.", "Yalnız kalmak.", "Aynadaki yansımasının geç hareket etmesi.", "Ateş.", "Kalabalık önünde konuşmak.", "Babasına benzemek.", "Verdiği sözü tutamamak."],
    quirk: ["Her handa çorbaya puan verir.", "Kılıcına bir ad takmıştır, onunla konuşur.", "Düğme biriktirir.", "Uyurken şarkı söyler.", "Haritayı hep ters tutar.", "Yeni bir yere girince kapıya üç kez vurur.", "Sayıları yüksek sesle sayar.", "Herkesin adını ilk seferde yanlış söyler.", "Çizmesinin içinde yedek bir kaşık taşır.", "Büyük lafları yanlış yerde kullanır.", "Kedilerle resmî bir dille konuşur.", "Cebinden hep bir elma çıkar.", "Yağmuru bir saat önceden bilir.", "Yalan söylerken kulağını kaşır.", "Her zaferden sonra küçük bir taş saklar.", "Asla sol tarafta oturmaz.", "Tanıştığı herkesin resmini çizer.", "Aynı hikâyeyi hep farklı bitirir.", "Eldivenlerini hiç çıkarmaz, sebebini de söylemez.", "Her tehlikeli işten önce saçını tarar."]
  };

  D.TIPS = [
    "Kural bilmen gerekmez. Ne yapmak istediğini söyle, zarı GM bulur.",
    "Sıran gelmeden ne yapacağını düşün, oyun iki kat hızlanır.",
    "1 canla da tam güç savaşırsın. Asıl önemli olan 0'a inmemek.",
    "İyileşme iksiri bonus aksiyondur: hem içip hem vurabilirsin.",
    "Düşmanın yanından çekiliyorsan önce Uzaklaş, yoksa sana bir kez vurabilir.",
    "Hareketini bölebilirsin: çık, vur, sipere dön.",
    "Avantaj istiyorsan yaratıcı ol: avizeyi düşür, masayı devir.",
    "Cantrip'ler bedavadır, istediğin kadar kullan.",
    "Aynı anda yalnızca bir konsantrasyon büyüsü sürdürebilirsin.",
    "Her kavga kazanılmak zorunda değil. Konuşmak ve kaçmak da çözümdür.",
    "Kahramanlık İlhamı'nı saklama, kötü bir zarı hemen yeniden at.",
    "Arkadaşın düştüyse 1 can bile onu ayağa kaldırır.",
    "Az konuşan arkadaşına sor: “Sen ne yapıyorsun?”",
    "Bir şey seni rahatsız ederse “dur” de. Kimse sebebini sormaz."
  ];

  D.TOUR = {
    player: [
      { t: "Harita hep önünde", d: "Parmağınla kaydır, iki parmakla yakınlaştır. Kendi taşını sürükleyerek yürü." },
      { t: "Sağdaki simgeler", d: "Zar, Saldır, Büyü, Beceri, Çanta ve Can buradan açılır. Dokun, seç, harita yerinde kalsın." },
      { t: "Alttaki kart sensin", d: "Canını ve sıranın gelip gelmediğini burada görürsün. Sıra sana geçince kart haber verir." },
      { t: "Takılırsan büyüteç", d: "Üstteki büyütece dokun, aklına gelen kelimeyi yaz: siper, iksir, ateş topu. Karakter kağıdın ve çıkış Menü'de." }
    ],
    gm: [
      { t: "Oyun", d: "Grubun canı, savaş sırası ve oyunculardan zar isteme burada. Harita hep solda; oyuncular aynısını telefonunda görür." },
      { t: "Sahne", d: "Hazır haritalardan birini seç, oyunculara anında yansır. Müzik ve ses efektleri de burada, senin cihazından çalar." },
      { t: "Canavar", d: "Düşmanı ara, sayısını seç, haritaya koy. Canı ve saldırıları hazır gelir." },
      { t: "Rehber ve Ara", d: "Rehber'de GM yazıları, hazır maceralar, üreteçler ve notların var. Üstteki Ara düğmesi hepsini tek kutudan bulur." },
      { t: "Ayarlar", d: "Masanın bağlantısını buradan paylaş, oyuncuların neleri görebileceğini buradan seç." }
    ]
  };
})();
