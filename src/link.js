/* Dosyaları birbirine bağlar: kim kimi çağırıyor, hangi dosya hangisini kullanıyor. */
const EXT = { js: 'js', mjs: 'js', cjs: 'js', jsx: 'js', ts: 'ts', mts: 'ts', cts: 'ts', tsx: 'tsx', vue: 'ts', svelte: 'ts', cs: 'cs', java: 'java', c: 'c', h: 'cpp', hpp: 'cpp', hh: 'cpp', hxx: 'cpp', inl: 'cpp', cpp: 'cpp', cc: 'cpp', cxx: 'cpp', ino: 'cpp' };
const LNAME = { js: 'JavaScript', ts: 'TypeScript', tsx: 'TypeScript', cs: 'C#', java: 'Java', c: 'C', cpp: 'C++' };
const SKIP_DIR = /^(node_modules|bower_components|\..+|dist|build|out|bin|obj|target|vendor|packages|coverage|__pycache__|Library|Temp|Logs|Debug|Release|x64|x86|cmake-build-.*|third_party|3rdparty|Intermediate|Binaries|Saved|DerivedDataCache)$/;
const SKIP_FILE = /\.(min|bundle|chunk|designer|g|g\.i|generated)\.\w+$|\.d\.[mc]?ts$|AssemblyInfo\.cs$|AssemblyAttributes\.cs$/i;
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

function link(files) {
  let uid = 0; const byPath = new Map, byBare = new Map, fnBy = new Map, tyBy = new Map;
  for (const f of files) {
    byPath.set(f.path.toLowerCase(), f); const b = noExt(f.path).toLowerCase(); if (!byBare.has(b)) byBare.set(b, f);
    for (const x of f.fns) { x.id = ++uid; x.file = f; x.out = new Map; x.in = new Map; if (x.kind !== 'top') { if (!fnBy.has(x.name)) fnBy.set(x.name, []); fnBy.get(x.name).push(x); } }
    for (const t of f.types) { t.file = f; if (!t.anon && !t.local) { if (!tyBy.has(t.name)) tyBy.set(t.name, []); tyBy.get(t.name).push(t); } }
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

  for (const f of files) {
    f.names = new Map;
    for (const i of f.imports) { const t = resolveJS(f, i.spec); for (const [l, r] of Object.entries(i.names)) f.names.set(l, t ? { file: t, name: r } : null); if (t) dep(f.mod, t.mod, ''); }
    for (const i of f.inc) { const t = resolveInc(f, i.path); if (t) dep(f.mod, t.mod, ''); }
  }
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
      if (f.globals.has(c.name)) return null;
      const free = cand.filter(x => (js ? !x.cls : true) && !x.parent && x.file.lang[0] === f.lang[0] && !x.cb); if (free.length === 1 && (!js || !f.imports.length)) return free[0];
      const near = free.filter(x => f.mod.out.has(x.file.mod)); return near.length === 1 && !js ? near[0] : null;
    }
    if (f.names.has(c.recv)) { const im = f.names.get(c.recv); if (!im) return null; const r = im.file.fns.find(x => x.name === c.name && x.kind !== 'top'); if (r) return r; }
    const tn = f.vt.get(c.recv), t = (tn && typeOf(f, tn)) || typeOf(f, c.recv); if (t) { const r = inType(c.name, t, f); if (r) return r; if (tn) return null; } else if (js && BUILTIN.has(c.recv)) return null; // Promise.all() projedeki bir "all" değildir
    for (const m of f.mod.files) { const u = m.vt.get(c.recv), t2 = u && typeOf(f, u); if (t2) { const r = inType(c.name, t2, f); if (r) return r; } }
    // b.ciz() sıradan bir ciz fonksiyonu değildir: ancak sınıf ya da nesne üyesine, bir de window.ciz() gibi genel adlara bağlan
    const o = cand.filter(x => (x.cls || js && (x.prop || /^(window|globalThis|self)$/.test(c.recv))) && x.file.lang[0] === f.lang[0] && !x.cb && !x.parent); return o.length === 1 && !COMMON.has(c.name) && c.recv !== '?' ? o[0] : null;
  }
  const join = (a, b, soft) => { if (a === b || !b) return; a.out.set(b, (a.out.get(b) || 0) + 1); b.in.set(a, (b.in.get(a) || 0) + 1); dep(a.file.mod, b.file.mod, b.name); };
  for (const f of files) for (const fn of f.fns) {
    for (const c of fn.calls) { const to = resolve(fn, c); if (to && to !== fn) { c.to = to; join(fn, to); } if (c.type) dep(f.mod, c.type.file.mod, c.type.name); }
    for (const r of fn.refs) { // çağrılmadan verilen fonksiyonlar: onClick={kaydet}
      const c = (fnBy.get(r) || []).filter(x => !x.cb && x.kind !== 'top' && x !== fn && x.kind !== 'ctor'); let to = scoped(fn, r, c); if (to === null) continue; to ??= c.find(x => x.file === f && !x.parent && (!x.cls || x.cls === fn.cls));
      if (!to && f.names.get(r)) to = c.find(x => x.file === f.names.get(r).file && !x.parent); if (to && !fn.params.includes(r) && !fn.out.has(to)) join(fn, to);
    }
    if (fn.parent && fn.cb) { fn.parent.out.set(fn, 1); fn.in.set(fn.parent, 1); }
  }
  for (const f of files) for (const n of f.ids) { if (!tyBy.has(n) || f.types.some(t => t.name === n)) continue; if (f.names.has(n) && !f.names.get(n)) continue; if ('js ts tsx'.includes(f.lang) && !f.names.has(n) && f.imports.length) continue; const t = typeOf(f, n); if (t && t.file.lang[0] === f.lang[0]) dep(f.mod, t.file.mod, n); }

  // haritada görünecek fonksiyonlar: adı olan ve başka bir adlı fonksiyonun içinde kalmayanlar
  const vis = x => !x.parent || (x.parent.cb && !x.cb && vis(x.parent)) || (x.parent.iife || x.cls && !x.cb && x.cls !== x.parent.cls) && vis(x.parent);
  for (const m of mods) {
    m.show = m.fns.filter(x => vis(x) && !(x.iife && m.fns.some(y => y.parent === x && !y.cb)));
    m.main = m.fns.find(x => (/^(main|Main|wmain|WinMain|wWinMain)$/.test(x.name) || x.name === 'setup' && extOf(m.path) === 'ino') && !x.parent) || (m.show[0]?.kind === 'top' && !m.in.size && /^(index|main|app|server|program|cli)\./i.test(m.name) ? m.show[0] : null);
  }
  const same = {}; for (const m of mods) same[m.name] = (same[m.name] || 0) + 1; for (const m of mods) if (same[m.name] > 1 && m.dir) m.name = baseOf(m.dir) + '/' + m.name; // index.js'leri ayırt et
  return { files, mods };
}
