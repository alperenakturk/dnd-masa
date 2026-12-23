# Masa — D&D için basit sanal masa

Arkadaşlarınla aynı masada (ya da uzaktan) D&D 5e (2024 kuralları) oynamak için tek sayfalık site.
Hesap ve kurulum yok. Oyuncular telefondan, GM bilgisayardan kullansın diye tasarlandı.

**Canlı adres:** https://alperenakturk.github.io/dnd-masa/

## Oyuncu ne görür?

- **Giriş:** linki açar, adını yazar, girer. Herkes otomatik olarak oyuncudur.
- **Geri dönüş:** sayfa kapanırsa aynı yerden açılır. Çıktıysa ön sayfadaki "Son masaların" listesinden tek dokunuşla döner. Telefon değiştiyse ya da kayıtlar silindiyse aynı linkte karakterine dokunur; oyuncusu olmayan karakterler "Boşta" yazar.
- **Hızlı karakter:** 12 hazır kahramandan birini seçip adını ve görünüşünü değiştirir. İsteyen "Kendim kur" ile adım adım gider: sınıf, ırk, geçmiş, yetenek, beceri, büyü, ekipman, görünüş, isim. Her adımda açıklama ve önerilen seçenek vardır; "Kalanı doldur" gerisini tamamlar. Kararsız kalana dört soruda öneri verir, yarım kalan karakter saklanır, huy, amaç, korku ve tuhaflık için hazır fikirler vardır.
- **Harita hep ekranda:** kenardaki kısa yollardan Zar, Saldır, Büyü, Beceri, Çanta ve Can açılır. Gerisi Menü'de.
- **Avatar:** boy, vücut, yüz, saç, kıyafet, pelerin. Zırh, kalkan ve silah değişince resim de değişir. Fotoğraf da yüklenebilir.
- **Çanta:** 364 eşya. Tak, çıkar, kullan, arkadaşına ver.
- **Rehber:** kurallar (112 kısa yazı), eşyalar, büyüler (340 tane, 0-9. seviye), ırklar, sınıflar, durumlar. Üstteki büyüteç hepsini tek kutudan arar (klavyede Ctrl/Cmd+K); ek ve yazım hatası sorun olmaz. Eşyalarda ne işe yaradığı, neye benzediği ve karakterinin üstünde nasıl durduğu yazar.

## GM ne görür?

- **Oyun:** grubun canı, kim hazır, kimin neyi eksik, savaş sırası, savaşın bu grup için ne kadar zor olduğu, oyunculardan zar isteme (zorluğu yalnızca GM görür), oyunculara mektup ya da resim gösterme.
- **Sahne:** 138 hazır harita (zindan, mağara, orman, kar, çöl, deniz, köy, şehir, han, kale, tapınak gruplarında), kendi haritanı yükleme, savaş sisi, perde, kayıtlı sahneler.
- **Müzik ve sesler:** 60 müzik, 20 ortam sesi, 36 efekt, 15 hazır karışım. Hepsi sitenin içindedir, yalnızca GM'in cihazından çalar. GM kendi ses dosyasını da ekleyebilir (o dosya yalnızca kendi tarayıcısında durur).
- **Canavar:** 70 hazır yaratık; gizli olarak da konabilir.
- **Karakter, Zar.**
- **Rehber:** oyun yönetmeyi anlatan 77 kısa yazı, 6 hazır macera (haritası, canavarı ve müziği düğmeyle açılır), üreteçler (isim, dükkân, dedikodu, tuzak, ganimet, karşılaşma) ve yalnızca GM'in gördüğü notlar.
- **Ayarlar:** davet linki ve karekod, GM şifresi, başlangıç seviyesi (1-5), oyuncular neyi görsün ve ne yapabilsin, otomatik yedekler, silinen karakterler.

## Oyun günü nasıl kullanılır?

**GM:**
1. Siteyi bilgisayarda aç, **Yeni masa kur**'a bas. Adını, masanın adını ve bir GM şifresi yaz.
2. **Ayarlar** sekmesindeki linki gruba at ya da karekodu okut.
3. **Sahne**'den harita seç. İstersen savaş sisini aç, hazırladıklarını sahne olarak kaydet.
4. **Canavar**'dan düşman ekle.
5. **Oyun**'da herkes "Hazır" olunca başla. Savaşta **Herkesten inisiyatif iste**, **Canavarlar için at**, sonra her tur **Sıradaki**.
6. Bitince **Ayarlar**'dan yedeği indir.

