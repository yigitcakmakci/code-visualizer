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

Sağ alttan seçilir. Hepsi aynı haritayı gösterir, yalnız havası değişir.

- **Cyberpunk:** karanlıkta akan piksel dalgası, ince neon hatlar, tek sinyal rengi.
- **Samimi:** kesme kâğıt gibi yaprak ve çiçek desenleri. Her kutunun bir yüzü var, fonksiyonlarına baktıkça uyanır.
- **Modern:** açık zemin, beyaz kartlar, tek vurgu rengi.

Açtığın fonksiyonlar sayılır, bir dosyadaki fonksiyonların hepsine bakınca küçük bir kutlama çıkar. İlerleme, ses ve görünüm seçimi yalnız bu tarayıcıda saklanır.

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
| `src/look.js` | Görünüm listesi, sesler, kutlama ve keşif ilerlemesi |
| `src/themes.css` | Üç görünümün renkleri ve biçimleri |
| `src/pixels.svg`, `src/petals.svg` | Cyberpunk ve Samimi'nin arka plan desenleri |
| `src/app.js` | Klasör okuma, gezinme, yan panel |
| `src/sample.js` | Açılıştaki örnek proje |
| `test/` | Okuyucu testleri, `test/index.html` dosyasını tarayıcıda aç |
