/* Küçük projelerle denemeler: hangi dosya blok olur, malzeme kime bağlanır, okuma hangi sırayla gider. */
const PROJECTS = {
  web: {
    'index.html': `<!DOCTYPE html>
<html><head><title>Sepet sayfası</title><link rel="stylesheet" href="css/stil.css"><link rel="stylesheet" href="css/mobil.css"></head>
<body onload="sepetiYukle()">
<input id="arama" placeholder="Ürün ara">
<button onclick="siparisVer(sepet)">Satın al</button>
<button id="bosalt">Sepeti boşalt</button>
<form id="kupon"><input name="kod"><button type="submit">Uygula</button></form>
<script src="js/api.js"></script><script src="js/sepet.js"></script>
</body></html>`,
    'hakkinda.html': '<html><head><link rel="stylesheet" href="css/stil.css"></head><body><p>Biz kimiz</p></body></html>',
    'css/stil.css': '/* Renkler */\nbody { color: #222; background: #fff }\n/* Düğmeler */\n.btn { color: #FFFFFF }',
    'css/mobil.css': '@media (max-width: 600px) { .btn { width: 100% } }',
    'css/eski.css': 'p { margin: 0 }',
    'js/sepet.js': `const sepet = []; let ayar = {};
async function sepetiYukle() { ayar = await getir('ayarlar.json'); ciz(sepet); }
// Sepeti siparişe çevirir
async function siparisVer(sepet) {
  if (!sepet.length) return uyar('Sepet boş');
  const tutar = tutarHesapla(sepet);
  await gonder(sepet, tutar);
  ciz(sepet);
}
function tutarHesapla(sepet) { let toplam = 0; for (const u of sepet) toplam += u.fiyat; if (toplam < ayar.ucretsizKargo) toplam += ayar.kargoUcreti; return toplam; }
function ciz(sepet) { document.getElementById('liste').innerHTML = sepet.map(u => u.ad).join(''); }
function uyar(mesaj) { alert(mesaj); }
function ara(soz) { ciz(sepet.filter(u => u.ad.includes(soz))); }
document.getElementById('arama').addEventListener('input', e => ara(e.target.value));
document.querySelector('#bosalt').addEventListener('click', () => { sepet.length = 0; ciz(sepet); });
document.querySelector('#kupon').onsubmit = kuponUygula;
function kuponUygula(olay) { olay.preventDefault(); uyar('Tamam'); }`,
    'js/api.js': `async function gonder(sepet, tutar) { const yanit = await fetch('/siparis', { body: JSON.stringify({ sepet, tutar }) }); return yanit; }
async function getir(yol) { const yanit = await fetch(yol); return yanit.json(); }`,
    'ayarlar.json': '{ "kargoUcreti": 40, "ucretsizKargo": 500, "name": "Sepet" }',
    'manifest.json': '{ "name": "Sepet" }'
  },
  c: {
    'Makefile': 'NAME = kabuk\nSRCS = src/main.c src/oku.c\nall: $(NAME)\n$(NAME): $(OBJS)\n\tcc $(OBJS) -o $(NAME)\nclean:\n\trm -f $(OBJS)\nfclean: clean\n\trm -f $(NAME)\nre: fclean all\n.PHONY: all clean fclean re\n',
    'src/main.c': 'int dongu(char **envp)\n{\n\tchar *satir;\n\twhile (1)\n\t{\n\t\tsatir = satir_al();\n\t\tif (!satir)\n\t\t\tbreak ;\n\t\tcalistir(bol(satir), envp);\n\t}\n\treturn (0);\n}\nint main(int argc, char **argv, char **envp)\n{\n\treturn (dongu(envp));\n}',
    'src/oku.c': 'char *satir_al(void)\n{\n\treturn (readline("$ "));\n}\nchar **bol(char *satir)\n{\n\tchar **out;\n\tout = malloc(8);\n\twhile (*satir)\n\t\tsatir++;\n\treturn (out);\n}\nint calistir(char **parca, char **envp)\n{\n\tif (!parca)\n\t\treturn (1);\n\treturn (execve(parca[0], parca, envp));\n}',
    'bonus/main_bonus.c': 'int main(void)\n{\n\tcalistir(bol("a"), 0);\n\tcalistir(bol("b"), 0);\n\treturn (0);\n}'
  },
  py: {
    'main.py': 'import json\nfrom rapor import raporla\n\ndef ayar_oku():\n    with open("config.json") as f:\n        return json.load(f)\n\ndef main():\n    ayar = ayar_oku()\n    raporla(ayar["klasor"])\n\nif __name__ == "__main__":\n    main()\n',
    'rapor.py': 'def raporla(klasor):\n    metin = open("sablon.html").read()\n    print(metin, klasor)\n',
    'config.json': '{ "klasor": "veri", "eski": 1 }', 'sablon.html': '<h1>{{ toplam }}</h1>'
  },
  react: {
    'index.html': '<div id="root"></div><script type="module" src="/src/main.tsx"></script>', 'package.json': '{ "name": "x", "scripts": { "dev": "vite" } }',
    'src/main.tsx': "import App from './App';\nimport './stil.css';\ncreateRoot(document.getElementById('root')!).render(<App />);",
    'src/App.tsx': "import { useGorev } from './useGorev';\nexport default function App() {\n  const { gorevler, gorevEkle, gorevSil: sil } = useGorev();\n  const ekle = () => { gorevEkle('yeni'); };\n  return <ul onClick={ekle}>{gorevler.map(g => <li onClick={() => sil(g.id)}>{g.ad}</li>)}</ul>;\n}",
    'src/useGorev.ts': "import { useState } from 'react';\nexport function useGorev() {\n  const [gorevler, setGorevler] = useState([]);\n  function gorevEkle(ad: string) { setGorevler([...gorevler, { ad }]); }\n  const gorevSil = (id: number) => setGorevler(gorevler.filter(g => g.id !== id));\n  return { gorevler, gorevEkle, gorevSil };\n}",
    'src/stil.css': 'body { color: tomato }'
  },
  flask: {
    'app.py': 'from flask import Flask, render_template, request\nfrom db import ekle_db, hepsi\napp = Flask(__name__)\n\n@app.route("/")\ndef anasayfa():\n    return render_template("index.html", liste=hepsi())\n\n@app.route("/ekle", methods=["POST"])\ndef ekle():\n    ekle_db(request.form["ad"])\n    return "tamam"\n\nif __name__ == "__main__":\n    app.run()\n',
    'db.py': 'def baglan():\n    return sqlite3.connect("v.db")\n\ndef hepsi():\n    return baglan().execute("select").fetchall()\n\ndef ekle_db(ad):\n    baglan().execute("insert", (ad,))\n',
    'templates/index.html': '<link rel="stylesheet" href="/static/stil.css"><p>{{ liste }}</p>', 'static/stil.css': 'p { color: red }'
  },
  loop: { // birbirini ve kendini çağıranlar
    'a.js': "import { b } from './b.js';\nexport function a(n) { if (n) return b(n - 1); return a(n + 1); }\na(3);",
    'b.js': "import { a } from './a.js';\nimport { c } from './c.js';\nexport function b(n) { const x = a(n); return c(x); }",
    'c.js': "import { a } from './a.js';\nimport { b } from './b.js';\nexport function c(n) { try { return b(n); } catch (e) { return a(e); } }"
  },
  shared: { // aynı dosyayı kullanan çok, adı aynı olan iki dosya var
    'main.js': "import dil from './dil.json';\nimport { x } from './x.js';\nfunction basla() { console.log(dil.selam, dil.veda, dil.selam); x(); }\nbasla();",
    'x.js': "import dil from './dil.json';\nexport function x() { return dil.selam; }", 'dil.json': '{ "selam": "Merhaba", "veda": "Hoşça kal" }',
    'uzak/oku.js': "export function oku() { return fetch('liste.json'); }", 'p/liste.json': '[1]', 'q/liste.json': '[2]'
  },
  vendor: {
    'araclar/_vendor/dev/__main__.py': 'def a():\n    b()\n    c()\ndef b():\n    c()\ndef c():\n    d()\ndef d():\n    print(1)\nif __name__ == "__main__":\n    a()\n', 'araclar/__main__.py': 'def kur():\n    print("kur")\n    hazirla()\ndef hazirla():\n    print("hazir")\nif __name__ == "__main__":\n    kur()\n'
  }
};

