# Code Visualizer

Bir yazılım projesinin klasörünü okunabilir bir haritaya çevirir. Amaç, yazı kalabalığına girmeden kodun ne yaptığını görmekti.

> **Bu program çalışıyor ama pratikte işe yaramıyor.** Klasörü açıyor, haritayı çiziyor, adımları anlatıyor. Yine de bir projeyi bununla anlamak, kodu doğrudan okumaktan daha kolay olmadı. Nedenini aşağıda yazdım. Kodun tamamı burada, herkese açık.

## Ne yapmak istedim

Yazılım kodunu daha görünür bir tabloya çevirmek istedim. Koda baktığımda yazı karmaşası görüyorum. Bir klasörü açayım, hangi parçanın ne iş yaptığını, neyin nereye gittiğini bir bakışta göreyim dedim. Önce genel harita, sonra dosyanın içi, sonra fonksiyonun adımları, en sonda gerçek kod.

## Neden işe yaramadı

- **Araya bir katman daha girdi.** Bloklar ve oklar kodun yazdığını başka bir biçimde tekrar ediyor. Önce şemayı, sonra şemanın anlattığı kodu çözmek gerekiyor. İş kolaylaşacağına durduk yere karmaşıklaştı.
- **Asıl merak edilen şeyi göstermiyor.** Program kodu çalıştırmaz, yalnız okur. Bir değişkenin içinde o anda ne olduğu, verinin nasıl değiştiği görünmez. Kodu anlamayı zorlaştıran çoğu zaman tam da bu.
- **Cümleler koddan fazlasını bilmiyor.** Kod iyi adlandırılmışsa cümle de iyi çıkıyor, ama o kod zaten okunuyor. Kod karışıksa cümle de "`kwOf` işini çalıştırır, sonuca `KW` der" gibi kalıyor. Yardıma en çok gereken yerde en az yardım ediyor.

## Yaşadığım sorunlar

| Sorun | Ne yapıldı | Sonuç |
| --- | --- | --- |
| Oklar birbirine giriyordu, ne nereye gidiyor anlaşılmıyordu | Önce yalnız ana yol gösterildi, oklar blokların çevresinden dolaştırıldı | Daha sakin, ama bağlantıların çoğu artık ancak üstüne gelince görünüyor |
| Bloklar üst üste biniyordu | Yerleştirme düzeltildi | Çözüldü |
| Görünüm bir türlü oturmadı, denemelerin çoğu çocuksu duruyordu | Pek çok tasarım denendi, tek koyu tasarımda karar kılındı | Görünüm düzeldi, kodu anlamaya katkısı az oldu |
| Büyük dosyalarda yüzlerce fonksiyon bir anda geliyordu | Dosyalar bölümlere ayrıldı | Tek sınıfta 70'ten fazla fonksiyon varsa hâlâ kalabalık |
| Büyük projede harita uzaktan açılıyor, yalnız adlar okunuyor | Yaklaşınca cümleler geliyor | İlk bakışta "bu proje ne yapıyor" sorusuna harita cevap vermiyor |
| Adımlar kod gibi okunuyordu: `sonucu al X ← lex(src, lg)` | Satırlar cümleye çevrildi, uzun işler toplandı | Kod işaretleri gitti, ama denenen projelerde satırların dörtte biri ile üçte ikisi arasında hâlâ koddan kalma ham adlar var |
| Çağrılar ve türler tahminle bulunuyor | Emin olunmayan ok çizilmiyor | Bazı oklar eksik, bazı cümleler yanlış olabilir |

## Program ne yapıyor

