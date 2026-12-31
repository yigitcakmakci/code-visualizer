/* Dosyaları birbirine bağlar: kim kimi çağırıyor, hangi dosya hangisini kullanıyor. */
const EXT = { js: 'js', mjs: 'js', cjs: 'js', jsx: 'js', ts: 'ts', mts: 'ts', cts: 'ts', tsx: 'tsx', vue: 'ts', svelte: 'ts', cs: 'cs', java: 'java', c: 'c', h: 'cpp', hpp: 'cpp', hh: 'cpp', hxx: 'cpp', inl: 'cpp', cpp: 'cpp', cc: 'cpp', cxx: 'cpp', ino: 'cpp', py: 'py', pyw: 'py', go: 'go', php: 'php', phtml: 'php' };
const LNAME = { js: 'JavaScript', ts: 'TypeScript', tsx: 'TypeScript', cs: 'C#', java: 'Java', c: 'C', cpp: 'C++', py: 'Python', go: 'Go', php: 'PHP' };
const SKIP_DIR = /^(node_modules|bower_components|venv|virtualenv|site-packages|.+\.egg-info|\..+|dist|build|out|bin|obj|target|vendor|packages|coverage|__pycache__|Library|Temp|Logs|Debug|Release|x64|x86|cmake-build-.*|third_party|3rdparty|Intermediate|Binaries|Saved|DerivedDataCache)$/;
const SKIP_FILE = /\.(min|bundle|chunk|designer|g|g\.i|generated)\.\w+$|\.d\.[mc]?ts$|AssemblyInfo\.cs$|AssemblyAttributes\.cs$|\.pb(\.gw)?\.go$|_pb2(_grpc)?\.py$|(^|\/)zz_generated[^/]*\.go$|(^|\/)_ide_helper[^/]*\.php$/i;
const MAX_FILE = 700 * 1024, MAX_FILES = 4000;

/* Her yerde geçen adlar: alıcısı bilinmiyorsa bunlara bakarak bağlantı uydurma. */
const COMMON = words('get set add push pop map filter find forEach reduce join split slice then catch toString log error write read open close remove delete clear has keys values sort length size begin end insert append format parse stringify call apply bind contains equals hashCode print printf start stop run next test match replace trim includes indexOf concat first last min max abs round show hide on off emit send json status reset focus submit update create init load save count isEmpty empty at front back copy clone dispose Dispose Add Remove Contains Clear ToString Equals GetHashCode Find Count Get Set Close Open Write Read Start Stop Update Invoke warn info debug use render subscribe connect exec query execute put post resolve reject from of some every fill data str c_str');

/* JavaScript'in kendi yapıları: içe aktarılmadıysa projedeki aynı adlı sınıf değildir. */
const BUILTIN = words('Set Map WeakSet WeakMap WeakRef Date Error TypeError RangeError SyntaxError Promise Array Object String Number Boolean Symbol BigInt RegExp Function Proxy Reflect JSON Math Intl URL URLSearchParams Buffer Event CustomEvent EventTarget Node Element Document Window Request Response Headers FormData File Blob FileReader Image Audio Option Text Range Selection Worker WebSocket Notification AbortController Iterator Record Partial Pick Omit Readonly Required');

const extOf = p => (/\.([^./]+)$/.exec(p) || [, ''])[1].toLowerCase();
const dirOf = p => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '';
const baseOf = p => p.slice(p.lastIndexOf('/') + 1);
const noExt = p => p.replace(/\.[^./]+$/, '');
const norm = p => { const o = []; for (const s of p.split('/')) { if (s === '..') o.pop(); else if (s && s !== '.') o.push(s); } return o.join('/'); };

/* .vue ve .svelte dosyalarında yalnız <script> bölümünü bırak, satır numaraları bozulmasın */
function onlyScript(src) {
  let out = '', p = 0; const blank = s => s.replace(/[^\n]/g, ' ');
  for (const m of src.matchAll(/<script\b[^>]*>([^]*?)<\/script>/gi)) { const a = m.index + m[0].indexOf('>') + 1, b = a + m[1].length; out += blank(src.slice(p, a)) + src.slice(a, b); p = b; }
  return out + blank(src.slice(p));
}