function projectOf(o) { // board.js'teki yüklemenin aynısı, dosya okumadan
  const all = Object.entries(o), code = all.filter(([p]) => Object.hasOwn(EXT, extOf(p))).map(([p, s]) => parse(p, s, EXT[extOf(p)])), mats = all.filter(([p]) => matKind(p)).map(([path, src]) => ({ path, src, kind: matKind(path) }));
  code.push(...pagesOf(code, mats.filter(m => m.kind === 'html'))); const P = link(code); tieMats(P, mats); return P;
}

/* Kayıtlı yerler: proje değişince bloklar ve bölgeler birbirinin üstüne binmemeli. */
function placeTests(ok, same) {
  const board = (names, links = [], grown = '') => { // klasör/dosya adlarından ölçüsü belli küçük bir tahta; grown: boyu uzayan blok
    const nodes = names.map((s, i) => ({ key: 'f:' + s, dir: s.split('/')[0], w: 200 + i % 3 * 40, h: 100 + i % 2 * 30 + (s === grown ? 400 : 0), at: i, level: 2 })), dirs = [...new Set(nodes.map(n => n.dir))], zones = dirs.map(d => ({ key: 'z:' + d, name: d, nodes: nodes.filter(n => n.dir === d) })), find = s => nodes.find(n => n.key === 'f:' + s);
    const S = { nodes, zones, edges: links.map(([a, b]) => ({ a: find(a), b: find(b), main: true, pull: 1, names: new Set })).filter(e => e.a && e.b), find }; S.down = Story.place(S, 1200, 800).down; for (const n of nodes) { n.x = Math.round(n.x); n.y = Math.round(n.y); } return S;
  };
  const save = (S, sizes = true) => Object.fromEntries(S.nodes.map(n => [n.key, sizes ? [n.x, n.y, n.w, n.h] : [n.x, n.y]])), back = (S, at) => Story.recall(S, at, 1200, 800), moved = (S, at) => S.nodes.filter(n => at[n.key] && (at[n.key][0] !== n.x || at[n.key][1] !== n.y)).length;
  const A = ['src/a', 'src/b', 'src/c', 'src/d', 'src/e', 'test/x', 'test/y'], L = [['src/a', 'src/b'], ['src/a', 'src/c'], ['src/b', 'src/d'], ['src/c', 'src/e'], ['test/x', 'src/a'], ['test/x', 'test/y']], old = board(A, L); same('yerler: otomatik düzende karışıklık yok', Story.mess(old), '0'); { const e = old.find('src/e'), { x, y } = e, free = [[600, 0], [-600, 0], [0, -600], [0, 600]].find(([a, b]) => { e.x = x + a; e.y = y + b; return !Story.mess(old); }); ok('yerler: blok boş bir yere taşındı', !!free, free); } const at = save(old);
  { const S = board(A, L); same('yerler: proje aynıysa hepsi bıraktığın yerde', [back(S, at), moved(S, at), Story.mess(S)], 'true,0,0'); }
  { const S = board([...A, 'src/f'], [...L, ['src/a', 'src/f']]); same('yerler: bir dosya eklenince eskiler yerinde, bölgeler ayrı', [back(S, at), moved(S, at), Story.mess(S)], 'true,0,0'); }
  { const S = board([...A, 'arac/k'], [...L, ['arac/k', 'src/a']]); same('yerler: yeni klasör boş yere oturur', [back(S, at), Story.mess(S)], 'true,0'); }
  { const S = board(A.slice(1), L); same('yerler: bir dosya silinince gerisi yerinde', [back(S, at), moved(S, at), Story.mess(S)], 'true,0,0'); }
  { const S = board([...A, 'src/f', 'src/g', 'test/z', 'kok/m', 'kok/n'], L); same('yerler: çok dosya eklenince harita yeniden dizilir', [back(S, at), Story.mess(S)], 'false,0'); }
  { const S = board(A, L, 'src/b'); back(S, at); same('yerler: büyüyen blok komşusunu örtmez', Story.mess(S), '0'); }
  { const S = board(A, L); const y = S.find('test/y'), all = S.nodes.filter(n => n !== y); y.x = Math.max(...all.map(n => n.x + n.w)) + 40; y.y = Math.max(...all.map(n => n.y + n.h)) + 40; const x = S.find('test/x'); x.x = Math.min(...all.map(n => n.x)) - 300; x.y = Math.min(...all.map(n => n.y)) - 200; const bad = Story.mess(S), T = board(A, L), U = board(A, L); ok('yerler: karışık düzen kuruldu', bad > 0, bad); same('yerler: elle karıştırılan düzene dokunulmaz', [back(T, save(S)), moved(T, save(S)), Story.mess(T)], 'true,0,' + bad); back(U, save(S, false)); same('yerler: eski sürümden kalan karışık kayıt toparlanır', Story.mess(U), '0'); }
  { const S = board(A, L), [s, t] = S.zones; const dx = s.nodes[0].x + 30 - t.nodes[0].x, dy = s.nodes[0].y + 40 - t.nodes[0].y; for (const n of t.nodes) { n.x += dx; n.y += dy; } const bad = Story.mess(S); Story.slide(t, S); ok('yerler: bölge başka bölgenin üstüne bırakılamaz', bad > 0 && !Story.mess(S), [bad, Story.mess(S)]); }
}

