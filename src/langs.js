/* Python, Go ve PHP: ortak okuyucunun (parser.js) bu dillere özel yanları.
   1) Biçim: Python girintisi, Go satır sonları ve PHP'nin "if: endif" yazımı, araya boyu sıfır parçalar konarak
      { } ( ) ; ile yazılmış gibi gösterilir. Konumlar kaynaktaki yerini korur, adımları ayıran kod bütün dillerde aynı kalır.
   2) Kurallar: fonksiyon, sınıf ve içe aktarma yazımları. */
const NEW_LANG = words('py go php');
const KW_PY = words('if elif else for while try except finally with def class return raise break continue pass import from as in is not and or lambda yield async await global nonlocal del assert True False None');
const KW_GO = words('if else for switch select case default return break continue goto fallthrough func go defer range var const type struct interface map chan package import');
const KW_PHP = words('if else elseif for foreach while do switch case default match return throw try catch finally break continue goto new clone instanceof function fn use class interface trait enum extends implements namespace const var public private protected static abstract final readonly global echo print include include_once require require_once as and or xor yield list array isset unset empty exit die declare insteadof null true false int float string bool void mixed callable iterable object never self parent');
const kwOf = lg => lg.py ? KW_PY : lg.go ? KW_GO : lg.php ? KW_PHP : KW;
const dotOf = lg => words(lg.php ? '-> :: ?->' : '. -> :: ?.');
const CTRL = { py: words('if for while try switch with return break continue else'), go: words('if for switch select return break continue goto else'), php: words('if for foreach while do switch try return throw break continue goto else') };
const CTOR = { py: '__init__', php: '__construct' };

