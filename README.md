# Code Visualizer

Bir yazılım projesinin klasörünü okunabilir bir haritaya çevirir. Amaç, yazı kalabalığına girmeden kodun ne yaptığını görmek.

1. **Harita:** Dosyalar bloklar halinde, klasörler bölge bölge. Her blokta ne yaptığını anlatan tek cümle var. Büyük projelerde önce klasörler görünür.
2. **Dosyanın içi:** Dosyadaki fonksiyonlar ve birbirlerini nasıl çağırdıkları. Başka dosyalardan gelenler ve oralara gidenler silik görünür.
3. **Adımlar:** Bir fonksiyon adım adım ne yapıyor, nerede karar veriyor, nerede tekrar ediyor, hata olursa ne oluyor? Üstte onu çağıranlar, altta onun çağırdıkları silik durur.
4. **Kod:** Bir adıma tıklayınca ilgili satırlar sağda işaretlenir.

Okuduğu diller: JavaScript, TypeScript, Python, Go, PHP, C#, Java, C ve C++ (`.vue` ve `.svelte` dosyalarının script bölümü dahil).

## Kullanım

Kurulum gerekmez. `index.html` dosyasını Chrome ya da Edge ile aç, sonra **Klasör aç** düğmesine bas veya klasörü pencereye sürükle. İlk açılışta küçük bir örnek proje görünür.

Kod yalnız tarayıcının içinde okunur, hiçbir yere gönderilmez.

Nereden başlayacağını bilmiyorsan **Buradan başla** düğmesine bas: önemli blokları çalışma sırasıyla tek tek gezdirir. Klavyede sağ ve sol ok da ilerletir.

## Haritayı okumak

- **Boy:** Ana parçalar büyük, küçük yardımcılar küçük ve soluk.
- **Oklar:** Önce yalnız ana yol görünür. Bir bloğun üstüne gelince onun bütün okları çıkar: mavi gittiği, turuncu geldiği yer. **Tüm oklar** hepsini açar.
- **Ok yazısı:** Okun ne taşıdığı. Oka tıklayınca hangi işlerin çağrıldığı, ne gidip ne döndüğü sağda yazar.
- **Semboller:** Bloğun türü (başlangıç, hesap, kayıt, mesaj...). Yanında `?` varsa emin olunmayan bir tahmindir. Yanlışsa bloğu seçip sağdaki sembole tıkla, değiştir.

| Ne yapmak istiyorsun | Nasıl |
| --- | --- |
| Bloğun ne yaptığını görmek | Tıkla |
| İçine girmek | Çift tıkla ya da `Enter` |
| Silik bloğun dosyasına geçmek | Tıkla; geldiğin yer orada silik kalır |
| Toplu silik bloğu ("6 fonksiyon") açmak | Tıkla; bölge adının yanındaki **Topla** geri kapatır |
| Bir üste çıkmak | `Esc` ya da üstteki yol |
| Bloğu taşımak | Sürükle; bölgeyi adından tutup topluca taşı |
| Not yazmak | Boş yere çift tıkla, `N` ya da **Not ekle** |
| Geri almak | `Ctrl` + `Z` |
| Yerleri baştan dizmek | **Düzenle** |
| Gezinmek | Boş yeri sürükle ya da fare tekerleği |
| Yakınlaşmak | `Ctrl` + tekerlek, `+` / `-`, `0` sığdırır |
| Aramak | `/` |
| Kodu değiştirdikten sonra güncellemek | **Yenile** (Chrome ve Edge) |
| Sade anlatım yerine gerçek kodu görmek | Adımlarda **Kodu göster** |

Taşıdığın yerler, notların ve değiştirdiğin semboller yalnız bu tarayıcıda, proje adına göre saklanır.

## Bilmen gerekenler

- Okuyucu bir derleyici değildir. Hangi fonksiyonun çağrıldığını addan, içe aktarmalardan ve türlerden çıkarır. Emin olamadığı bağlantıyı çizmez, bu yüzden bazı oklar eksik olabilir.
- Blok cümlesi önce koddaki açıklamadan alınır. Açıklama yoksa kodun yapısından çıkarılır ve sağda bu yazar. Okların üstündeki sözcükler girdi adlarından çevrilir, bazen kaba kalabilir.
- `node_modules`, `vendor`, `venv`, `bin`, `obj`, `build`, `dist`, `Library` gibi üretilmiş ya da dışarıdan alınmış klasörler, sıkıştırılmış dosyalar ve 700 KB'tan büyük dosyalar atlanır. Okunmayan türdeki dosyalar (HTML, CSS, JSON...) haritada görünmez, sağda sayılarıyla yazar.
- C ve C++'ta `#if / #else` bloklarının yalnız ilk dalı gösterilir.

## Dosyalar

| Dosya | İşi |
| --- | --- |
| `index.html` | Sayfanın iskeleti |
| `src/parser.js` | Kaynağı fonksiyonlara ve adımlara ayırır |
| `src/langs.js` | Python, Go ve PHP'nin kendine özgü yazımı ve sade anlatımı |
| `src/link.js` | Çağrıları ve dosya bağlarını bulur |
| `src/explain.js` | Kod satırlarını sade etiketlere çevirir |
| `src/symbols.js` | Bloğun ne iş yaptığını tahmin eder ve sembolünü seçer |
| `src/story.js` | Okuma sırası, önem, tek cümleler, ana yol, bölgeler ve silik komşular |
| `src/graph.js` | Blokları katmanlara dizer, ok biçimlerini çizer |
| `src/route.js` | Okları blokların çevresinden dolaştırır |
| `src/flow.js` | Adım şemasını kurar ve yerleştirir |
| `src/board.js` | Klasör okuma, gezinme, taşıma, notlar, ayrıntılar |
| `src/page.js` | Bloğun görünüşü, dosya listesi, özet bölmesi |
| `src/style.css` | Bütün görünüm |
| `src/sample.js` | Açılıştaki örnek proje |
| `test/` | Okuyucu testleri, `test/index.html` dosyasını tarayıcıda aç |