function projectTests(ok, same) {
  const P = Object.fromEntries(Object.entries(PROJECTS).map(([k, o]) => [k, projectOf(o)])), fn = (p, n) => p.files.flatMap(f => f.fns).find(f => f.name === n), to = (p, n) => [...(fn(p, n)?.out.keys() || [])].map(f => f.name).join();
  const mods = p => p.mods.map(m => m.name).sort().join(), tag = p => p.mats.map(m => `${m.name}>${m.owner.name}`).sort().join(), mat = (p, n) => p.mats.find(m => m.name === n), reads = (m, k) => (aboutMat(m).rows.find(r => r[0] === k)?.[2] || []).map(f => f.name).join(), path = p => Read.path(p).map(s => Read.nameFn(s.f)).join(' > ');

  /* --- rol: iş yapan blok, malzeme etiket, bağsız olan hiçbiri --- */
  same('web: kod çalıştıran sayfa blok olur, çalıştırmayan olmaz', mods(P.web), 'api.js,index.html,sepet.js');
  same('web: malzemeler kullananın etiketi', tag(P.web), 'ayarlar.json>sepet.js,mobil.css>index.html,stil.css>index.html');
  ok('web: bağı olmayan css ve json bağlanmaz', !mat(P.web, 'eski.css') && !mat(P.web, 'manifest.json'), tag(P.web));
  same('web: onclick', to(P.web, '"Satın al" düğmesi'), 'siparisVer'); same('web: yazma kutusu', to(P.web, '"Ürün ara" kutusu'), 'ara'); same('web: form', to(P.web, '"Uygula" formu'), 'kuponUygula');
  same('web: koddan bağlanan düğme', to(P.web, '"Sepeti boşalt" düğmesi'), '"Sepeti boşalt" düğmesinin işi'); same('web: sayfa yüklenince', to(P.web, 'Sayfa yüklenince'), 'sepetiYukle');
  same('web: başlık sayfanın adından', P.web.mods.find(m => m.name === 'index.html').doc, 'Sepet sayfası');
  same('json: bilgiyi okuyan fonksiyon', reads(mat(P.web, 'ayarlar.json'), 'kargoUcreti'), 'tutarHesapla'); same('json: her yerde geçen ad bağ sayılmaz', reads(mat(P.web, 'ayarlar.json'), 'name'), '');
  same('css: renkler, iki yazılışı olan bir kez', aboutMat(mat(P.web, 'stil.css')).colors.join(), '#ffffff,#222222'); same('css: bölümler', aboutMat(mat(P.web, 'stil.css')).rows.map(r => r[0]).join(), 'Renkler,Düğmeler'); ok('css: dar ekran', /dar ekran/.test(aboutMat(mat(P.web, 'mobil.css')).lines[0]), aboutMat(mat(P.web, 'mobil.css')).lines[0]);
  same('Makefile: derlediği programa bağlanır', tag(P.c), 'Makefile>main.c'); same('Makefile: komutlar', aboutMat(P.c.mats[0]).rows.map(r => r[0]).join(), 'make,make clean,make fclean,make re'); same('Makefile: ürettiği program', aboutMat(P.c.mats[0]).rows[0][1], 'kabuk programını üretir');
  same('py: açılan dosyalar', tag(P.py), 'config.json>main.py,sablon.html>rapor.py'); same('py: ayar["klasor"]', reads(mat(P.py, 'config.json'), 'klasor'), 'main'); same('py: okunmayan bilgi', reads(mat(P.py, 'config.json'), 'eski'), '');
  same('react: boş sayfa etiket olur, package.json yalnız sayılır', tag(P.react), 'index.html>main.tsx,stil.css>main.tsx'); same('flask: kalıbın stili de bağlanır', tag(P.flask), 'index.html>app.py,stil.css>app.py');
  same('ortak dosya: etiketi yalnız en çok kullananda', tag(P.shared), 'dil.json>main.js'); same('ortak dosya: kullananların hepsi bilinir', mat(P.shared, 'dil.json').users.size, '2'); ok('aynı adlı iki dosyadan hangisi belli değilse bağ yok', !P.shared.mats.some(m => m.name === 'liste.json'), tag(P.shared));
  same('react: geri verilen iş, { gorevEkle } = useGorev()', to(P.react, 'ekle'), 'gorevEkle'); ok('react: adı değiştirilen iş', to(P.react, 'App').includes('gorevSil'), to(P.react, 'App'));

  /* --- okuma sırası --- */
  same('okuma: web', path(P.web), 'Sayfa açılınca > sepetiYukle > getir > ciz > "Ürün ara" kutusu > ara > "Satın al" düğmesi > siparisVer > tutarHesapla > gonder > "Uygula" formu > kuponUygula');
  same('okuma: C, çalışma sırası', path(P.c), 'main > dongu > satir_al > bol > calistir'); same('okuma: asıl program bonustan önce', Read.entry(P.c).file.path, 'src/main.c'); same('okuma: gömülü kütüphaneden başlamaz', Read.entry(P.vendor).file.path, 'araclar/__main__.py');
  same('okuma: iç içe çağrıda önce içteki', Read.kids(fn(P.c, 'dongu')).map(f => f.name).join(), 'satir_al,bol,calistir'); same('okuma: birbirini çağıranlarda biter', path(P.loop), 'a.js açılınca > a > b > c');
  same('okuma: site, kendiliğinden çalışanlarla sürer', path(P.flask), 'anasayfa > hepsi > baglan > ekle > ekle_db'); same('okuma: ne zaman çalıştığı', Read.ends(fn(P.flask, 'ekle'), 0), 'Siteye "/ekle" isteği gelince');
  for (const [k, p] of Object.entries(P)) { const r = Read.path(p), all = new Set(r.map(s => s.f)); ok(`okuma: ${k}, her durak bir kez`, r.length && all.size === r.length, r.length); ok(`okuma: ${k}, her durağa bilinen bir yerden gelinir`, r.every((s, i) => !s.from || r.findIndex(x => x.f === s.from) < i), path(p)); }
  { const f = fn(P.web, 'siparisVer'), main = Read.path(P.web).map(s => s.f), side = Read.kids(f).filter(k => !main.includes(k)); same('yan yol: ana yolda olmayanlar', side.map(f => f.name).join(), 'uyar'); const r = Read.route(side[0], new Set(main)); ok('yan yol: ana yolun duraklarını yinelemez', r.every(s => s.f === side[0] || !main.includes(s.f)), r.length); same('giden: daha önce okunan da yazılır', Read.goes(f, main).map(f => f.name).join(), 'tutarHesapla,gonder,ciz'); }
  same('geri verdiği: baştaki erken çıkış sonuç sayılmaz', Read.gives(fn(P.web, 'tutarHesapla')), 'toplam'); same('geri verdiği: hiç yok', Read.gives(fn(P.web, 'ciz')), ''); same('kullandığı: okuduğu bilgiler', Read.uses(fn(P.web, 'tutarHesapla'), false).map(u => `${u.mat.name} ${u.note}`).join(), 'ayarlar.json kargoUcreti, ucretsizKargo');
  { const n = 1500, src = Array.from({ length: n }, (_, i) => `function f${i}(x) { f${(i * 7 + 1) % n}(x); f${(i * 3 + 2) % n}(x); f${(i + 1) % n}(x); return x; }`).join('\n') + '\nfunction main() { f0(1); }\nmain();', p = projectOf({ 'main.js': src }), t = performance.now(), r = Read.path(p), ms = performance.now() - t; ok('okuma: 1500 iş, birbirine dolanmış, kısa ve hızlı', r.length > 3 && r.length <= 16 && ms < 1500, `${r.length} durak, ${Math.round(ms)} ms`); }
  placeTests(ok, same); talkTests(ok, same); plainTests(ok, same); const L = Read.steps(fn(P.web, 'siparisVer')).list; same('adımlar: kısa çıkış tek satır', L[0].html.replace(/<[^>]+>/g, ''), 'Sepet boşsa uyar işini çalıştırır ve biter');
}

