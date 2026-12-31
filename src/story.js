/* Projenin hikâyesi: nereden başlanır, hangi parça ne kadar önemli, ne iş yapar, okla ne taşınır.
   Tahta (board.js) her görünümü çizerken buraya sorar. */
const Story = (() => {
  const isTest = m => symOfMod(m).kind === 'test', low = s => s.toLocaleLowerCase('tr'), up1 = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

  /* ---------- çalışma sırası: giriş dosyasından başlayıp çağrıları kodda geçtiği sırayla izle ---------- */
  function walk(P) {
    if (P.walk) return P.walk; const F = new Map, M = new Map, R = new Map, H = new Map; let root = 0;
    const run = f0 => { const st = [f0]; while (st.length) { const f = st.pop(); if (F.has(f)) continue; F.set(f, F.size); const m = f.file.mod; if (!M.has(m)) { M.set(m, M.size); R.set(m, root); } const next = [...f.out.keys()]; for (let i = next.length - 1; i >= 0; i--) if (!F.has(next[i])) st.push(next[i]); } };
    const reach = m => { const s = new Set([m]), q = [m]; while (q.length) for (const t of q.pop().out.keys()) if (!s.has(t)) { s.add(t); q.push(t); } return s.size; };
    const heads = P.mods.filter(m => m.main || !m.in.size).sort((a, b) => b.out.size - a.out.size).slice(0, 200), far = new Map(heads.map(m => [m, reach(m)]));
    const rank = m => (isTest(m) ? -5000 : 0) + (m.main ? 1000 : 0) + (m.in.size ? 0 : 100) + (far.get(m) || 0) + m.out.size / 50;
    const open = m => { const q = [m]; while (q.length) { const x = q.shift(); if (x.main) run(x.main); for (const f of x.show) run(f); if (!M.has(x)) { M.set(x, M.size); R.set(x, root); } for (const t of x.out.keys()) if (!M.has(t)) q.push(t); } };
    for (const m of [...P.mods].sort((a, b) => rank(b) - rank(a))) if (!M.has(m)) { H.set(m, F.size); open(m); root++; }
    const O = new Map; for (const [m, i] of M) { const big = m.fns.reduce((a, f) => F.has(f) && f.kind !== 'top' && !f.cb && (!a || size(f) > size(a)) ? f : a, null); O.set(m, F.has(m.main) ? F.get(m.main) : H.has(m) && m.out.size ? H.get(m) - .5 : big ? F.get(big) : 1e6 + i); } // dosyanın sırası: en büyük işinin ilk çalıştığı an; başlatan dosya önde
    return P.walk = { F, M: O, R };
  }

  /* ---------- önem ---------- */
  const size = f => f.e - f.s, bulk = f => Math.min(1, Math.max(.2, size(f) / 70)); // birkaç sözcüklük yardımcılar çok çağrılsa da öne geçmesin
  const weighMod = m => (m.in.size * 2.2 + m.out.size * 1.2 + (m.main ? 8 : 0) + Math.min(5, Math.log2(1 + m.files.reduce((s, f) => s + f.src.length, 0) / 1600))) * (isTest(m) ? .3 : 1);
  const real = l => [...l].filter(x => !x.cb);
  function weighFn(f) { const o = real(f.out.keys()).length, i = real(f.in.keys()), away = i.filter(x => x.file.mod !== f.file.mod).length; return (Math.min(o, 8) * 1.1 + Math.min(i.length, 8) * 1.2 + Math.min(away, 4)) * bulk(f) + (f.kind === 'top' && o ? 2 : 0) + Math.min(6, Math.log2(1 + size(f) / 30)); }
  function levels(nodes) { // 3: ana parça, 2: orta, 1: yardımcı
    const l = [...nodes].sort((a, b) => b.weigh - a.weigh), med = l[l.length >> 1]?.weigh || 1, top = Math.min(6, Math.max(1, Math.round(l.length * .22)));
    l.forEach((n, i) => { const aid = n.f && (n.f.kind === 'top' ? n.f.file.mod.main !== n.f && real(n.f.out.keys()).length < 3 : size(n.f) < 40); n.level = n.minor || aid || n.weigh < med * .45 ? 1 : i < top && (n.weigh >= med * 1.25 || !i) ? 3 : 2; });
  }

  /* ---------- tek cümle ---------- */
  const DOES = { start: 'programı başlatan', manage: 'diğer parçaları sıraya koyan', event: 'bir şey olunca çalışan', time: 'zamanla ilgilenen', screen: 'ekranda gösteren', message: 'mesaj ya da çıktı gönderen', net: 'internetle konuşan', store: 'bilgiyi saklayan ya da okuyan', data: 'bilginin biçimini tutan', list: 'listelerle çalışan', find: 'aranan şeyi bulan', config: 'ayarları tutan', calc: 'hesap yapan', build: 'yeni şeyler oluşturan', turn: 'bir biçimi başkasına çeviren', money: 'ödemeyle ilgilenen', tool: 'yardımcı', check: 'uygunluk denetleyen', user: 'kullanıcıyla ilgilenen', test: 'kodu deneyen' };
  const first = s => { const m = /^([^]{14,}?[^.\s]{3}[.!?])(?=\s|$)/.exec(s); return (m ? m[1] : s).replace(/[.;,:]$/, '').trim(); };
  function brief(s, max) { // uzun cümleyi yarım bırakmadan, anlamlı bir yerden kes
    if (s.length <= max) return s; const at = Math.max(...[...s.slice(0, max + 1).matchAll(/[,;:(]|\.\s| (?:ve|and) /g)].map(m => m.index)); return at > max * .42 ? s.slice(0, at).trim().replace(/[.;]\s+\S+$/, '') : cut(s, Math.max(12, s.slice(0, max).lastIndexOf(' ') + 1));
  }
  const listed = (l, n = 3) => l.slice(0, n).join(', ') + (l.length > n ? ` ve ${l.length - n} tane daha` : '');
  const say = (text, guess) => ({ text, guess: !!guess });
  function sayMod(m, k) {
    if (m.doc) return say(first(m.doc)); const lead = m.fns.find(f => f.doc && f.l1 <= 6); if (lead) return say(first(lead.doc)); // baştaki açıklama ilk fonksiyona yapışmış olabilir
    const n = [...m.in.keys()].filter(x => !isTest(x)).length, does = k.sure && DOES[k.kind] || '', who = n ? `${n} dosyanın kullandığı` : '', best = m.show.filter(f => f.kind !== 'top').sort((a, b) => weighFn(b) - weighFn(a)).slice(0, 2).map(f => f.name);
    return say(up1([who, does].filter(Boolean).join(', ') + (who || does ? ' parça' : best.length ? '' : 'küçük parça')) + (best.length ? (who || does ? '. ' : '') + `Öne çıkan: ${best.join(', ')}` : ''), true);
  }
  function sayFn(f, k) {
    if (f.doc) return say(first(f.doc)); const h = hintFor(f), calls = real(f.out.keys()), top = n => { const l = [...calls].sort((a, b) => weighFn(b) - weighFn(a)).slice(0, n); return listed(calls.filter(x => l.includes(x)).map(x => x.name), n) + (calls.length > n ? ` ve ${calls.length - n} iş daha` : ''); };
    if (f.kind === 'top') return say(h + (calls.length ? `. Başlattıkları: ${top(3)}` : '')); if (h) return say(h);
    const g = goods(f.params).slice(0, 2).join(', '), o = []; if (k.kind === 'manage' && calls.length > 1) o.push('Sırayla çalıştırır: ' + top(3)); else if (k.sure && k.kind !== 'tool') o.push(SYM[k.kind][2]);
    if (g && o.length < 2) o.push('Aldığı: ' + g); if (!o.length && calls.length) o.push('Kullandığı: ' + top(2)); if (!o.length) o.push(size(f) < 40 ? 'Küçük bir yardımcı' : tally(f.body).rets ? 'Bir sonuç hesaplayıp geri verir' : 'Kendi başına çalışan bir iş'); return say(o.join('. '), true);
  }
  /* ---------- okla taşınan: girdi adlarını sade söze çevir ---------- */
  const NOUN = Object.fromEntries(`path:dosya yolu|filepath:dosya yolu|filename:dosya adı|file:dosya|files:dosyalar|dir:klasör|folder:klasör|src:kaynak metin|source:kaynak metin|code:kod|text:metin|txt:metin|str:metin|string:metin|content:içerik|body:içerik|html:sayfa metni|lang:dil|language:dil|name:ad|title:başlık|label:etiket|id:kimlik|key:anahtar|value:değer|val:değer|list:liste|arr:liste|array:liste|items:öğeler|item:öğe|nodes:bloklar|node:blok|edges:bağlar|edge:bağ|links:bağlar|link:bağ|points:noktalar|pts:noktalar|point:nokta|fn:fonksiyon|func:fonksiyon|callback:sonra yapılacak iş|cb:sonra yapılacak iş|done:sonra yapılacak iş|handler:sonra yapılacak iş|options:ayarlar|opts:ayarlar|opt:ayarlar|config:ayarlar|settings:ayarlar|props:ayarlar|data:veri|payload:veri|buf:ham veri|buffer:ham veri|bytes:ham veri|input:girdi|result:sonuç|res:yanıt|response:yanıt|req:istek|request:istek|msg:mesaj|message:mesaj|err:hata|error:hata|ex:hata|event:olay|evt:olay|url:adres|uri:adres|address:adres|email:e-posta|mail:e-posta|phone:telefon|user:kullanıcı|username:kullanıcı adı|password:parola|token:giriş anahtarı|customer:müşteri|order:sipariş|orders:siparişler|cart:sepet|product:ürün|products:ürünler|price:fiyat|amount:tutar|total:toplam|sum:toplam|count:sayı|num:sayı|number:sayı|quantity:adet|qty:adet|index:sıra|idx:sıra|size:boyut|width:genişlik|height:yükseklik|x:konum|y:konum|pos:konum|position:konum|date:tarih|time:zaman|delay:bekleme süresi|duration:süre|speed:hız|damage:hasar|health:can|score:puan|player:oyuncu|enemy:düşman|target:hedef|state:durum|status:durum|type:tür|kind:tür|query:arama sözü|search:arama sözü|filter:süzgeç|sql:sorgu|row:satır|rows:satırlar|line:satır|lines:satırlar|col:sütun|column:sütun|color:renk|image:resim|img:resim|card:kart|payment:ödeme|discount:indirim|address:adres|el:ekran parçası|element:ekran parçası|parent:üst parça|child:alt parça|children:alt parçalar|root:kök|tree:ağaç|scope:kapsam|context:ortam|ctx:ortam|mode:kip|flag:evet/hayır|enabled:evet/hayır|max:üst sınır|min:alt sınır|limit:sınır|from:başlangıç|to:varış|start:başlangıç|end:bitiş`.split('|').map(p => p.split(':')));
  const HEAD = { id: 'numarası', name: 'adı', list: 'listesi', path: 'yolu', count: 'sayısı', type: 'türü', key: 'anahtarı', date: 'tarihi', size: 'boyutu', price: 'fiyatı', index: 'sırası', data: 'verisi', text: 'metni', info: 'bilgisi', code: 'kodu', url: 'adresi', address: 'adresi', amount: 'tutarı', total: 'toplamı', number: 'numarası', state: 'durumu', status: 'durumu' };
  function noun(p) { // "orderId" -> "sipariş numarası"; bilinmeyen ad boş döner
    p = p.replace(/^[_$]+|[_$]+$/g, ''); const l = p.toLowerCase(); if (Object.hasOwn(NOUN, l)) return NOUN[l]; const w = wordsIn(p); if (w.length === 2 && Object.hasOwn(HEAD, w[1]) && Object.hasOwn(NOUN, w[0])) return NOUN[w[0]] + ' ' + HEAD[w[1]]; const z = w[w.length - 1]; if (w.length > 1 && z && z.length > 2 && Object.hasOwn(NOUN, z)) return NOUN[z]; return '';
  }
  const goods = ps => [...new Set(ps.map(p => /^[\w$]+/.exec(p.replace(/^\.{3}/, ''))?.[0] || '').map(noun).filter(Boolean))];
  function trade(e) { // oktan geçen işler, önemliden aza: [{f, gets, back, n}]
    const A = e.a, B = e.b, c = new Map, put = (f, n) => c.set(f, (c.get(f) || 0) + n);
    if (e.fns) e.fns.forEach((n, f) => put(f, n)); else if (B.f) put(B.f, 1); else { const to = new Set(B.l || [B.m]); for (const m of A.l || [A.m]) if (m) for (const f of m.fns) for (const [t, n] of f.out) if (to.has(t.file.mod) && t.file.mod !== m) put(t, n); }
    return [...c].sort((a, b) => weighFn(b[0]) - weighFn(a[0])).map(([f, n]) => ({ f, n, gets: goods(f.params), back: tally(f.body).rets > 0 || f.kind === 'get' || f.kind === 'prop' }));
  }
  function cargo(e) { // okun üstündeki kısa söz
    const l = trade(e), t = l.slice(0, 2).find(x => x.gets.length) || l[0]; if (!t) return e.names?.size ? cut([...e.names].slice(0, 2).join(', '), 34) + ' bilgisi' : 'dosyayı kullanır'; return t.gets.length ? cut(t.gets.slice(0, 2).join(', '), 38) : t.back ? cut(t.f.name, 26) + ' sonucu' : cut(t.f.name, 26) + ' işi';
  }

  /* ---------- dosya içindeyken dışarıyla bağ: silik bloklar ---------- */
  const host = f => { const s = f.file.mod.seen ??= new Set(f.file.mod.show); let x = f; while (x && !s.has(x)) x = x.parent; return x || f; };
  function outside(m, nodes, api, { wide, from }) { // wide: elle açılmış toplu bloklar; from: gelinen dosya ve oradaki fonksiyonlar
    const at = new Map(nodes.filter(n => n.f).map(n => [n.f, n])), mine = f => { while (f && !at.has(f)) f = f.parent; return at.get(f); }, side = { in: new Map, out: new Map }, ghosts = [], edges = [];
    const add = (s, n, x, c) => { const t = side[s], h = host(x); if (!t.has(h)) t.set(h, new Map); const q = t.get(h); q.set(n, (q.get(n) || 0) + c); };
    for (const f of m.fns) { const n = mine(f); if (!n) continue; for (const [t, c] of f.out) if (t.file.mod !== m) add('out', n, t, c); for (const [t, c] of f.in) if (t.file.mod !== m) add('in', n, t, c); }
    for (const s of ['in', 'out']) {
      const by = new Map; for (const [f, to] of side[s]) { const k = f.file.mod; if (!by.has(k)) by.set(k, []); by.get(k).push([f, to]); } const many = side[s].size > 12; let l = [...by].sort((a, b) => (b[0] === from?.mod) - (a[0] === from?.mod) || b[1].length - a[1].length);
      const put = (g, to, fns) => { g.ghost = s; g.at = 1e7 + ghosts.length; ghosts.push(g); const best = [...to].sort((a, b) => b[1] - a[1] || b[0].weigh - a[0].weigh)[0]?.[0]; for (const [n] of to) edges.push({ a: s === 'in' ? g : n, b: s === 'in' ? n : g, names: new Set, ghost: true, main: n === best, fns: s === 'out' ? fns : null }); };
      const more = wide.has(`g${s}:more`) ? [] : l.slice(11); if (more.length > 1) l = l.slice(0, 11);
      for (const [k, fs] of l) { // aynı dosyadan çok fonksiyon varsa tek blokta toplanır, tıklayınca açılır; gelinen yer hep açık durur
        const key = `g${s}:${api.modKey(k)}`, came = k === from?.mod ? fs.filter(([f]) => from.fns.has(f)) : [], solo = came.length < 4 ? came : [], rest = fs.filter(x => !solo.includes(x)), loose = wide.has(key) || rest.length <= (many ? 1 : 3);
        for (const [f, to] of loose ? [...solo, ...rest] : solo) put({ key: `g${s}:${api.fnKey(f)}`, sort: '', name: api.nameOf(f), f, sub: k.name, rows: [], what: f.doc, came: came.some(x => x[0] === f) }, to, new Map([[f, 1]]));
        if (!loose) { const to = new Map, fns = new Map; for (const [f, q] of rest) { let c = 0; q.forEach((v, n) => { to.set(n, (to.get(n) || 0) + v); c += v; }); fns.set(f, c); } put({ key, sort: '', name: k.name, m: k, fold: true, sub: rest.length + ' fonksiyon', rows: [], what: k.doc, came: came.length > 3 }, to, fns); }
      }
      if (more.length > 1) put({ key: `g${s}:more`, sort: '', name: `${more.length} dosya daha`, fold: true, sub: listed(more.map(([k]) => k.name), 2), rows: [], what: '', kind: 'folder', l: more.map(([k]) => k) }, new Map, null);
    }
    for (const [k, names] of m.in) for (const n of nodes) if (n.ty && names.has(n.ty.name)) { let g = ghosts.find(g => g.ghost === 'in' && g.m === k); if (!g) { if (ghosts.length > 24) continue; ghosts.push(g = { key: `gin:${api.modKey(k)}`, sort: '', ghost: 'in', at: 1e7 + ghosts.length, name: k.name, m: k, sub: 'bu bilgiyi kullanır', rows: [], what: k.doc, came: k === from?.mod && !from.fns.size }); } edges.push({ a: g, b: n, names: new Set([n.ty.name]), ghost: true, main: !edges.some(e => e.a === g && e.main) }); } // yalnız veri biçimini kullananlar
    const k = from?.mod, s = k && k !== m && !ghosts.some(g => g.came) && (m.out.has(k) ? 'out' : m.in.has(k) && 'in'); // bağı çizilemese de gelinen yer kaybolmasın
    if (s) { const names = [...(s === 'out' ? m.out : m.in).get(k)].filter(x => (s === 'out' ? k : m).types.some(t => t.name === x)); ghosts.push({ key: `g${s}:${api.modKey(k)}:came`, sort: '', ghost: s, at: 1e7 + ghosts.length, name: k.name, m: k, sub: names.length ? listed(names, 2) + ' bilgisi' : 'bağlı dosya', rows: [], what: k.doc, came: true }); }
    return { ghosts, edges };
  }

  /* ---------- görünümü zenginleştir ---------- */
  function enrich(v, S, nodes, edges, api) {
    const W = walk(S.P); for (const n of nodes) {
      const s = S.B.sym[n.key] ? { kind: n.kind, sure: true } : n.m ? symOfMod(n.m) : n.f ? symOfFn(n.f) : { kind: n.kind, sure: true }; n.sure = s.sure;
      n.root = n.l ? Math.min(...n.l.map(m => W.R.get(m))) : n.m ? W.R.get(n.m) : 0; n.at = n.l ? Math.min(...n.l.map(m => W.M.get(m))) : n.m ? W.M.get(n.m) : n.f ? W.F.get(n.f) ?? 8e6 : 9e6; n.weigh = n.l ? n.l.reduce((t, m) => t + weighMod(m), 0) : n.m ? weighMod(n.m) : n.f ? weighFn(n.f) : 2; n.minor = n.m ? isTest(n.m) || !n.m.main && !n.m.in.size && !n.m.out.size : n.f ? n.f.kind !== 'top' && !n.f.out.size && !n.f.in.size && size(n.f) < 60 || n.f.kind === 'top' && !n.f.out.size : false;
      n.say = n.m ? sayMod(n.m, s) : n.f ? sayFn(n.f, s) : n.l ? say(listed([...n.l].sort((a, b) => weighMod(b) - weighMod(a)).map(m => m.name))) : say(cut(n.ty.doc || n.ty.fields.join(', '), 90));
    }
    levels(nodes); for (const n of nodes) if (n.ty) n.level = 1;
    // ana yol: her parçaya en güçlü tek gelen ok; gerisi üstüne gelince çıkar
    const few = edges.length <= 6, by = new Map; for (const e of edges) { e.main = few; const p = e.names.size + (e.a.at < e.b.at ? 3 : 0) + e.a.level * .6, o = by.get(e.b); e.pull = p; if (!o || p > o.pull) by.set(e.b, e); } if (!few) for (const [b, e] of by) if (b.level > 1 || !edges.some(x => x.main && (x.a === b || x.b === b))) e.main = !(e.a.minor && b.level < 3);
    // okuma turu
    let can = nodes.filter(n => !n.ty && !n.minor && !(n.f && n.f.kind === 'top' && n.f.file.mod.main !== n.f)).sort((a, b) => b.weigh - a.weigh), head = [...can].sort((a, b) => a.root - b.root || a.at - b.at)[0]; const same = can.filter(n => n.root === head.root); if (same.length > 2) can = same; if (v.t === 'mod') { const l = can.filter(n => size(n.f) >= 40); can = [...l, ...can.filter(n => !l.includes(n)).slice(0, Math.max(0, 3 - l.length))]; head = [...can].sort((a, b) => a.at - b.at)[0]; } const k = Math.min(7, Math.max(3, Math.ceil(can.length * .8))), stops = can.length < 3 ? [] : [head, ...can.filter(n => n !== head).slice(0, k - 1)].sort((a, b) => a.at - b.at); stops.forEach((n, i) => n.step = i + 1);
    let zones = []; if (v.t === 'mod') { const o = outside(v.m, nodes, api, S); if (S.from?.mod === v.m) nodes.forEach(n => n.came = S.from.fns.has(n.f)); o.ghosts.forEach(g => { g.level = 1; g.kind ||= api.kindOf(g); g.sure = true; }); nodes.push(...o.ghosts); edges.push(...o.edges); for (const [s, t] of [['in', 'Buraya gelenler'], ['out', 'Buradan gidenler']]) { const l = o.ghosts.filter(g => g.ghost === s); if (l.length) zones.push({ key: s, name: t, nodes: l, plain: true }); } }
    else zones = regions(v, nodes); return { stops, zones };
  }
  function regions(v, nodes) { // tahtada klasör bölgeleri
    const ms = nodes.filter(n => n.m); if (ms.length < 3) return []; const seg = d => d ? d.split('/') : [], all = ms.map(n => seg(n.m.dir)); let c = 0; while (all.every(s => s.length > c && s[c] === all[0][c])) c++;
    const g = new Map; for (const n of ms) { const k = seg(n.m.dir)[c] || ''; if (!g.has(k)) g.set(k, []); g.get(k).push(n); } if (g.size < 2) return []; const tight = ms.length / g.size >= 2;
    return [...g].filter(([k, l]) => (k || tight) && (tight || l.length > 1)).map(([k, l]) => ({ key: 'z:' + k, name: k || 'Ana klasör', nodes: l }));
  }

  /* ---------- yerleştirme ---------- */
  function lay(list, links, vw, down) {
    const sh = new Map([...list].sort((a, b) => a.at - b.at).map(n => [n, { w: n.w, h: n.h, key: String(n.at).padStart(8, '0') + n.key }])), E = links.map(e => ({ a: sh.get(e.a), b: sh.get(e.b), e })), g = layoutGraph([...sh.values()], E, vw, down), on = new Set(E.flatMap(e => [e.a, e.b])); if (on.size && g.gridY > 0) { for (const r of sh.values()) if (!on.has(r)) r.y -= 46; g.h -= 46; } return { w: g.w, h: g.h, sh, E, down }; // bağsızlar ana çizime biraz daha yakın dursun
  }
  function columns(boxes, k) { // bölgeleri k sütuna, boyu en kısa olana ekleyerek diz
    const sh = new Map, col = Array.from({ length: Math.min(k, boxes.length) }, () => ({ h: 0, w: 0, l: [] })), gap = 34; for (const b of [...boxes].sort((a, c) => a.at - c.at)) { const c = col.reduce((m, q) => q.h < m.h ? q : m); c.l.push([b, c.h]); c.h += b.h + gap; c.w = Math.max(c.w, b.w); }
    let x = 0; for (const c of col) { for (const [b, y] of c.l) sh.set(b, { x: x + (c.w - b.w) / 2, y }); x += c.w + 64; } return { w: x - 64, h: Math.max(...col.map(c => c.h)) - gap, sh, stack: true, down: true };
  }
  function shelves(boxes, W) { // bölgeleri raflara diz: önce gelen üstte, sığdıkça yan yana
    const sh = new Map; let x = 0, y = 0, tall = 0, w = 0; for (const b of [...boxes].sort((a, c) => a.at - c.at)) { if (x && x + b.w > W) { x = 0; y += tall + 40; tall = 0; } sh.set(b, { x, y }); x += b.w + 48; w = Math.max(w, x - 48); tall = Math.max(tall, b.h); } return { w, h: y + tall, sh, stack: true, down: true };
  }
  function place(S, aw, ah) {
    const { nodes, edges, zones } = S, core = nodes.filter(n => !n.ghost), gs = nodes.filter(n => n.ghost), inner = edges.filter(e => !e.ghost), links = inner.filter(e => e.main), on = new Set(links.flatMap(e => [e.a, e.b])); edges.forEach(e => e.pts = null);
    for (const e of [...inner].sort((a, b) => b.pull - a.pull)) if (!e.main && (!on.has(e.a) || !on.has(e.b)) && !e.a.minor) { links.push(e); on.add(e.a); on.add(e.b); } // ana yolda olmayanı da bir yakınının yanına koy
    if (gs.length) { const col = 260 * (new Set(gs.map(g => g.ghost))).size; aw = Math.max(420, aw * 1.5 - col); ah *= 1.15; }
    const size = g => Math.min(1.1, aw / g.w, ah / g.h) - (g.w * g.h) * 1e-9; let best = null; const frames = zones.filter(z => !z.plain);
    if (frames.length) {
      const P = 22, T = 54, own = new Map; frames.forEach(z => z.nodes.forEach(n => own.set(n, z))); const kept = new Map, inside = (z, vw, d) => { const k = z.key + vw + d; if (!kept.has(k)) kept.set(k, lay(z.nodes, links.filter(e => own.get(e.a) === z && own.get(e.b) === z), vw, d)); return kept.get(k); }, ways = frames.length <= 4 ? 1 << frames.length : 2;
      for (let way = 0; way < ways; way++) for (const vw of [260, 520, 800, 1100]) {
        const boxes = [...frames.map((z, i) => { const g = inside(z, vw, !!(frames.length <= 4 ? way >> i & 1 : way)); return { g, z, w: g.w + P * 2 + 14, h: g.h + T + P + 14, at: Math.min(...z.nodes.map(n => n.at)), key: z.key }; }), ...core.filter(n => !own.has(n)).map(n => ({ n, w: n.w, h: n.h, at: n.at, key: n.key }))], box = n => boxes.find(b => b.n === n || b.z && b.z === own.get(n)), sum = new Map;
        for (const e of inner) { const a = box(e.a), b = box(e.b); if (a === b) continue; const i = boxes.indexOf(a), j = boxes.indexOf(b), k = i < j ? i + '|' + j : j + '|' + i, w = (e.main ? 3 : 1) * (i < j ? 1 : -1); sum.set(k, (sum.get(k) || 0) + w); } const sup = [...sum].map(([k, w]) => { const [i, j] = k.split('|').map(Number); return w >= 0 ? { a: boxes[i], b: boxes[j] } : { a: boxes[j], b: boxes[i] }; });
        for (const o of [lay(boxes, sup, aw, false), lay(boxes, sup, aw, true), ...(boxes.length <= 12 ? [columns(boxes, 1), columns(boxes, 2), columns(boxes, 3), ...[1, 1.3, 1.7].map(k => shelves(boxes, k * Math.max(...boxes.map(b => b.w))))] : [])]) { const lead = boxes.reduce((m, b) => b.at < m.at ? b : m), ly = o.sh.get(lead), s = size(o) * (o.stack ? .97 : 1) * (boxes.some(b => { const q = o.sh.get(b); return q.y < ly.y - 8 && q.x < ly.x + lead.w || q.x < ly.x - 8 && q.y < ly.y + lead.h; }) ? .85 : 1); if (!best || s > best.s * 1.03) best = { s, w: o.w, h: o.h, down: o.down, at: boxes.flatMap(b => { const q = o.sh.get(b); return b.n ? [[b.n, q.x, q.y]] : [...b.g.sh].map(([n, r]) => [n, q.x + P + r.x, q.y + T + r.y]); }) }; }
      }
      best.at.forEach(([n, x, y]) => { n.x = x; n.y = y; });
    } else { const a = lay(core, links, aw, false), b = lay(core, links, aw, true); best = size(b) > size(a) * 1.12 ? b : a; best.sh.forEach((r, n) => { n.x = r.x; n.y = r.y; }); best.E.forEach(q => q.e.pts = q.pts); }
    if (gs.length) beside(gs, edges, best, aw, ah); return { w: best.w, h: best.h };
  }
  function beside(gs, edges, g, aw, ah) { // silik bloklar: gelenler önce, gidenler sonra
    const down = g.down, p = down ? 'x' : 'y', q = down ? 'y' : 'x', len = down ? 'w' : 'h', thick = down ? 'h' : 'w', L = Math.max(down ? g.w : g.h, (down ? aw : ah) * .85);
    for (const s of ['in', 'out']) {
      const l = gs.filter(n => n.ghost === s); if (!l.length) continue; const t = Math.max(...l.map(n => n[thick])); for (const n of l) { const near = edges.filter(e => e.a === n || e.b === n).map(e => e.a === n ? e.b : e.a), c = near.filter(o => edges.some(e => e.main && (e.a === n && e.b === o || e.b === n && e.a === o))); n.aim = (c.length ? c : near).reduce((m, o) => m + o[p] + o[len] / 2, 0) / ((c.length ? c : near).length || 1); }
      l.sort((a, b) => a.aim - b.aim); const k = Math.max(1, Math.ceil(l.reduce((m, n) => m + n[len] + 22, 0) / L)), gap = k > 1 ? 34 : 18;
      for (let i = 0; i < k; i++) { const row = l.filter((_, j) => j % k === i); let y = -1e9; const got = row.map(n => { const v = Math.max(n.aim - n[len] / 2, y); y = v + n[len] + gap; return v; }), d = got.reduce((m, v, j) => m + v - (row[j].aim - row[j][len] / 2), 0) / row.length; row.forEach((n, j) => { n[p] = got[j] - d; n[q] = s === 'in' ? -(88 + t + i * (t + 34)) + (t - n[thick]) : (down ? g.h : g.w) + 88 + i * (t + 34); }); }
    }
  }
  return { brief, walk, enrich, place, cargo, trade, goods, sayMod, sayFn, host, weighFn };
})();
