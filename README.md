# Masa — D&D için basit sanal masa

Arkadaşlarınla aynı masada (ya da uzaktan) D&D 5e (2024 kuralları) oynamak için tek sayfalık site.
Hesap, şifre, kurulum yok. Telefonda ve bilgisayarda çalışır.

**Canlı adres:** https://alperenakturk.github.io/dnd-masa/

## Ne yapar?

- **Karakter oluşturma:** sınıf, tür, geçmiş, seviye 1–3. Can, zırh, saldırılar, büyüler ve slotlar otomatik hesaplanır. Her seçeneğin yanında kısa Türkçe açıklama var.
- **Ortak harita:** GM harita yükler, herkes aynı anda görür. Kareler aç/kapa, kare boyu ve kaydırma ayarı. Tokenları sürükle. Çift dokunma = herkese işaret (ping).
- **Avatar:** fotoğraf yükle ya da basit çizim avatar oluştur (tür seçimine uygun: elf kulağı, tiefling boynuzu, ork dişi…).
- **Zar:** d4–d100, avantaj/dezavantaj, herkesin gördüğü atış geçmişi. GM gizli atabilir.
- **Tek dokunuşla saldırı ve büyü:** kağıtta silaha/büyüye dokun; isabet + hasar atılır, kısa görsel efekt gösterilir, büyü slotu düşer.
- **Savaş sırası (inisiyatif), can takibi, durumlar (zehirli, yerde…), dinlenme.**
- **Yedek:** GM her şeyi tek JSON dosyası olarak indirir, sonra geri yükler. Ayrıca her şey tarayıcıda otomatik kaydedilir.

## Oyun günü nasıl kullanılır?

**GM (oyunu yöneten):**
1. Bilgisayarda https://alperenakturk.github.io/dnd-masa/ adresini aç, **Yeni masa kur**'a bas, adını yaz, **GM'im**'e bas.
2. Sağdaki **Masa** sekmesinde davet linki ve karekod var. Linki gruba at ya da oyuncular karekodu telefonla okutsun.
3. Aynı sekmeden haritayı yükle, kare boyunu haritadaki karelere göre ayarla.
4. Canavarları **Canavar / NPC ekle** ile koy (isim, can, AC, saldırı). İstersen resimle ekle.
5. Savaş başlayınca **Sıra** sekmesinde **Haritadakiler için at**, sonra her tur **Sıradaki**.
6. Oyun bitince **Masa** sekmesinde **Yedeği indir**. Sonraki oyunda **Yedeği geri yükle**.

**Oyuncu:**
1. Linki aç, adını yaz, **Oyuncuyum**'a bas.
2. Karakter sihirbazında sınıf, tür, geçmiş, yetenekler ve görünüşü seç, **Kaydet**.
3. **Haritada göster** ile tokenını koy, parmağınla sürükle.
4. Kağıtta silaha ya da büyüye dokun: zar otomatik atılır, herkes görür.

İpuçları: Sayfayı yenilemek ya da telefonu kilitlemek sorun değil; geri gelince kaldığın yerden devam eder. Aynı adla başka cihazdan girersen karakterin seni bulur. Bağlantı sorunu olursa GM **Masa** sekmesinden **Diğer sunucuya geç**'e basar ve yeni linki gönderir.

## Nasıl çalışır? (teknik kısa not)

- Statik site (HTML/CSS/JS), GitHub Pages'te yayında. Derleme yok.
- Gerçek zamanlı eşitleme için ücretsiz, herkese açık bir MQTT sunucusu (HiveMQ, yedek: EMQX) kullanılır. Her parça (harita, token, karakter) sunucuda "son hal" olarak saklanır; yeni giren hemen görür. GM'in tarayıcısı ayrıca her şeyin yedeğini tutar ve eksik olanı yeniden yollar.
- Masa kodu linkin `#` kısmındadır (ör. `#ejder-ab12c`). Kodu bilen herkes masaya girebilir; site kişisel veri tutmaz.
- Kütüphaneler `vendor/` içinde: [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Yazı tipleri: Alegreya ve Alegreya Sans (SIL Open Font License).

## Lisans ve atıf

This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Kural açıklamaları SRD 5.2'den kısaltılıp kendi cümlelerimizle Türkçeleştirildi. Bu site resmî bir Wizards of the Coast ürünü değildir.

## Otomatik testler

`tests/regress.html` sayfasını aç (yerelde ya da yayındaki sitede `/tests/regress.html`). Uygulamayı ağsız çerçevelerde açıp eşitleme ve dokunma hatalarını dener; sonuç sekme başlığında `PASS n/n` olarak yazar. Herkese açık sunucuya bir şey göndermez.