/* Anlatım: bağlar, dosya açıklamaları, addan çıkan cümleler, README, arama ve büyük dosyaların bölümleri. */
const MASA = {
  'README.md': '# Masa\n\n[![rozet](x.svg)](y)\n\nNotları **duvara asan** küçük bir uygulama. Kurulum gerekmez.\n\n## Kurulum\n\nnpm install',
  'index.html': '<html><head><title>Masa</title></head><body><button data-do="kaydet">Kaydet</button><button data-do="sil">Sil</button><div id="duvar"></div><script src="js/pano.js"></script><script src="js/masa.js"></script></body></html>',
  'js/pano.js': `/* Pano: notları tutar ve sıralar. */
const Pano = (() => {
  const kisa = s => s.slice(0, 9);
  const liste = [];

  /* ---------- notlar ---------- */
  function ekle(not) { liste.push(kisa(not)); return liste.length; }
  function sil(i) { liste.splice(i, 1); }
  function findNote(id) { return liste.find(n => n.id === id); }
  function isEmpty() { return !liste.length; }
  return { ekle, sil, findNote, isEmpty };
})();`,
  'js/masa.js': `const duvar = document.getElementById('duvar');
const DO = { kaydet: () => saveNotes(duvar.value), sil: () => Pano.sil(0) };
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do]?.(); });
function saveNotes(metin) { const sira = Pano.ekle(metin); drawBoard(sira); }
function drawBoard(sira) { duvar.textContent = sira; } // duvarı baştan çizer
function start() { loadNotes(); drawBoard(0); }
function loadNotes() { return fetch('/notlar').then(r => r.json()); }
start();`
};
/* adımların sade cümleleri: her dilden küçük bir iş, satır satır ne dediği */
const SOZ = {
  'a.js': [`function siparis(cart, user) {
  if (!cart.items.length) return { ok: false };
  const product = findProduct(cart.items[0]);
  if (!product) throw new Error('Ürün yok');
  let total = 0;
  for (const item of cart.items) {
    if (item.price > 100 && item.stock) total += item.price;
    else continue;
  }
  document.querySelector('#kaydet').hidden = true;
  a = b = null;
  try { save(cart); } catch (e) { console.error('Kayıt olmadı'); }
  const adlar = cart.items.filter(x => x.active).map(x => x.name);
  return total > 0 ? adlar : null;
}
function findProduct(id) { return id; }
function save(cart) { return cart; }`, `Sepetin öğeleri boşsa burada biter, sonuç: ok hayır
Ürünü bulur (findProduct)
Ürün yoksa hata verir: “Ürün yok”
Toplamı 0 yapar
Sepetin öğeleri içindeki her öğe için sırayla:
  Öğenin fiyatı > 100 ve öğenin stoku varsa toplam üzerine öğenin fiyatını ekler
  Değilse sıradakine geçer
Sayfadaki “#kaydet” parçasını gizler
a ve b değerlerini boş yapar
Şunları dener:
  Sepeti kaydeder (save)
Hata olursa ekrana yazar: “Kayıt olmadı”
Sepetin öğeleri içinden active değeri evet olanların adını alır, sonuca adlar der
Sonuç: toplam > 0 ise adlar, değilse boş`],
  'b.js': [`function sec(status, el) {
  switch (status) { case 'yeni': case 'bekliyor': basla(); break; default: return; }
  fetch('/api').then(r => r.json());
  el.onclick = () => basla();
  localStorage.setItem('ad', status);
  const n = status === 'eski' ? 1 : 2;
  return JSON.parse(status);
}
function basla() { return 1; }`, `Durumu şunlarla karşılaştırır:
  “yeni” veya “bekliyor” ise basla işini çalıştırır
  Hiçbiri değilse burada biter
“/api” adresinden bilgi ister, bitince yapılacak işi belirler
el tıklanınca yapılacak işi belirler
Durumu tarayıcıda “ad” adıyla saklar
Durum “eski” ise n değeri 1 olur, değilse 2 olur
Durumun içindeki bilgiyi çözer, sonucu verir`],
  'a.py': [`def yukle(path, users):
    assert path, "yol gerek"
    if path is None or not users:
        return []
    with open(path) as f:
        data = json.load(f)
    for user in users:
        print("Merhaba %s" % user.name)
    self._state = "hazir"
    raise ValueError("Bozuk dosya")
`, `Dosya yolu var mı diye denetler, uymazsa hata verir
Dosya yolu yok veya kullanıcılar yoksa burada biter, sonuç: boş liste
Dosyayı açar, buna f der, işi bitince bırakır:
  f değerinin içindeki bilgiyi çözer, sonuca veri der
Kullanıcılar içindeki her kullanıcı için sırayla:
  Ekrana yazar: “Merhaba …”
_state değerini “hazir” yapar
Hata verir: “Bozuk dosya”`],
  'a.cs': [`class A { int Bul(List<int> list, string name) { if (string.IsNullOrEmpty(name)) return -1; foreach (var x in list) { if (x == 3) { Console.WriteLine("buldu"); break; } } var user = new User(name); user.Age = 5; return list.Count; } }`, `Ad boşsa burada biter, sonuç: −1
Liste içindeki her x için sırayla:
  x 3 ise:
    Ekrana yazar: “buldu”
    Döngüden çıkar
Yeni bir kullanıcı oluşturur
Kullanıcının yaşını 5 yapar
Sonuç: listenin uzunluğu`],
  'a.cpp': [`int topla(std::vector<int>& list, char* name) { char ad[8]; int total = 0; for (int i = 0; i < list.size(); i++) { total += list[i]; } if (name == nullptr) { return 0; } delete name; std::cout << "bitti" << std::endl; return total; }`, `ad için yer açar
Toplamı 0 yapar
Liste içindeki her öğe için sırayla:
  Toplam üzerine liste içindeki sıradaki öğeyi ekler
Ad yoksa burada biter, sonuç: 0
Adı siler
Ekrana yazar: “bitti”
Sonuç: toplam`],
  'a.go': [`package main
func Oku(path string, users []string) (string, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	defer kapat(path)
	for _, user := range users {
		fmt.Println("Merhaba", user)
	}
	users = append(users, path)
	return string(data), nil
}
func kapat(p string) {}
`, `Dosyayı okur, sonuca veri der
Hata varsa burada biter, sonuç: boş yazı ve hata
Buradan çıkarken kapat işini çalıştırır
Kullanıcılar içindeki her kullanıcı için sırayla:
  Ekrana yazar: “Merhaba” ve kullanıcı
Dosya yolunu kullanıcılara ekler
Sonuç: verinin yazı hâli ve boş`],
  'a.php': [`<?php
function giris($user, $password) {
  if (empty($user)) { return false; }
  $_SESSION['user'] = $user;
  echo 'Merhaba';
  foreach ($user as $key => $value) { kaydet($value); }
  return $password === 'gizli';
}
function kaydet($x) { return $x; }
`, `Kullanıcı boşsa burada biter, sonuç: hayır
Oturum içindeki “user” değerini kullanıcı yapar
Ekrana yazar: “Merhaba”
Kullanıcı içindeki her anahtar ve değer için sırayla:
  kaydet işini çalıştırır
Sonuç: parola “gizli” mi, evet ya da hayır`]
};
const sade = h => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
function plainTests(ok, same) {
  for (const [path, [src, want]] of Object.entries(SOZ)) { const f = projectOf({ [path]: src }).files[0].fns.find(f => f.kind !== 'top'), got = Read.steps(f).list.map(x => '  '.repeat(x.d) + sade(x.html)), w = want.split('\n'); w.forEach((s, i) => same(`cümle: ${path} ${i + 1}`, got[i] ?? '(yok)', s)); same(`cümle: ${path} satır sayısı`, got.length, String(w.length)); }
  /* --- kod gizlenir ama kaybolmaz, adlar tıklanır --- */
  { const p = projectOf({ 'a.js': SOZ['a.js'][0] }), f = p.files[0].fns.find(f => f.name === 'siparis'), l = Read.steps(f).list, find = p.files[0].fns.find(f => f.name === 'findProduct'); ok('cümle: asıl kod satırın üstünde durur', l[1].code === 'const product = findProduct(cart.items[0])', l[1].code); ok('cümle: çalıştırılan işe gidilir', l[1].html.includes(`data-fn="${find.id}"`), l[1].html); }
  { const p = projectOf({ 'a.js': 'function f(x) { return x["<img>"] + `<b>${x}</b>`; }' }), h = Read.steps(p.files[0].fns.find(f => f.name === 'f')).list.map(x => x.html + (x.code || '')).join(''), d = document.createElement('div'); d.innerHTML = Read.rows(Read.steps(p.files[0].fns.find(f => f.name === 'f')).list); ok('cümle: koddaki işaretler sayfayı bozmaz', !d.querySelector('img, b'), h); }
  { const f = projectOf({ 'a.js': 'function f(x) {\n  function ic(y) { return y; }\n  return ic(x);\n}' }).files[0].fns.find(f => f.name === 'f'); same('cümle: iç iş adıyla anılır', sade(Read.steps(f).list[0].html), 'ic işini tanımlar'); }
  /* --- rastgele satırları koduyla karşılaştırınca çıkan yanlışlar --- */
  { const one = (path, src, k = 0) => sade(Read.steps(projectOf({ [path]: src }).files[0].fns.find(f => f.kind !== 'top')).list[k].html); same('cümle: !0 evet demektir', one('a.js', 'function f(x) { return !0; }'), 'Sonuç: evet'); same('cümle: void 0 boş demektir', one('a.js', 'function f(user) { if (user === void 0) return 1; return 2; }'), 'Kullanıcı yoksa burada biter, sonuç: 1'); same('cümle: assert içindeki mesaj şart değildir', one('a.cpp', 'int f(int id) { assert(id <= 5 && "Invalid ID"); return id; }'), 'Kimlik ≤ 5 mi diye denetler, uymazsa hata verir'); same('cümle: os.path.join yazı birleştirmez', one('a.py', 'def f(path):\n    path = os.path.join(path, "log")\n    return path\n'), 'Dosya yolunu birleştirir'); ok('cümle: JS\'teki list, Python\'ınki değildir', !/listeye çevirir/.test(one('a.js', 'function f(q) { list(q); }')), one('a.js', 'function f(q) { list(q); }')); }
  /* --- uzun işler toplanır --- */
  { const src = `function uzun(a) {\n${Array.from({ length: 5 }, (_, i) => `  if (a > ${i}) {\n${Array.from({ length: 5 }, (_, j) => `    adim${j}(a);`).join('\n')}\n  }`).join('\n')}\n}\n${Array.from({ length: 5 }, (_, j) => `function adim${j}(a) { return a; }`).join('\n')}`, f = projectOf({ 'a.js': src }).files[0].fns.find(f => f.name === 'uzun'), l = Read.steps(f).list, d = document.createElement('ol'), seen = () => [...d.children].filter(x => !x.hidden).length; d.innerHTML = Read.rows(l); same('toplama: önce ana hat', `${l.length} ${seen()}`, '30 5'); const b = d.querySelector('[data-fold]'); same('toplama: düğme kaç adım olduğunu söyler', b?.textContent, '5 adımı göster'); Read.fold(b); same('toplama: açılınca yalnız o bölüm', seen(), '10'); Read.fold(b); same('toplama: yeniden toplanır', seen(), '5'); }
  { const f = projectOf({ 'a.js': `function duz(a) {\n${Array.from({ length: 40 }, (_, i) => `  adim(a, ${i});\n  a.x${i} = ${i};`).join('\n')}\n}\nfunction adim(a) { return a; }` }).files[0].fns.find(f => f.name === 'duz'), l = Read.steps(f).list, d = document.createElement('ol'), seen = () => [...d.children].filter(x => !x.hidden).length; d.innerHTML = Read.rows(l); same('toplama: düz uzayan işin sonu', seen(), '25'); Read.fold(d.querySelector('[data-rest]')); same('toplama: kalanı açılır', seen(), String(l.length)); }
}
function talkTests(ok, same) {
  const P = projectOf(MASA), F = P.files.flatMap(f => f.fns), fn = n => F.find(f => f.name === n), mod = n => P.mods.find(m => m.name === n), calls = n => [...fn(n).out.keys()].map(f => f.name).sort().join();
  /* --- bağlar --- */
  same('demet: Pano.ekle dosyalar arası bulunur', calls('saveNotes'), 'drawBoard,ekle'); ok('demet: dosyalar arası ok', mod('masa.js').out.has(mod('pano.js')) && !mod('pano.js').out.has(mod('masa.js')), [...mod('masa.js').out.keys()].map(m => m.name));
  ok('sayfa: data-do düğmesi işine bağlanır', [...fn('"Kaydet" düğmesi').out.keys()].some(f => f.file.path === 'js/masa.js'), calls('"Kaydet" düğmesi'));
  /* --- açıklamalar --- */
  same('açıklama: baştaki söz dosyanındır', Story.first(Story.docOf(mod('pano.js'))), 'Pano: notları tutar ve sıralar'); same('açıklama: başlık çizgisi fonksiyonu anlatmaz', fn('ekle').doc, ''); same('açıklama: satır sonundaki söz', fn('drawBoard').doc, 'Duvarı baştan çizer');
  /* --- addan çıkan cümle --- */
  same('addan: findNote', Names.gloss(fn('findNote')), 'Notu bulur'); same('addan: loadNotes', Names.gloss(fn('loadNotes')), 'Notları yükler'); same('addan: tek sözcük adıyla yazılır', Read.headline({ ...fn('start'), name: 'save' }), 'save: kaydeder'); same('addan: ne üzerinde çalıştığı girdisinden', Read.headline(fn('ekle')), 'Notu ekler');
  ok('geri verdiği: bulduğu öğe evet ya da hayır değildir', !/evet/.test(Read.gives(fn('findNote'))), Read.gives(fn('findNote'))); ok('geri verdiği: evet ya da hayır', /evet/.test(Read.gives(fn('isEmpty'))), Read.gives(fn('isEmpty')));
  /* --- adımlar: virgüllü atama --- */
  { const p = projectOf({ 'a.js': 'function hesapla(x) { const a = topla(x), b = carp(a), c = [1, 2]; return a + b + c.length; }\nfunction topla(x) { return x + 1; }\nfunction carp(x) { return x * 2; }' }), l = Read.steps(p.files[0].fns.find(f => f.name === 'hesapla')).list.map(x => x.html.replace(/<[^>]+>/g, '')); same('adımlar: virgüllü atama ayrı adımlar olur', l.length, '4'); ok('adımlar: içteki virgül bölmez', l.some(x => /^1 ve 2 /.test(x)), l); }
  { const p = projectOf({ 'a.js': 'function kur(x) {\n  const n = x.length;\n  const { ad, yas } = x;\n  const s = new Set;\n  const kutu = [];\n  return bitir(kutu);\n}\nfunction bitir(k) { return k; }' }), l = Read.steps(p.files[0].fns.find(f => f.name === 'kur')).list.map(x => x.html.replace(/<[^>]+>/g, '')); same('adımlar: peş peşe hazırlık tek satır', l[0], 'Hazırlık: n, ad, yaş, s ve kutu'); same('adımlar: gerisi yerinde', l.length, '2'); }
  /* --- proje tanıtımı ve arama --- */
  const readme = About.readmeOf(Object.keys(MASA).map(path => ({ path }))), of = About.of(P, { path: 'README.md', src: MASA['README.md'] }, P.mats); ok('README bulunur', (readme?.path || readme) === 'README.md', JSON.stringify(readme)); same('README: ilk gerçek paragraf', of.text, 'Notları duvara asan küçük bir uygulama. Kurulum gerekmez.');
  ok('README yoksa başka yerden', !About.of(P, null, P.mats)?.from?.includes('README'), JSON.stringify(About.of(P, null, P.mats)));
  const find = s => About.find(P, s).map(r => r.x.name); same('arama: addan', find('saveNotes')[0], 'saveNotes'); ok('arama: açıklamadan', find('duvarı çiz').includes('drawBoard'), find('duvarı çiz')); ok('arama: yaptığı işten', find('not bul').includes('findNote'), find('not bul')); ok('arama: düğmeden', find('kaydet').includes('"Kaydet" düğmesi'), find('kaydet')); same('arama: olmayan', find('uzay gemisi').length, '0');
  /* --- büyük dosyanın bölümleri --- */
  const many = (h, a, n) => `/* ---------- ${h} ---------- */\n` + Array.from({ length: n }, (_, i) => `function ${a}${i}(x) { return ${a}${(i + 1) % n}(x); }`).join('\n'), part = o => { const p = projectOf(o); return [p, Parts.of(p.mods[0])]; };
  { const [p, l] = part({ 'a.js': [many('okuma: dosyayı açar', 'oku', 14), many('çizim', 'ciz', 14), many('kayıt', 'yaz', 12)].join('\n\n') }); same('bölüm: başlıklardan', l?.map(x => `${x.name} ${x.fns.length}`).join(), 'Okuma 14,Çizim 14,Kayıt 12'); same('bölüm: başlıktaki açıklama', l && Parts.say(l[0]), 'Dosyayı açar'); same('bölüm: fonksiyonun bölümü', Parts.at(p.mods[0], p.files[0].fns.find(f => f.name === 'ciz3'))?.name, 'Çizim'); }
  { const cls = (c, n) => `class ${c} {\n${Array.from({ length: n }, (_, i) => `  is${i}() { return this.is${(i + 1) % n}(); }`).join('\n')}\n}`, [, l] = part({ 'a.js': [cls('Araba', 12), cls('Yol', 12), cls('Harita', 12)].join('\n') }); same('bölüm: başlık yoksa sınıflardan', l?.map(x => x.name).join(), 'Araba,Yol,Harita'); }
  { const g = (a, n) => Array.from({ length: n }, (_, i) => i ? `function ${a}${i}(x) { return x + ${i}; }` : `function ${a}0(x) { ${Array.from({ length: n - 1 }, (_, j) => `x = ${a}${j + 1}(x);`).join(' ')} return x; }`).join('\n'), [p, l] = part({ 'a.js': [g('oku', 15), g('ciz', 15), g('yaz', 15)].join('\n') }); same('bölüm: hiçbiri yoksa çağrılardan', l?.reduce((s, x) => s + x.fns.length, 0), '45'); ok('bölüm: çağrılan çağıranın yanında', l && ['oku', 'ciz', 'yaz'].every(a => { const f = n => p.files[0].fns.find(f => f.name === a + n); return Parts.at(p.mods[0], f(0)) === Parts.at(p.mods[0], f(9)); }), l?.map(x => x.name + ' ' + x.fns.length)); }
  { const [, l] = part({ 'a.js': many('tek', 'is', 12) }); ok('bölüm: küçük dosya bölünmez', l === null, l); }
  /* --- okuma dosyalara yayılır --- */
  { const o = { 'main.js': "import { oku } from './oku.js'; import { ciz } from './ciz.js'; import { yaz } from './yaz.js';\nfunction main() { const v = oku('a'); ciz(v); yaz(v); }\nmain();", 'ciz.js': 'export function ciz(v) { renk(v); return v; }\nfunction renk(v) { return v + 1; }', 'yaz.js': 'export function yaz(v) { sakla(v); return v; }\nfunction sakla(v) { localStorage.x = v; }', 'oku.js': 'export function oku(x) { ' + Array.from({ length: 30 }, (_, i) => `x = adim${i}(x);`).join(' ') + ' return x; }\n' + Array.from({ length: 30 }, (_, i) => `function adim${i}(x) { if (x > ${i}) { x = x * ${i + 2}; } else { x = x - ${i}; } return x + ${i}; }`).join('\n') }, r = Read.path(projectOf(o)), c = new Set(r.map(s => s.f.file.path)); ok('okuma: tek dosyaya saplanmaz', c.size === 4 && r.length <= 16, [...c, r.length]); }
}
