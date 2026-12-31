/* Blokların sembolleri: her blok ne iş yaptığına göre kendiliğinden işaretlenir.
   Tahmin addan, açıklama satırından, klasör adından ve kodun içinden puan toplar. */
const FAMILY = { flow: 'Akış', out: 'Dış dünya', data: 'Bilgi', work: 'İş', guard: 'Denetim' };

const SYM = { // aile, ad, tek cümlelik anlamı, çizim (24x24)
  start: ['flow', 'Başlangıç', 'Programı başlatır', '<path d="M8 5.2v13.6L18.8 12z"/>'],
  manage: ['flow', 'Yönetim', 'Başka parçaları sırayla çalıştırır', '<circle cx="5" cy="12" r="2.2"/><circle cx="18.5" cy="5.5" r="2.2"/><circle cx="18.5" cy="12" r="2.2"/><circle cx="18.5" cy="18.5" r="2.2"/><path d="M7.2 12h9.1M11.5 12V7.5q0-2 2-2h2.8M11.5 12v4.5q0 2 2 2h2.8"/>'],
  event: ['flow', 'Olay', 'Bir şey olunca çalışır', '<path d="M13.2 3.2 5.5 13.4h5.6L10 20.8l8.2-10.6h-5.8z"/>'],
  time: ['flow', 'Zaman', 'Zamana bağlı ya da tekrar tekrar çalışır', '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.2V12l3.3 2.1"/>'],
  screen: ['out', 'Ekran', 'Ekranda bir şey gösterir', '<rect x="3.4" y="4.8" width="17.2" height="14.4" rx="2"/><path d="M3.4 9.2h17.2M6.4 7h.01M9 7h.01"/>'],
  message: ['out', 'Mesaj', 'Mesaj ya da çıktı gönderir', '<rect x="3.4" y="5.6" width="17.2" height="12.8" rx="2"/><path d="m4.4 7.4 7.6 5.8 7.6-5.8"/>'],
  net: ['out', 'İnternet', 'İnternetle konuşur', '<circle cx="12" cy="12" r="8.4"/><ellipse cx="12" cy="12" rx="3.6" ry="8.4"/><path d="M3.8 12h16.4"/>'],
  store: ['data', 'Kayıt', 'Bilgiyi saklar ya da geri okur', '<ellipse cx="12" cy="6.2" rx="7" ry="2.7"/><path d="M5 6.2v11.6c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V6.2M5 12c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7"/>'],
  data: ['data', 'Veri', 'Bilginin biçimini tutar', '<rect x="4" y="4.6" width="16" height="14.8" rx="2"/><path d="M4 9.4h16M10 9.4v10"/>'],
  list: ['data', 'Liste', 'Bir listeyle çalışır', '<path d="M9 6.4h11M9 12h11M9 17.6h11M4.6 6.4h.01M4.6 12h.01M4.6 17.6h.01"/>'],
  find: ['data', 'Arama', 'Bir şeyi arar, bulur', '<circle cx="10.4" cy="10.4" r="6"/><path d="m15 15 5 5"/>'],
  config: ['data', 'Ayar', 'Ayarları tutar', '<path d="M4 7.4h8.8M17.2 7.4H20M4 16.6h2.8M11.2 16.6H20"/><circle cx="15" cy="7.4" r="2.2"/><circle cx="9" cy="16.6" r="2.2"/>'],
  calc: ['work', 'Hesap', 'Sayılarla hesap yapar', '<path d="M4.6 7.6h6M7.6 4.6v6M14 7.6h5.6M5.4 14.4l4.4 4.4M9.8 14.4l-4.4 4.4M14 15h5.6M14 18.4h5.6"/>'],
  build: ['work', 'Üretim', 'Yeni bir şey oluşturur', '<path d="m12 3.6 7.4 4.2v8.4L12 20.4l-7.4-4.2V7.8zM4.6 7.8 12 12l7.4-4.2M12 12v8.4"/>'],
  turn: ['work', 'Dönüşüm', 'Bir biçimi başka bir biçime çevirir', '<path d="M4 8.6h15M15.4 5 19 8.6l-3.6 3.6M20 15.8H5M8.6 12.2 5 15.8l3.6 3.6"/>'],
  money: ['work', 'Ödeme', 'Para ve ödemeyle ilgilenir', '<rect x="3" y="5.6" width="18" height="12.8" rx="2"/><path d="M3 10h18M6.6 14.8h4"/>'],
  tool: ['work', 'Yardımcı', 'Başka parçalara küçük bir işte yardım eder', '<path d="M14.6 6.1a4.3 4.3 0 0 0-5.4 5.4L4 16.7 7.3 20l5.2-5.2a4.3 4.3 0 0 0 5.4-5.4l-2.6 2.6-2.7-.7-.7-2.7z"/>'],
  check: ['guard', 'Kontrol', 'Bir şeyin uygun olup olmadığına bakar', '<path d="m12 3.4 7 2.6v5.5c0 4.3-2.9 7.5-7 9.1-4.1-1.6-7-4.8-7-9.1V6zM8.9 12l2.2 2.2 4-4.2"/>'],
  user: ['guard', 'Kişi', 'Kullanıcı ya da oturumla ilgilenir', '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.6-4 3.4-6.1 7.2-6.1s6.6 2.1 7.2 6.1"/>'],
  test: ['guard', 'Test', 'Kodun doğru çalıştığını dener', '<path d="M9 3.6h6M10.3 3.6v6L5 18.2c-.8 1.3 0 2.4 1.4 2.4h11.2c1.4 0 2.2-1.1 1.4-2.4l-5.3-8.6v-6M7.9 15h8.2"/>'],
  folder: ['data', 'Klasör', 'İçinde başka dosyalar var', '<path d="M3.6 7c0-.8.7-1.5 1.5-1.5h4.1l2 2.3h7.7c.8 0 1.5.7 1.5 1.5v8c0 .8-.7 1.5-1.5 1.5H5.1c-.8 0-1.5-.7-1.5-1.5z"/>']
};
const icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${(SYM[k] || SYM.tool)[3]}</svg>`;

/* sembol -> sözcük kökleri; sözcüğün başı tutuyorsa sayılır,
   "=" ile biten tam eşleşme ister, "~" ile biten iki anlamlıdır: tek başına az sayılır */
const STEMS = {
  start: 'main= bootstrap launch',
  manage: 'manage controller orchestrat coordinat dispatch workflow pipeline engine= process= yonet',
  event: 'on= handle= handler listener event trigger click press key= input= mouse touch collision olay',
  time: 'time= timer tick update= fixed late= delay wait sleep schedule cron interval animat frame= sure= zaman',
  screen: 'render draw paint view= views= page= screen ui= gui= component layout style theme canvas sprite dialog modal button panel widget menu show= display hide= html css camera ekran ciz goster',
  message: 'send= mail email sms notif message log= logger logging print toast alert warn chat receipt= report= yazdir gonder bildir mesaj',
  net: 'http api= request= response= fetch= socket client= server= url= download upload route~ router~ endpoint rest= graphql rpc net= network internet',
  store: 'save load= store= storage persist db= database repo= repository sql query= cache= file= files= read= write= disk commit= kaydet kayit yukle oku= yaz=',
  data: 'model models= entity entities type= types= schema dto struct interface enum constant data= veri record= state= tuttug',
  list: 'add= remove= push= pop= append insert sort list= lists= queue stack= collection cart basket sepet inventory filter= group= merge= each= items= liste ekle sirala',
  find: 'find search lookup get= select= match= resolve= locate pick= query= bul= bulur ara= arar getir',
  config: 'config setting option preference env= setup= param constants= ayar',
  calc: 'calc comput sum= total count= average avg= min= max= distance score math number discount tax= measure= estimat hesap topla= toplam indirim',
  build: 'create make= build new= init generat construct factory spawn instantiat setup= olustur uret=',
  turn: 'parse parser format convert transform to= from= encode decode serializ deserializ stringify token lexer lex= escape normaliz text= string= translate map= mapper cevir donustur',
  money: 'pay= payment payments= price= billing invoice charge refund bank= wallet coin currency checkout odeme fiyat iade para=',
  tool: 'util utils= helper helpers= common= misc= shared= tools= yardim',
  check: 'is= has= can= should= valid check verify ensure assert guard permission allow= rule= rules= kontrol dogrula gecerli kural',
  user: 'user account auth login logout session profile player customer person member kullanici oyuncu musteri',
  test: 'test= tests= spec= mock fixture bench'
};
const STEM = Object.entries(STEMS).flatMap(([k, s]) => s.split(' ').map(w => [k, w.replace(/[=~]/, ''), w.endsWith('='), w.endsWith('~') ? .3 : 1]));
const plainTR = s => s.replace(/[çğıöşüâîûÇĞİÖŞÜ]/g, c => 'cgiosuaiucgiosu'['çğıöşüâîûÇĞİÖŞÜ'.indexOf(c)]);
const wordsIn = s => plainTR(s).replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/).filter(Boolean);

/* kodun içinde görülen işaretler */
const TRACES = [
  ['net', 5, /\bfetch\s*\(|\baxios\b|XMLHttpRequest|HttpClient|WebSocket|UnityWebRequest|\bsocket\s*\(|\bcurl_/],
  ['store', 4, /localStorage|indexedDB|\bfs\.|\bFile\.|\bfopen\b|[io]?fstream\b|PlayerPrefs|SqlCommand|SaveChanges|FileWriter|FileReader|createReadStream/],
  ['screen', 4, /\bdocument\.|getContext\(|\.innerHTML|\bctx\.|glDraw|SpriteBatch|return\s*\(?\s*<[A-Za-z>]|\.setVisible\(|requestAnimationFrame/],
  ['event', 3, /addEventListener|\.on\(\s*['"]|\.onclick|Input\.Get/],
  ['time', 2.5, /setTimeout|setInterval|deltaTime|Thread\.sleep|sleep_for|DateTime\.Now/],
  ['message', 2, /console\.(log|warn|error)|\bprintf\s*\(|\bcout\b|System\.out|Console\.Write|Debug\.Log/],
  ['calc', 2.5, /\bMath\.|\bMathf\.|\bsqrt\b|[\w)\]]\s*[*/]\s*[\d(]|[\w)\]]\s+[*/]\s+[\w(]/]
];

function scoreWords(sc, why, text, weight, first = 1) { // ilk sözcük fiildir, daha çok sayılır
  wordsIn(text).forEach((w, i) => { for (const [k, s, full, part] of STEM) if (full ? w === s : w.startsWith(s)) { const v = weight * part * (i ? 1 : first); sc[k] = (sc[k] || 0) + v; if (!why[k] || why[k][1] < v) why[k] = [w, v]; } });
}
const best = sc => Object.entries(sc).sort((a, b) => b[1] - a[1])[0];
const isClear = sc => { const [a, b] = Object.values(sc).sort((x, y) => y - x); return a >= 3 && a - (b || 0) >= .8; }; // tahmin belirgin mi
const linesOf = f => f.rows ??= f.src.split('\n');
const inTests = p => /(^|[/.])(tests?|specs?|__tests__)([/.]|$)/i.test(p) || /(^|\/)(test_[^/]*|conftest)\.py$|_test\.(go|py)$|[a-z\d]Tests?\.php$/.test(p);

/* sonuç: { kind, why, sure } ; why: tahminin hangi ipucundan çıktığı, sure: ipucu yeterince belirgin mi */
function symOfFn(f, deep = 0) {
  if (f.sym) return f.sym; const sc = {}, why = {}, done = (kind, w, sure = true) => f.sym = { kind, why: w, sure };
  if (f.kind === 'top' || /^(main|Main|wmain|WinMain)$/.test(f.name)) return done('start', 'program buradan başlıyor'); if (f.kind === 'act') return done('event', 'kullanıcı bir şey yapınca çalışıyor');
  if (inTests(f.file.path)) sc.test = 6;
  if (f.kind === 'ctor') sc.build = 7; if (/^(get|prop)$/.test(f.kind)) sc.data = 5; if (/^on[A-Z]|^On[A-Z]|^on_[a-z]|Handler$|_handler$/.test(f.name)) sc.event = 6;
  scoreWords(sc, why, f.name, 3, 2); scoreWords(sc, why, (f.doc || '').slice(0, 160), .8);
  const body = linesOf(f.file).slice(f.l1, f.l2).join('\n').slice(0, 5000); for (const [k, v, re] of NEW_LANG.has(f.file.lang) ? TRACES_NEW : TRACES) { const m = re.exec(body); if (m) { sc[k] = (sc[k] || 0) + v; why[k] ??= [m[0].trim(), 0]; } }
  const outs = [...f.out.keys()].filter(x => !x.cb).length; if (outs >= 3) { sc.manage = (sc.manage || 0) + 4.5 + Math.min(5, (outs - 3) * 1.6); }
  const t = tally(f.body); if (t.loops) sc.list = (sc.list || 0) + 1.5;
  if (outs === 1 && !best(sc) && deep < 3) { const o = [...f.out.keys()].find(x => !x.cb), k = o !== f && symOfFn(o, deep + 1).kind; if (k && k !== 'tool') { sc[k] = 1; why[k] = [o.name, 0]; } } // tek iş yapan, yaptığı işin sembolünü alır
  const b = best(sc); if (!b || b[1] < 1) return done('tool', 'belirgin bir ipucu bulunamadı', false);
  return done(b[0], b[0] === 'manage' && !why.manage ? `${outs} başka parçayı çalıştırıyor` : why[b[0]] ? `“${why[b[0]][0]}” sözünden` : 'yapısından', isClear(sc));
}
function symOfMod(m) {
  if (m.sym) return m.sym; const sc = {}, why = {}, done = (kind, w, sure = true) => m.sym = { kind, why: w, sure };
  if (m.main) return done('start', 'program buradan başlıyor');
  if (inTests(m.path)) return done('test', 'test klasöründe ya da adında test geçiyor'); if (m.files[0].page) return done('screen', 'kullanıcının gördüğü bir sayfa');
  scoreWords(sc, why, noExt(baseOf(m.path)), 5, 1.2); scoreWords(sc, why, baseOf(m.dir || ''), 1.6); scoreWords(sc, why, (m.doc || '').slice(0, 120), .9);
  const fs = m.show.filter(f => f.kind !== 'top').slice(0, 60), votes = {}; for (const f of fs) { const k = symOfFn(f).kind; if (k !== 'tool') votes[k] = (votes[k] || 0) + 1; }
  for (const [k, n] of Object.entries(votes)) { sc[k] = (sc[k] || 0) + 4.5 * n / fs.length + Math.min(1.5, n * .3); why[k] ??= [`içindeki ${n} parça`, -1]; }
  if (!fs.length && m.types.length) { sc.data = (sc.data || 0) + 7; why.data ??= ['yalnız veri yapısı var', -1]; }
  if (m.out.size >= 4) { sc.manage = (sc.manage || 0) + 4 + Math.min(4, (m.out.size - 4) * .8); }
  const b = best(sc); if (!b || b[1] < 1) return done('tool', 'belirgin bir ipucu bulunamadı', false);
  return done(b[0], b[0] === 'manage' && !why.manage ? `${m.out.size} başka dosyayı kullanıyor` : why[b[0]] ? (why[b[0]][1] < 0 ? why[b[0]][0] : `“${why[b[0]][0]}” sözünden`) : 'yapısından', isClear(sc));
}