Başka bir cihazdan GM olarak girmek için giriş sayfasının altındaki küçük **GM girişi** yazısına bas ve şifreyi yaz.

**Oyuncu:** linki aç, adını yaz, bir kahraman seç, kaydet. Karakterin haritaya kendiliğinden konur.

Sayfayı yenilemek ya da telefonu kilitlemek sorun değil. Bağlantı kesilirse yapılanlar cihazda durur, bağlanınca kendiliğinden gönderilir. Sorun uzun sürerse GM **Ayarlar**'dan yedek sunucuya geçer; sayfası açık olan oyuncular kendiliğinden peşinden gelir, gelmeyene yeni link gönderilir.

## Nasıl çalışır? (teknik kısa not)

- Statik site (HTML/CSS/JS), GitHub Pages'te yayında. Derleme yok.
- Gerçek zamanlı eşitleme için ücretsiz, herkese açık bir MQTT sunucusu (HiveMQ, yedek: shiftr.io) kullanılır. Her parça (harita, token, karakter) sunucuda "son hal" olarak saklanır; yeni giren hemen görür. GM'in tarayıcısı ayrıca her şeyin yedeğini tutar ve eksik olanı yeniden yollar. Sunucu kayıtları vermezse yeni giren cihaz masadakilerden ister. Ücretsiz sunucular değişebilir: EMQX kayıtlı mesajları saklamayı bıraktığı için listeden çıkarıldı.
- **Yayınlarken:** `index.html` içindeki `?v=3` sayısını artır (hepsini birden), yoksa bazı tarayıcılar eski ve yeni dosyayı karıştırabilir.
- `sw.js` siteyi internetsiz de açılabilsin diye saklar (önce internet, olmazsa saklanan kopya). Sorun çıkarırsa içindeki `KAPALI = false` değerini `true` yapıp yayınlamak yeter.
- Masa kodu linkin `#` kısmındadır (ör. `#ejder-ab12c`). Kodu bilen herkes masaya girebilir. GM şifresi yanlışlıkla GM olarak girmeyi önleyen basit bir kilittir, gerçek bir güvenlik duvarı değildir: gizli canavarlar ve sis oyuncunun ekranında çizilmez ama teknik bilgisi olan biri veriyi görebilir. Şifrenin kendisi saklanmaz, yalnızca özeti saklanır. Site hesap açmaz ve kişisel veri istemez.
- Kütüphaneler `vendor/` içinde: [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Yazı tipleri: Alegreya ve Alegreya Sans (SIL Open Font License).

## Lisans ve atıf

This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Hazır canavarların değerleri SRD 5.1 ve SRD 5.2'den alındı (ikisi de Creative Commons Attribution 4.0).

Canavar, eşya ve arayüz simgeleri [game-icons.net](https://game-icons.net) ikonlarıdır (Carl Olsen, Caro Asercion, Cathelineau, DarkZaitzev, Delapouite, Faithtoken, Lorc, Lucas, Sbed, SeregaCthtuf, Skoll, Willdabeast, Zajkonur), Creative Commons Attribution 3.0 lisansıyla.

Müzik ve sesler özgür lisanslıdır (CC0, CC BY 3.0, CC BY 4.0); kısaltıldı, ses düzeyleri eşitlendi, mp3'e çevrildi. Her dosyanın yapanı, lisansı ve kaynağı: [audio/KAYNAKLAR.md](audio/KAYNAKLAR.md). Hazır haritaların 122'si sitenin kendi kodu tarafından çizilir, 16'sı elle çizilmiş özgür lisanslı haritadır (Elven Tower Cartography, CC BY 4.0; Dyson Logos, Kevin Crawford ve Ferrin, CC0). Ayrıntısı: [img/maps/KAYNAKLAR.md](img/maps/KAYNAKLAR.md).

Kural açıklamaları SRD 5.2'den kısaltılıp kendi cümlelerimizle Türkçeleştirildi. Bu site resmî bir Wizards of the Coast ürünü değildir.

## Otomatik testler

`tests/regress.html` sayfasını aç (yerelde ya da yayındaki sitede `/tests/regress.html`). Uygulamayı ağsız çerçevelerde açıp eşitleme ve dokunma hatalarını dener; sonuç sekme başlığında `PASS n/n` olarak yazar. Herkese açık sunucuya bir şey göndermez. Birbirine bağlı olmayan beş bölüm aynı anda çalışır (yaklaşık 20 saniye); `?bolum=2` yalnızca o bölümü, `?bolum=hepsi` hepsini tek sırada çalıştırır.