1. **Harita:** Dosyalar bloklar halinde, klasörler bölge bölge. Her blokta ne yaptığını anlatan tek cümle var. Büyük projelerde önce klasörler görünür.
2. **Dosyanın içi:** Dosyadaki fonksiyonlar ve birbirlerini nasıl çağırdıkları. Başka dosyalardan gelenler ve oralara gidenler silik görünür. Dosya çok büyükse (30'dan fazla fonksiyon) önce bölümleri görünür, bir bölüme girince fonksiyonları açılır.
3. **Adımlar:** Bir fonksiyon adım adım ne yapıyor, nerede karar veriyor, nerede tekrar ediyor, hata olursa ne oluyor? Satırlar kod gibi değil cümle gibi okunur: "Ürünü bulur", "Ürün yoksa sıradakine geçer". Üstte onu çağıranlar, altta onun çağırdıkları silik durur.
4. **Kod:** Bir adıma tıklayınca ilgili satırlar sağda işaretlenir.

Okuduğu diller: JavaScript, TypeScript, Python, Go, PHP, C#, Java, C ve C++ (`.vue` ve `.svelte` dosyalarının script bölümü dahil). Kod çalıştıran HTML sayfaları da blok olur.

## Kullanım

Kurulum gerekmez. `index.html` dosyasını Chrome ya da Edge ile aç, sonra **Klasör aç** düğmesine bas veya klasörü pencereye sürükle. İlk açılışta küçük bir örnek proje görünür.

Kod yalnız tarayıcının içinde okunur, hiçbir yere gönderilmez.

Sağda önce projenin ne yaptığı yazar. Bu yazı projenin README dosyasından alınır, yoksa `package.json`, sayfa tanıtımı ya da başlangıç dosyasının açıklamasından. Büyük projelerde harita uzaktan açılır ve bloklarda yalnız adlar görünür; yaklaşınca cümleleri de gelir.

## Baştan okumak

**Baştan oku** projeyi çalıştığı sırayla, durak durak anlatır. Harita yerinde kalır, altta okuma bölümü açılır. Her durakta dört satır var:

| Satır | Ne yazar |
| --- | --- |
| Gelen | Buraya kim, hangi bilgiyi gönderiyor ya da bu iş ne zaman başlıyor |
| Yaptığı | Bu parçanın işi |
| Giden | Sonra nereye ne gidiyor, geriye ne dönüyor |
| Kullandığı | Hangi ayar, stil ya da yapım dosyasından yararlanıyor |

- **Özet, Adımlar, Kod:** Aynı durağa üç yakınlıktan bakarsın. Önce özet, istersen adımları, istersen gerçek kodu. Bir adımın üstünde durunca asıl kodu görünür, tıklayınca o satıra gider. Altı çizili ada tıklayınca o işin içine girersin.
- **Uzun işler:** Adımlarda önce ana hat görünür. "12 adımı göster" o bölümü açar.
- **Devam / Geri:** Sıradaki ya da önceki durak. Klavyede sağ ve sol ok da olur.
- **Yan yollar:** "Buradan 2 yere daha gidiyor" altındakiler ana yolda olmayan işlerdir. Birine girersen onu okur, sonra bıraktığın durağa dönersin.
- **Haritada:** Okuduğun blok ve çıkan okları parlar, daha okumadıkların kesik çizgili durur.
- **Serbest gezmek:** Okurken başka bloklara bakabilirsin, okuma kapanmaz. **Okumaya dön** seni durağına getirir.
- **Buradan oku:** Seçtiğin bloktan başlar.
- **Kapatıp açmak:** Aynı düğme okumayı kapatır. Yeniden açınca kaldığın duraktan sürdürebilir ya da baştan başlayabilirsin.

Uzun projelerde ana yol en çok 16 duraktır, kalanlara yan yollardan ulaşılır. Duraklar tek dosyada toplanmaz, projenin önemli dosyalarına yayılır.

## Blok olan ve olmayan dosyalar

Dosyanın türüne değil, projede ne iş yaptığına bakılır.

- **Blok:** Kod dosyaları ve kod çalıştıran HTML sayfaları. Sayfanın içinde kullanıcının yapabildikleri durur: `"Satın al" düğmesi`, sonra çalıştırdığı iş.
- **Etiket:** CSS, JSON, Makefile ve kod çalıştırmayan HTML malzemedir. Onu kullanan bloğun altında küçük bir etiket olur, tıklayınca özeti sağda açılır. Birden çok dosya kullanıyorsa etiket en çok kullananda durur, özette ötekiler de yazar.
- **Sayı:** Kimin kullandığı bulunamayan malzeme haritaya konmaz, sağda **Gösterilmeyenler** altında sayılır.

## Haritayı okumak

- **Boy:** Ana parçalar büyük, küçük yardımcılar küçük ve soluk.
- **Oklar:** Önce yalnız ana yol görünür. Bir bloğun üstüne gelince onun bütün okları çıkar: mavi gittiği, turuncu geldiği yer. **Tüm oklar** hepsini açar.
- **Bölümler:** Büyük dosyanın bölümleri önce kodun içindeki başlıklardan (`---- çizim ----` gibi) alınır. Başlık yoksa sınıflara, o da yoksa birbirini çağıran fonksiyonlara göre ayrılır.
- **Ok yazısı:** Okun ne taşıdığı. Oka tıklayınca hangi işlerin çağrıldığı, ne gidip ne döndüğü sağda yazar.
- **Semboller:** Bloğun türü (başlangıç, hesap, kayıt, mesaj...). Yanında `?` varsa emin olunmayan bir tahmindir. Yanlışsa bloğu seçip sağdaki sembole tıkla, değiştir.

| Ne yapmak istiyorsun | Nasıl |
| --- | --- |
| Projeyi sırayla okumak | **Baştan oku**, sonra sağ ve sol ok |
| Okumaya belli bir bloktan başlamak | Bloğu seç, **Buradan oku** |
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
| Aramak | `/`; addan, açıklamadan ya da yaptığı işten bulur ("okları çiz", "ödeme" gibi) |
| Kodu değiştirdikten sonra güncellemek | **Yenile** (Chrome ve Edge) |
| Sade anlatım yerine gerçek kodu görmek | Adımlarda **Kodu göster** |

Taşıdığın yerler, notların ve değiştirdiğin semboller yalnız bu tarayıcıda, proje adına göre saklanır. Projeye birkaç dosya eklenirse yeniler kendi klasörünün yanına oturur, senin yerleştirdiklerin kalır. Proje çok değiştiyse harita baştan dizilir ve bunu ekranda söyler.

## Bilmen gerekenler

- Okuyucu bir derleyici değildir. Hangi fonksiyonun çağrıldığını addan, içe aktarmalardan ve türlerden çıkarır. Emin olamadığı bağlantıyı çizmez, bu yüzden bazı oklar eksik olabilir.
- Blok cümlesi önce koddaki açıklamadan alınır. Açıklama yoksa adından ve kodun yapısından çıkarılır ve bu yanında yazar. Okların üstündeki sözcükler girdi adlarından çevrilir, bazen kaba kalabilir.
- Adım cümleleri kodun yazılışından kurulur. Tanımadığı bir adı çevirmez, koddaki hâliyle ve farklı bir yazıyla bırakır. Çok uzun bir hesabı "toplamı hesaplar" diye kısaltır, ayrıntısı koddadır.
- `node_modules`, `vendor`, `venv`, `bin`, `obj`, `build`, `dist`, `Library` gibi üretilmiş ya da dışarıdan alınmış klasörler, sıkıştırılmış dosyalar ve 700 KB'tan büyük dosyalar atlanır. Resim gibi okunmayan dosyalar haritada görünmez, sağda sayılarıyla yazar.
- Okuma sırası kodun yazılışından çıkarılır, program çalıştırılmaz. Kararlara göre değişen yollarda en olası ana yolu izler, ötekiler yan yolda kalır.
- C ve C++'ta `#if / #else` bloklarının yalnız ilk dalı gösterilir.

## Dosyalar

| Dosya | İşi |
| --- | --- |
| `index.html` | Sayfanın iskeleti |
| `src/parser.js` | Kaynağı fonksiyonlara ve adımlara ayırır |
| `src/outline.js` | Dosyanın bölüm başlıklarını, dışarı sunduğu işleri ve satır yanındaki açıklamaları bulur |
| `src/langs.js` | Python, Go ve PHP'nin kendine özgü yazımı ve sade anlatımı |
| `src/link.js` | Çağrıları ve dosya bağlarını bulur |
| `src/roles.js` | HTML, CSS, JSON ve Makefile'ın rolünü ve kimin kullandığını bulur |
| `src/explain.js` | Her adımın türünü bulur: hazırlık, karar, tekrar, sonuç |
| `src/plain.js` | Adımları kod işaretleri olmadan, cümleyle anlatır |
| `src/symbols.js` | Bloğun ne iş yaptığını tahmin eder ve sembolünü seçer |
| `src/names.js` | Koddaki adları sade söze çevirir: `findProduct`, "Ürünü bulur" |
| `src/story.js` | Önem, tek cümleler, ana yol, bölgeler ve silik komşular |
| `src/read.js` | Rehberli okuma: durakların sırası, yan yollar, her durağın anlatımı |
| `src/about.js` | Projenin tanıtımı (README) ve arama |
| `src/parts.js` | Büyük dosyanın içini bölümlere ayırır |
| `src/graph.js` | Blokları katmanlara dizer, ok biçimlerini çizer |
| `src/route.js` | Okları blokların çevresinden dolaştırır |
| `src/flow.js` | Adım şemasını kurar ve yerleştirir |
| `src/board.js` | Klasör okuma, gezinme, taşıma, notlar, ayrıntılar |
| `src/page.js` | Bloğun görünüşü, dosya listesi, özet bölmesi |
| `src/style.css` | Bütün görünüm |
| `src/sample.js` | Açılıştaki örnek proje |
| `test/` | Okuyucu testleri, `test/index.html` dosyasını tarayıcıda aç |
