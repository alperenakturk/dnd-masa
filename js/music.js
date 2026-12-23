/* Müzik ve ses (yalnızca GM). Bütün sesler sitenin kendi audio/ klasöründen gelir, dışarıya bağlanmaz.
   Hiçbir şey ağa (MQTT) gitmez, oyuncular siteden ses duymaz: sesi GM kendi hoparlöründen verir.
   Üç katman: tek müzik (geçişte yumuşar), en çok üç ortam sesi (boşluksuz döner), üst üste binebilen efektler.
   GM'in kendi ses dosyaları yalnızca bu tarayıcıda, ayrı bir veritabanında durur.
   Seslerin yapanı, lisansı ve kaynağı aşağıdaki listede ve audio/KAYNAKLAR.md içinde. */
(function () {
  const App = window.App;
  const { $, $$, esc } = App;
  const Music = App.Music = {};

  // ---------- Liste ----------
  Music.CATS = [['taverna', 'Taverna'], ['sehir', 'Şehir ve pazar'], ['yolculuk', 'Yolculuk'], ['orman', 'Orman'], ['kamp', 'Kamp ateşi'], ['zindan', 'Zindan'], ['magara', 'Mağara'], ['savas', 'Savaş'], ['boss', 'Büyük düşman'], ['gizem', 'Gizem'], ['korku', 'Korku'], ['huzun', 'Hüzün'], ['zafer', 'Zafer'], ['deniz', 'Deniz ve gemi'], ['kale', 'Kale ve saray'], ['tapinak', 'Tapınak'], ['kis', 'Kış ve kar'], ['col', 'Çöl']];
  const LIC = { '0': ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'], '3': ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'], '4': ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'], 'o': ['OGA-BY 3.0', 'https://static.opengameart.org/OGA-BY-3.0.txt'] };
  // [id, bölüm, Türkçe ad, özgün ad, yapan, lisans, sayfa, saniye, arama sözcükleri, varsa karışımdaki öbür kaynaklar]. Dosya: audio/<tür>/<id>.mp3
  const DATA = {
    music: [
      ['eski-kule-hani', 'taverna', 'Eski Kule Hanı', 'Medieval: The Old Tower Inn', 'RandomMind', '0', 'oga:medieval-the-old-tower-inn', 98, 'han bira ozan neşeli'],
      ['ozanin-hikayesi', 'taverna', 'Ozanın Hikâyesi', 'Medieval: The Bard\'s Tale', 'RandomMind', '0', 'oga:medieval-the-bards-tale', 140, 'han ozan lavta neşeli'],
      ['ziyafet-ustasi', 'taverna', 'Ziyafet Ustası', 'Master of the Feast', 'Kevin MacLeod', '4', 'km:USUAN1400019', 140, 'eğlence ziyafet içki dans'],
      ['eski-zaman-hani', 'taverna', 'Eski Zaman Hanı', 'The Britons', 'Kevin MacLeod', '4', 'km:USUAN2600004', 140, 'flüt davul han bira'],
      ['pazar-gunu', 'sehir', 'Pazar Günü', 'Medieval: Market Day', 'RandomMind', '0', 'oga:medieval-market-day', 135, 'çarşı alışveriş kalabalık kasaba'],
      ['koy-meydani', 'sehir', 'Köy Meydanı', 'Village Consort', 'Kevin MacLeod', '4', 'km:USUAN1700007', 140, 'köy kasaba neşeli'],
      ['hasat-zamani', 'sehir', 'Hasat Zamanı', 'Medieval: Harvest Season', 'RandomMind', '0', 'oga:medieval-harvest-season', 140, 'köy tarla şenlik'],
      ['sakin-kasaba', 'sehir', 'Sakin Kasaba', 'Town Theme RPG', 'cynicmusic (pixelsphere.org)', '0', 'oga:town-theme-rpg', 97, 'köy kasaba huzurlu dükkân'],
      ['yeni-topraklar', 'yolculuk', 'Yeni Topraklar', 'Medieval: Exploration', 'RandomMind', '0', 'oga:medieval-exploration', 140, 'keşif macera yol harita'],
      ['yesil-kiyilar', 'yolculuk', 'Yeşil Kıyılar', 'Ireland\'s Coast (Game Edition)', 'Matthew Pablo (matthewpablo.com)', '3', 'oga:irelands-coast-game-edition', 140, 'macera kır yol at'],
      ['huzurlu-yol', 'yolculuk', 'Huzurlu Yol', 'Peaceful Place', 'Alexandr Zhelanov', '3', 'oga:peaceful-place', 95, 'sakin kır yol köy'],
      ['eski-yol', 'yolculuk', 'Eski Yol', 'Lord of the Land', 'Kevin MacLeod', '4', 'km:USUAN1400022', 140, 'lavta davul yürüyüş yol'],
      ['orman-masali', 'orman', 'Orman Masalı', 'Woodland Fantasy', 'Matthew Pablo (matthewpablo.com)', '3', 'oga:woodland-fantasy', 140, 'huzurlu keman ağaç'],
      ['gizemli-orman', 'orman', 'Gizemli Orman', 'Mystery Forest', 'Alexandr Zhelanov', '3', 'oga:mystery-forest', 140, 'elf büyülü ağaç'],
      ['buyulu-orman', 'orman', 'Büyülü Orman', 'Magical Forest', 'marcelofg55', '3', 'oga:magical-forest', 140, 'peri elf büyü ağaç'],
      ['karanlik-orman', 'orman', 'Karanlık Orman', 'Dark Forest Theme', 'cynicmusic (pixelsphere.org)', '0', 'oga:dark-forest-theme', 93, 'ürkütücü gece ağaç gitar'],
      ['ates-basi-masali', 'kamp', 'Ateş Başında Masal', 'Midnight Tale', 'Kevin MacLeod', '4', 'km:USUAN1900004', 140, 'gece dinlenme mola gitar lavta'],
      ['eski-hikayeler', 'kamp', 'Eski Hikâyeler', 'Teller of the Tales', 'Kevin MacLeod', '4', 'km:USUAN1400020', 140, 'gece dinlenme mola lavta sakin'],
      ['yildizlar-altinda', 'kamp', 'Yıldızların Altında', 'Meadow Thoughts', 'Écrivain', '0', 'oga:meadow-thoughts', 140, 'gece dinlenme mola arp sakin'],
      ['zindan-derinlikleri', 'zindan', 'Zindanın Derinlikleri', 'Dungeon Ambience', 'yd', '0', 'oga:dungeon-ambience', 140, 'karanlık keşif koridor'],
      ['karanlik-oda', 'zindan', 'Karanlık Oda', 'Dark chamber', 'marcelofg55', '3', 'oga:dark-chamber', 140, 'karanlık tuzak koridor'],
      ['kemik-mahzeni', 'zindan', 'Kemik Mahzeni', 'Ossuary 6 - Air', 'Kevin MacLeod', '4', 'km:USUAN1500048', 140, 'mezar iskelet karanlık mahzen'],
      ['unutulmus-magara', 'magara', 'Unutulmuş Mağara', 'Cave Theme', 'Brandon75689', '0', 'oga:cave-theme', 140, 'yer altı karanlık keşif'],
      ['yer-alti-yolu', 'magara', 'Yer Altı Yolu', 'RPG - The Cave (Ambient)', 'Hitctrl', '3', 'oga:rpg-the-cave-ambient', 140, 'yer altı kayıp dünya keşif'],
      ['kristal-magara', 'magara', 'Kristal Mağara', 'Crystal Cave (song18)', 'cynicmusic (pixelsphere.org)', '0', 'oga:crystal-cave-song18', 50, 'yer altı kristal bulmaca'],
      ['savas-basliyor', 'savas', 'Savaş Başlıyor', 'Battle Theme A', 'cynicmusic (pixelsphere.org)', '0', 'oga:battle-theme-a', 95, 'dövüş çatışma kılıç'],
      ['savas-borulari', 'savas', 'Savaş Boruları', 'Clash Defiant', 'Kevin MacLeod', '4', 'km:USUAN1600003', 140, 'dövüş ordu çatışma davul'],
      ['ucurumdan-gecis', 'savas', 'Uçurumdan Geçiş', 'Crossing the Chasm', 'Kevin MacLeod', '4', 'km:USUAN1700026', 140, 'kovalamaca aksiyon dövüş'],
      ['amansiz-takip', 'savas', 'Amansız Takip', 'Determined Pursuit (epic orchestra loop)', 'Emma_MA', '0', 'oga:determined-pursuit-epic-orchestra-loop', 110, 'kovalamaca kaçış dövüş'],
      ['dev-dusman', 'boss', 'Dev Düşman', 'Colossal Boss Battle Theme', 'Matthew Pablo (matthewpablo.com)', '3', 'oga:colossal-boss-battle-theme', 123, 'ejderha son savaş koro boss'],
      ['kara-buyuculer', 'boss', 'Kara Büyücülerle Son Savaş', 'Final Battle of the Dark Wizards', 'Kevin MacLeod', '4', 'km:USUAN1500085', 140, 'büyücü lich son savaş boss'],
      ['bes-ordu', 'boss', 'Beş Ordu', 'Five Armies', 'Kevin MacLeod', '4', 'km:USUAN1100875', 140, 'ordu son savaş kuşatma boss'],
      ['sirrini-biliyorum', 'gizem', 'Sırrını Biliyorum', 'I know your secret', 'Alexandr Zhelanov', '3', 'oga:i-know-your-secret', 56, 'araştırma ipucu gerilim'],
      ['cozulmemis-olay', 'gizem', 'Çözülmemiş Olay', 'Unsolved Investigation', 'isaiah658', '0', 'oga:unsolved-investigation', 48, 'araştırma ipucu dedektif'],
      ['sisli-bozkir', 'gizem', 'Sisli Bozkır', 'Myst on the Moor', 'Kevin MacLeod', '4', 'km:USUAN1600007', 140, 'sis hayalet ipucu'],
      ['lanetli-ev', 'korku', 'Lanetli Ev', 'This House', 'Kevin MacLeod', '4', 'km:USUAN1500055', 140, 'perili konak ürkütücü hayalet'],
      ['mezarlik', 'korku', 'Mezarlık', 'RPG - The Graveyard', 'Hitctrl', '3', 'oga:rpg-the-graveyard', 140, 'mezar zombi hortlak ürkütücü'],
      ['gizemli-konak', 'korku', 'Karanlık Konak', 'Mystery Manor', 'Alexandr Zhelanov', '3', 'oga:mystery-manor', 64, 'perili konak vampir ürkütücü'],
      ['savascinin-agidi', 'huzun', 'Savaşçının Ağıdı', 'Fantasy: Lament for a Warrior\'s Soul', 'RandomMind', '0', 'oga:fantasy-lament-for-a-warriors-soul', 140, 'ölüm veda cenaze üzgün'],
      ['agir-yurek', 'huzun', 'Ağır Yürek', 'Heavy Heart', 'Kevin MacLeod', '4', 'km:USUAN1600002', 140, 'üzgün veda kayıp lavta'],
      ['sonsuzluga', 'huzun', 'Sonsuzluğa Veda', 'Leap Into Eternity (Live Orchestra)', 'Matthew Pablo (matthewpablo.com)', '3', 'oga:leap-into-eternity-live-orchestra', 106, 'ölüm veda cenaze üzgün'],
      ['kutlama', 'zafer', 'Büyük Kutlama', 'Medieval: Rejoicing', 'RandomMind', '0', 'oga:medieval-rejoicing', 100, 'kazandık şenlik neşe'],
      ['zafer-ezgisi', 'zafer', 'Zafer Ezgisi', 'Victory Theme for RPG', 'cynicmusic (pixelsphere.org)', '0', 'oga:victory-theme-for-rpg', 57, 'kazandık ödül seviye'],
      ['kahramanlar-cagi', 'zafer', 'Kahramanlar Çağı', 'Heroic Age', 'Kevin MacLeod', '4', 'km:USUAN1100848', 90, 'kazandık kahraman görkemli'],
      ['korsan-orkestrasi', 'deniz', 'Korsan Orkestrası', 'Pirate\'s Orchestra [2:08]', 'Dizzy Crow', '0', 'oga:pirates-orchestra-208', 128, 'korsan gemi yelken neşeli'],
      ['denizci-sarkisi', 'deniz', 'Denizci Şarkısı', 'A sailor\'s chant', 'Thimras', '0', 'oga:a-sailors-chant', 68, 'korsan gemi yelken liman'],
      ['korsan-savasi', 'deniz', 'Korsan Savaşı', 'Blackmoor Tides (Epic Pirate Battle Theme)', 'Matthew Pablo (matthewpablo.com)', '3', 'oga:blackmoor-tides-epic-pirate-battle-theme', 138, 'korsan gemi top dövüş'],
      ['kralin-ziyafeti', 'kale', 'Kralın Ziyafeti', 'Medieval: King\'s Feast', 'RandomMind', '0', 'oga:medieval-kings-feast', 129, 'saray soylu kral ziyafet'],
      ['kral-icin', 'kale', 'Kral İçin', 'For the king', 'Alexandr Zhelanov', '4', 'oga:for-the-king', 140, 'saray kral görkemli şövalye'],
      ['saray-dansi', 'kale', 'Saray Dansı', 'Angevin B', 'Kevin MacLeod', '4', 'km:USUAN1200111', 128, 'saray soylu balo rönesans'],
      ['kadim-ayin', 'tapinak', 'Kadim Ayin', 'Ancient Rite', 'Kevin MacLeod', '4', 'km:USUAN1900048', 112, 'dua rahip koro kutsal'],
      ['gece-nobeti', 'tapinak', 'Gece Nöbeti', 'Night Vigil', 'Kevin MacLeod', '4', 'km:USUAN1900047', 140, 'dua koro kutsal cenaze'],
      ['antik-tapinak', 'tapinak', 'Antik Tapınak', 'Ancient Temple', 'Alexandr Zhelanov', '4', 'oga:ancient-temple', 96, 'harabe kutsal tanrı keşif'],
      ['karli-kasaba', 'kis', 'Karlı Kasaba', 'Snowland Town', 'Matthew Pablo (matthewpablo.com)', '3', 'oga:snowland-town', 125, 'kar kış soğuk köy'],
      ['kar-yagisi', 'kis', 'Kar Yağışı', 'Snowfall', 'Kistol', '0', 'oga:snowfall', 60, 'kar kış soğuk sakin'],
      ['buz-magarasi', 'kis', 'Buz Mağarası', 'Ice Cave', 'TAD', '4', 'oga:ice-cave', 64, 'kar buz soğuk kış'],
      ['buz-valsi', 'kis', 'Ayaz Valsi', 'Frost Waltz', 'Kevin MacLeod', '4', 'km:USUAN1100516', 131, 'kar buz peri kış'],
      ['col-sehri', 'col', 'Çöl Şehri', 'Desert City', 'Kevin MacLeod', '4', 'km:USUAN1100564', 89, 'kum çarşı kervan sıcak'],
      ['deve-kervani', 'col', 'Deve Kervanı', 'Tabuk', 'Kevin MacLeod', '4', 'km:USUAN1100818', 140, 'kum kervan yolculuk sıcak'],
      ['mumyanin-donusu', 'col', 'Mumyanın Dönüşü', 'Return of the Mummy', 'Kevin MacLeod', '4', 'km:USUAN1700046', 140, 'piramit mumya kum lanet']
    ],
    amb: [
      ['yagmur', 'ortam', 'Yağmur', 'Rain (loopable)', 'Ylmir', '0', 'oga:rain-loopable', 40, 'yağmur sağanak hava'],
      ['firtina', 'ortam', 'Fırtına ve gök gürültüsü', 'Rain + Long Thunder', 'WuxiaScrub', '0', 'oga:rain-long-thunder', 40, 'yağmur şimşek gök gürültüsü hava'],
      ['ruzgar', 'ortam', 'Rüzgâr', 'Wind Loop', 'AntumDeluge (InspectorJ kaydından)', '3', 'oga:wind-loop', 44, 'esinti dağ tepe hava'],
      ['tipi', 'ortam', 'Tipi ve sert rüzgâr', 'Strong Wind Blowing', 'Flixberry Entertainment', '4', 'oga:strong-wind-blowing', 60, 'kar kış dağ fırtına hava'],
      ['orman-kuslari', 'ortam', 'Sabah ormanı', 'AMB Morning Sounds', 'Kresiek The Furry', '0', 'oga:amb-morning-sounds-perfect-loop', 56, 'kuş ağaç doğa gündüz'],
      ['gece-bocekleri', 'ortam', 'Gece böcekleri', 'Crickets Ambient Noise', 'Wolfgang_', '0', 'oga:crickets-ambient-noise-loopable', 34.3562, 'cırcır gece kamp doğa'],
      ['kamp-atesi', 'ortam', 'Kamp ateşi ve şömine', 'Fireplace Sound loop', 'PagDev', '0', 'oga:fireplace-sound-loop', 26, 'ateş odun çıtırtı şömine han'],
      ['taverna-kalabaligi', 'ortam', 'Taverna kalabalığı', 'People Talking Sound Effect', 'Free Sounds Library', '4', 'https://www.freesoundslibrary.com/people-talking-sound-effect/', 33, 'han insanlar konuşma kalabalık bardak', [['Group giggling', 'Nocturnal_Vanguard', '0', 'oga:group-giggling'], ['100 CC0 SFX', 'rubberduck', '0', 'oga:100-cc0-sfx']]],
      ['pazar-yeri', 'ortam', 'Pazar yeri', 'People Talking Sound Effect', 'Free Sounds Library', '4', 'https://www.freesoundslibrary.com/people-talking-sound-effect/', 33, 'şehir çarşı insanlar kalabalık satıcı demirci', [['Crowd Shouting/Speaking Ambience', 'StarNinjas', '0', 'oga:crowd-shoutingspeaking-ambience'], ['Blacksmith\'s Hammer', 'VishwaJai', '0', 'oga:blacksmiths-hammer'], ['80 CC0 RPG SFX', 'rubberduck', '0', 'oga:80-cc0-rpg-sfx']]],
      ['dalgalar', 'ortam', 'Kıyı dalgaları', 'Sea and river wave sounds', 'RandomMind', '0', 'oga:sea-and-river-wave-sounds', 60, 'deniz sahil göl su'],
      ['liman', 'ortam', 'Liman ve martılar', 'Sea and river wave sounds', 'RandomMind', '0', 'oga:sea-and-river-wave-sounds', 50, 'deniz sahil martı gemi iskele', [['Solo Seagull Sound Effects', 'Rango Mango', '0', 'oga:solo-seagull-sound-effects']]],
      ['gemi-gicirtisi', 'ortam', 'Gıcırdayan gemi', 'Sea and river wave sounds', 'RandomMind', '0', 'oga:sea-and-river-wave-sounds', 50, 'deniz ahşap güverte tekne', [['Tree Creaking', 'AntumDeluge', '0', 'oga:tree-creaking'], ['100 CC0 metal and wood SFX', 'rubberduck', '0', 'oga:100-cc0-metal-and-wood-sfx']]],
      ['dere', 'ortam', 'Dere', 'Stream Sounds', 'kurt', '3', 'oga:stream-sounds', 28, 'su nehir ırmak orman'],
      ['selale', 'ortam', 'Şelale', 'Stream Sounds', 'kurt', '3', 'oga:stream-sounds', 36, 'su nehir çağlayan'],
      ['magara-damlasi', 'ortam', 'Mağara damlaları', 'Loopable Dungeon Ambience', 'JaggedStone', '0', 'oga:loopable-dungeon-ambience', 60, 'su yer altı yankı zindan'],
      ['zindan-ugultusu', 'ortam', 'Zindan uğultusu', 'Dark Cavern Ambient', 'Paul Wortmann', '0', 'oga:dark-cavern-ambient', 60, 'yer altı karanlık mağara koridor'],
      ['bataklik', 'ortam', 'Bataklık', 'Swamp Environment Audio', 'LokiF', '0', 'oga:swamp-environment-audio', 60, 'kurbağa böcek gece doğa'],
      ['cehennem', 'ortam', 'Lanetli yer', 'Horror Sound Effects Library', 'Little Robot Sound Factory', '3', 'oga:horror-sound-effects-library', 31, 'cehennem ürkütücü korku hayalet iblis'],
      ['savas-davullari', 'ortam', 'Savaş davulları', 'Horde War Drums loop', 'William Hector', '0', 'oga:horde-war-drums-loop', 29.5385, 'ordu ork dövüş davul'],
      ['dortnala-at', 'ortam', 'Dörtnala at', 'Horse Gallop Loop', 'AntumDeluge', '3', 'oga:horse-gallop-loop', 18.1001, 'at nal kovalamaca yol binek']
    ],
    sfx: [
      ['kapi-acilma', 'efekt', 'Kapı açılıyor', 'Door Open, Door Close Set', 'qubodup', '0', 'oga:door-open-door-close-set', 0.7, 'kapı giriş oda'],
      ['kapi-gicirtisi', 'efekt', 'Gıcırdayan kapı', 'Creaky light wooden door', 'fractilegames', '3', 'oga:creaky-light-wooden-door', 6.0, 'kapı ürkütücü eski ev'],
      ['kapi-kapanma', 'efekt', 'Kapı çarpıyor', 'Door Open, Door Close Set', 'qubodup', '0', 'oga:door-open-door-close-set', 0.8, 'kapı kapanma çarpma'],
      ['tas-kapi', 'efekt', 'Taş kapı', 'Stone Door', 'bonebrah', '0', 'oga:stone-door', 1.4, 'gizli geçit mezar zindan kapı'],
      ['kilit', 'efekt', 'Kilit açılıyor', '100 CC0 SFX', 'rubberduck', '0', 'oga:100-cc0-sfx', 0.4, 'anahtar hırsız kapı'],
      ['sandik', 'efekt', 'Sandık açılıyor', 'Open Chest', 'spookymodem', '3', 'oga:open-chest', 4.4, 'hazine ganimet kutu'],
      ['zincir', 'efekt', 'Zincir', '80 CC0 RPG SFX', 'rubberduck', '0', 'oga:80-cc0-rpg-sfx', 1.7, 'hapis zindan köprü'],
      ['kilic', 'efekt', 'Kılıç çarpışması', '20 Sword Sound Effects', 'StarNinjas', '0', 'oga:20-sword-sound-effects-attacks-and-clashes', 1.4, 'dövüş savaş saldırı'],
      ['ok', 'efekt', 'Ok atışı', 'JC Sounds - Fantasy SFX Pack Vol 1', 'JC Sounds', '4', 'oga:jc-sounds-fantasy-sfx-pack-vol-1', 0.5, 'yay okçu saldırı'],
      ['darbe', 'efekt', 'Sert darbe', '75 CC0 breaking / falling / hit sfx', 'rubberduck', '0', 'oga:75-cc0-breaking-falling-hit-sfx', 0.4, 'yumruk vuruş hasar'],
      ['buyu', 'efekt', 'Büyü', 'Fantasy Sound Effects Library', 'Little Robot Sound Factory', '3', 'oga:fantasy-sound-effects-library', 1.7, 'sihir büyücü'],
      ['sifa', 'efekt', 'Şifa büyüsü', 'JC Sounds - Fantasy SFX Pack Vol 1', 'JC Sounds', '4', 'oga:jc-sounds-fantasy-sfx-pack-vol-1', 2.7, 'iyileştirme can rahip sihir'],
      ['buz-buyusu', 'efekt', 'Buz büyüsü', 'Freeze Spell', 'artisticdude', '0', 'oga:freeze-spell-0', 1.9, 'soğuk don sihir'],
      ['isinlanma', 'efekt', 'Işınlanma', 'Teleport Spell', 'Ogrebane', '0', 'oga:teleport-spell', 1.5, 'kapı geçit sihir büyü'],
      ['ates-topu', 'efekt', 'Ateş topu', 'JC Sounds - Fantasy SFX Pack Vol 1', 'JC Sounds', '4', 'oga:jc-sounds-fantasy-sfx-pack-vol-1', 4.3, 'patlama alev sihir büyü', [['Chunky Explosion', 'Joth', '0', 'oga:chunky-explosion']]],
      ['simsek', 'efekt', 'Şimşek', 'Thunder', 'Jerimee', '3', 'oga:thunder', 6.4, 'yıldırım gök gürültüsü fırtına büyü'],
      ['kukreme', 'efekt', 'Canavar kükremesi', 'CC0 Deep Monster Roar', 'trazzz123', '0', 'oga:cc0-deep-monster-roar', 5.0, 'yaratık dev boss'],
      ['ejderha', 'efekt', 'Ejderha', 'Fantasy Sound Effects Library', 'Little Robot Sound Factory', '3', 'oga:fantasy-sound-effects-library', 4.3, 'kükreme canavar boss'],
      ['trol', 'efekt', 'Trol', 'Big scary troll sounds', 'Darsycho', '0', 'oga:big-scary-troll-sounds', 2.6, 'dev ogre kükreme canavar'],
      ['kurt', 'efekt', 'Kurt uluması', 'Distant Wolf Howling at Night', 'Free Sounds Library', '4', 'https://www.freesoundslibrary.com/distant-wolf-howling-at-night-sound-effect/', 6.0, 'gece orman uluma kurtadam'],
      ['goblin', 'efekt', 'Goblin kahkahası', 'Goblin Cackle', 'spookymodem', '3', 'oga:goblin-cackle', 2.2, 'gülme canavar'],
      ['zombi', 'efekt', 'Zombi', 'Horror Sound Effects Library', 'Little Robot Sound Factory', '3', 'oga:horror-sound-effects-library', 3.1, 'hortlak ölü inleme canavar'],
      ['can', 'efekt', 'Çan', 'Totenglocke aus der Friedhofskapelle', 'Thirunavukkarasye-Raveendran', '4', 'https://commons.wikimedia.org/wiki/File:Totenglocke_aus_der_Friedhofskapelle_am_Friedhof_2016.ogg', 8.0, 'kilise tapınak saat ölüm'],
      ['gong', 'efekt', 'Gong', '100 CC0 SFX', 'rubberduck', '0', 'oga:100-cc0-sfx', 1.3, 'tapınak törensel çan'],
      ['altin', 'efekt', 'Altın ve para', '80 CC0 RPG SFX', 'rubberduck', '0', 'oga:80-cc0-rpg-sfx', 1.6, 'hazine ödeme kese sikke'],
      ['cam', 'efekt', 'Cam kırılması', '75 CC0 breaking / falling / hit sfx', 'rubberduck', '0', 'oga:75-cc0-breaking-falling-hit-sfx', 1.2, 'pencere şişe iksir'],
      ['ayak-sesi', 'efekt', 'Ayak sesleri', 'Footsteps', 'spookymodem', '3', 'oga:footsteps', 3.4, 'yürüme gizlice takip'],
      ['savas-borusu', 'efekt', 'Savaş borusu', 'Scary Echoey Horn Esque Sound', 'Kat', '4', 'oga:scary-echoey-horn-esque-sound', 7.0, 'boynuz ordu saldırı alarm'],
      ['zar', 'efekt', 'Zar atışı', '2 dice roll (29 throws)', 'RPG', '0', 'oga:2-dice-roll-29-throws', 1.3, 'oyun kumar'],
      ['kalp-atisi', 'efekt', 'Kalp atışı', 'Heartbeat sounds', 'bart', '0', 'oga:heartbeat-sounds', 4.9, 'gerilim ölüm korku'],
      ['kahkaha', 'efekt', 'Kötü kahkaha', 'evil laughter', 'Venn Stone', '0', 'oga:evil-laughter-0', 3.6, 'gülme kötü adam büyücü'],
      ['tuzak', 'efekt', 'Tuzak', 'Fantasy Sound Effects Library', 'Little Robot Sound Factory', '3', 'oga:fantasy-sound-effects-library', 1.1, 'mekanizma ok zindan'],
      ['kargalar', 'efekt', 'Kargalar', 'Horror Sound Effects Library', 'Little Robot Sound Factory', '3', 'oga:horror-sound-effects-library', 7.0, 'kuzgun kuş mezarlık uğursuz'],
      ['ciglik', 'efekt', 'Çığlık', 'Horror Sound Effects Library', 'Little Robot Sound Factory', '3', 'oga:horror-sound-effects-library', 2.3, 'korku yardım bağırma'],
      ['fanfar', 'efekt', 'Zafer fanfarı', 'Classic fanfare lick', 'fvcalderan', '0', 'oga:classic-fanfare-lick', 2.3, 'kazandık trompet kutlama'],
      ['su-sicramasi', 'efekt', 'Suya düşme', '100 CC0 SFX', 'rubberduck', '0', 'oga:100-cc0-sfx', 0.9, 'su nehir deniz']
    ]
  };
  const KM = 'https://incompetech.com/music/royalty-free/index.html?isrc=', OGA = 'https://opengameart.org/content/';
  Music.TRACKS = [];
  Object.entries(DATA).forEach(([kind, rows]) => rows.forEach(([id, cat, n, orig, by, l, url, sec, tags, more]) => {
    const credits = [[orig, by, l, url], ...(more || [])].map(([o, b, k, u]) => ({ orig: o, by: b, lic: LIC[k][0], licUrl: LIC[k][1], url: u.replace(/^km:/, KM).replace(/^oga:/, OGA) }));
    const c = credits[0];
    Music.TRACKS.push({ id, kind, cat, n, src: `audio/${kind}/${id}.mp3`, by: c.by, lic: c.lic, url: c.url, sec, tags, credits });
  }));
  // Hazır ortamlar: bir müzik ve ona yakışan ortam sesleri (yanındaki sayı o sesin düzeyi).
  Music.MIXES = [
    ['taverna-gecesi', 'Kalabalık taverna', 'ziyafet-ustasi', [['taverna-kalabaligi', 0.8], ['kamp-atesi', 0.5]], 'han içki eğlence'],
    ['yagmurlu-han', 'Yağmurlu gecede han', 'ozanin-hikayesi', [['kamp-atesi', 0.7], ['yagmur', 0.45]], 'şömine sakin dinlenme'],
    ['pazar', 'Kalabalık pazar', 'pazar-gunu', [['pazar-yeri', 0.8]], 'şehir çarşı alışveriş'],
    ['gece-kampi', 'Gece kampı', 'ates-basi-masali', [['kamp-atesi', 0.9], ['gece-bocekleri', 0.55]], 'dinlenme mola uzun dinlenme'],
    ['orman-yuruyusu', 'Sabah ormanı', 'orman-masali', [['orman-kuslari', 0.8], ['dere', 0.4]], 'yolculuk doğa'],
    ['tekinsiz-orman', 'Tekinsiz orman', 'karanlik-orman', [['gece-bocekleri', 0.5], ['ruzgar', 0.55]], 'gece ürkütücü pusu'],
    ['zindan-kesfi', 'Zindanda keşif', 'zindan-derinlikleri', [['zindan-ugultusu', 0.55], ['magara-damlasi', 0.65]], 'karanlık koridor tuzak'],
    ['ork-baskini', 'Yaklaşan ordu', null, [['savas-davullari', 0.9], ['ruzgar', 0.45]], 'ork davul baskın savaş hazırlığı'],
    ['ejderha-savasi', 'Ejderha savaşı', 'dev-dusman', [['cehennem', 0.45], ['kamp-atesi', 0.6]], 'boss son savaş ateş'],
    ['firtinali-gemi', 'Fırtınalı gemi', 'korsan-orkestrasi', [['firtina', 0.8], ['gemi-gicirtisi', 0.8]], 'deniz korsan yağmur'],
    ['limana-varis', 'Limana varış', 'denizci-sarkisi', [['liman', 0.85]], 'deniz martı iskele'],
    ['perili-konak', 'Perili konak', 'lanetli-ev', [['firtina', 0.55], ['cehennem', 0.35]], 'hayalet korku lanetli ev'],
    ['tipide-yolculuk', 'Tipide yolculuk', 'kar-yagisi', [['tipi', 0.8]], 'kar kış dağ'],
    ['col-kervani', 'Çöl kervanı', 'deve-kervani', [['ruzgar', 0.6]], 'kum deve yolculuk'],
    ['eski-tapinak', 'Unutulmuş tapınak', 'antik-tapinak', [['magara-damlasi', 0.5], ['zindan-ugultusu', 0.35]], 'harabe kutsal gizem']
  ].map(([k, n, music, amb, tags]) => ({ k, id: k, n, music, amb, tags }));

  const byId = new Map(Music.TRACKS.map(t => [t.id, t]));
  const find = id => byId.get(id) || own.find(t => t.id === id);
  const KIND = { music: 'müzik', amb: 'ortam', sfx: 'efekt' };
  const MAX_AMB = 3;

  // ---------- Hatırlananlar (yalnızca bu tarayıcıda) ----------
  const KEY = 'masa-ses-v1';
  const prefs = { v: { music: .7, amb: .6, sfx: .8 }, auto: true, cat: 'taverna', last: '', av: {}, open: { mix: 1, music: 1 } };
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k of ['music', 'amb', 'sfx']) if (p.v && isFinite(p.v[k])) prefs.v[k] = clamp(+p.v[k]);
    if (typeof p.auto === 'boolean') prefs.auto = p.auto;
    if (typeof p.cat === 'string') prefs.cat = p.cat;
    if (typeof p.last === 'string') prefs.last = p.last;
    if (p.av && typeof p.av === 'object') for (const k of Object.keys(p.av)) if (isFinite(p.av[k])) prefs.av[k] = clamp(+p.av[k]);
    if (p.open && typeof p.open === 'object') prefs.open = p.open;
  } catch (e) { /* bozuk kayıt: baştan başlar */ }
  let saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* dolu ya da kapalı */ } }, 250); }
  function clamp(x) { return Math.min(1, Math.max(0, x)); }

  // ---------- Ses motoru: ilk dokunuşta kurulur ----------
  let ctx = null, bus = null, decks = [];
  const curve = v => v * v; // kulağa eşit aralıklı gelsin
  function ramp(g, v, s) { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + s); }
  function ready() {
    if (!App.isGM()) return false;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { App.toast('Bu tarayıcı ses çalamıyor. Chrome, Safari ya da Firefox dene.', 'err'); return false; }
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* yalnızca yeni iPhone'larda var */ }
      ctx = new AC();
      const mk = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
      const hold = mk(1, ctx.destination); // "duraklat" ortam seslerini buradan susturur
      bus = { music: mk(curve(prefs.v.music), ctx.destination), hold, amb: mk(curve(prefs.v.amb), hold), sfx: mk(curve(prefs.v.sfx), ctx.destination) };
      decks = [0, 1].map(makeDeck);
      media();
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => { /* sonraki dokunuşta yine denenir */ });
    return true;
  }
  // Kısa sessiz ses: iPhone ikinci oynatıcıya da ilk dokunuşta izin versin (yoksa sıradaki parça kendiliğinden başlamaz).
  const HUSH = 'data:audio/wav;base64,UklGRkwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSgAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
  function makeDeck() {
    const el = new Audio(), g = ctx.createGain(), d = { el, g, t: 0 };
    el.preload = 'auto'; g.gain.value = 0; ctx.createMediaElementSource(el).connect(g); g.connect(bus.music);
    el.src = HUSH; const p = el.play(); if (p) p.catch(() => { /* izin yoksa sorun değil */ });
    el.addEventListener('playing', () => { if (now && now.d === d && !el.src.startsWith('data:')) started(now); });
    el.addEventListener('ended', () => { if (now && now.d === d && !now.loading && !el.src.startsWith('data:')) advance(); });
    el.addEventListener('error', () => { if (now && now.d === d && el.getAttribute('src') && !el.src.startsWith('data:')) failed(now); });
    return d;
  }

  // ---------- Müzik ----------
  let now = null;          // { t, d, loading, prev }
  let paused = false;
  const heard = new Set(); // bu bölümde çalınanlar; hepsi bitmeden aynı parça gelmez
  function playMusic(t) {
    if (!ready()) return false;
    if (now && now.t.id === t.id) { if (paused) resume(); return true; }
    const audible = now ? (now.loading ? now.prev : now) : null;
    const d = decks.find(x => !audible || x !== audible.d);
    clearTimeout(d.t); d.g.gain.cancelScheduledValues(ctx.currentTime); d.g.gain.setValueAtTime(0, ctx.currentTime);
    const me = now = { t, d, loading: true, prev: audible };
    if (paused) { paused = false; unhold(); }
    heard.add(t.id); prefs.last = t.id; save(); draw();
    const go = src => {
      if (now !== me) return;
      d.el.loop = !prefs.auto; d.el.src = src;
      const p = d.el.play(); if (p) p.catch(e => { if (now === me && e.name !== 'AbortError') failed(me, e); });
    };
    if (t.own) ownUrl(t).then(go, () => failed(me)); else go(t.src);
    return true;
  }
  function started(m) {
    if (!m.loading) return;
    m.loading = false; ramp(m.d.g, 1, m.prev ? 1.5 : .25);
    if (m.prev) { fadeDeck(m.prev.d, 1.5); m.prev = null; }
    draw();
  }
  function fadeDeck(d, s) { ramp(d.g, 0, s); clearTimeout(d.t); d.t = setTimeout(() => { if (!now || now.d !== d) d.el.pause(); }, s * 1000 + 80); }
  function failed(m, e) {
    if (now !== m) return;
    now = m.prev || null; draw();
    App.toast(e && e.name === 'NotAllowedError' ? 'Tarayıcı sesi durdurdu. Parçaya bir kez daha dokun.' : `"${m.t.n}" açılmadı. İnternetini kontrol edip yeniden dene.`, 'err');
  }
  function sameCat(t) { return t.own ? own.filter(x => x.kind === 'music') : Music.TRACKS.filter(x => x.kind === 'music' && x.cat === t.cat); }
  function pickNext(t) {
    const all = sameCat(t).filter(x => x.id !== t.id); if (!all.length) return null;
    let left = all.filter(x => !heard.has(x.id));
    if (!left.length) { sameCat(t).forEach(x => heard.delete(x.id)); heard.add(t.id); left = all; }
    return left[Math.floor(Math.random() * left.length)];
  }
  function advance() { // parça bitti
    const m = now, n = prefs.auto && pickNext(m.t);
    if (n) { now = null; playMusic(n); } else { m.d.el.currentTime = 0; m.d.el.play().catch(() => failed(m)); }
  }
  Music.next = function () { if (!App.isGM() || !now) return false; const n = pickNext(now.t); return n ? playMusic(n) : false; };
  function stopMusic() {
    if (!now) return;
    const a = now; now = null; [a, a.prev].forEach(m => m && fadeDeck(m.d, .5));
    if (!amb.size) paused = false; draw();
  }

  // ---------- Ortam sesleri ----------
  const amb = new Map();   // id -> { t, g, src | el, loading }
  const bufs = new Map();  // çözülmüş kısa sesler (en son kullanılanlar durur)
  function keepBuf(id, b, kind) {
    bufs.delete(id); bufs.set(id, { b, kind });
    const old = [...bufs].filter(([k, x]) => x.kind === 'amb' && !amb.has(k)); // uzun döngüler belleği doldurmasın
    while (old.length > 2) bufs.delete(old.shift()[0]);
  }
  const loads = new Map();
  function buffer(t) {
    if (bufs.has(t.id)) return Promise.resolve(bufs.get(t.id).b);
    if (loads.has(t.id)) return loads.get(t.id);
    const p = fetch(t.src).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(a => new Promise((ok, no) => { const q = ctx.decodeAudioData(a, ok, no); if (q && q.catch) q.catch(no); }))
      .then(b => { keepBuf(t.id, b, t.kind); return b; });
    loads.set(t.id, p); const done = () => loads.delete(t.id); p.then(done, done);
    return p;
  }
  const PAD = .25; // döngü dosyalarının başında ve sonunda kendi devamından bu kadar pay var; ek yeri duyulmaz
  const ambVol = id => id in prefs.av ? prefs.av[id] : .7;
  function playAmb(t, vol) {
    if (!ready()) return false;
    if (vol != null) prefs.av[t.id] = clamp(vol);
    if (paused) resume();
    const has = amb.get(t.id); if (has) { ramp(has.g, curve(ambVol(t.id)), .4); save(); draw(); return true; }
    if (amb.size >= MAX_AMB) { App.toast('Aynı anda en çok üç ortam sesi çalar. Önce birini kapat.', 'err'); return false; }
    const g = ctx.createGain(); g.gain.value = 0; g.connect(bus.amb);
    const me = { t, g, loading: true }; amb.set(t.id, me);
    const on = () => { me.loading = false; ramp(g, curve(ambVol(t.id)), 1); draw(); };
    const bad = () => { if (amb.get(t.id) !== me) return; amb.delete(t.id); g.disconnect(); draw(); App.toast(`"${t.n}" açılmadı. İnternetini kontrol edip yeniden dene.`, 'err'); };
    if (t.own) ownUrl(t).then(u => { if (amb.get(t.id) !== me) return; me.el = ownEl(u, g); me.el.loop = true; return me.el.play().then(on); }).catch(bad);
    else buffer(t).then(b => {
      if (amb.get(t.id) !== me) return;
      const s = me.src = ctx.createBufferSource(); s.buffer = b; s.loop = true;
      if (b.duration > t.sec + PAD) { s.loopStart = PAD; s.loopEnd = PAD + t.sec; }
      s.connect(g); s.start(0, PAD); on();
    }).catch(bad);
    save(); draw(); return true;
  }
  function stopAmb(id) {
    const a = amb.get(id); if (!a) return;
    amb.delete(id); ramp(a.g, 0, .8);
    setTimeout(() => { try { if (a.src) a.src.stop(); } catch (e) { /* zaten durmuş */ } if (a.el) a.el.pause(); a.g.disconnect(); }, 900);
    if (!amb.size && !now) paused = false;
    draw();
  }

  // ---------- Efektler ----------
  const shots = new Set(), waiting = new Set();
  function playSfx(t) {
    if (!ready()) return false;
    if (shots.size >= 12) { const x = shots.values().next().value; shots.delete(x); try { x.halt(); } catch (e) { /* bitmiş */ } } // en eskisi susar
    waiting.add(t.id); mark();
    const go = (x, stop) => { waiting.delete(t.id); shots.add(x); x.id = t.id; x.onended = () => { shots.delete(x); mark(); }; x.halt = stop; mark(); };
    const bad = () => { waiting.delete(t.id); mark(); App.toast(`"${t.n}" açılmadı. İnternetini kontrol edip yeniden dene.`, 'err'); };
    if (t.own) ownUrl(t).then(u => { const el = ownEl(u, bus.sfx); return el.play().then(() => go(el, () => el.pause())); }).catch(bad);
    else buffer(t).then(b => { if (!waiting.has(t.id)) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(bus.sfx); go(s, () => s.stop()); s.start(); }).catch(bad);
    return true;
  }
  function stopSfx() { waiting.clear(); shots.forEach(x => { try { x.halt(); } catch (e) { /* bitmiş */ } }); shots.clear(); }

  // ---------- Duraklat, sürdür, hepsini kapat ----------
  function unhold() { ramp(bus.hold, 1, .4); amb.forEach(a => a.el && a.el.play().catch(() => { /* sonraki dokunuşta */ })); }
  function pause() {
    if (paused || !(now || amb.size)) return;
    paused = true; if (now) now.d.el.pause(); if (now && now.prev) now.prev.d.el.pause();
    ramp(bus.hold, 0, .2); amb.forEach(a => a.el && a.el.pause()); draw();
  }
  function resume() {
    if (!paused || !ready()) return;
    paused = false; unhold();
    if (now) { const m = now; m.d.el.play().catch(e => { if (e.name !== 'AbortError') failed(m, e); }); }
    draw();
  }
  Music.stopAll = function () { if (!ctx) return; stopMusic(); [...amb.keys()].forEach(stopAmb); stopSfx(); paused = false; ramp(bus.hold, 1, .9); draw(); };

  // ---------- Dışarıdan çağrılanlar ----------
  Music.playId = function (id) {
    if (!App.isGM()) return false;
    const t = find(id); if (!t) return false;
    return t.kind === 'music' ? playMusic(t) : t.kind === 'amb' ? playAmb(t) : playSfx(t);
  };
  Music.playMix = function (k) {
    if (!App.isGM()) return false;
    const m = Music.MIXES.find(x => x.id === k); if (!m || !ready()) return false;
    const want = m.amb.map(a => a[0]);
    [...amb.keys()].forEach(id => { if (!want.includes(id)) stopAmb(id); });
    if (m.music) playMusic(find(m.music)); else stopMusic();
    m.amb.forEach(([id, v]) => playAmb(find(id), v));
    return true;
  };
  Music.nowPlaying = () => [now && now.t, ...[...amb.values()].map(a => a.t)].filter(Boolean).map(t => ({ id: t.id, n: t.n, kind: t.kind }));
  Music.isPaused = () => paused;
  Music.creditsHTML = function () {
    const by = new Map();
    Music.TRACKS.forEach(t => t.credits.forEach(c => { const k = c.by + '|' + c.lic; if (!by.has(k)) by.set(k, []); by.get(k).push(c); }));
    const rows = [...by.values()].sort((a, b) => b.length - a.length || a[0].by.localeCompare(b[0].by, 'tr'));
    const a = (u, n) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`;
    return `<div class="ms-cred"><p>Müzikler ve sesler özgür lisanslı. Kısalttık, ses düzeylerini eşitledik ve mp3'e çevirdik.</p><ul>${rows.map(r => {
      const seen = new Map(); r.forEach(c => seen.has(c.url) || seen.set(c.url, c.orig)); // aynı paketten gelenler tek link
      return `<li><b>${esc(r[0].by)}</b>, ${a(r[0].licUrl, r[0].lic)}: ${[...seen].map(([u, n]) => a(u, n)).join(', ')}</li>`;
    }).join('')}</ul></div>`;
  };

  // ---------- GM'in kendi sesleri: ayrı veritabanı, yalnızca bu tarayıcıda ----------
  const own = []; // { id, n, kind, size, own: true }
  const MAX_MB = 30, urls = new Map();
  let dbp = null;
  function db() {
    return dbp || (dbp = new Promise((ok, no) => {
      const ns = (new URLSearchParams(location.search).get('ns') || '').replace(/[^a-z0-9]/gi, '').slice(0, 12);
      const r = indexedDB.open('dnd-masa-sesler' + ns, 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('liste', { keyPath: 'id' }); r.result.createObjectStore('dosya'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    }).catch(e => { dbp = null; throw e; }));
  }
  const tx = (mode, fn) => db().then(d => new Promise((ok, no) => { const t = d.transaction(['liste', 'dosya'], mode); const q = fn(t.objectStore('liste'), t.objectStore('dosya')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }));
  let ownLoaded = null;
  function loadOwn() { return ownLoaded || (ownLoaded = tx('readonly', l => l.getAll()).then(a => { own.splice(0, own.length, ...(a || []).filter(x => x && KIND[x.kind]).map(x => ({ id: x.id, n: String(x.n), kind: x.kind, size: x.size, own: true, cat: 'kendi', tags: 'kendi' }))); drawOwn(); }).catch(() => { ownLoaded = null; })); }
  function ownUrl(t) {
    if (urls.has(t.id)) return Promise.resolve(urls.get(t.id));
    return tx('readonly', (l, f) => f.get(t.id)).then(b => { if (!b) throw new Error('dosya yok'); const u = URL.createObjectURL(b); urls.set(t.id, u); return u; });
  }
  function ownEl(u, to) { const el = new Audio(u); ctx.createMediaElementSource(el).connect(to); return el; }
  async function addOwn(files, kind) {
    let n = 0;
    for (const f of files) {
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)$/i.test(f.name)) { App.toast(`"${f.name}" bir ses dosyası değil.`, 'err'); continue; }
      if (f.size > MAX_MB * 1048576) { App.toast(`"${f.name}" çok büyük. En çok ${MAX_MB} MB olabilir.`, 'err'); continue; }
      const m = { id: App.uid('my-'), n: f.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 60) || 'Ses', kind, size: f.size };
      try { await tx('readwrite', (l, d) => { l.put(m); d.put(new Blob([f], { type: f.type || 'audio/mpeg' }), m.id); }); own.push(Object.assign({ own: true, cat: 'kendi', tags: 'kendi' }, m)); n++; }
      catch (e) { App.toast('Ses kaydedilemedi. Tarayıcıda yer kalmamış ya da gizli pencere açık olabilir.', 'err'); break; }
    }
    if (n) App.toast(n > 1 ? `${n} ses eklendi.` : 'Ses eklendi.');
    drawOwn();
  }
  async function delOwn(id) {
    if (now && now.t.id === id) stopMusic(); stopAmb(id);
    try { await tx('readwrite', (l, d) => { l.delete(id); d.delete(id); }); } catch (e) { return App.toast('Ses silinemedi, yeniden dene.', 'err'); }
    const i = own.findIndex(x => x.id === id); if (i >= 0) own.splice(i, 1);
    if (urls.has(id)) { const u = urls.get(id); urls.delete(id); setTimeout(() => URL.revokeObjectURL(u), 2000); }
    drawOwn(); draw();
  }

  // ---------- Çizim ----------
  const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${p}"/></svg>`;
  const I = { play: svg('M8 5v14l11-7z'), pause: svg('M7 5h4v14H7zM13 5h4v14h-4z'), next: svg('M6 5l9 7-9 7zM16 5h3v14h-3z'), stop: svg('M6 6h12v12H6z'), vol: svg('M4 9v6h4l5 4V5L8 9zM15.5 8.5a5 5 0 0 1 0 7l1.2 1.2a6.7 6.7 0 0 0 0-9.4zM18 6l1.2-1.2a10.2 10.2 0 0 1 0 14.4L18 18a8.5 8.5 0 0 0 0-12z'), note: svg('M9 4v10.2A3.5 3.5 0 1 0 11 17V8h7V4z') };
  const mmss = s => `${Math.floor(s / 60)}.${String(Math.round(s % 60)).padStart(2, '0')}`;
  const vols = () => [['music', 'Müzik'], ['amb', 'Ortam'], ['sfx', 'Efekt']].map(([k, n]) => `<label class="ms-vol"><span>${n}</span><input type="range" min="0" max="100" value="${Math.round(prefs.v[k] * 100)}" data-msv="${k}" aria-label="${n} ses düzeyi"></label>`).join('');
  const trackBtn = t => `<button type="button" class="ms-t" data-msid="${esc(t.id)}" aria-pressed="false"><span class="ms-i">${I.play}</span><span class="ms-n"><b>${esc(t.n)}</b><small>${esc(t.own ? 'Kendi sesin' : t.by)}${t.sec ? ' · ' + mmss(t.sec) : ''}</small></span></button>`;
  const sfxBtn = t => `<button type="button" class="ms-s" data-msid="${esc(t.id)}" aria-label="${esc(t.n)} efektini çal">${esc(t.n)}</button>`;
  const ambRow = t => `<div class="ms-a" data-msrow="${esc(t.id)}"><button type="button" class="ms-ab" data-msid="${esc(t.id)}" aria-pressed="false">${esc(t.n)}</button><input type="range" min="0" max="100" value="${Math.round(ambVol(t.id) * 100)}" data-msav="${esc(t.id)}" aria-label="${esc(t.n)} ses düzeyi"></div>`;
  const group = (k, n, note, html) => `<details class="ms-g" data-msg="${k}" ${prefs.open[k] ? 'open' : ''}><summary><b>${n}</b><small>${note}</small></summary><div class="ms-gb">${html}</div></details>`;
  const of = kind => Music.TRACKS.filter(t => t.kind === kind);

  function listHTML() { return Music.TRACKS.filter(t => t.kind === 'music' && t.cat === prefs.cat).map(trackBtn).join(''); }
  function drawList() { $$('.ms-list').forEach(l => { l.innerHTML = listHTML(); }); $$('[data-mscat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mscat === prefs.cat)); mark(); }
  function ownHTML() {
    const row = t => `<div class="ms-own">${t.kind === 'music' ? trackBtn(t) : t.kind === 'amb' ? ambRow(t) : sfxBtn(t)}<button type="button" class="ms-x" data-msdel="${esc(t.id)}" aria-label="${esc(t.n)} sesini sil">Sil</button></div>`;
    return own.length ? own.map(row).join('') : '<p class="muted small">Henüz kendi sesini eklemedin.</p>';
  }
  function drawOwn() { $$('.ms-ownlist').forEach(l => { l.innerHTML = ownHTML(); }); mark(); }

  App.mounts.music = function (sec) {
    if (!Music.CATS.some(c => c[0] === prefs.cat)) prefs.cat = 'taverna';
    const last = !now && find(prefs.last);
    sec.innerHTML = `<h3>Müzik ve sesler</h3>
      <p class="muted small">Dokun, çalsın. Sesi yalnızca senin cihazın verir, oyunculara bir şey gitmez.</p>
      <div class="ms-vols">${vols()}</div>
      ${last && last.kind === 'music' ? `<button type="button" class="btn ms-last" data-ms="last">Son çalan: ${esc(last.n)}</button>` : ''}
      ${group('mix', 'Hazır ortamlar', 'müzik ve ortam sesi birlikte', `<div class="ms-mixes">${Music.MIXES.map(m => `<button type="button" class="ms-m" data-msmix="${esc(m.id)}" aria-pressed="false">${esc(m.n)}</button>`).join('')}</div>`)}
      ${group('music', 'Müzik', of('music').length + ' parça', `<div class="ms-cats" role="group" aria-label="Sahne">${Music.CATS.map(([k, n]) => `<button type="button" class="chip" data-mscat="${k}" aria-pressed="${k === prefs.cat}">${esc(n)}</button>`).join('')}</div>
        <div class="ms-list">${listHTML()}</div>
        <label class="check ms-auto"><input type="checkbox" data-msauto ${prefs.auto ? 'checked' : ''}> Parça bitince aynı bölümden başka parça çalsın</label>`)}
      ${group('amb', 'Ortam sesleri', 'aynı anda en çok üç tane', `<div class="ms-ambs">${of('amb').map(ambRow).join('')}</div>`)}
      ${group('sfx', 'Efektler', 'bir kez çalar', `<div class="ms-sfx">${of('sfx').map(sfxBtn).join('')}</div>`)}
      ${group('own', 'Kendi seslerin', 'bilgisayarından ekle', `<p class="muted small">Eklediğin sesler yalnızca bu cihazda, bu tarayıcıda durur; kimseye gönderilmez.</p>
        <div class="ms-add"><label>Nasıl çalsın?<select data-mskind><option value="music">Müzik (sırayla)</option><option value="amb">Ortam sesi (sürekli döner)</option><option value="sfx">Efekt (bir kez)</option></select></label>
        <label class="btn file">Ses dosyası ekle<input type="file" accept="audio/*" multiple data-msfile class="ms-file"></label></div>
        <div class="ms-ownlist">${ownHTML()}</div>`)}`;
    // "toggle" olayı yukarı çıkmaz, o yüzden her bölümde ayrı dinlenir.
    $$('.ms-g', sec).forEach(d => d.addEventListener('toggle', () => { prefs.open[d.dataset.msg] = d.open ? 1 : 0; save(); }));
    mark(); loadOwn();
  };

  // Alttaki küçük oynatıcı: sayfada bir kez kurulur, panel yeniden çizilse de durur.
  function dock() {
    let d = $('#musicdock');
    if (!d) {
      d = document.createElement('div'); d.id = 'musicdock'; d.className = 'msdock'; d.hidden = true;
      d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Müzik oynatıcı');
      d.innerHTML = `<div class="msd-vols" hidden>${vols()}</div><div class="msd-row"><span class="msd-note">${I.note}</span><div class="msd-t"><b></b><small></small></div>
        <button type="button" data-ms="pause"></button><button type="button" data-ms="next" aria-label="Sıradaki parça">${I.next}</button>
        <button type="button" data-ms="vol" aria-label="Ses düzeyleri" aria-expanded="false">${I.vol}</button><button type="button" data-ms="stop" aria-label="Bütün sesleri kapat">${I.stop}</button></div>`;
      document.body.appendChild(d);
    }
    return d;
  }
  function draw() {
    const any = !!now || amb.size > 0;
    if (any || $('#musicdock')) {
      const d = dock(), names = [...amb.values()].map(a => a.t.n);
      d.hidden = !any; document.body.classList.toggle('has-msdock', any);
      if (any) {
        $('.msd-t b', d).textContent = now ? now.t.n : names.join(', ');
        $('.msd-t small', d).textContent = paused ? 'Duraklatıldı' : (now && now.loading) || [...amb.values()].some(a => a.loading) ? 'Yükleniyor…' : now ? names.join(', ') || 'Müzik' : 'Ortam sesi';
        const p = $('[data-ms="pause"]', d); p.innerHTML = paused ? I.play : I.pause; p.setAttribute('aria-label', paused ? 'Sürdür' : 'Duraklat');
        $('[data-ms="next"]', d).disabled = !now || sameCat(now.t).length < 2;
      } else { $('.msd-vols', d).hidden = true; $('[data-ms="vol"]', d).setAttribute('aria-expanded', 'false'); }
    }
    if (now) $$('.ms-last').forEach(b => b.remove());
    media(); mark();
  }
  function mark() {
    const mix = Music.MIXES.find(m => amb.size === m.amb.length && m.amb.every(a => amb.has(a[0])) && (m.music ? now && now.t.id === m.music : !now));
    $$('[data-msid]').forEach(b => {
      const id = b.dataset.msid, t = find(id); if (!t) return;
      const a = amb.get(id), on = t.kind === 'music' ? !!now && now.t.id === id : t.kind === 'amb' ? !!a : [...shots].some(x => x.id === id);
      const load = t.kind === 'music' ? on && now.loading : t.kind === 'amb' ? !!a && a.loading : waiting.has(id);
      b.classList.toggle('on', on); b.classList.toggle('loading', load); b.toggleAttribute('aria-busy', load);
      if (t.kind !== 'sfx') b.setAttribute('aria-pressed', on);
      const i = $('.ms-i', b); if (i && i.dataset.s !== String(on)) { i.dataset.s = on; i.innerHTML = on ? I.stop : I.play; }
      const row = b.closest('.ms-a'); if (row) { row.classList.toggle('on', on); const r = $('input', row); if (r && r !== document.activeElement) r.value = Math.round(ambVol(id) * 100); }
    });
    $$('[data-msmix]').forEach(b => { const on = !!mix && mix.id === b.dataset.msmix; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  // Kilit ekranı ve klavye tuşları
  function media() {
    const s = navigator.mediaSession; if (!s || !ctx) return;
    try {
      s.metadata = now ? new MediaMetadata({ title: now.t.n, artist: now.t.own ? '' : now.t.by }) : null;
      s.playbackState = now ? (paused ? 'paused' : 'playing') : 'none';
      s.setActionHandler('play', resume); s.setActionHandler('pause', pause); s.setActionHandler('nexttrack', () => Music.next());
    } catch (e) { /* desteklenmiyorsa olmasa da olur */ }
  }

  // ---------- Dokunuşlar ----------
  document.addEventListener('click', e => {
    const hit = s => e.target.closest(s);
    let b;
    if ((b = hit('[data-msid]'))) {
      const id = b.dataset.msid, t = find(id); if (!t) return;
      if (t.kind === 'music' && now && now.t.id === id) stopMusic();
      else if (t.kind === 'amb' && amb.has(id)) stopAmb(id);
      else Music.playId(id);
    } else if ((b = hit('[data-mscat]'))) { prefs.cat = b.dataset.mscat; save(); drawList(); }
    else if ((b = hit('[data-msmix]'))) { if (b.classList.contains('on')) Music.stopAll(); else Music.playMix(b.dataset.msmix); }
    else if ((b = hit('[data-msdel]'))) { const t = find(b.dataset.msdel); if (t && confirm(`"${t.n}" silinsin mi?`)) delOwn(t.id); }
    else if ((b = hit('[data-ms]'))) {
      const k = b.dataset.ms;
      if (k === 'pause') { if (paused) resume(); else pause(); }
      if (k === 'next') Music.next();
      if (k === 'stop') Music.stopAll();
      if (k === 'last') Music.playId(prefs.last);
      if (k === 'vol') { const v = $('.msd-vols', dock()); v.hidden = !v.hidden; b.setAttribute('aria-expanded', !v.hidden); }
    }
  });
  document.addEventListener('input', e => {
    const d = e.target.dataset; if (!d) return;
    if (d.msv && d.msv in prefs.v) {
      prefs.v[d.msv] = clamp(e.target.value / 100); if (ctx) ramp(bus[d.msv], curve(prefs.v[d.msv]), .08);
      $$(`[data-msv="${d.msv}"]`).forEach(x => { if (x !== e.target) x.value = e.target.value; }); save();
    } else if (d.msav) {
      prefs.av[d.msav] = clamp(e.target.value / 100); const a = amb.get(d.msav); if (a && !a.loading) ramp(a.g, curve(prefs.av[d.msav]), .08); save();
    }
  });
  document.addEventListener('change', e => {
    const x = e.target; if (!x.matches) return;
    if (x.matches('[data-msauto]')) { prefs.auto = x.checked; if (now) now.d.el.loop = !prefs.auto; save(); }
    if (x.matches('[data-msfile]')) { const k = $('[data-mskind]', x.closest('.ms-add')).value, f = [...x.files]; x.value = ''; if (App.isGM() && f.length) addOwn(f, KIND[k] ? k : 'music'); }
  });
})();
