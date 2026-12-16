# Tula Sörf

**Tula Sörf.html** tek başına ve çevrimdışı çalışır. Kaynak dosyalarla çalışmak için bu klasördeki **index.html** dosyasını aç. WebGL gerekir. Ses, ilk oyuncu etkileşiminden sonra başlar. Logoya ya da tulasurf.com bağlantısına dokununca [Tula’nın sayfası](https://tulasurf.com/tula) yeni sekmede açılır.

## Oyuncu seçimi

Ana menüde **Lacivert** ya da **Sarı** portresine dokun. Klavyede 1 ve 2 veya sol ve sağ oklar da oyuncuyu değiştirir. Seçimin hem kumda hem suda geçerli olur. Tarayıcı yerel depolamaya izin veriyorsa sonraki açılışta da hatırlanır.

İki karakterin görünüşü ve tahtası farklıdır. Fizik ve puanlama ikisi için de aynıdır. Portreler oyunun 3B modellerinden üretilir. Referans fotoğrafları oyun dosyasına eklenmemiştir.

## Kumda eğitim

- **W** ile iki kez omuz çevir.
- **A** ve **D** ile sırayla dört yana dönüş yap.
- **S** ile çömel, tuşu bırakıp doğrul. İki tekrar yap.
- **Boşluk** tuşunu basılı tutup gösterge yeşil alandayken bırak. İki başarılı kalkıştan sonra **Suya gir** seçeneğini kullan.

Eğitimin süresi puanlı seansa dahil değildir. **Serbest sörf** seçeneği doğrudan suya götürür.

## Suda

İlk kürekle 35 saniyelik seans başlar. W tuşunu basılı tut. A ve D tahtanın yönünü değiştirir. Tahtayı dalgaya fazla paralel çevirirsen kıyı yönündeki hızın yetersiz kalır. Gösterge hız uyumunu gösterir. **Dalga seni taşıyor** mesajını bekle, sonra Boşluk tuşuna bas ve yeşil alanda bırak. Erken veya geç bırakırsan yeniden dene.

| Tuş | Kalkıştan sonra |
| --- | --- |
| A / D | Dalga yüzünde yüksel veya alçal |
| W / S | Ağırlığı öne veya arkaya ver |
| Boşluk | Yeterli hızla açık tepeye tırmanırken sıçra |
| A / D | Sıçramanın başında yön vererek dön |
| Esc / P | Duraklat veya devam et |
| R | Bulunduğun bölüme yeniden başla |
| M | Sesi aç veya kapat |

Yön tuşları ve dokunmatik kontroller aynı işlevleri görür. Tüpte kalmak, dönüşleri tamamlamak ve sıçramadan sonra tahtaya inmek puan çarpanını en fazla 5’e çıkarır. Düşüşte puan kalır, çarpan sıfırlanır.

## Teknik notlar

- **src/physics.js** sabit 1/120 saniye adımla çalışır. Kürek itişi, hızın karesiyle artan direnç, eğimdeki yerçekimi bileşeni, tahtanın kıyıya doğru hızı ve dalga tepesine uzaklığı kalkışı belirler. Puanlı oyunda dalga kaybedildiğinde sonraki deneme için açık denize dönülür.
- **src/rider.js** kumdaki ve sudaki hareketleri aynı eklemli karakterle canlandırır. **src/ocean.js**, **src/coast.js** ve **src/wake.js** dalgayı, kıyıyı ve köpüğü üretir.
- **src/main.js**, **src/ui.js**, **src/style.css** ve **src/audio.js** kamera, giriş, arayüz ve sentezlenen sesi yönetir.
- **tula.png** kullanıcı tarafından sağlanan özgün logodur. Three.js r160 lisansı **vendor/THREE-LICENSE.txt** içindedir.
- Node.js ile bu klasörde **node test.cjs** eğitim akışını, dokuz senaryoyu ve yüz rastgele seansı sınar. **node build.cjs** tek dosyalık oyunu üst klasöre yazar. Paket kurulumu gerekmez.

Kalkış zamanlaması ve kuvvet katsayıları oynanış için ayarlanmıştır. Hareketler için [Barefoot Surf’ün dalga yakalama anlatımı](https://tutorials.barefootsurftravel.com/articles/find-catch-unbroken-waves-2/), [kalkış açısı rehberi](https://tutorials.barefootsurftravel.com/articles/angle-take-off-go-left-right/) ve [Surf Academy’nin kumda çalışma örnekleri](https://www.escolacatalanadesurf.com/en/surf-academy/level-1/warm-up-and-dry-land-training) temel alındı. Bu bir oyundur ve uygulamalı sörf eğitiminin yerini tutmaz.