const PUNCT_PY = /\*\*=|\/\/=|>>=|<<=|\.\.\.|->|:=|\*\*|\/\/|<<|>>|[-+*/%&|^=!<>@]=|[^]/y;
const PUNCT_GO = /\.\.\.|<<=|>>=|&\^=|:=|<-|&&|\|\||\+\+|--|&\^|<<|>>|[-+*/%&|^=!<>]=|[^]/y;
const PUNCT_PHP = /\?->|\?\?=|\?\?|===|!==|<=>|\*\*=|\*\*|\.\.\.|<<=|>>=|=>|->|::|&&|\|\||\+\+|--|<<|>>|[-+*/%&|^=!<>.]=|[^]/y;
const ID_PHP = /\$+[\p{L}_][\p{L}\p{N}_]*|\\?[\p{L}_][\p{L}\p{N}_]*(?:\\[\p{L}_][\p{L}\p{N}_]*)*/uy;
const PY_STR = /[rbuft]{0,2}["']/iy, HEREDOC = /<<<[ \t]*(["']?)(\w+)\1[^\n]*\n/y;

/* ---------- yazılar: başladığı yeri alır, bittiği yeri verir ---------- */
function endPyStr(src, p) {
  const m = /([a-z]*)('''|"""|'|")/iy; m.lastIndex = p; const r = m.exec(src), q = r[2], f = /[ft]/i.test(r[1]), long = q.length > 1; let i = p + r[0].length, d = 0;
  while (i < src.length) {
    const c = src[i]; if (c === '\\') { i += 2; continue; } if (c === '\n' && !long) return i;
    if (f && c === '{') { if (!d && src[i + 1] === '{') { i += 2; continue; } d++; }
    else if (f && c === '}') { if (d) d--; }
    else if (d && (c === '"' || c === "'") && !(long && src.startsWith(q, i))) { i = endPyStr(src, i); continue; }
    else if (src.startsWith(q, i)) return i + q.length;
    i++;
  }
  return src.length;
}
function endPhpStr(src, p) {
  const q = src[p]; let i = p + 1, d = 0;
  while (i < src.length) {
    const c = src[i]; if (c === '\\') { i += 2; continue; }
    if (d) { if (c === '{') d++; else if (c === '}') d--; else if (c === '"' || c === "'") { i = endPhpStr(src, i); continue; } }
    else if (c === q) return i + 1; else if (q === '"' && c === '{' && src[i + 1] === '$') d = 1;
    i++;
  }
  return src.length;
}
function endAttr(src, p) { // PHP: #[Ad(...)]
  let d = 0, i = p + 1; while (i < src.length) { const c = src[i]; if (c === '"' || c === "'") { i = endPhpStr(src, i); continue; } if (c === '[') d++; else if (c === ']' && !--d) return i + 1; i++; } return src.length;
}

/* ---------- 1) biçim ---------- */
const seam = (v, at, LS) => ({ t: /^\w/.test(v) ? 'id' : 'p', v, s: at, e: at, l: lineOf(LS, Math.max(0, at - 1)), z: 1 });
const pairs = T => { const m = new Int32Array(T.length).fill(-1), st = [], P = { ')': '(', ']': '[', '}': '{' }; T.forEach((t, i) => { if (t.t !== 'p') return; if (t.v === '(' || t.v === '[' || t.v === '{') return void st.push(i); const o = P[t.v]; if (o) for (let j = st.length - 1; j >= 0; j--) if (T[st[j]].v === o) { m[st[j]] = i; m[i] = st[j]; st.length = j; break; } }); return m; };

const PY_BLOCK = words('if elif else for while try except finally with def class match case');
function shapePy(T, src, LS) {
  const out = [], n = T.length, L = [], st = [{ at: -1 }]; let at = 0;
  const z = (v, p = at) => out.push(seam(v, p, LS)), put = (t, v) => { out.push(v ? { ...t, t: v === '{' ? 'p' : 'id', v } : t); at = t.e; };
  const col = t => { let c = 0; for (let i = LS[t.l - 1]; i < t.s; i++) c = src[i] === '\t' ? (c | 7) + 1 : c + 1; return c; };
  for (let i = 0, d = 0, a = 0; i < n; i++) { // mantıksal satırlar: parantez içindeki ve \ ile süren satırlar tektir
    const t = T[i], u = T[i + 1]; if (t.t === 'p') { if ('([{'.includes(t.v)) d++; else if (')]}'.includes(t.v)) d = Math.max(0, d - 1); }
    const br = !u || !u.j && src.slice(t.e, u.s).includes('\n'); if (br && d && u && /^(def|class|import|from|@)$/.test(u.v) && u.t !== 'str' && !col(u)) d = 0; // kapanmamış parantez dosyanın gerisini yutmasın
    if (br && !d || !u) { L.push({ a, b: i + 1, ind: col(T[a]) }); a = i + 1; }
  }
  const colon = (a, b) => { let d = 0, lam = 0; for (let i = a; i < b; i++) { const t = T[i]; if (t.t === 'id') { if (!d && t.v === 'lambda') lam++; continue; } if (t.t !== 'p') continue; if ('([{'.includes(t.v)) d++; else if (')]}'.includes(t.v)) d--; else if (t.v === ':' && !d) { if (lam) lam--; else return i; } } return -1; };
  const flat = (a, b) => { for (let i = a; i < b; i++) put(T[i]); if (b > a && !(T[b - 1].t === 'p' && T[b - 1].v === ';')) z(';'); }, shut = () => { if (st.pop().brace) z('}'); };
  L.forEach((x, li) => {
    while (st.length > 1 && x.ind <= st[st.length - 1].at) shut();
    const { a, b } = x, k = T[a].t === 'id' && T[a].v === 'async' && a + 1 < b ? a + 1 : a, kw = T[k].t === 'id' && PY_BLOCK.has(T[k].v) ? T[k].v : '', c = kw ? colon(k + 1, b) : -1, next = L[li + 1];
    if (c < 0) return flat(a, b);
    if (kw === 'match') { // yalnız altında "case" varsa bir seçimdir, yoksa sıradan bir ad
      if (c !== b - 1 || c === k + 1 || !next || next.ind <= x.ind || T[next.a].v !== 'case') return flat(a, b);
      put(T[k], 'switch'); z('(', T[k + 1].s); for (let i = k + 1; i < c; i++) put(T[i]); z(')'); put(T[c], '{'); st.push({ at: x.ind, brace: 1, sw: 1 }); return;
    }
    if (kw === 'case') { if (!st[st.length - 1].sw) return flat(a, b); for (let i = a; i <= c; i++) put(T[i]); if (c + 1 < b) flat(c + 1, b); else st.push({ at: x.ind }); return; }
    if (k > a) put(T[a]); if (kw === 'elif') { z('else', T[k].s); put(T[k], 'if'); } else put(T[k], kw === 'except' ? 'catch' : null);
    const h = kw === 'except' && T[k + 1].v === '*' ? k + 2 : k + 1, par = h < c && /^(if|elif|for|while|with|except)$/.test(kw);
    if (par) z('(', T[h].s); for (let i = h; i < c; i++) put(T[i]); if (par) z(')'); put(T[c], '{');
    if (c + 1 < b) { flat(c + 1, b); z('}'); } else st.push({ at: x.ind, brace: 1 });
  });
  while (st.length > 1) shut(); return out;
}

function shapeGo(T, src, LS) {
  const A = []; T.forEach((t, i) => { // dilin kendi kuralı: satır bir değerle biterse deyim de biter
    A.push(t); const u = T[i + 1]; if (u && !src.slice(t.e, u.s).includes('\n')) return;
    if (t.t === 'id' ? !KW_GO.has(t.v) || /^(break|continue|fallthrough|return)$/.test(t.v) : t.t !== 'p' || [')', ']', '}', '++', '--'].includes(t.v)) A.push(seam(';', t.e, LS));
  });
  const m = pairs(A), add = new Map, ins = (i, s) => { if (!add.has(i)) add.set(i, []); add.get(i).push(s); };
  A.forEach((t, i) => { // if x := f(); x > 0 {  ->  if (x := f(); x > 0) {
    if (t.t !== 'id' || !/^(if|for|switch|select)$/.test(t.v) || A[i - 1]?.v === '.') return; let q = i + 1;
    for (; q < A.length; q++) {
      const v = A[q].t === 'p' ? A[q].v : ''; if (v === '{') { const u = A[m[q] + 1]; if (m[q] > 0 && u && u.t === 'p' && !u.z && ![')', '}', ']'].includes(u.v)) { q = m[q]; continue; } break; } // []string{"a"} gibi bir değer mi, blok mu?
      if (v === '(' || v === '[') { if (m[q] < 0) return; q = m[q]; continue; } if (v === ')' || v === '}' || A[q].z) return;
    }
    if (q < A.length) { ins(i + 1, seam('(', t.e, LS)); ins(q, seam(')', A[q - 1].e, LS)); }
  });
  if (!add.size) return A; const out = []; A.forEach((t, i) => { if (add.has(i)) out.push(...add.get(i)); out.push(t); }); return out;
}

function shapePhp(T, src, LS) {
  if (!T.some(t => t.t === 'id' && /^(elseif|end(if|for|foreach|while|switch))$/i.test(t.v))) return T;
  const m = pairs(T), alt = new Set, open = new Set, out = [];
  T.forEach((t, i) => { if (t.t !== 'id' || !/^(if|elseif|else|for|foreach|while|switch)$/i.test(t.v)) return; const q = /^else$/i.test(t.v) ? i + 1 : T[i + 1]?.v === '(' && m[i + 1] > 0 ? m[i + 1] + 1 : -1; if (q > 0 && T[q]?.t === 'p' && T[q].v === ':') { alt.add(i); open.add(q); } });
  T.forEach((t, i) => {
    if (open.has(i)) return out.push({ ...t, v: '{' }); if (t.t !== 'id') return out.push(t); const v = t.v.toLowerCase();
    if (/^end(if|for|foreach|while|switch)$/.test(v)) return out.push({ ...t, t: 'p', v: '}' });
    if (alt.has(i) && /^else/.test(v)) out.push(seam('}', t.s, LS)); if (v === 'elseif') { out.push(seam('else', t.s, LS), { ...t, v: 'if' }); return; } out.push(t);
  });
  return out;
}
const shape = (lg, T, src, LS) => lg.py ? shapePy(T, src, LS) : lg.go ? shapeGo(T, src, LS) : lg.php ? shapePhp(T, src, LS) : T;

/* Python belgesi: ilk paragraf yeter, girdi listeleri alınmaz */
function docText(v) {
  const l = v.replace(/^[a-z]*("""|'''|"|')/i, '').replace(/("""|'''|"|')$/, '').split('\n').map(x => x.trim()), a = l.findIndex(Boolean); if (a < 0) return '';
  let b = a; while (b < l.length && l[b] && !(b > a && /^(args|arguments|parameters|params|returns?|raises|yields|examples?|notes?|usage|attributes)\s*:|^:\w+|^>>>|^[-=~]{3,}$/i.test(l[b]))) b++; return cleanComment(l.slice(a, b).join('\n'));
}

/* ---------- 2) kurallar ---------- */
function rulesFor(lg, E) {
  const { T, M, N, V, id, skip, close, text, L1, L2, base, mk, mkEnd, list, simple, simpleEnd, afterSemi, control, scan, typeDecl, docAt, types, fns, top, file, KW: K, DOT, isClose } = E;
  const next = (i, end) => ({ i: afterSemi(simpleEnd(i, end), end) }), bare = v => v.replace(/^\$+/, ''), str = k => T[k].v.replace(/^[a-z]*["'`]+|["'`]+$/gi, '');
  const segs = (a, b) => { const r = []; let s = a; for (let k = a; k < b; k = skip(k, b)) if (V(k) === ',') { if (k > s) r.push([s, k]); s = k + 1; } if (b > s) r.push([s, b]); return r; };
  const find = (a, b, v) => { for (let k = a; k < b; k = skip(k, b)) if (V(k) === v) return k; return -1; };
  const last = (a, b) => { let r = ''; for (let k = a; k < b && id(k); k += 2) { r = V(k); if (V(k + 1) !== '.') break; } return r; }; // a.b.C -> C
  const local = (f, ctx, i, e) => { if (!ctx.fn) return { i: e }; const n = base('def', i, e); n.fns = [f]; return { n, i: e }; };
  const quit = (i, p, end, ctx, k = 'return') => { const e = simpleEnd(i, end), n = mkEnd(k, i, p > 0 ? p + 1 : i + 1, p > 0 ? close(p, end) : i + 1, ctx); n.stop = true; return { n, i: afterSemi(e, end) }; }; // programı bitiren çağrılar
  const inString = (v, re, out, own) => { for (const m of v.matchAll(re)) for (const c of m[1].matchAll(/(?:([\w$\])]+)(?:\.|->|::))?([A-Za-z_]\w*)\(/g)) { const x = { name: c[2], recv: /^(self|cls|\$this)$/.test(c[1]) ? 'this' : /[\])]$/.test(c[1] || '') ? '?' : c[1] || '' }; out.calls.push(x); own.calls.push(x); } };

  /* ===== Python ===== */
  function py() {
    let deco = []; const alone = (k, e) => T[k]?.t === 'str' && (k + 1 >= e || V(k + 1) === ';');
    const bind = (a, b, set) => { for (let k = a; k < b; k++) { if (V(k) === '[' && k > a && (id(k - 1) || isClose(k - 1))) { k = close(k, b); continue; } if (id(k) && !K.has(V(k)) && !DOT.has(V(k - 1)) && !['.', '[', '('].includes(V(k + 1))) set.add(V(k)); } };
    function stmt(i, end, ctx, start) {
      const t = T[i], v = V(i);
      if (t.t === 'p' && [';', ')', ']', '}', ','].includes(v)) return { i: i + 1 };
      if (alone(i, end)) return { i: i + 2 };
      if (v === '@') { const e = simpleEnd(i + 1, end); deco.push([i + 1, e]); return e + 1 < end ? stmt(e + 1, end, ctx, start) : { i: e + 1 }; }
      if (v === 'def' || v === 'async' && V(i + 1) === 'def') return def(i, end, ctx, start);
      if (v === 'class') return cls(i, end, ctx, start); deco = [];
      if ((v === 'pass' || v === '...') && (i + 1 >= end || V(i + 1) === ';')) return { i: afterSemi(i + 1, end) };
      if (v === 'import' || v === 'from') return imp(i, end); if (v === 'global' || v === 'nonlocal') return next(i, end);
      if (ctx.kind === 'class') return member(i, end, ctx);
      if (v === 'raise') { const e = simpleEnd(i + 1, end), f = find(i + 1, e, 'from'), n = mkEnd('throw', i, i + 1, f > 0 ? f : e, ctx); return { n, i: afterSemi(e, end) }; }
      if (v === 'sys' && V(i + 1) === '.' && V(i + 2) === 'exit' && V(i + 3) === '(' || /^(exit|quit)$/.test(v) && V(i + 1) === '(') return quit(i, V(i + 1) === '(' ? i + 1 : i + 3, end, ctx);
      const k = v === 'async' ? i + 1 : i; return CTRL.py.has(V(k)) && control(k, end, ctx) || simple(i, end, ctx);
    }
    function def(i, end, ctx, start) {
      const k = V(i) === 'async' ? i + 1 : i, name = V(k + 1), ds = deco; deco = []; let po = k + 2; if (V(po) === '[') po = skip(po, end); if (V(po) !== '(') return next(i, end);
      const pc = close(po, end); let bo = pc + 1; while (bo < end && V(bo) !== '{' && V(bo) !== ';') bo = skip(bo, end); if (V(bo) !== '{' || bo >= end) return { i: afterSemi(bo, end) };
      const be = close(bo, end), inC = ctx.kind === 'class', tag = ds.map(([a, b]) => text(a, b)), kind = inC && name === '__init__' ? 'ctor' : inC && name === '__del__' ? 'dtor' : tag.some(x => /(^|[._])property$/.test(x)) ? 'get' : tag.some(x => /\.setter$/.test(x)) ? 'set' : '';
      const f = mk({ name, kind, start, po, pc, bo, be, end: be + 1, async: k > i, self: inC && !tag.includes('staticmethod') && id(po + 1) ? V(po + 1) : '', doc: alone(bo + 1, be) && docText(T[bo + 1].v) || undefined }, ctx), c = { kind: 'fn', fn: f, cls: ctx.cls };
      for (let q = pc + 1; q < bo; q++) if (id(q) && /^[A-Z]/.test(V(q)) && !/^(Optional|List|Dict|Tuple|Set|Iterable|Iterator|Generator|Union|Any|None|Type|Sequence)$/.test(V(q))) { f.ret = V(q); break; }
      for (const [a, b] of ds) scan(a, b, c); for (const [a, b] of segs(po + 1, pc)) { const q = find(a, b, '='); if (q > 0) scan(q + 1, b, c); }
      if (kind === 'ctor') for (let q = bo; q < be; q++) if (V(q) === f.self && V(q + 1) === '.' && id(q + 2) && (V(q + 3) === '=' || V(q + 3) === ':') && !ctx.cls.fields.includes(V(q + 2))) ctx.cls.fields.push(V(q + 2));
      return inC ? { i: be + 1 } : local(f, ctx, i, be + 1);
    }
    function cls(i, end, ctx, start) {
      const ds = deco; deco = []; let q = i + 2; const bases = []; if (V(q) === '[') q = skip(q, end);
      if (V(q) === '(') { for (const [a, b] of segs(q + 1, close(q, end))) if (find(a, b, '=') < 0) { const x = last(a, b); if (x && x !== 'object') bases.push(x); } q = skip(q, end); }
      while (q < end && V(q) !== '{' && V(q) !== ';') q = skip(q, end); if (V(q) !== '{' || q >= end) return { i: afterSemi(q, end) };
      const e = close(q, end), ty = { name: V(i + 1), kw: 'class', fields: [], bases, l1: L1(start), l2: L2(e + 1), doc: alone(q + 1, e) && docText(T[q + 1].v) || docAt(start), local: !!ctx.fn };
      types.push(ty); for (const [a, b] of ds) scan(a, b, { kind: 'fn', fn: ctx.fn, cls: null }); list(q + 1, e, { kind: 'class', cls: ty, fn: ctx.fn }); return { i: e + 1, type: 1 };
    }
    function member(i, end, ctx) {
      if (/^(if|else|for|while|try|with|switch|catch|finally)$/.test(V(i))) { let q = i + 1; while (q < end && V(q) !== '{' && V(q) !== ';') q = skip(q, end); if (V(q) !== '{') return { i: q + 1 }; const e = close(q, end); list(q + 1, e, ctx); return { i: e + 1 }; }
      const e = simpleEnd(i, end), q = find(i, e, '='); if (id(i) && [':', '=', ','].includes(V(i + 1))) ctx.cls.fields.push(V(i)); if (q > 0) scan(i, e, { kind: 'fn', fn: ctx.fn, cls: ctx.cls }); return { i: afterSemi(e, end) };
    }
    function imp(i, end) {
      const e = simpleEnd(i, end); if (V(i) === 'import') { for (const [a, b] of segs(i + 1, e)) { const s = find(a, b, 'as'); file.imports.push({ mod: text(a, s > 0 ? s : b).replace(/\s/g, ''), as: s > 0 ? V(s + 1) : '', all: true }); } return { i: afterSemi(e, end) }; }
      let k = i + 1, mod = ''; while (k < e && V(k) !== 'import') mod += T[k++].v; k++; let lim = e; if (V(k) === '(') { lim = close(k, e); k++; }
      const names = {}; let star = false; for (const [a, b] of segs(k, lim)) if (V(a) === '*') star = true; else if (id(a)) names[V(b - 1)] = V(a); file.imports.push({ mod, names, star }); return { i: afterSemi(e, end) };
    }
    function note(a, b, own) { // bu parçada değer verilen adlar: aynı adlı bir fonksiyonla karışmasın
      let q = -1; for (let k = a; k < b; k = skip(k, b)) if (V(k) === '=') q = k; if (q > a) { let c = find(a, q, ':'); bind(a, c > 0 ? c : q, own.locals); }
      for (let k = a; k < b; k++) { if (V(k) === 'for') { let e = k + 1; while (e < b && V(e) !== 'in') e++; bind(k + 1, e, own.locals); } else if (V(k) === 'as' && id(k + 1)) own.locals.add(V(k + 1)); else if (V(k) === ':=' && id(k - 1)) own.locals.add(V(k - 1)); }
    }
    function look(k, a, b, own, out, add) {
      if (T[k].t === 'str') { if (/^[rbu]*[ft]/i.test(T[k].v)) inString(T[k].v, /\{([^{}]+)\}/g, out, own); return 0; }
      if (V(k) !== 'lambda') return 0; const c = find(k + 1, b, ':'); if (c < 0) return 0; let e = c + 1; while (e < b && !isClose(e) && V(e) !== ',') e = skip(e, b);
      if (V(k - 1) === '=' && k - 1 > a && e >= b) return add({ start: k, po: k, pc: c, ea: c + 1, eb: b, end: b }); bind(k + 1, c, own.locals); return c + 1;
    }
    const params = (a, b) => segs(a + 1, b).map(([s, e]) => { while (s < e && (V(s) === '*' || V(s) === '**')) s++; return id(s) && s < e ? V(s) : ''; });
    function typed(a, b, vt) { // hangi ad hangi sınıftan: x: Sepet, x = Sepet(), x = sepet_ac()
      const set = (k, v) => { if (!vt.has(k)) vt.set(k, v); };
      for (let k = a; k < b; k++) {
        if (V(k) === ':' && id(k - 1)) { let q = k + 1; if (/^(Optional|Final|ClassVar|Annotated)$/.test(V(q)) && V(q + 1) === '[') q += 2; const x = T[q]?.t === 'str' ? str(q) : last(q, b); if (/^[A-Z]\w*$/.test(x)) set(V(k - 1), x); }
        if (V(k) === '=' && id(k - 1)) { let q = k + 1; if (V(q) === 'await') q++; while (id(q) && V(q + 1) === '.') q += 2; if (id(q) && !K.has(V(q)) && V(q + 1) === '(') set(V(k - 1), /^[A-Z]/.test(V(q)) ? V(q) : '()' + V(q)); }
        if (V(k) === 'as' && id(k + 1) && V(k - 1) === ')' && M[k - 1] >= 0 && /^[A-Z]/.test(V(M[k - 1] - 1))) set(V(k + 1), V(M[k - 1] - 1));
      }
    }
    if (alone(0, N)) file.doc = docText(T[0].v);
    for (let k = 0; k + 2 < N; k++) if (V(k) === '__name__' && V(k + 1) === '==' && T[k + 2].t === 'str' && str(k + 2) === '__main__') file.entry = true;
    return { stmt, note, look, params, typed };
  }

  /* ===== Go ===== */
  function go() {
    function type(q) { // tür yazımının sonu
      for (let c = 0; c < 60 && q < N; c++) {
        const v = V(q); if (v === '(') return skip(q, N); if (v === '*' || v === '<-' || v === '...' || v === 'chan') { q++; continue; } if (v === '[') { q = skip(q, N); continue; } if (v === 'map') { q = skip(q + 1, N); continue; }
        if (v === 'struct' || v === 'interface') return skip(q + 1, N); if (v === 'func') { q = skip(q + 1, N); if (!id(q) && !['*', '[', '('].includes(V(q))) return q; continue; }
        if (id(q) && !K.has(v)) { q++; while (V(q) === '.') q += 2; return V(q) === '[' ? skip(q, N) : q; } return q;
      } return q;
    }
    const ret = (a, b) => { for (let k = a; k < b; k++) if (id(k) && !K.has(V(k)) && V(k + 1) !== '.' && !/^(error|string|int\d*|uint\d*|float\d*|bool|byte|rune|any)$/.test(V(k)) && !id(k + 1)) return V(k); return ''; };
    function stmt(i, end, ctx, start) {
      const v = V(i); if (T[i].t === 'p') { if ([';', ')', ']', '}', ','].includes(v)) return { i: i + 1 }; if (v === '{') { const e = close(i, end); return { n: list(i + 1, e, ctx), i: e + 1 }; } }
      if (v === 'type' && id(i + 1) || v === 'type' && V(i + 1) === '(') return kinds(i, end, ctx, start);
      if (ctx.kind !== 'fn') { if (v === 'package') { file.pkg = V(i + 1); if (docAt(i)) file.doc = docAt(i).replace(/^Package \w+ /, ''); return next(i, end); } if (v === 'import') return imp(i, end); if (v === 'func') return func(i, end, ctx, start); if (v === 'var' || v === 'const') return vars(i, end, ctx); return next(i, end); }
      if (id(i) && !K.has(v) && V(i + 1) === ':') return { i: i + 2 }; if ((v === 'var' || v === 'const') && V(i + 1) === '(') return vars(i, end, ctx);
      if (v === 'panic' && V(i + 1) === '(' && M[i + 1] > 0) { const e = simpleEnd(i, end), n = mkEnd('throw', i, i + 2, M[i + 1], ctx); return { n, i: afterSemi(e, end) }; }
      if (v === 'os' && V(i + 2) === 'Exit' && V(i + 3) === '(') return quit(i, i + 3, end, ctx); if (v === 'log' && V(i + 1) === '.' && /^Fatal(f|ln)?$/.test(V(i + 2)) && V(i + 3) === '(') return quit(i, i + 3, end, ctx, 'throw');
      return CTRL.go.has(v) && control(i, end, ctx) || simple(i, end, ctx);
    }
    function func(i, end, ctx, start) {
      let k = i + 1, cls, self = ''; if (V(k) === '(') { const pc = close(k, end); let q = k + 1; if (id(q) && V(q + 1) !== ')' && V(q + 1) !== '[') self = V(q++); while (V(q) === '*') q++; cls = V(q); k = pc + 1; }
      const name = V(k++); if (V(k) === '[') k = skip(k, end); if (V(k) !== '(') return next(i, end); const pc = close(k, end), q = type(pc + 1); if (V(q) !== '{' || q >= end) return next(q - 1, end);
      const be = close(q, end), f = mk({ name, cls, self, start: i, docAt: start, po: k, pc, bo: q, be, end: be + 1 }, ctx); f.ret = ret(pc + 1, q); return { i: afterSemi(be + 1, end) };
    }
    function kinds(i, end, ctx, start) {
      const spec = (k, e, at) => {
        const ty = { name: V(k), kw: 'type', fields: [], bases: [], l1: L1(at), l2: L2(e), doc: docAt(at), local: !!ctx.fn }; let q = k + 1; if (V(q) === '[' && id(q + 1) && V(q + 2) !== ']') q = skip(q, e); if (V(q) === '=') q++;
        if ((V(q) === 'struct' || V(q) === 'interface') && V(q + 1) === '{') { ty.kw = V(q); for (let a = q + 2, z = close(q + 1, e); a < z;) { let b = a; while (b < z && V(b) !== ';') b = skip(b, z); if (V(a) !== ';') { let s = a; if (V(s) === '*') s++; const n = last(s, b); if (V(a + 1) === '(') ty.fields.push(V(a)); else if (n && (s + 1 >= b || V(s + 1) === '.' || T[s + 1]?.t === 'str')) ty.bases.push(n); else if (id(a)) for (let x = a; x < b && id(x); x += 2) { ty.fields.push(V(x)); if (V(x + 1) !== ',') break; } } a = b + 1; } }
        types.push(ty);
      };
      const e = simpleEnd(i, end); if (V(i + 1) === '(') for (let a = i + 2, z = close(i + 1, end); a < z;) { let b = a; while (b < z && V(b) !== ';') b = skip(b, z); if (id(a)) spec(a, b, a); a = b + 1; } else spec(i + 1, e, start); return { i: afterSemi(e, end), type: 1 };
    }
    function vars(i, end, ctx) {
      const e = simpleEnd(i, end), out = [], one = (a, b) => { if (a >= b) return; const n = base('step', a, b); Object.assign(n, scan(a, b, ctx)); out.push(n); for (let x = V(a) === 'var' || V(a) === 'const' ? a + 1 : a; x < b && id(x); x += 2) { (ctx.fn || top).locals.add(V(x)); if (V(x + 1) !== ',') break; } };
      if (V(i + 1) === '(') for (let a = i + 2, z = close(i + 1, end); a < z;) { let b = a; while (b < z && V(b) !== ';') b = skip(b, z); one(a, b); a = b + 1; } else one(i, e); return { n: ctx.kind === 'fn' ? out : null, i: afterSemi(e, end) };
    }
    function imp(i, end) { const one = k => { const s = T[k]?.t === 'str' ? k : k + 1; if (T[s]?.t === 'str') file.imports.push({ go: str(s), as: s > k ? T[k].v : '' }); }; const e = simpleEnd(i, end); if (V(i + 1) === '(') { for (let k = i + 2, z = close(i + 1, end); k < z; k++) { if (V(k) === ';') continue; one(k); while (k < z && V(k) !== ';') k++; } } else one(i + 1); return { i: afterSemi(e, end) }; }
    function note(a, b, own) { for (let k = a; k < b; k = skip(k, b)) if (V(k) === ':=') for (let x = k - 1; x >= a && id(x); x -= 2) { own.locals.add(V(x)); if (V(x - 1) !== ',') break; } if (V(a) === 'var' && id(a + 1)) own.locals.add(V(a + 1)); }
    function look(k, a, b, own, out, add) { if (V(k) !== 'func' || V(k + 1) !== '(' || M[k + 1] < 0) return 0; const pc = M[k + 1], q = type(pc + 1); return V(q) === '{' && M[q] > 0 && q < b ? add({ start: k, po: k + 1, pc, bo: q, be: M[q], end: M[q] + 1 }) : 0; }
    const params = (a, b) => { const l = segs(a + 1, b), named = l.some(([s, e]) => e - s > 1 && id(s) && V(s + 1) !== '.' && !K.has(V(s))); return named ? l.map(([s]) => V(s) === '_' ? '' : V(s)) : []; };
    function typed(a, b, vt) {
      const set = (k, v) => { if (!vt.has(k) && k !== '_') vt.set(k, v); };
      for (let k = a; k < b; k++) {
        if (id(k) && !K.has(V(k)) && V(k - 1) !== '.') { let q = k + 1; if (V(q) === '*' && T[q].s > T[k].e && T[q + 1]?.s === T[q].e) q++; if (id(q) && !K.has(V(q)) && T[q].t === 'id') { const x = last(q, b); if (x) set(V(k), x); } }
        if ((V(k) === ':=' || V(k) === '=') && id(k - 1)) { let x = k - 1, q = k + 1; while (V(x - 1) === ',' && id(x - 2)) x -= 2; if (V(q) === '&') q++; while (id(q) && V(q + 1) === '.') q += 2; if (id(q) && V(q + 1) === '{') set(V(x), V(q)); else if (id(q) && !K.has(V(q)) && V(q + 1) === '(') set(V(x), '()' + V(q)); }
      }
    }
    return { stmt, note, look, params, typed };
  }

  /* ===== PHP ===== */
  function php() {
    const MODS = words('public protected private static abstract final readonly var'), REQ = /^(require|include)(_once)?$/i;
    function stmt(i, end, ctx, start) {
      const v = V(i); if (T[i].t === 'html') return pageText(T[i].v) ? { n: base('step', i, i + 1), i: i + 1 } : { i: i + 1 };
      if (T[i].t === 'p') { if ([';', ')', ']', '}', ','].includes(v) && !(v === ']' && 0)) return { i: i + 1 }; if (v === '{') { const e = close(i, end); return { n: list(i + 1, e, ctx), i: e + 1 }; } }
      if (ctx.kind === 'class') return member(i, end, ctx, start);
      if (v === 'namespace') { if (id(i + 1)) file.ns = (T[i + 1].q || V(i + 1)).replace(/^\\/, ''); let k = i + 1; while (k < end && V(k) !== '{' && V(k) !== ';') k++; if (V(k) === '{') { const e = close(k, end); return { n: list(k + 1, e, ctx), i: e + 1 }; } return { i: k + 1 }; }
      if (v === 'use' && !ctx.fn) return imp(i, end); if (v === 'declare' || v === 'global' || v === 'const') return next(i, end);
      let j = i; while (/^(abstract|final|readonly)$/.test(V(j))) j++; if (/^(class|interface|trait|enum)$/.test(V(j)) && id(j + 1)) { const r = typeDecl(i, end, ctx, start); if (r) return r; }
      if (v === 'function' && (id(i + 1) || V(i + 1) === '&' && id(i + 2))) return func(i, i, end, ctx, start);
      if (v === 'exit' || v === 'die') return quit(i, V(i + 1) === '(' ? i + 1 : -1, end, ctx);
      if (REQ.test(v)) { const e = simpleEnd(i, end); scan(i, e, ctx); return { i: afterSemi(e, end) }; }
      if (id(i) && !K.has(v) && V(i + 1) === ':' && v[0] !== '$') return { i: i + 2 };
      return CTRL.php.has(v) && control(i, end, ctx) || simple(i, end, ctx);
    }
    function func(k, i, end, ctx, start) { // k: "function" sözü, i: başındaki public/static ile birlikte
      let q = k + 1; if (V(q) === '&') q++; const name = V(q++); if (V(q) !== '(') return next(q, end); const pc = close(q, end); let bo = pc + 1; while (bo < end && V(bo) !== '{' && V(bo) !== ';') bo++; if (V(bo) !== '{' || bo >= end) return { i: afterSemi(bo, end) };
      const be = close(bo, end), inC = ctx.kind === 'class', f = mk({ name, kind: name === '__construct' ? 'ctor' : name === '__destruct' ? 'dtor' : '', start: i, docAt: start, po: q, pc, bo, be, end: be + 1, self: inC ? '$this' : '' }, ctx);
      for (let x = pc + 1; x < bo; x++) if (id(x) && /^[A-Z]|^(self|static)$/.test(V(x))) { f.ret = /^[a-z]/.test(V(x)) ? ctx.cls?.name || '' : V(x); break; }
      if (f.kind === 'ctor' && inC) for (const [a, b] of segs(q + 1, pc)) if (MODS.has(V(a))) for (let x = a; x < b; x++) if (V(x)[0] === '$') { ctx.cls.fields.push(bare(V(x))); break; }
      return inC ? { i: be + 1 } : local(f, ctx, i, be + 1);
    }
    function member(i, end, ctx, start) {
      let k = i; while (k < end && MODS.has(V(k))) k++; const v = V(k), e = simpleEnd(k, end);
      if (v === 'function') return func(k, i, end, ctx, start);
      if (v === 'use') { let q = k + 1; while (q < end && V(q) !== ';' && V(q) !== '{') { if (id(q)) ctx.cls.bases.push(V(q)); q++; } return { i: V(q) === '{' ? close(q, end) + 1 : q + 1 }; }
      if (v === 'case') { ctx.cls.fields.push(V(k + 1)); return { i: afterSemi(e, end) }; } if (v === 'const') { const q = find(k, e, '='); if (q > 0) ctx.cls.fields.push(V(q - 1)); return { i: afterSemi(e, end) }; }
      let q = k; while (q < e && V(q)[0] !== '$') q++; if (q >= e) return { i: Math.max(afterSemi(e, end), i + 1) }; ctx.cls.fields.push(bare(V(q))); let h = q + 1; while (h < e && V(h) !== '{') h = skip(h, e); if (V(h) === '{') return { i: close(h, end) + 1 }; // PHP 8.4: özelliğin kendi get/set kodu
      scan(q, e, { kind: 'fn', fn: ctx.fn, cls: ctx.cls }); return { i: afterSemi(e, end) };
    }
    function imp(i, end) {
      const e = simpleEnd(i, end), fn = V(i + 1) === 'function', a0 = fn || V(i + 1) === 'const' ? i + 2 : i + 1, full = k => (T[k].q || T[k].v).replace(/^\\/, '');
      const one = (a, b, pre) => { if (!id(a)) return; file.imports.push({ use: pre + full(a), as: V(b - 2) === 'as' ? V(b - 1) : V(a), fn }); }; const g = find(a0, e, '{');
      if (g > 0) for (const [a, b] of segs(g + 1, close(g, e))) one(a, b, full(a0) + '\\'); else for (const [a, b] of segs(a0, e)) one(a, b, ''); return { i: afterSemi(e, end) };
    }
    function look(k, a, b, own, out, add, ctx) {
      const t = T[k], v = V(k);
      if (t.t === 'str') {
        if (t.v[0] === '"' || t.v[0] === '<') inString(t.v, /\{(\$[^{}]+)\}/g, out, own); const nm = str(k);
        if (V(k - 1) === ',' && /^\w+$/.test(nm)) { if (V(k - 2) === 'class' && V(k - 3) === '::' && V(k - 5) === '[') { const c = { name: nm, recv: V(k - 4) }; out.calls.push(c); own.calls.push(c); } else if (V(k - 2) === '$this' && V(k - 3) === '[') own.refs.add(nm); } return 0; // [SepetKontrol::class, 'ekle']
      }
      if (REQ.test(v)) { for (let q = k + 1; q < b && V(q) !== ';'; q++) if (T[q].t === 'str' && /\.(php|inc|phtml)$/i.test(str(q))) file.inc.push({ path: str(q).replace(/^\/+/, '') }); return 0; }
      if (v === 'function' || v === 'fn') {
        let q = k + 1; if (V(q) === '&') q++; if (V(q) !== '(' || M[q] < 0) return 0; const po = q, pc = M[q], start = V(k - 1) === 'static' ? k - 1 : k; q = pc + 1; if (V(q) === 'use') q = skip(q + 1, b); if (V(q) === ':') { q++; while (q < b && V(q) !== '{' && V(q) !== '=>') q++; }
        if (v === 'function') return V(q) === '{' && M[q] > 0 ? add({ start, po, pc, bo: q, be: M[q], end: M[q] + 1 }) : 0; if (V(q) !== '=>') return 0; let e = q + 1; while (e < b && !isClose(e) && V(e) !== ',') e = skip(e, b);
        return V(start - 1) === '=' && start - 1 > a && e >= b ? add({ start, po, pc, ea: q + 1, eb: b, end: b }) : q + 1;
      }
      if (v === 'class' && V(k - 1) === 'new') { // adsız sınıf
        let q = k + 1; if (V(q) === '(') q = skip(q, b); const ty = { name: 'adsız sınıf', kw: 'class', fields: [], bases: [], l1: L1(k), l2: 0, doc: '', anon: 1 }; while (q < b && V(q) !== '{') { if (id(q) && !K.has(V(q))) ty.bases.push(V(q)); q++; } if (V(q) !== '{' || M[q] < 0) return 0;
        const n0 = fns.length; list(q + 1, M[q], { kind: 'class', cls: ty, fn: ctx.fn }); const l = fns.slice(n0).filter(f => f.cls === ty.name); l.forEach(f => f.cb = true); out.fns.push(...l); return M[q] + 1;
      }
      return 0;
    }
    const params = (a, b) => segs(a + 1, b).map(([s, e]) => { for (let k = s; k < e; k++) if (V(k)[0] === '$') return bare(V(k)); return ''; });
    function typed(a, b, vt) {
      const set = (k, v) => { if (!vt.has(k)) { vt.set(k, v); vt.set(bare(k), v); } };
      for (let k = a; k < b; k++) {
        if (id(k) && /^[A-Z]/.test(V(k)) && !DOT.has(V(k - 1))) { let q = k + 1; while (V(q) === '&' || V(q) === '...') q++; if (V(q)[0] === '$') set(V(q), V(k)); }
        if (V(k) === '=' && id(k - 1)) { const q = k + 1, x = V(k - 1); if (V(q) === 'new') { if (id(q + 1) && !K.has(V(q + 1))) set(x, V(q + 1)); } else if (id(q) && V(q + 1) === '::' && /^(create|make|new|from|instance|getInstance|build)/i.test(V(q + 2))) set(x, V(q)); else if (id(q) && !K.has(V(q))) { let z = q; while (DOT.has(V(z + 1)) && id(z + 2)) z += 2; if (V(z + 1) === '(') set(x, '()' + V(z)); } }
      }
    }
    return { stmt, note() { }, look, params, typed };
  }
  return lg.py ? py() : lg.go ? go() : php();
}

/* ---------- 3) sade anlatım: bu dillerin deyimleri düz cümleye ---------- */
const LHINT = {
  py: { __str__: 'Yazıya çevrilince çalışır', __repr__: 'Yazıya çevrilince çalışır', __len__: 'Uzunluğu sorulunca çalışır', __call__: 'Nesne fonksiyon gibi çağrılınca çalışır', __iter__: 'Üzerinde döngü kurulunca çalışır', __next__: 'Sıradaki öğe istenince çalışır', __enter__: '“with” ile kullanılmaya başlarken çalışır', __exit__: '“with” işi bitince çalışır', __getitem__: 'Köşeli parantezle bir öğesi istenince çalışır', __setitem__: 'Köşeli parantezle bir öğesi değiştirilince çalışır', __contains__: 'İçinde bir şey var mı diye sorulunca çalışır', __eq__: 'Başka bir nesneyle karşılaştırılınca çalışır', __post_init__: 'Nesne kurulduktan hemen sonra çalışır', setUp: 'Her testten önce çalışır', tearDown: 'Her testten sonra çalışır' },
  go: { init: 'Paket yüklenirken kendiliğinden çalışır', ServeHTTP: 'Siteye bir istek gelince çalışır', String: 'Yazıya çevrilince çalışır', Error: 'Hatanın yazısı istenince çalışır', TestMain: 'Testler başlamadan önce çalışır' },
  php: { __toString: 'Yazıya çevrilince çalışır', __get: 'Olmayan bir bilgisi okununca çalışır', __set: 'Olmayan bir bilgisi değiştirilince çalışır', __call: 'Olmayan bir işi istenince çalışır', __callStatic: 'Olmayan bir işi istenince çalışır', __invoke: 'Nesne fonksiyon gibi çağrılınca çalışır', setUp: 'Her testten önce çalışır', tearDown: 'Her testten sonra çalışır' }
};
const PRINT_NEW = /^(?:(?:self\.|cls\.|\$this->|\$)?_?(?:log|logger|logging|LOG|LOGGER|Log)(?:\.|->|::)(?:debug|info|notice|warning|warn|error|exception|critical|log|Print|Println|Printf|Debug|Info|Warn|Error)f?|fmt\.(?:Print|Println|Printf)|sys\.(?:stdout|stderr)\.write|print|println|print_r|printf|var_dump|error_log|pprint|pprint\.pprint)$/;
const LEN_NEW = /(?:^|(?<=[\s(]))(?:len|count|sizeof|strlen|mb_strlen)\(((?:[^()]|\([^()]*\))*)\)$/;
const PRE_NEW = words('return yield echo print and or not if else elif in is lambda while assert await case range');

/* { ... } sayfa metninden görünen yazı, yoksa etiket adları */
function pageText(s) {
  const x = s.replace(/<(script|style)\b[^]*?<\/\1>/gi, ' ').replace(/<!--[^]*?-->/g, ' '), t = x.replace(/<[^>]*>?/g, ' ').replace(/^[^<>]*>/, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? cut(t, 70) : [...new Set([...x.matchAll(/<([a-z][\w-]*)/gi)].map(m => `<${m[1]}>`))].slice(0, 5).join(' '); // yalnız kapanan etiketler: söylenecek bir şey yok
}
const quoteOf = v => { const h = /^<<<[^\n]*\n([^]*?)\n?[ \t]*\w+$/.exec(v); if (h) return '"' + cut(h[1].replace(/\s+/g, ' ').trim(), 44) + '"'; const m = /^[a-z]*("""|'''|"|'|`)([^]*?)\1?$/i.exec(v); return m ? cut(m[1][0] + m[2].replace(/\s+/g, ' ').trim() + m[1][0], 46) : v; };

function sayFor(lg, E) {
  const { T, M, V, id, show, raw, jump, chainEnd, unary } = E, { py, go, php } = lg, K = kwOf(lg), DOT = dotOf(lg), ME = py ? words('self cls') : php ? words('$this self static') : new Set;
  const at = (a, b, ...v) => { for (let k = a; k < b; k = jump(k, b)) if (v.includes(V(k))) return k; return -1; };
  const cuts = (a, b, v = ',') => { const r = []; let s = a; for (let k = a; k < b; k = jump(k, b)) if (V(k) === v) { r.push([s, k]); s = k + 1; } if (b > s) r.push([s, b]); return r; };
  const flip = s => / boş$/.test(s) ? s.replace(/boş$/, 'dolu') : / dolu$/.test(s) ? s.replace(/dolu$/, 'boş') : / var$/.test(s) ? s.replace(/var$/, 'yok') : / yok$/.test(s) ? s.replace(/yok$/, 'var') : / değil$/.test(s) ? s.replace(/ değil$/, '') : s + ' değil';
  const NONE = { isset: ['var', 'yok'], empty: ['boş', 'dolu'], is_null: ['boş', 'dolu'] };
  function known(k, j, no) { // isset($x), isinstance(x, T): doğrudan sözle söylenebilenler
    if (!id(k) || V(k + 1) !== '(' || M[k + 1] < 0 || M[k + 1] >= j || DOT.has(V(k - 1))) return null; const v = V(k).toLowerCase(), a = k + 2, b = M[k + 1];
    if (php && Object.hasOwn(NONE, v)) return [`${show(a, b)} ${NONE[v][+no]}`, b + 1];
    if (py && v === 'isinstance') { const c = at(a, b, ','); if (c > 0) return [`${show(a, c)} türü ${show(c + 1, b).replace(/^\((.*)\)$/, '$1').replace(/, /g, ' veya ')}${no ? ' değil' : ''}`, b + 1]; }
    return null;
  }
  const until = (k, j) => { let e = k; while (e < j && !/^(and|or|if|else)$/.test(V(e)) && V(e) !== ',') e = jump(e, j); return e; };

  /* show() içindeki tek parça; null: ortak anlatım geçerli */
  function part(k, i, j, cond, fns, o, mark, sp) {
    const t = T[k], v = V(k), put = (s, gap, n, old = o) => ({ o: old + (gap && old && !/[\s(\[]$/.test(old) ? ' ' : '') + s, k: n });
    if (t.z) return { o, k: k + 1 }; if (t.t === 'html') return put(pageText(t.v), sp, k + 1); if (t.t === 'str') return put(quoteOf(t.v), sp, k + 1);
    if (t.t === 'id') {
      if (sp && k > i && DOT.has(V(k - 1))) return put(v.replace(/^\$+/, ''), false, k + 1);
      if (ME.has(v) && DOT.has(V(k + 1)) && !DOT.has(V(k - 1))) return { o: sp ? o + ' ' : o, k: k + 2 };
      if (cond && !DOT.has(V(k - 1))) {
        const q = known(k, j, false); if (q) return put(q[0], sp, q[1]);
        if (py && v === '__name__' && V(k + 1) === '==') return put('Bu dosya doğrudan çalıştırıldı', sp, k + 3);
        if (/^(true|false)$/i.test(v)) return put(/^t/i.test(v) ? 'doğru' : 'yanlış', sp, k + 1);
        if (py && (v === 'in' || v === 'not' && V(k + 1) === 'in')) { const no = v === 'not', a = k + (no ? 2 : 1), e = until(a, j); return put(`${show(a, e, true, fns)} içinde ${o.slice(mark).trim()} ${no ? 'yok' : 'var'}`, true, e, o.slice(0, mark)); }
        if (py && v === 'is') { const no = V(k + 1) === 'not', z = k + (no ? 2 : 1), w = V(z); if (NULLISH.has(w)) return put(no ? 'dolu' : 'boş', true, z + 1); if (w === 'True' || w === 'False') return (w === 'False') !== no ? put('değil', true, z + 1) : { o, k: z + 1 }; return put(no ? '≠ ' : '= ', true, z); }
        if (py && v === 'not') { const w = known(k + 1, j, true); if (w) return put(w[0], sp, w[1]); const e = until(k + 1, j), s = show(k + 1, e, true, fns); return put(chainEnd(k + 1, j) < e || V(k + 1) === '(' ? flip(s) : E.deny(s), sp, e); }
      }
      return v[0] === '$' ? put(v.replace(/^\$+/, ''), sp || k > i && id(k - 1), k + 1) : null;
    }
    if (t.t !== 'p') return null; const u = T[k + 1], w = V(k + 1);
    if (v === '?->' || v === '->' && php || v === '.' && !php) return put('.', false, k + 1); if (v === ',' && [')', ']', '}'].includes(w) && k + 1 < j) return { o, k: k + 1 }; if (php && v === '.') return put('+ ', true, k + 1);
    if (go && (v === '*' || v === '&') && unary(k, i)) return { o: sp ? o + ' ' : o, k: k + 1 };
    if (go && v === '<-' && unary(k, i)) { const e = chainEnd(k + 1, j); return put(show(k + 1, e, false, fns) + ' kanalından gelen', sp, e); }
    if (!cond) return null;
    if (/^[!=]==?$/.test(v)) {
      const no = v[0] === '!', alone = !DOT.has(V(k + 2));
      if (go && w === 'nil' && /(^|[\s(])err$/.test(o)) return { o: o.replace(/err$/, no ? 'hata var' : 'hata yok'), k: k + 2 };
      if (u?.t === 'str' && /^[a-z]*(""|''|``)$/i.test(u.v)) return put(no ? 'dolu' : 'boş', true, k + 2);
      if (alone && /^(true|false)$/i.test(w)) return /^f/i.test(w) !== no ? put('değil', true, k + 2) : { o, k: k + 2 };
      if (alone && /^null$/i.test(w)) return put(no ? 'dolu' : 'boş', true, k + 2);
      if (u?.v === '0' && LEN_NEW.test(o)) return { o: o.replace(LEN_NEW, no ? '$1 dolu' : '$1 boş'), k: k + 2 };
    }
    if (v === '>' && u?.v === '0' && LEN_NEW.test(o)) return { o: o.replace(LEN_NEW, '$1 dolu'), k: k + 2 };
    if (v === '=' || v === ':=') return put('← ', true, k + 1);
    if (v === '!' && unary(k, i)) { const q = known(k + 1, j, true); if (q) return put(q[0], sp, q[1]); if (LEN_NEW.test(raw(k + 1, chainEnd(k + 1, j)))) return put(show(k + 1, chainEnd(k + 1, j)).replace(LEN_NEW, '$1 boş'), sp, chainEnd(k + 1, j)); }
    return null;
  }

  const isCall = (a, b) => { // baştan sona tek bir çağrı mı?
    let q = a, c = false, was = false; while (q < b) { if (id(q)) { if (was || K.has(V(q)) && !DOT.has(V(q - 1)) && !(q === a && /^(super|self|static|parent)$/.test(V(q)))) return false; was = true; q++; } else if (DOT.has(V(q))) { was = false; q++; } else if (q > a && V(q) === '(') { c = was = true; q = jump(q, b); } else if (q > a && V(q) === '[') q = jump(q, b); else return false; } return c;
  };
  const makes = (a, b) => { let q = a; if (php) return V(a) === 'new'; if (go && V(q) === '&') q++; const s = q; while (id(q) && V(q + 1) === '.') q += 2; if (!id(q) || M[q + 1] !== b - 1) return false; return go ? V(q + 1) === '{' || q === s && /^(make|new)$/.test(V(q)) : V(q + 1) === '(' && /^_?[A-Z]\w*[a-z]/.test(V(q)); };
  function comp(a, b, fns) { // [f(x) for x in liste if x > 0]
    const o = V(a); if (!py || o !== '[' && o !== '{' || M[a] !== b - 1) return null; const e = b - 1, f = at(a + 1, e, 'for'), n = f > 0 ? at(f, e, 'in') : -1; if (n < 0 || at(n, e, 'for') > 0) return null;
    const c = at(n, e, 'if'), z = c > 0 ? c : e, src = show(n + 1, z, false, fns), x = show(f + 1, n), y = show(a + 1, f, false, fns), w = c > 0 ? show(c + 1, e, true, fns) : '';
    return { tag: o === '[' ? 'liste yap' : at(a + 1, f, ':') > 0 ? 'sözlük yap' : 'küme yap', text: x === y ? `${src} içindeki her ${x}${w ? ` (${w} ise)` : ''}` : `${src} içindeki her ${x} için ${y}${w ? ` (${w} ise)` : ''}` };
  }
  function choose(a, b, fns) { // koşula göre değer
    const S = (x, y, c) => show(x, y, c, fns);
    if (py) { if (V(a) === 'lambda') return ''; const q = at(a, b, 'if'), e = q > a ? at(q, b, 'else') : -1; return e > 0 ? `${S(q + 1, e, true)} ise ${S(a, q)}, değilse ${S(e + 1, b)}` : ''; }
    if (!php || V(a) === 'fn') return ''; const n = at(a, b, '??'), q = at(a, b, '?'); if (n > a && q < 0) return `${S(a, n)} varsa o, yoksa ${S(n + 1, b)}`; if (q <= a) return '';
    if (V(q + 1) === ':') return `${S(a, q)} doluysa o, yoksa ${S(q + 2, b)}`; const e = at(q, b, ':'); return e > 0 ? `${S(a, q, true)} ise ${S(q + 1, e)}, değilse ${S(e + 1, b)}` : '';
  }
  const ASSIGN = /^(=|:=|(?:[-+*/%&|^.@]|\*\*|\/\/|<<|>>|&\^|\?\?)=)$/;

  function step(n, at0 = {}) { // at0: adımın parçaları, plain.js için
    let i = n.i; const j = n.j, fns = n.fns, S = (a, b, c) => show(a, b, c, fns), v = V(i), is = (tag, text) => ({ tag, text }), on = (a, b = j) => { at0.i = a; at0.j = b; }; on(/^(go|defer|del|assert|yield|echo|print)$/.test(v) && !(v === 'print' && !php) && !(v === 'go' && !go) ? i + 1 : i);
    if (T[i].t === 'html') return is('ekrana çiz', pageText(T[i].v));
    if (go) {
      if (v === 'go') return is('arka planda başlat', S(i + 1, j)); if (v === 'defer') return is('çıkarken çalıştır', S(i + 1, j)); if (v === 'fallthrough') return is('devam et', 'Sıradaki seçeneğin işini de yap');
      const c = at(i, j, '<-'); if (c === i) return is('bekle', S(i + 1, j) + ' kanalından haber'); if (c > i && !/^(:?=|,)$/.test(V(c - 1))) return is('kanala gönder', `${S(i, c)} ← ${S(c + 1, j)}`);
      if (v === 'delete' && V(i + 1) === '(') { const q = at(i + 2, j - 1, ','); if (q > 0) return is('sil', `${S(i + 2, q)} içinden ${S(q + 1, j - 1)}`); }
      if (v === 'var' || v === 'const') { i++; if (at(i, j, '=') < 0) { let x = i; while (id(x) && V(x + 1) === ',') x += 2; on(i, x + 1); return is('hazırla', S(i, x + 1)); } }
    }
    if (py) {
      if (v === 'del') return is('sil', S(i + 1, j)); if (v === 'assert') { const c = at(i, j, ','); on(i + 1, c > 0 ? c : j); return is('kontrol et', S(i + 1, c > 0 ? c : j, true)); }
      if (v === 'yield') return i + 1 >= j ? is('sırayla ver', 'Burada bekler, sonra devam eder') : V(i + 1) === 'from' ? is('sırayla ver', S(i + 2, j) + ' içindekiler') : is('sırayla ver', S(i + 1, j));
    }
    if (php) {
      if (v === 'echo' || v === 'print') return is('ekrana yaz', cuts(i + 1, j).map(([a, b]) => S(a, b)).filter(x => !/^(PHP_EOL|["'](\\n|<br ?\/?>)*["'])$/.test(x)).join(' ').replace(/( \+ (PHP_EOL|"(\\n)+"))+$/, '') || 'boş satır');
      if (v === 'unset') { on(i + 2, j - 1); return is('sil', S(i + 2, j - 1)); } if (v === 'yield') return is('sırayla ver', i + 1 >= j ? 'Burada bekler, sonra devam eder' : S(i + 1 + (V(i + 1) === 'from'), j)); if (v === 'static' && !DOT.has(V(i + 1))) i++;
    }
    let a = -1; for (let k = i; k < j; k = jump(k, j)) if (ASSIGN.test(V(k))) { a = k; break; }
    if (a > i) {
      let e = a, r = a + 1; if (py) { const c = at(i, a, ':'); if (c > i) e = c; } if (go && i > n.i) { e = i; while (id(e) && V(e + 1) === ',') e += 2; e++; }
      while (V(r) === 'await') r++; const L = S(i, e), op = V(a), R = S(r, j); at0.L = [i, e]; at0.R = [r, j]; at0.op = op;
      if (op === '=' || op === ':=') {
        if (go && V(r) === '<-') return is('bekle ve al', `${L} ← ${S(r + 1, j)} kanalı`); if (php && /\[\]$/.test(L)) return is('ekle', `${L.slice(0, -2)} + ${R}`);
        if (/^(int|float|str)?\(?(input|readline|fgets)\(/.test(R)) return is('girdi al', `${L} ← ${R}`);
        const c = comp(r, j, fns); if (c) return is(c.tag, `${L} ← ${c.text}`); const t = choose(r, j, fns); if (t) return is('seç', `${L} ← ${t}`);
        if (makes(r, j)) return is('oluştur', `${L} ← ${R.replace(go ? /^new\((.*)\)$/ : /^new\s*/, go ? '$1' : '')}`); if (L === R) return is('sakla', L); /* self.ad = ad */ return isCall(r, j) ? is('sonucu al', `${L} ← ${R}`) : is('ayarla', `${L} = ${R}`);
      }
      return op === '+=' || op === '.=' ? is('ekle', `${L} + ${R}`) : op === '-=' ? is('çıkar', `${L} − ${R}`) : op === '??=' ? is('ayarla', `${L} boşsa ${R}`) : is('güncelle', `${L} ${op} ${R}`);
    }
    const inc = [V(i), V(j - 1)].find(x => x === '++' || x === '--'); if (inc) return is(inc === '++' ? 'bir artır' : 'bir azalt', S(V(i) === inc ? i + 1 : i, V(i) === inc ? j : j - 1));
    if (go && i > n.i) return is('hazırla', S(i, j)); if (py && id(i)) { const c = at(i, j, ':'); if (c > i) { on(i, c); return is('hazırla', S(i, c)); } } while (V(i) === 'await' && i + 1 < j) i++;
    if (php && V(i) === 'new') return is('oluştur', S(i + 1, j));
    if (isCall(i, j)) {
      const o = V(j - 1) === ')' ? M[j - 1] : -1, nm = o > i ? raw(i, o).replace(/\s/g, '') : '', args = () => S(o + 1, j - 1);
      if (PRINT_NEW.test(nm)) return is('ekrana yaz', args() || 'boş satır'); if (/^(fmt\.(Scan|Scanln|Scanf)|input|readline)$/.test(nm)) return is('girdi al', args() || 'Devam etmek için bekler');
      return makes(i, j) ? is('oluştur', S(i, j)) : is('çalıştır', S(i, j));
    }
    const c = comp(i, j, fns); return c ? is(c.tag, c.text) : is('yap', S(i, j) || raw(i, j));
  }

  function loop(n) { // null: ortak anlatım geçerli
    const a = n.a, b = n.b, each = (x, v) => `${x} içindeki her ${v || 'öğe'} için`, S = (x, y) => show(x, y, false, n.fns);
    if (a >= b) return 'Durdurulana kadar tekrarla';
    if (py && n.kind === 'for') {
      const q = at(a, b, 'in'); if (q < 0) return null; const v = S(a, q), k = q + 1;
      if (V(k + 1) === '(' && M[k + 1] === b - 1) {
        const p = cuts(k + 2, b - 1).map(([x, y]) => S(x, y)); if (V(k) === 'range' && p.length) { const [from, to, by] = p.length > 1 ? p : ['0', p[0]]; return v === '_' && p.length === 1 ? `${to} kez tekrarla` : `${v}: ${from} → ${to} (hariç${by ? `, ${by} adımla` : ''})`; }
        if (V(k) === 'enumerate' && p.length) { const c = at(a, q, ','); if (c > a) return `${each(p[0], S(c + 1, q))} (sırası ${S(a, c)})`; }
      }
      return each(S(k, b), v === '_' ? '' : v);
    }
    if (go) { const q = at(a, b, 'range'); if (q < 0) return null; const l = []; for (let k = a; k < q; k++) if (id(k) && V(k) !== '_') l.push(V(k)); const x = S(q + 1, b); return T[q + 1]?.t === 'num' && q + 2 === b ? l.length ? `${l[0]}: 0 → ${x} (hariç)` : `${x} kez tekrarla` : each(x, l.join(', ')); }
    if (php) {
      const q = at(a, b, 'as'); if (q > a) { const c = at(q, b, '=>'); return each(S(a, q), c > 0 ? `${S(q + 1, c)}, ${S(c + 1, b)}` : S(q + 1, b)); }
      const c = n.kind === 'while' ? at(a, b, '=') : -1; if (c > a && at(c, b, '&&', '||', 'and', 'or') < 0) return `${S(c + 1, b)} yeni ${S(a, c)} verdikçe tekrarla`;
    }
    return null;
  }

  const always = n => n.a >= n.b || php && /^true$/i.test(raw(n.a, n.b)); // switch { case x > 0: }: seçeneklerin kendisi koşuldur
  function pick(n) { if (n.sel) return 'Hangi kanaldan önce haber gelir?'; if (always(n)) return 'Hangisi doğru?'; return go && V(n.b - 2) === 'type' && V(n.b - 4) === '.' ? `${show(n.a, n.b - 4)} türü hangisi?` : ''; }
  function label(n, l) {
    if (!l) return n.sel ? 'Hiçbiri hazır değilse' : 'Hiçbiri değilse'; const [a, b] = l;
    if (n.sel) { const c = at(a, b, '<-'); return c < 0 ? show(a, b) : c === a ? `${show(a + 1, b)} kanalından haber gelince` : /^:?=$/.test(V(c - 1)) ? `${show(c + 1, b)} kanalından ${show(a, c - 1)} gelince` : `${show(a, c)} kanalı boşalınca`; }
    if (always(n)) return show(a, b, true); if (py) { const q = at(a, b, 'if'), e = q > 0 ? q : b; return cuts(a, e, '|').map(([x, y]) => show(x, y)).join(' veya ') + (q > 0 ? ` (${show(q + 1, b, true)} ise)` : ''); }
    return cuts(a, b).map(([x, y]) => show(x, y)).join(' veya ');
  }
  const caught = c => php ? raw(c.a, c.b).replace(/\s*\$\w+$/, '').replace(/(^|[|\s])\\?(?:\w+\\)+/g, '$1').replace(/(^|[|\s])\\/g, '$1').replace(/\s*\|\s*/g, ' veya ') : raw(c.a, c.b).replace(/\s+as\s+\w+$/, '').replace(/^\((.*)\)$/, '$1').replace(/,\s*/g, ' veya ');
  function ret(n) {
    if (n.k === 'throw') { for (let k = n.a; k < n.j; k++) if (T[k].t === 'str' && T[k].v.length > 3) return { tag: 'hata ver', text: cut(quoteOf(T[k].v), 80) }; return { tag: 'hata ver', text: n.a < n.j ? show(n.a, n.j, false, n.fns).replace(/^new\s*/, '') : 'aynı hatayı yeniden' }; }
    if (n.stop) return { tag: 'programı bitir', text: n.a >= n.j ? 'Her şey burada durur' : T[n.a].t === 'num' ? `Her şey burada durur (kod ${raw(n.a, n.j)})` : show(n.a, n.j, false, n.fns) }; if (n.a >= n.j) return { tag: 'çık', text: 'Burada biter' };
    return { tag: 'geri ver', text: comp(n.a, n.j, n.fns)?.text || choose(n.a, n.j, n.fns) || show(n.a, n.j, false, n.fns) };
  }
  return { part, step, loop, pick, label, caught, ret };
}

/* sembol tahmini için kod izleri */
const TRACES_NEW = [
  ['net', 5, /\brequests\.(get|post|put|delete|Session)|\burllib\b|\baiohttp\b|\bhttpx\b|\bhttp\.(Get|Post|Client|NewRequest|HandleFunc|ListenAndServe|ResponseWriter)|\bnet\.(Dial|Listen)|\bsocket\.|\bcurl_\w+\(|\bGuzzle|\bfsockopen\b/],
  ['store', 4, /(^|[^.\w])open\(|\bos\.(Open|Create|ReadFile|WriteFile|OpenFile)|\bio(util)?\.ReadAll|\bsqlite3\b|\bcursor\b|\.execute\(|\bPDO\b|\bmysqli?_?|\bfile_(get|put)_contents|\bfopen\b|\bpickle\.|\bjson\.(dump|load)\(|\bdb\.(Query|Exec|session|Create|Find)|\.(QueryRow|Prepare)\(/],
  ['screen', 4, /\becho\b|<\?=|\btkinter\b|\bpygame\b|\bplt\.|\brender(_template)?\(|\bview\(|template\.(Execute|Must)|\.Execute\(w/],
  ['event', 3, /@\w+\.(route|event|on|command|get|post)\b|add_listener|\.bind\(\s*['"]|HandleFunc\(|\bsignal\.(signal|Notify)|add_action\(|add_filter\(/],
  ['time', 2.5, /\btime\.(sleep|Sleep|After|NewTicker|Tick)|\basyncio\.sleep|\bdatetime\.|\btime\.Now|\bstrtotime\b|\bdate\(/],
  ['message', 2, /\bprint\(|\bfmt\.(Print|Fprint)|\blog(ger|ging)?\.\w+\(|\bmail\(|\bsmtplib\b|\berror_log\(/],
  ['calc', 2.5, /\bmath\.|\bnp\.|\bnumpy\b|\bsum\(|\barray_sum\(|\bround\(|\bsqrt\b|[\w)\]]\s+[*/]\s+[\w($]/]
];
