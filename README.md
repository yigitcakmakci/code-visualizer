# Code Visualizer

Bir yazılım projesinin klasörünü tıklanabilir bir haritaya çevirir. Amaç, yazı kalabalığına girmeden kodun ne yaptığını görmek.

1. **Harita:** Hangi dosya hangisini kullanıyor? Büyük projelerde önce klasörler görünür.
2. **Dosyanın içi:** Dosyadaki fonksiyonlar ve birbirlerini nasıl çağırdıkları.
3. **Akış şeması:** Bir fonksiyon adım adım ne yapıyor, nerede karar veriyor, nerede tekrar ediyor, hata olursa ne oluyor?
4. **Kod:** Bir kutuya tıklayınca ilgili satırlar yanda işaretlenir.

Okuduğu diller: JavaScript, TypeScript, C#, Java, C ve C++ (`.vue` ve `.svelte` dosyalarının script bölümü dahil).

## Kullanım

Kurulum gerekmez. `index.html` dosyasını Chrome ya da Edge ile aç, sonra **Klasör aç** düğmesine bas veya klasörü pencereye sürükle. İlk açılışta küçük bir örnek proje görünür.

Kod yalnız tarayıcının içinde okunur, hiçbir yere gönderilmez.

## Okları okumak

Her ok, çıktığı kutunun rengindedir ve o kutunun kullandığı yere gider. Bir kutunun üstüne gelince yalnız onun yolları kalır; altta kimi çağırdığı ve onu kimin çağırdığı yazar.

## Görünümler

Sağ alttan seçilir. Hepsi aynı haritayı gösterir, yalnız havası değişir. Oklar durgunken kısık renktedir; bir kutunun üstüne gelince yalnız onun yolları parlar.

Atmosfer:

- **Film:** petrol karanlığı, yukarıdan inen soğuk ışık, tek sinyal rengi.
- **Kontrol:** haritayla ölçeklenen ızgara, cetveller, her kutuda gelen ve giden ok sayısı.
- **Lüks:** stüdyo ışığı, saat kadranı gravürü, neredeyse tek renk.
Samimi:

- **Akşam:** lamba ışığı altında koyu duvar kâğıdı. Bir dosyanın hepsine bakınca kutusundaki lamba yanar.
- **Kâğıt:** eski atlas; lifli kâğıt, yükselti eğrileri, mürekkep.
- **Pastel:** üst üste binen kesme kâğıt, kısık tozlu renkler.

Açtığın fonksiyonlar sayılır, bir dosyadaki fonksiyonların hepsine bakınca ekrandan kısa bir ışık geçer. İlerleme, ses ve görünüm seçimi yalnız bu tarayıcıda saklanır.

| Ne yapmak istiyorsun | Nasıl |
| --- | --- |
| İçine girmek | Kutuya veya altı çizili ada tıkla |
| Bir üste çıkmak | `Esc` ya da üstteki yol |
| Gezinmek | Sürükle ya da fare tekerleği |
| Yakınlaşmak | `Ctrl` + tekerlek, `+` / `-`, `0` sığdırır |
| Aramak | `/` |
| Bakmadığın sıradaki yere gitmek | `N` ya da üstteki keşif çubuğu |
| Sesi kapatmak | Sol alttaki **Ses açık** düğmesi |
| Kodu değiştirdikten sonra güncellemek | **Yenile** (Chrome ve Edge) |
| Sade anlatım yerine gerçek kodu görmek | Akış şemasında **Kod** |

## Bilmen gerekenler

- Okuyucu bir derleyici değildir. Hangi fonksiyonun çağrıldığını addan, içe aktarmalardan ve türlerden çıkarır. Emin olamadığı bağlantıyı çizmez, bu yüzden bazı oklar eksik olabilir.
- `node_modules`, `bin`, `obj`, `build`, `dist`, `Library` gibi üretilmiş klasörler, sıkıştırılmış dosyalar ve 700 KB'tan büyük dosyalar atlanır.
- C ve C++'ta `#if / #else` bloklarının yalnız ilk dalı gösterilir.

## Dosyalar

| Dosya | İşi |
| --- | --- |
| `src/parser.js` | Kaynağı fonksiyonlara ve adımlara ayırır |
| `src/link.js` | Çağrıları ve dosya bağlarını bulur |
| `src/explain.js` | Kod satırlarını sade etiketlere çevirir |
| `src/flow.js` | Akış şemasını kurar ve yerleştirir |
| `src/graph.js` | Haritayı ve okları yerleştirir |
| `src/look.js` | Görünüm listesi, sesler, ışık geçişi ve keşif ilerlemesi |
| `src/style.css` | Bütün görünümlerin ortak yapısı |
| `src/themes.css` | Altı görünümün renkleri, ışığı ve biçimleri |
| `src/img/` | Arka plan dokuları: gren, nokta alanı, gravür, duvar kâğıdı, lifli kâğıt, eş yükselti eğrileri, kesme kâğıt |
| `src/app.js` | Klasör okuma, gezinme, yan panel |
| `src/sample.js` | Açılıştaki örnek proje |
| `designs/` | Yeni tasarım için dört çalışan örnek; `designs/index.html` ile aç. `2.html` (Stüdyo) en ilerisi: okuma turu, tek cümlelik bloklar, klasör bölgeleri, okların ne taşıdığı ve başka dosyalardaki komşular. Biri seçilince ana sayfa olacak |
| `test/` | Okuyucu testleri, `test/index.html` dosyasını tarayıcıda aç |