/* Python'un kendi parçaları: projede aynı adlı bir dosya olsa da dıştan gelir */
const PY_STD = words('abc argparse array ast asyncio base64 bisect calendar cmd code collections concurrent configparser contextlib copy csv ctypes curses dataclasses datetime decimal difflib dis email enum errno fractions functools gc getpass glob gzip hashlib heapq hmac html http importlib inspect io ipaddress itertools json keyword linecache locale logging math mimetypes multiprocessing numbers operator optparse os pathlib pickle pkgutil platform pprint queue random re sched secrets select selectors shelve shlex shutil signal site socket sqlite3 ssl stat statistics string struct subprocess sys tarfile tempfile textwrap threading time timeit tkinter token tokenize trace traceback types typing unittest urllib uuid venv warnings weakref xml zipfile zlib');
const GO_STD = words('archive bufio builtin bytes cmp compress container context crypto database debug embed encoding errors expvar flag fmt go hash html image index io iter log maps math mime net os path plugin reflect regexp runtime slices sort strconv strings structs sync syscall testing text time unicode unique unsafe weak');
const COMMON_NEW = words('strip lower upper startswith endswith extend items encode decode setdefault commit rollback cursor fetchone fetchall len String Error Lock Unlock RLock RUnlock Done Wait Err Scan Next Len Less Swap Print Printf Println Do Seek Value Name Type Key where orderBy first select from with all find save delete make withErrors pop popitem insert remove clear copy count index sort reverse update add discard union difference intersection isdisjoint issubset keys values fromkeys format format_map join split rsplit splitlines partition rpartition replace rfind lstrip rstrip title capitalize center zfill isdigit isalpha isspace read readline readlines write writelines close flush seek tell open group groups groupdict match search sub findall finditer start end span isoformat strftime timestamp exists mkdir unlink resolve wait notify acquire release put send recv connect listen accept');

function link(files) {
  let uid = 0; const byPath = new Map, byBare = new Map, fnBy = new Map, tyBy = new Map, own = { py: [new Map, new Map], go: [new Map, new Map], php: [new Map, new Map] }; // yeni dillerin adları ayrı tutulur: diller birbirine bağlanmaz
  for (const f of files) {
    byPath.set(f.path.toLowerCase(), f); const b = noExt(f.path).toLowerCase(); if (!byBare.has(b)) byBare.set(b, f);
    const [fb, tb] = own[f.lang] || [fnBy, tyBy];
    for (const x of f.fns) { x.id = ++uid; x.file = f; x.out = new Map; x.in = new Map; if (x.kind !== 'top') { if (!fb.has(x.name)) fb.set(x.name, []); fb.get(x.name).push(x); } }
    for (const t of f.types) { t.file = f; if (!t.anon && !t.local) { if (!tb.has(t.name)) tb.set(t.name, []); tb.get(t.name).push(t); } }
  }
  // C/C++: foo.h ile foo.cpp tek parça sayılır
  const mods = [], groups = new Map, flat = d => d.split('/').filter(s => !/^(include|inc|src|source|sources|headers|public|private|classes)$/i.test(s)).join('/').toLowerCase();
  for (const f of files) {
    const c = f.lang === 'c' || f.lang === 'cpp', key = c ? flat(dirOf(f.path)) + '|' + noExt(baseOf(f.path)).toLowerCase() : f.path;
    if (!groups.has(key)) groups.set(key, []); groups.get(key).push(f);
  }
  const isH = f => /^(h|hpp|hh|hxx|inl)$/.test(extOf(f.path));
  for (const g of groups.values()) {
    const sets = g.length > 1 && g.length <= 4 && g.some(isH) && g.some(f => !isH(f)) ? [g.sort((a, b) => isH(a) - isH(b))] : g.map(f => [f]);
    for (const s of sets) {
      const m = { id: 'm' + mods.length, files: s, path: s[0].path, dir: dirOf(s[0].path), name: s.length > 1 ? noExt(baseOf(s[0].path)) + ' .' + s.map(f => extOf(f.path)).join(' .') : baseOf(s[0].path), fns: s.flatMap(f => f.fns), types: s.flatMap(f => f.types), lines: s.reduce((a, f) => a + f.lines, 0), lang: s[0].lang, doc: s.map(f => f.doc).find(Boolean) || '', out: new Map, in: new Map };
      if (!m.doc) { const main = m.types.filter(t => t.doc); if (main.length && m.types.length <= 3) m.doc = main[0].doc; }
      s.forEach(f => f.mod = m); mods.push(m);
    }
  }
  const dep = (a, b, name) => { if (!a || !b || a === b) return; let e = a.out.get(b); if (!e) { e = new Set; a.out.set(b, e); b.in.set(a, e); } if (name) e.add(name); };

  const bySuffix = new Map; for (const f of files) { const b = baseOf(f.path).toLowerCase(); if (!bySuffix.has(b)) bySuffix.set(b, []); bySuffix.get(b).push(f); }
  const resolveJS = (from, spec) => {
    spec = spec.replace(/[?#].*$/, ''); let tries = [];
    if (spec[0] === '.') tries = [norm(dirOf(from.path) + '/' + spec)];
    else if (/^(@\/|~\/|src\/|#)/.test(spec)) { const s = spec.replace(/^(@\/|~\/|#\/?)/, ''); let d = dirOf(from.path); for (;;) { tries.push(norm(d + '/' + s), norm(d + '/src/' + s)); if (!d) break; d = dirOf(d); } }
    for (const t of tries) { const l = t.toLowerCase(), bare = l.replace(/\.[mc]?jsx?$/, ''), hit = byPath.get(l) || byBare.get(l) || byBare.get(bare) || byBare.get(l + '/index'); if (hit) return hit; }
    return null;
  };
  const resolveInc = (from, p) => { const l = p.toLowerCase(), a = byPath.get(norm(dirOf(from.path) + '/' + l).toLowerCase()); if (a) return a; const c = bySuffix.get(baseOf(l)) || []; return c.find(f => f.path.toLowerCase() === norm(l) || f.path.toLowerCase().endsWith('/' + norm(l).replace(/^(\.\.\/)+/, ''))) || null; };

  const fresh = files.filter(f => own[f.lang]), kit = fresh.length ? linkNew(fresh, own, dep, byPath) : null;
  for (const f of files) {
    if (own[f.lang]) { for (const i of f.inc) { const t = resolveInc(f, i.path); if (t) dep(f.mod, t.mod, ''); } continue; }
    f.names = new Map;
    for (const i of f.imports) { const t = resolveJS(f, i.spec); for (const [l, r] of Object.entries(i.names)) f.names.set(l, t ? { file: t, name: r } : null); if (t) dep(f.mod, t.mod, ''); }
    for (const i of f.inc) { const t = resolveInc(f, i.path); if (t) dep(f.mod, t.mod, ''); } if (f.page) for (const t of f.loads) dep(f.mod, t.mod, '');
  }
  const kitBy = new Map; for (const f of files) for (const k of f.kits || []) { k.file = f; if (!kitBy.has(k.name)) kitBy.set(k.name, []); kitBy.get(k.name).push(k); }
  const kitOf = (fn, name, deep = 0) => { // Sepet.ekle(): Sepet, işlerini { ekle, sil } diye sunan bir demet mi
    const f = fn.file, to = f.alias?.get(name); if (!kitBy.has(name) && !to && !f.names?.has(name)) return null; const inside = h => { if (!h) return true; for (let p = fn; p; p = p.parent) if (p === h) return true; return false; }, mine = (f.kits || []).filter(k => k.name === name && inside(k.home)); if (mine.length) return mine[mine.length - 1];
    if (f.names.has(name)) { const im = f.names.get(name); if (!im) return null; const l = (im.file.kits || []).filter(k => !k.home); return l.find(k => k.name === (im.name === '*' || im.name === 'default' ? name : im.name)) || (im.name === 'default' && l.length === 1 ? l[0] : null); }
    if (to && to !== name && deep < 3) return kitOf(fn, to, deep + 1); for (let p = fn; p && p.kind !== 'top'; p = p.parent) if (p.locals.has(name)) return null; if (f.globals.has(name)) return null;
    const l = (kitBy.get(name) || []).filter(k => k.file !== f && k.open); return l.length === 1 && (!f.imports.length || l[0].win) ? l[0] : null;
  };
  const typeOf = (f, name) => { const c = tyBy.get(name); if (!c) return null; if ('js ts tsx'.includes(f.lang) && !c.some(t => t.file === f)) { const im = f.names.get(name); if (im) return c.find(t => t.file === im.file) || (c.length === 1 ? c[0] : null); if (im === null || f.imports.length || BUILTIN.has(name)) return null; } if (c.length === 1) return c[0]; const l = f.lang; return c.find(t => t.file === f) || c.find(t => t.file.mod === f.mod) || (f.names.get(name)?.file && c.find(t => t.file === f.names.get(name).file)) || c.find(t => t.file.lang === l && dirOf(t.file.path) === dirOf(f.path)) || c.find(t => t.file.lang === l) || null; };
  const inType = (name, t, f, depth = 0) => { if (!t || depth > 5) return null; const c = fnBy.get(name) || [], hit = c.find(x => x.cls === t.name && x.file === t.file) || c.find(x => x.cls === t.name && x.file.mod === t.file.mod) || c.find(x => x.cls === t.name && x.file.lang === t.file.lang); if (hit) return hit; for (const b of t.bases) { const r = b !== t.name && inType(name, typeOf(t.file, b), f, depth + 1); if (r) return r; } return null; };
  const named = f => (f.kind !== 'get' && f.kind !== 'set');

  // içten dışa ara: aynı adlı yerel fonksiyon varsa o, yerel bir değişken ya da girdi varsa hiçbiri (null)
  const scoped = (fn, name, cand) => { for (let p = fn; p && p.kind !== 'top'; p = p.parent) { const r = cand.find(x => x.parent === p && x.file === fn.file); if (r) return r; if (p.locals.has(name)) return null; } };
  function resolve(fn, c) {
    const f = fn.file, js = 'js ts tsx'.includes(f.lang), cand = (fnBy.get(c.name) || []).filter(named);
    if (c.nw || c.jsx) { const im = f.names.get(c.name); if (im === null) return null; const t = typeOf(f, c.name); if (t) { c.type = t; return inType(js ? 'constructor' : t.name, t, f) || (c.jsx ? inType('render', t, f) : null); } if (!c.jsx) return null; }
    let cls = fn.cls; for (let p = fn.parent; p && !cls; p = p.parent) cls = p.cls; const own = cls && typeOf(f, cls);
    if (!c.recv || c.recv === 'this' || c.recv === 'super' || c.recv === 'base') {
      if (c.recv !== '' || !js) { const r = own ? inType(c.name, own, f) : cand.find(x => x.cls && x.cls === cls && x.file.mod === f.mod); if (r) return r; if (c.recv) return null; }
      const sc = scoped(fn, c.name, cand); if (sc || sc === null && !f.names.has(c.name)) return sc;
      const loc = cand.find(x => x.file === f && !x.cls && !x.parent) || cand.find(x => x.file === f && !x.cls) || cand.find(x => x.file.mod === f.mod && !x.cls); if (loc) return loc;
      if (f.names.has(c.name)) { const im = f.names.get(c.name); if (!im) return null; const nm = im.name === 'default' || im.name === '*' ? null : im.name, y = im.file.fns.filter(x => x.kind !== 'top' && !x.parent); return (nm ? y.find(x => x.name === nm) : y.find(x => x.name === c.name) || y.find(x => /^(varsayılan|dışa)/.test(x.name)) || (y.length === 1 ? y[0] : null)) || (fnBy.get(nm || c.name)?.length === 1 ? fnBy.get(nm || c.name)[0] : null); }
      if (f.page) { const r = cand.find(x => f.loads.includes(x.file) && !x.cls && !x.parent && !x.cb) || (fnBy.get('window.' + c.name) || [])[0]; if (r) return r; } // sayfadaki onclick, sayfanın yüklediği dosyadaki işi çağırır
      if (f.globals.has(c.name)) return null;
      const free = cand.filter(x => (js ? !x.cls : true) && !x.parent && x.file.lang[0] === f.lang[0] && !x.cb); if (free.length === 1 && (!js || !f.imports.length)) return free[0];
      const near = free.filter(x => f.mod.out.has(x.file.mod)); return near.length === 1 && !js ? near[0] : null;
    }
    const kit = js && c.recv !== '?' && kitOf(fn, c.recv); if (kit) { const r = kit.give.get(c.name); if (r || kit.whole) return r || null; }
    if (f.names.has(c.recv)) { const im = f.names.get(c.recv); if (!im) return null; const r = im.file.fns.find(x => x.name === c.name && x.kind !== 'top'); if (r) return r; }
    const tn = f.vt.get(c.recv), t = (tn && typeOf(f, tn)) || typeOf(f, c.recv); if (t) { const r = inType(c.name, t, f); if (r) return r; if (tn) return null; } else if (js && BUILTIN.has(c.recv)) return null; // Promise.all() projedeki bir "all" değildir
    for (const m of f.mod.files) { const u = m.vt.get(c.recv), t2 = u && typeOf(f, u); if (t2) { const r = inType(c.name, t2, f); if (r) return r; } }
    // b.ciz() sıradan bir ciz fonksiyonu değildir: ancak sınıf ya da nesne üyesine, bir de window.ciz() gibi genel adlara bağlan
    const o = cand.filter(x => (x.cls || js && (x.prop || /^(window|globalThis|self)$/.test(c.recv))) && x.file.lang[0] === f.lang[0] && !x.cb && !x.parent), one = o.length === 1 && !COMMON.has(c.name) && c.recv !== '?' ? o[0] : null; if (js && one && one.file !== f) { c.maybe = one; return null; } return one; // başka dosyadaki tek aynı adlı işe, alıcısı bilinenler bağlandıktan sonra bakılır
  }
  const join = (a, b, soft) => { if (a === b || !b) return; a.out.set(b, (a.out.get(b) || 0) + 1); b.in.set(a, (b.in.get(a) || 0) + 1); dep(a.file.mod, b.file.mod, b.name); };
  for (const f of files) for (const fn of f.fns) {
    if (kit && own[f.lang]) { kit.wire(fn, join); continue; }
    for (const c of fn.calls) { const to = resolve(fn, c); if (to && to !== fn) { c.to = to; join(fn, to); } if (c.type) dep(f.mod, c.type.file.mod, c.type.name); }
    for (const r of fn.refs) { // çağrılmadan verilen fonksiyonlar: onClick={kaydet}
      const c = (fnBy.get(r) || []).filter(x => !x.cb && x.kind !== 'top' && x !== fn && x.kind !== 'ctor'); let to = scoped(fn, r, c); if (to === null) continue; to ??= c.find(x => x.file === f && !x.parent && (!x.cls || x.cls === fn.cls));
      if (!to && f.names.get(r)) to = c.find(x => x.file === f.names.get(r).file && !x.parent); if (to && !fn.params.includes(r) && !fn.out.has(to)) join(fn, to);
    }
    for (const r of fn.dots || []) { const i = r.indexOf('.'), to = kitOf(fn, r.slice(0, i))?.give.get(r.slice(i + 1)); if (to && to !== fn && !fn.out.has(to)) join(fn, to); }
    if (fn.parent && fn.cb) { fn.parent.out.set(fn, 1); fn.in.set(fn.parent, 1); }
  }
  for (const f of files) if (/^(js|ts|tsx)$/.test(f.lang)) { wireGiven(f, join); for (const fn of f.fns) for (const c of fn.calls) if (c.maybe && !c.to) { c.to = c.maybe; join(fn, c.to); } } kit?.finish(); for (const f of files) if (f.page) wirePage(f, join);
  for (const f of files) for (const n of own[f.lang] ? [] : f.ids) { if (!tyBy.has(n) || f.types.some(t => t.name === n)) continue; if (f.names.has(n) && !f.names.get(n)) continue; if ('js ts tsx'.includes(f.lang) && !f.names.has(n) && f.imports.length) continue; const t = typeOf(f, n); if (t && t.file.lang[0] === f.lang[0]) dep(f.mod, t.file.mod, n); }

  // düz <script> dosyalarında herkese açık bilgiler: başka dosyadaki const FIYATLAR = [...]
  const topBy = new Map; for (const f of files) for (const n of f.tops || []) { if (!topBy.has(n)) topBy.set(n, []); topBy.get(n).push(f); }
  if (topBy.size) for (const f of files) { if (!f.frees || f.imports.length) continue; let hid = null; for (const n of f.frees) { const l = topBy.get(n), t = l?.length === 1 && l[0]; if (!t || t === f || n.length < 3 || f.mod.out.has(t.mod)) continue; hid ??= new Set([...f.globals, ...f.fns.flatMap(x => [...x.locals])]); if (!hid.has(n) && !t.fns.some(x => x.name === n && !x.parent)) dep(f.mod, t.mod, n); } }

  // haritada görünecek fonksiyonlar: adı olan ve başka bir adlı fonksiyonun içinde kalmayanlar
  const vis = x => !x.parent || (x.parent.cb && !x.cb && vis(x.parent)) || (x.parent.iife || x.cls && !x.cb && x.cls !== x.parent.cls) && vis(x.parent);
  for (const m of mods) {
    m.show = m.fns.filter(x => vis(x) && !(x.iife && m.fns.some(y => y.parent === x && !y.cb)));
    if (m.files[0].page) { m.main = /^index\./i.test(m.name) || !files.some(f => f.page && f !== m.files[0]) ? m.show[0] : null; continue; }
    m.main = m.fns.find(x => (/^(main|Main|wmain|WinMain|wWinMain)$/.test(x.name) || x.name === 'setup' && extOf(m.path) === 'ino') && !x.parent && !(own[m.lang] && x.cls)) || (m.show[0]?.kind === 'top' && (m.files[0].entry && !/(^|\/)(tests?\/|test_|conftest)|_test\.py$/.test(m.path) && (!m.in.size || /^(main|app|run|cli|manage|__main__)\./.test(m.name)) || !m.in.size && /^(index|main|app|server|program|cli|manage|__main__)\./i.test(m.name)) ? m.show[0] : null);
  }
  const same = {}; for (const m of mods) same[m.name] = (same[m.name] || 0) + 1; for (const m of mods) if (same[m.name] > 1 && m.dir) m.name = baseOf(m.dir) + '/' + m.name; // index.js'leri ayırt et
  return { files, mods };
}

/* Bir işin geri verdiği işler: const { ekle, sil: kaldir } = useSepet() ya da const s = useSepet(); s.ekle() */
function wireGiven(f, join) {
  const under = (x, p) => { for (; x; x = x.parent) if (x === p) return true; return false; };
  for (const fn of f.fns) { let text; const done = new Set; for (const c of fn.calls) {
    if (!c.to || c.recv || done.has(c.to)) continue; done.add(c.to); const inner = new Map(c.to.file.fns.filter(x => x.parent === c.to && !x.cb && x.kind !== 'top').map(x => [x.name, x])); if (!inner.size) continue;
    text ??= linesOf(f).slice(fn.l1 - 1, fn.l2).join('\n'); const got = new Map, objs = new Set; for (const m of text.matchAll(new RegExp(`(?:\\b(?:const|let|var)\\s+|,\\s*)(\\{[^{}]*\\}|[\\w$]+)\\s*=\\s*(?:[^;=?]{1,60}\\?\\s*)?(?:await\\s+)?${c.name.replace(/\$/g, '\\$')}\\s*(?:<[^()]*>)?\\(`, 'g'))) { if (m[1][0] !== '{') { objs.add(m[1]); continue; } for (const p of m[1].slice(1, -1).split(',')) { const q = /^\s*([\w$]+)\s*(?::\s*([\w$]+))?/.exec(p); if (q && inner.has(q[1])) got.set(q[2] || q[1], inner.get(q[1])); } }
    if (got.size || objs.size) for (const g of f.fns) if (under(g, fn)) { for (const k of g.calls) { const to = !k.to && (k.recv ? objs.has(k.recv) && inner.get(k.name) : got.get(k.name)); if (to && to !== g) { k.to = to; join(g, to); } else if (k.recv && objs.has(k.recv)) k.maybe = null; } for (const r of g.refs) { const to = got.get(r); if (to && !g.out.has(to) && !g.params.includes(r)) join(g, to); } }
  } }
}

/* Python, Go ve PHP'nin kendi bağlama kuralları: hangi ad hangi dosyadan gelir, hangi çağrı kime gider. */
function linkNew(files, own, dep, byPath) {
  const join = (...p) => norm(p.join('/')), dirs = new Map, inDir = (f, x) => x.file.lang === f.lang && dirOf(x.file.path) === dirOf(f.path);
  for (const f of files) { f.names = new Map; f.stars = []; f.pk = []; const k = f.lang + ':' + dirOf(f.path); if (!dirs.has(k)) dirs.set(k, []); dirs.get(k).push(f); }
  const fnsOf = (f, name) => own[f.lang][0].get(name) || [], tysOf = (f, name) => own[f.lang][1].get(name) || [], plainFn = x => !x.cls && !x.parent && x.kind !== 'top' && !x.cb;

  /* --- içe aktarmalar --- */
  const pyAt = p => { const l = p.toLowerCase(), f = byPath.get(l + '.py') || byPath.get(l + (l ? '/' : '') + '__init__.py'); return f && f.lang === 'py' ? f : null; };
  const pyFind = (from, mod) => {
    const dots = /^\.*/.exec(mod)[0].length, p = mod.slice(dots).replace(/\./g, '/');
    if (dots) { let d = dirOf(from.path); for (let i = 1; i < dots; i++) d = dirOf(d); return pyAt(join(d, p)); }
    const std = PY_STD.has(p.split('/')[0]);
    for (let d = dirOf(from.path); ; d = dirOf(d)) { if (!std || !d) for (const pre of ['', 'src', 'lib', 'python']) { const r = pyAt(join(d, pre, p)); if (r && r !== from) return r; } if (!d) break; }
    if (std || !p.includes('/')) return null; const end = '/' + p.toLowerCase(), hit = files.filter(f => f.lang === 'py' && ('/' + f.path.toLowerCase().replace(/(\/__init__)?\.py$/, '')).endsWith(end)); return hit.length === 1 ? hit[0] : null;
  };
  const bindPy = f => {
    for (const i of f.imports) {
      const t = pyFind(f, i.mod);
      if (i.all) { const s = i.mod.split('.'); if (t) { f.names.set(i.as || s[s.length - 1], { file: t, name: '*' }); dep(f.mod, t.mod, ''); } else f.names.set(i.as || s[0], null); continue; }
      let used = false; for (const [l, r] of Object.entries(i.names)) { const sub = pyFind(f, i.mod + (/\.$/.test(i.mod) ? '' : '.') + r); if (sub && !(t && (t.fns.some(x => x.name === r) || t.types.some(x => x.name === r)))) { f.names.set(l, { file: sub, name: '*' }); dep(f.mod, sub.mod, ''); used = true; } else f.names.set(l, t ? { file: t, name: r } : null); }
      if (t && (i.star || !used)) dep(f.mod, t.mod, ''); if (t && i.star) f.stars.push(t);
    }
  };
  const chase = (file, name, d = 0) => { // başka dosyadan alıp yeniden sunulan adın asıl yeri
    if (d > 4 || file.types.some(t => t.name === name) || file.fns.some(x => x.name === name && plainFn(x))) return { file, name };
    const im = file.names.get(name); if (im) return im.name === '*' ? im : chase(im.file, im.name, d + 1); for (const s of file.stars) { const r = chase(s, name, d + 1); if (r.file.types.some(t => t.name === r.name) || r.file.fns.some(x => x.name === r.name && plainFn(x))) return r; } return { file, name };
  };
  const goFiles = files.filter(f => f.lang === 'go'), goDirs = [...new Set(goFiles.map(f => dirOf(f.path)))]; let roots = [];
  if (goFiles.length) { // go.mod okunmaz: modülün adı, içe aktarmaların proje klasörleriyle örtüşmesinden bulunur
    const score = new Map; for (const f of goFiles) for (const i of f.imports) if (!GO_STD.has(i.go.split('/')[0])) for (const d of goDirs) { if (!d) continue; const s = d.split('/'); for (let k = 0; k < s.length; k++) { const tail = s.slice(k).join('/'); if (i.go.endsWith('/' + tail)) { const key = i.go.slice(0, -tail.length - 1) + '|' + s.slice(0, k).join('/'); if (!score.has(key)) score.set(key, new Set); score.get(key).add(tail); } } }
    const l = [...score].map(([k, v]) => [k.split('|'), v.size]).sort((a, b) => b[1] - a[1] || a[0][0].length - b[0][0].length); if (l.length) roots = l.filter(x => x[1] === l[0][1] || x[1] > 2).map(x => x[0]);
    for (const d of goDirs) { // yalnız kök paketi olan modül: içe aktarırken verilen ad, o klasördeki paketin adıysa
      const pkg = dirs.get('go:' + d).find(f => f.pkg && f.pkg !== 'main' && !/_test$/.test(f.pkg))?.pkg; if (!pkg || goDirs.some(x => x !== d && (!x || d.startsWith(x + '/')))) continue;
      for (const f of goFiles) for (const i of f.imports) { const s = i.go.split('/'); if (s.length > 1 && !GO_STD.has(s[0]) && (i.as || s[s.length - 1]) === pkg && !roots.some(r => i.go === r[0] || i.go.startsWith(r[0] + '/'))) roots.push([i.go, d]); }
    }
  }
  const bindGo = f => { for (const i of f.imports) {
    let hit = null; if (!GO_STD.has(i.go.split('/')[0]) || i.go.includes('.')) for (const [pre, base] of roots) if (i.go === pre || i.go.startsWith(pre + '/')) { const d = join(base, i.go.slice(pre.length)); if (dirs.has('go:' + d)) { hit = d; break; } }
    const s = i.go.split('/'); let nm = s.pop(); if (/^v\d+$/.test(nm) && s.length) nm = s.pop(); nm = nm.replace(/\.v\d+$/, '').replace(/^go-|-go$/g, '');
    if (hit == null) { f.names.set(i.as || nm, null); continue; } const l = dirs.get('go:' + hit).filter(x => !/_test\.go$/.test(x.path)); if (!l.length) continue; f.names.set(i.as || l[0].pkg || nm, { files: l, name: '*' }); f.pk.push(hit);
  } };
  const full = new Map; for (const f of files) if (f.lang === 'php') { const pre = f.ns ? f.ns + '\\' : ''; for (const t of f.types) full.set((pre + t.name).toLowerCase(), t); for (const x of f.fns) if (plainFn(x)) full.set('()' + (pre + x.name).toLowerCase(), x); }
  const bindPhp = f => { for (const i of f.imports) { const t = full.get((i.fn ? '()' : '') + i.use.toLowerCase()); f.names.set(i.as, t ? { file: t.file, name: t.name } : null); } };
  for (const f of files) (f.lang === 'py' ? bindPy : f.lang === 'go' ? bindGo : bindPhp)(f);
  for (const f of files) if (f.lang === 'py') for (const [l, im] of f.names) if (im && im.name !== '*') { const r = chase(im.file, im.name); if (r.file !== im.file) f.names.set(l, r); }

  /* --- bir adın hangi sınıf olduğu --- */
  const typeOf = (f, name) => {
    const c = tysOf(f, name); if (!c.length) return null; const here = c.find(t => t.file === f); if (here) return here;
    if (f.lang === 'go') return c.find(t => inDir(f, t)) || c.find(t => f.pk.includes(dirOf(t.file.path))) || null;
    const im = f.names.get(name); if (im) return c.find(t => t.file === im.file) || null; if (im === null) return null;
    if (f.lang === 'php') return c.find(t => t.file.ns === f.ns) || (c.length === 1 && (!f.ns || !c[0].file.ns) ? c[0] : null);
    for (const s of f.stars) { const r = chase(s, name), t = c.find(t => t.file === r.file); if (t) return t; } return c.find(t => [...f.names.values()].some(x => x && x.name === '*' && x.file === t.file)) || null;
  };
  const inType = (name, t, d = 0) => { // sınıfın kendisinde, yoksa türediklerinde
    if (!t || d > 6) return null; const c = fnsOf(t.file, name).filter(x => x.cls === t.name && !x.cb && (!x.parent || x.parent.cls !== t.name)), hit = c.find(x => x.file === t.file) || (t.file.lang === 'go' ? c.find(x => inDir(t.file, x)) : null); if (hit) return hit;
    for (const b of t.bases) if (b !== t.name) { const r = inType(name, typeOf(t.file, b), d + 1); if (r) return r; } return null;
  };
  const real = (f, v, d = 0) => { // "()sepet_ac": o fonksiyonun döndürdüğü sınıf
    if (!v) return null; if (v.slice(0, 2) !== '()') return typeOf(f, v); const n = v.slice(2), im = f.names.get(n), l = fnsOf(f, n).filter(x => x.ret), x = l.find(x => x.file === f) || (im && l.find(x => x.file === im.file)) || (l.length === 1 ? l[0] : l.find(x => inDir(f, x) || f.pk.includes(dirOf(x.file.path)))); return x && d < 2 ? typeOf(x.file, x.ret) : null;
  };
  const varType = (fn, name) => { // [biliniyor mu, sınıf]
    for (let p = fn; p; p = p.parent) if (p.vt?.has(name)) return [true, real(p.file, p.vt.get(name))]; const f = fn.file; if (f.vt.has(name)) return [true, real(f, f.vt.get(name))];
    if (f.lang === 'go') for (const x of dirs.get('go:' + dirOf(f.path))) if (x.vt.has(name)) { const t = real(x, x.vt.get(name)); if (t) return [true, t]; } return [false, null];
  };
  const scoped = (fn, c, l) => { for (let p = fn; p && p.kind !== 'top'; p = p.parent) { const r = l.find(x => x.parent === p && !x.cb); if (r) return r; if (!c.dyn && p.locals.has(c.name)) return null; } };
  const lone = (l, any) => { const o = l.filter(x => x.cls && !x.cb && !x.parent && (any || !COMMON.has(x.name) && !COMMON.has(x.name[0].toLowerCase() + x.name.slice(1)) && !COMMON_NEW.has(x.name))); return o.length === 1 ? o[0] : null; };

  function resolve(fn, c) {
    const f = fn.file, L = f.lang, cand = fnsOf(f, c.name).filter(x => x.kind !== 'get' && x.kind !== 'set'), make = t => { c.type = t; return CTOR[L] ? inType(CTOR[L], t) : null; };
    let cls = '', me = ''; for (let p = fn; p; p = p.parent) { cls ||= p.cls; me ||= p.self; } const mine = cls ? typeOf(f, cls) : null, recv = c.recv && c.recv === me ? 'this' : c.recv;
    if (c.nw) { const t = typeOf(f, c.name); return t ? make(t) : null; }
    if (recv === '?' && c.via) { const p = c.via.to || resolve(fn, c.via), t = c.via.type || p && (p.kind === 'ctor' ? typeOf(p.file, p.cls) : p.ret && typeOf(p.file, p.ret)); if (t) return inType(c.name, t); }
    if (recv === 'this') return mine ? inType(c.name, mine) : cand.find(x => x.cls === cls && x.file === f) || null;
    if (recv === 'super') { for (const b of mine?.bases || []) { const r = inType(c.name, typeOf(mine.file, b)); if (r) return r; } return null; }
    if (!recv) {
      const s = scoped(fn, c, cand); if (s || s === null) return s; const loc = cand.find(x => x.file === f && plainFn(x)); if (loc || c.dyn) return loc || null;
      if (L === 'go') { const r = cand.find(x => plainFn(x) && inDir(f, x)); if (!r) { const t = typeOf(f, c.name); if (t) c.type = t; } return r || null; }
      const im = f.names.get(c.name); if (L === 'php') return im ? im.file.fns.find(x => x.name === im.name && plainFn(x)) || null : cand.find(x => plainFn(x) && x.file.ns === f.ns && f.ns) || (l => l.length === 1 ? l[0] : null)(cand.filter(x => plainFn(x) && !x.file.ns));
      const t = typeOf(f, c.name); if (t) return make(t); if (im) return im.file.fns.find(x => x.name === im.name && plainFn(x)) || null; if (im === null) return null;
      for (const s of f.stars) { const r = chase(s, c.name), x = r.file.fns.find(x => x.name === r.name && plainFn(x)); if (x) return x; } return null;
    }
    if (c.root && c.root !== recv && f.names.get(c.root) === null) return null;
    if (f.names.has(recv)) {
      const im = f.names.get(recv); if (!im) return null; const fs = im.files || [im.file];
      if (im.name === '*') { for (const x of fs) { const r = x.fns.find(y => y.name === c.name && plainFn(y)); if (r) return r; } for (const x of fs) { const t = x.types.find(y => y.name === c.name); if (t) return make(t); } if (im.file) { const r = chase(im.file, c.name); if (r.file !== im.file) { const t = r.file.types.find(y => y.name === r.name); return t ? make(t) : r.file.fns.find(y => y.name === r.name && plainFn(y)) || null; } } return null; }
      const t = typeOf(f, recv) || real(im.file, im.file.vt.get(im.name)); if (t) return inType(c.name, t);
    }
    const [known, t] = varType(fn, recv); if (t) return inType(c.name, t) || (t.kw === 'interface' || t.bases.length || L === 'py' ? lone(cand, t.kw === 'interface') : null); if (known) return null;
    const st = typeOf(f, recv); if (st) return inType(c.name, st); return recv === '?' ? null : lone(cand);
  }
  const wire = (fn, join) => {
    const f = fn.file; for (const c of fn.calls) { const to = resolve(fn, c); if (to && to !== fn) { c.to = to; join(fn, to); } if (c.type) dep(f.mod, c.type.file.mod, c.type.name); }
    for (const r of fn.refs) { // çağrılmadan verilen fonksiyonlar: http.HandleFunc("/", anasayfa)
      const l = fnsOf(f, r).filter(x => !x.cb && x !== fn && x.kind !== 'ctor'); if (!l.length) continue; let to = scoped(fn, { name: r }, l); if (to === null) continue; const im = f.names.get(r);
      to ??= l.find(x => x.file === f && !x.parent && (!x.cls || x.cls === fn.cls)) || (im?.file && l.find(x => x.file === im.file && plainFn(x))) || (f.lang === 'go' ? l.find(x => plainFn(x) && inDir(f, x)) : null); if (to && !fn.params.includes(r) && !fn.out.has(to)) join(fn, to);
    }
    if (fn.parent && fn.cb) { fn.parent.out.set(fn, 1); fn.in.set(fn.parent, 1); }
  };
  const finish = () => { for (const f of files) {
    for (const n of f.ids) if (own[f.lang][1].has(n) && !f.types.some(t => t.name === n)) { const t = typeOf(f, n); if (t) dep(f.mod, t.file.mod, n); }
    for (const d of f.pk) { const l = dirs.get('go:' + d); if (!l.some(x => f.mod.out.has(x.mod))) { const nm = baseOf(d) + '.go', t = l.find(x => baseOf(x.path) === nm) || l.reduce((a, b) => b.src.length > a.src.length ? b : a); dep(f.mod, t.mod, ''); } } // yalnız sabiti kullanılan paket
  } };
  return { wire, finish };
}
