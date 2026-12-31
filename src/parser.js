/* Kod okuyucu: kaynakları parçalara, fonksiyonlara ve adımlara ayırır.
   Tam bir derleyici değildir; süslü parantezli dillerin ortak yapısını okur ve bozuk kodda da durmaz.
   Python, Go ve PHP'ye özel yanlar langs.js dosyasındadır. */
const LANG = {
  js: { js: 1, jsx: 1 }, ts: { js: 1, ts: 1 }, tsx: { js: 1, ts: 1, jsx: 1 },
  cs: { cs: 1, pp: 1 }, java: { java: 1 }, c: { cpp: 1, pp: 1 }, cpp: { cpp: 1, pp: 1 },
  py: { py: 1 }, go: { go: 1 }, php: { php: 1 }
};
const words = s => new Set(s.split(' '));
const KW = words('if for while do switch case default return throw try catch finally else break continue goto new delete typeof instanceof in of is as void sizeof alignof using lock fixed function class struct enum interface namespace import export await async yield var let const static typename template operator checked unchecked foreach decltype noexcept static_assert super this base when where auto int float double char bool long short unsigned signed string byte public private protected internal');
const PRE_EXPR = words('return typeof case in of instanceof new delete void throw else do await yield default');
const NO_ASI_END = words('return typeof case in of instanceof new delete void throw else do await yield default extends implements const let var async as function import export from');
const NO_ASI_START = words('in instanceof of as satisfies extends implements is');
const MOD_TYPE = words('public private protected internal static final abstract sealed partial readonly ref unsafe export default declare const strictfp new file typedef inline');
const MOD_JS = words('static async get set public private protected readonly abstract override declare accessor');
const ACCESS = words('public private protected signals slots Q_SIGNALS Q_SLOTS');
const ATTR_CALL = words('__declspec __attribute__ alignas decltype explicit _Alignas');
const QUAL = words('const volatile override final noexcept throws where mutable throw try requires');
const ANG_OK = words(', . :: ? * & | : => -> && ... = @');
const ANG_EXPR = words(', . :: ? * & : @');
const WRAPPER = /^(use(Callback|Memo)|memo|forwardRef|debounce|throttle|async\w*|catchAsync|wrap\w*|create\w*|define\w*|observer|observable|action|inject)$/;

const ID_RE = /[\p{L}_$][\p{L}\p{N}_$]*/uy, NUM_RE = /(?:0[xXbBoO][\da-fA-F_']+|\d[\d_]*(?:'\d+)*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?|\.\d+)\w*/y;
const PUNCT_RE = />>>=|<<=|>>=|\.\.\.|===|!==|\*\*=|&&=|\|\|=|\?\?=|<=>|=>|->\*?|::|\?\.(?!\d)|\?\?|&&|\|\||\+\+|--|[-+*/%&|^=!<>]=|<<|[^]/y;

function lineOf(LS, pos) { let a = 0, b = LS.length - 1; while (a < b) { const m = (a + b + 1) >> 1; LS[m] <= pos ? a = m : b = m - 1; } return a + 1; }

function lex(src, lg) {
  let T = [], join = false, page = !!lg.php; // join: Python'da \ ile süren satır; page: PHP'de <?php ?> dışındaki sayfa metni
  const C = [], inc = [], n = src.length, LS = [0], PUNCT = lg.py ? PUNCT_PY : lg.go ? PUNCT_GO : lg.php ? PUNCT_PHP : PUNCT_RE, IDENT = lg.php ? ID_PHP : ID_RE;
  for (let i = src.indexOf('\n'); i >= 0; i = src.indexOf('\n', i + 1)) LS.push(i + 1);
  let p = 0, li = 0; const over = new Map; // PHP'de #[...] satırları: açıklama onların üstündedir
  const ln = pos => { while (li + 1 < LS.length && LS[li + 1] <= pos) li++; return li + 1; };
  const push = (t, s, e, v) => { T.push({ t, v: v ?? src.slice(s, e), s, e, l: ln(s) }); if (join) { T[T.length - 1].j = true; join = false; } };
  const at = (re, pos) => { re.lastIndex = pos; return re.exec(src); };
  const operand = () => { // önceki parça bir değerle mi bitti?
    const a = T[T.length - 1]; if (!a) return false;
    if (a.t === 'p') return a.v === ')' || a.v === ']' || a.v === '}' || a.v === '++' || a.v === '--';
    if (a.t === 'id') return !PRE_EXPR.has(a.v);
    return a.t !== 'jsx';
  };
  const lineStart = pos => { for (let i = pos - 1; i >= 0; i--) { const c = src[i]; if (c === '\n') return true; if (c !== ' ' && c !== '\t' && c !== '\r' && c !== '\uFEFF') return false; } return true; };
  const comment = (s, e) => { const l1 = ln(s); C.push({ s, e, l1, l2: lineOf(LS, Math.max(s, e - 1)), own: lineStart(s) }); };
  const plain = q => { p++; while (p < n) { const c = src[p]; if (c === '\\') { p += 2; continue; } if (c === q) { p++; return; } if (c === '\n') return; p++; } };
  const csStr = (verb, interp) => {
    p++; let d = 0;
    while (p < n) {
      const c = src[p];
      if (!d) {
        if (c === '"') { if (verb && src[p + 1] === '"') { p += 2; continue; } p++; return; }
        if (c === '\\' && !verb) { p += 2; continue; }
        if (c === '\n' && !verb) return;
        if (interp && c === '{') { if (src[p + 1] === '{') { p += 2; continue; } d = 1; }
      } else if (c === '{') d++; else if (c === '}') d--; else if (c === '"') { csStr(false, false); continue; }
      p++;
    }
  };
  const raw3 = () => { let q = 0; while (src[p + q] === '"') q++; const end = src.indexOf('"'.repeat(q), p + q); p = end < 0 ? n : end + q; while (src[p] === '"') p++; };
  const embed = () => { push('p', p, p + 1, '${'); p++; run(true); push('p', p, Math.min(n, p + 1), '}$'); p++; };
  const template = () => {
    let s = p++;
    while (p < n) {
      const c = src[p];
      if (c === '\\') { p += 2; continue; }
      if (c === '`') { p++; push('str', s, p); return; }
      if (c === '$' && src[p + 1] === '{') { push('str', s, p); p++; embed(); s = p; continue; }
      p++;
    }
    push('str', s, n);
  };
  const jsx = depth => {
    const s = p++; let m = /[\w$.:-]*/y; m.lastIndex = p; const name = m.exec(src)[0]; p += name.length;
    push('jsx', s, p, name);
    const done = () => push('jsxe', Math.max(s, p - 1), p, '');
    for (;;) {
      if (p >= n) return done();
      const c = src[p];
      if (c === '/' && src[p + 1] === '>') { p += 2; return done(); }
      if (c === '>') { p++; break; }
      if (c === '"' || c === "'") { const e = src.indexOf(c, p + 1); p = e < 0 ? n : e + 1; continue; }
      if (c === '{') { embed(); continue; }
      p++;
    }
    for (;;) {
      if (p >= n) return done();
      const c = src[p];
      if (c === '{') { embed(); continue; }
      if (c === '<') {
        if (src[p + 1] === '/') { const e = src.indexOf('>', p); p = e < 0 ? n : e + 1; return done(); }
        if (depth < 400) { jsx(depth + 1); continue; }
      }
      p++;
    }
  };
  const skipPP = toElse => { // etkin olmayan #if dalını atla
    let d = 0;
    while (p < n) {
      const e = src.indexOf('\n', p), stop = e < 0 ? n : e, m = /^[ \t]*#[ \t]*(\w+)/.exec(src.slice(p, Math.min(stop, p + 60)));
      if (m) {
        if (/^if/.test(m[1])) d++;
        else if (m[1] === 'endif') { if (!d) { p = stop; return; } d--; }
        else if (toElse && !d && /^el/.test(m[1])) { p = stop; return; }
      }
      p = stop + 1;
    }
  };
  const directive = () => {
    const s = p;
    for (;;) { const e = src.indexOf('\n', p); if (e < 0) { p = n; break; } const prev = src[e - 1] === '\r' ? src[e - 2] : src[e - 1]; p = e + 1; if (prev !== '\\') break; }
    const m = /^#\s*(\w+)\s*([^]*)/.exec(src.slice(s, p)); if (!m) return;
    if (m[1] === 'include') { const q = /^(["<])([^">]+)/.exec(m[2]); if (q) inc.push({ path: q[2].replace(/\\/g, '/'), sys: q[1] === '<' }); }
    else if (m[1] === 'if' && /^0\b/.test(m[2])) skipPP(true);
    else if (/^el/.test(m[1])) skipPP(false);
  };
  const html = () => { // PHP etiketine kadarki sayfa metni tek parçadır
    const m = /<\?(php\b|=|(?!xml)(?=\s))/gi; m.lastIndex = p; const r = m.exec(src), e = r ? r.index : n, x = src.slice(p, e), a = x.search(/\S/);
    if (a >= 0) { const z = p + x.trimEnd().length; push('html', p + a, z); push('p', z, z, ';'); } p = r ? e + r[0].length : n; if (r?.[1] === '=') push('id', e, p, 'echo'); page = false;
  };
  function run(inner) {
    let d = 0;
    while (p < n) {
      if (page) { html(); continue; }
      const c = src[p], c2 = src[p + 1];
      if (c === ' ' || c === '\n' || c === '\t' || c === '\r' || c === '\uFEFF' || c === '\u00a0') { p++; continue; }
      if (lg.php) {
        if (c === '?' && c2 === '>') { push('p', p, p + 2, ';'); p += 2; page = true; continue; }
        if (c === '#' && c2 === '[') { const l = ln(p); p = endAttr(src, p); over.set(lineOf(LS, p - 1), l); continue; } if (c === '@') { p++; continue; }
        if (c === '"' || c === "'" || c === '`') { const s = p; p = endPhpStr(src, p); push('str', s, p); continue; }
        const h = c === '<' && c2 === '<' && at(HEREDOC, p); if (h) { const s = p, m = new RegExp('^[ \\t]*' + h[2] + '\\b', 'm').exec(src.slice(p + h[0].length)); p = m ? p + h[0].length + m.index + m[0].length : n; push('str', s, p); continue; }
      }
      if (lg.py) {
        if (c === '\\') { p++; join = true; continue; }
        if (at(PY_STR, p)) { const s = p; p = endPyStr(src, p); push('str', s, p); continue; }
      }
      if (c === '#' && (lg.py || lg.php) || c === '/' && c2 === '/' && !lg.py) { const s = p; let e = src.indexOf('\n', p); if (e < 0) e = n; if (lg.php) { const q = src.indexOf('?>', p); if (q >= 0 && q < e) e = q; } p = e; comment(s, p); continue; }
      if (c === '/' && c2 === '*' && !lg.py) { const s = p; const e = src.indexOf('*/', p + 2); p = e < 0 ? n : e + 2; comment(s, p); continue; }
      if (c === '#') {
        if (lg.pp && lineStart(p)) { directive(); continue; }
        if (lg.js) { if (c2 === '!' && p < 2) { const e = src.indexOf('\n'); p = e < 0 ? n : e; continue; } const m = /#[\w$]+/y; m.lastIndex = p; const r = m.exec(src); if (r) { push('id', p, p + r[0].length); p += r[0].length; continue; } }
      }
      if (c === '"' || c === "'") {
        const s = p;
        if (c === '"' && c2 === '"' && src[p + 2] === '"' && (lg.java || lg.cs)) raw3(); else plain(c);
        push('str', s, p); continue;
      }
      if (c === '`' && lg.js) { template(); continue; }
      if (c === '`' && lg.go) { const s = p, e = src.indexOf('`', p + 1); p = e < 0 ? n : e + 1; push('str', s, p); continue; }
      if (lg.cs && (c === '$' || c === '@')) {
        const m = /[$@]+(?=")/y; m.lastIndex = p; const r = m.exec(src);
        if (r) { const s = p; p += r[0].length; if (src.startsWith('"""', p)) raw3(); else csStr(r[0].includes('@'), r[0].includes('$')); push('str', s, p); continue; }
        if (c === '@') { p++; continue; }
      }
      if (lg.cpp && (c === 'R' || c === 'L' || c === 'u' || c === 'U')) {
        const m = /(?:u8|[LuU])?(R?)"/y; m.lastIndex = p; const r = m.exec(src);
        if (r) {
          const s = p; p += r[0].length - 1;
          if (r[1]) { const o = src.indexOf('(', p), e = src.indexOf(')' + src.slice(p + 1, o) + '"', o); p = e < 0 ? n : e + (o - p) + 1; } else plain('"');
          push('str', s, p); continue;
        }
      }
      if (c >= '0' && c <= '9' || c === '.' && c2 >= '0' && c2 <= '9') { NUM_RE.lastIndex = p; const r = NUM_RE.exec(src); push('num', p, p + r[0].length); p += r[0].length; continue; }
      const w = at(IDENT, p);
      if (w) { const q = w[0].lastIndexOf('\\'); push('id', p, p + w[0].length, lg.php && q >= 0 ? w[0].slice(q + 1) : undefined); if (lg.php) T[T.length - 1].q = w[0]; p += w[0].length; continue; }
      if (lg.js && c === '/' && !operand()) {
        const s = p; let q = p + 1, cl = false;
        while (q < n && src[q] !== '\n') { const x = src[q]; if (x === '\\') { q += 2; continue; } if (x === '[') cl = true; else if (x === ']') cl = false; else if (x === '/' && !cl) break; q++; }
        if (src[q] === '/') { q++; while (/[a-z]/.test(src[q] || '')) q++; p = q; push('str', s, p); continue; }
      }
      if (lg.jsx && c === '<' && /[A-Za-z_>]/.test(c2 || '') && !operand() && !/^<\w+\s*(,|extends\s)/.test(src.slice(p, p + 60))) { jsx(0); continue; }
      if (inner) { if (c === '{') d++; else if (c === '}') { if (!d) return; d--; } }
      const r = at(PUNCT, p)[0]; push('p', p, p + r.length); p += r.length;
    }
  }
  while (p < n) run(false);
  T = shape(lg, T, src, LS);
  const M = new Int32Array(T.length).fill(-1), st = [], PAIR = { ')': '(', ']': '[', '}': '{', '}$': '${' };
  T.forEach((t, i) => {
    if (t.t === 'jsx') { st.push(i); return; }
    if (t.t === 'jsxe') { for (let j = st.length - 1; j >= 0; j--) if (T[st[j]].t === 'jsx') { M[st[j]] = i; M[i] = st[j]; st.length = j; break; } return; }
    if (t.t !== 'p') return;
    if (t.v === '(' || t.v === '[' || t.v === '{' || t.v === '${') { st.push(i); return; }
    const o = PAIR[t.v]; if (!o) return;
    for (let j = st.length - 1; j >= 0; j--) {
      const u = T[st[j]];
      if (u.t === 'p' && u.v === o) { M[st[j]] = i; M[i] = st[j]; st.length = j; break; }
      if (o !== '{' && o !== '${' && (u.v === '{' || u.v === '${')) break;
    }
  });
  return { T, M, C, inc, LS, src, over };
}

/* Yorumları okunur bir cümleye çevir; lisans, araç notu ve kapatılmış kodu ele. */
function cleanComment(s) {
  let t = s.replace(/^\s*\/\*+!?|\*+\/\s*$/g, '').split('\n').map(l => l.replace(/^\s*(\/\/+[!<]?|\*+|#+)\s?/, '').trim()).filter(l => !/^(!\/|go:\w|\+build\b|nolint|noqa|type: ignore|pylint:|mypy:|fmt: |-\*-|vim?:|phpcs|phpstan-|psalm-|@phpstan-|@psalm-)/.test(l));
  const at = t.findIndex(l => /^[@\\](param|returns?|throws?|example|see|type|author|since|version|var|template)/i.test(l)); if (at >= 0) t = t.slice(0, at);
  if (/copyright|licen[sc]e|spdx|code generated by/i.test(t.join(' '))) return ''; // lisans başlığı dosyayı anlatmaz
  const tag = l => /^@(?!(brief|summary|desc|description|file|fileoverview|overview)\b)[a-z]/i.test(l), first = t.findIndex(l => l && !tag(l)), end = t.findIndex((l, i) => i > first && tag(l)); t = first < 0 ? [] : t.slice(first, end < 0 ? t.length : end); // @api, @package gibi işaretler anlatım değildir
  t = t.filter(l => !/^[-=*_#~/\s]{3,}$/.test(l)).map(l => l.replace(/^[@\\](brief|summary|description|file|fileoverview)\s*/i, '').replace(/^[-=*#]{2,}\s*|\s*[-=*#]{2,}$/g, ''));
  const r = t.join(' ').replace(/<\/?(summary|remarks|para|param|returns?|see|seealso|c|code|value|example|exception|inheritdoc|typeparam|p|b|i|em|strong|br|ul|ol|li|pre|tt|a)\b[^>]*>/gi, ' ').replace(/\{?@inheritdoc\}?/gi, '').replace(/\{@\w+\s+([^}]+)\}/g, '$1').replace(/\s+/g, ' ').trim();
  if (!r || /eslint|prettier|@ts-|istanbul|auto-?generated|<auto-|#(end)?region|noinspection|pragma/i.test(r)) return '';
  if (/[;{}]$/.test(r) || /^(if|for|while|return|const|let|var)\b.*[({=]/.test(r) || /^\s*#/.test(s) && /^[\w.[\]]+ ?=|^[\w.]+\([^)]*\)$/.test(r)) return '';
  return r;
}

function parse(path, src, lang) {
  const lg = LANG[lang], X = lex(src, lg), { T, M, C, LS } = X, N = T.length;
  const { js, ts, cs, java, cpp, py, go, php } = lg, fns = [], types = [], ids = new Set, frees = new Set, vt = new Map, KW = kwOf(lg), DOT = dotOf(lg), file = { imports: [], inc: [] };
  const V = k => { const t = T[k]; return t && (t.t === 'p' || t.t === 'id') ? t.v : ''; };
  const id = k => T[k]?.t === 'id';
  const isOpen = k => M[k] > k || (T[k].t === 'p' && (T[k].v === '(' || T[k].v === '{' || T[k].v === '['));
  const isClose = k => { const v = V(k); return v === ')' || v === ']' || v === '}' || v === '}$' || T[k].t === 'jsxe'; };
  const close = (k, end) => M[k] > k ? Math.min(M[k], end) : end;
  const skip = (k, end) => isOpen(k) ? close(k, end) + 1 : k + 1;
  const L1 = k => T[Math.min(k, N - 1)]?.l || 1, L2 = k => T[k - 1] ? lineOf(LS, T[k - 1].e - 1) : 1;
  const text = (a, b) => b > a ? src.slice(T[a].s, T[b - 1].e).replace(/\s+/g, ' ') : '';
  const nl = k => k > 0 && T[k] && src.slice(T[k - 1].e, T[k].s).includes('\n');

  // açıklamalar: art arda gelen // satırlarını birleştir
  const docs = new Map; let run = null;
  for (const c of C) {
    if (!c.own) { run = null; continue; }
    const line = src.startsWith('//', c.s) || src[c.s] === '#';
    if (line && run && run.l2 === c.l1 - 1) { run.raw += '\n' + src.slice(c.s, c.e); docs.delete(run.l2); run.l2 = c.l2; } else run = { l1: c.l1, l2: c.l2, raw: src.slice(c.s, c.e) };
    docs.set(run.l2, run); if (!line) run = null;
  }
  const docAt = k => { let l = L1(k) - 1; while (X.over.has(l)) l = X.over.get(l) - 1; const d = docs.get(l); return d && !/^\s*(\/\*+|\/\/|#)?\s*((?:[-=*_#~─═]{3,}|\/{4,})\s*\S[^\n]*|\d+[).]\s+\S+(\s\S+)?\s*(\*\/)?)$/.test(d.raw.trim()) ? cleanComment(d.raw) : ''; }; // bölüm başlığı ("---- çizim ----") altındaki fonksiyonu anlatmaz

  for (let k = 0; k < N; k++) {
    if (T[k].t === 'jsx') { ids.add(T[k].v.split('.').pop()); continue; }
    if (T[k].t !== 'id') continue;
    const v = T[k].v; ids.add(v); if (js && !DOT.has(V(k - 1)) && V(k + 1) !== ':') frees.add(v);
    if (/^[A-Z]/.test(v) && !(py || go || php)) {
      if (js) { if (V(k - 1) === ':' && id(k - 2)) vt.set(V(k - 2), v); else if (V(k - 1) === 'new' && V(k - 2) === '=' && id(k - 3)) vt.set(V(k - 3), v); }
      else { let q = k + 1; while (V(q) === '*' || V(q) === '&' || V(q) === '?' || V(q) === '>') q++; if (id(q) && !KW.has(V(q)) && [';', '=', ',', ')', '{', '(', ':'].includes(V(q + 1))) vt.set(V(q), v); if (V(k - 1) === 'new' && V(k - 2) === '=' && id(k - 3)) vt.set(V(k - 3), v); }
    }
  }

  const mk = (o, ctx) => {
    const f = { name: o.name, cls: o.cls ?? ctx.cls?.name ?? '', cb: !!o.cb, iife: !!o.iife, prop: !!o.prop, kind: o.kind || '', params: o.po != null ? params(o.po, o.pc) : [], s: o.start, e: o.end, l1: L1(o.start), l2: L2(o.end), body: [], calls: [], refs: new Set, locals: new Set, parent: ctx.fn || null, doc: o.doc ?? docAt(o.docAt ?? o.start), async: o.async ?? V(o.start) === 'async', self: o.self || '', dots: new Set, bo: o.bo };
    if (f.self && f.params[0] === f.self) f.params.shift();
    if (o.po != null) js ? binds(o.po + 1, o.pc, f.locals) : php || f.params.forEach(x => f.locals.add(x)); // PHP'de $ad ile ad() karışmaz
    fns.push(f);
    const c = { kind: 'fn', fn: f, cls: ctx.cls };
    if (o.bo != null) f.body = list(o.bo + 1, o.be, c);
    else if (o.ea != null) f.body = [mkEnd('return', o.ea, o.ea, o.eb, c)];
    return f;
  };
  const top = { name: 'Dosya açılınca çalışan kod', cls: '', kind: 'top', params: [], s: 0, e: N, l1: 1, l2: LS.length, body: [], calls: [], refs: new Set, dots: new Set, locals: new Set, parent: null, doc: '' };

  function asi(k) {
    if (!nl(k)) return false;
    const a = T[k - 1], b = T[k];
    if (a.t === 'id' ? NO_ASI_END.has(a.v) : a.t === 'p' ? !(a.v === ')' || a.v === ']' || a.v === '}' || a.v === '++' || a.v === '--') : a.t === 'jsx') return false;
    if (b.t === 'id') return !NO_ASI_START.has(b.v);
    if (b.t === 'p') return '{}@!~'.includes(b.v) || b.v === '++' || b.v === '--';
    return b.t === 'str' && b.v[0] !== '`' || b.t === 'num';
  }
  function simpleEnd(i, end, comma) {
    let k = i;
    while (k < end) {
      const v = V(k); if (v === ';') break;
      if (k > i) { if (js && asi(k)) break; if (v === 'else' && !py) break; }
      if (comma) { if (v === ',') break; if (v === '<') { const q = angles(k); if (q > 0) { k = q; continue; } } }
      k = skip(k, end);
    }
    return Math.min(k, end);
  }
  function angles(k, expr) {
    let d = 0, q = k, c = 0; const ok = expr ? ANG_EXPR : ANG_OK;
    while (q < N && c++ < 300) {
      const v = V(q);
      if (v === '<') d++; else if (v === '>') { if (--d === 0) return q + 1; }
      else if (T[q].t === 'p') { if (v === '(' || v === '[' || v === '{') { if (M[q] < 0 || v === '{' && !ts) return -1; q = M[q] + 1; continue; } if (!ok.has(v)) return -1; }
      q++;
    }
    return -1;
  }
  function skipType(q, end, stop) {
    let first = true; const q0 = q;
    while (q < end) {
      const v = V(q);
      if (q > q0 && nl(q) && asi(q)) return q;
      if (v === '{') { if (!first) return q; q = skip(q, end); first = false; continue; }
      if (v === '=>') { if (stop === '=>') return q; q++; first = true; continue; }
      if (v === ';' || v === ',' || v === ')' || v === '}' || v === '=' || v === '}$') return q;
      if (v === '<') { const z = angles(q); q = z > 0 ? z : q + 1; first = false; continue; }
      q = skip(q, end); first = v === '|' || v === '&';
    }
    return q;
  }
  function params(a, b) {
    if (rules) return rules.params(a, b).filter(Boolean).slice(0, 12);
    const r = []; let k = a + 1, s = k;
    const flush = e => {
      if (e <= s) return; let z = s;
      if (js) {
        while (z < e && (V(z) === '...' || MOD_JS.has(V(z)) && id(z + 1) || V(z) === '@')) z += V(z) === '@' ? 2 : 1;
        if (V(z) === '{' || V(z) === '[') { const m = close(z, e), q = []; for (let i = z + 1; i < m; i = skip(i, m)) if (id(i) && (i === z + 1 || V(i - 1) === ',')) q.push(V(i)); r.push(q.slice(0, 4).join(', ') + (q.length > 4 ? '…' : '')); } else if (id(z)) r.push(V(z));
      } else {
        let q = z; while (q < e && V(q) !== '=') { if (V(q) === '<') { const g = angles(q); if (g > 0) { q = g; continue; } } q = skip(q, e); }
        for (q--; q >= z; q--) { if (V(q) === ']' && M[q] >= 0) { q = M[q]; continue; } if (id(q)) { r.push(V(q)); break; } }
      }
    };
    while (k < b) { const v = V(k); if (v === '<') { const z = angles(k); if (z > 0 && z <= b) { k = z; continue; } } if (v === ',') { flush(k); s = ++k; continue; } k = skip(k, b); }
    flush(b); return r.filter(x => x && x !== 'void').slice(0, 12);
  }

  /* [a, b) aralığında tanımlanan adlar: girdiler, const/let/var, { a, b: c } açılımları */
  function binds(a, b, set, obj) {
    let k = a, first = true;
    while (k < b) {
      const v = V(k); if (v === ',') { first = true; k++; continue; }
      if (first) { if (v === '...' || MOD_JS.has(v) && id(k + 1)) { k++; continue; } first = false; if (obj && V(k + 1) === ':') k += 2; const w = V(k); if ((w === '{' || w === '[') && M[k] > 0) binds(k + 1, Math.min(M[k], b), set, w === '{'); else if (id(k)) set.add(w); }
      k = skip(k, b);
    }
  }
  const DECL = words('const let var');
  function declName(z, a) { // z'deki değerin yazıldığı ad: const x = 1, y = () => ... için y
    if (!DECL.has(V(a))) { for (let i = z; i >= a; i--) if (DECL.has(V(i))) return id(i + 1) ? V(i + 1) : ''; return ''; }
    for (let i = z; i >= a; i = isClose(i) && M[i] >= 0 ? M[i] - 1 : i - 1) if (i === a || V(i) === ',' && id(i + 1) && (V(i + 2) === '=' || V(i + 2) === ':')) return id(i + 1) ? V(i + 1) : ''; return '';
  }

  /* ifadelerin içindeki fonksiyonları ve çağrıları bul */
  function scan(a, b, ctx, hint) {
    const out = { fns: [], calls: [] }, own = ctx.fn || top; let k = a;
    // tanımlanan ad kullanım sayılmaz: const topla = ... "topla"yı çağırmaz
    let lhs = a; if (js && ['const', 'let', 'var'].includes(V(a))) { lhs = a + 1; while (lhs < b && V(lhs) !== '=') lhs = skip(lhs, b); binds(a + 1, b, own.locals); }
    const add = o => { const f = literal(o, a, ctx, hint); out.fns.push(f); return k = o.end; }; rules?.note(a, b, own);
    while (k < b) {
      const t = T[k], v = V(k); if (rules) { const z = rules.look(k, a, b, own, out, add, ctx); if (z) { k = z; continue; } }
      if (js && t.t === 'id' && v === 'function' && V(k - 1) !== '.') {
        let q = k + 1, name = ''; if (V(q) === '*') q++; if (id(q)) name = V(q++); if (V(q) === '<') { const z = angles(q); if (z > 0) q = z; }
        if (V(q) === '(') { const pc = close(q, b); let bo = pc + 1; if (V(bo) === ':') bo = skipType(bo + 1, b, '{'); if (V(bo) === '{') { const be = close(bo, b); add({ name, start: V(k - 1) === 'async' ? k - 1 : k, po: q, pc, bo, be, end: Math.min(b, be + 1) }); continue; } }
      }
      if (js || cs) {
        let ar = -1, po, pc;
        if (v === '(' && M[k] > 0) { let q = M[k] + 1; if (ts && V(q) === ':') { const z = skipType(q + 1, b, '=>'); if (V(z) === '=>') q = z; } if (V(q) === '=>' && q < b) { ar = q; po = k; pc = M[k]; } }
        else if (t.t === 'id' && V(k + 1) === '=>' && k + 1 < b) { ar = k + 1; po = k - 1; pc = k + 1; }
        if (ar > 0) {
          const start = V(k - 1) === 'async' ? k - 1 : k;
          if (V(ar + 1) === '{' && M[ar + 1] > 0) { const be = M[ar + 1]; add({ start, po, pc, bo: ar + 1, be, end: be + 1 }); continue; }
          let e = ar + 1; while (e < b && !isClose(e) && V(e) !== ',' && V(e) !== ';') e = skip(e, b);
          if (js && V(start - 1) === '=' && e >= b) { add({ start, po, pc, ea: ar + 1, eb: e, end: e }); continue; }
          if (js) binds(po + 1, pc, own.locals); k = ar + 1; continue;
        }
      }
      if (js && t.t === 'id' && v === 'class' && V(k - 1) !== '.' && (id(k + 1) || V(k + 1) === '{')) { const r = typeDecl(k, b, ctx, k, hint?.name); if (r) { k = r.i; continue; } }
      if (js && (t.t === 'id' || t.t === 'str') && V(k + 1) === '(' && M[k + 1] > 0 && !KW.has(v) && ['{', ',', 'async', 'get', 'set', '*'].includes(V(k - 1))) {
        let q = M[k + 1] + 1; if (ts && V(q) === ':') q = skipType(q + 1, b, '{');
        if (V(q) === '{' && M[q] > 0) { let s = k; while (s > a && MOD_JS.has(V(s - 1)) || V(s - 1) === '*') s--; add({ name: t.v.replace(/^['"]|['"]$/g, ''), start: s, po: k + 1, pc: M[k + 1], bo: q, be: M[q], end: M[q] + 1, own: 1 }); continue; }
      }
      if (java && v === '->' && V(k + 1) === '{' && M[k + 1] > 0) { const s = V(k - 1) === ')' ? M[k - 1] : k - 1; add({ start: s, po: V(k - 1) === ')' ? s : s - 1, pc: V(k - 1) === ')' ? k - 1 : k, bo: k + 1, be: M[k + 1], end: M[k + 1] + 1 }); continue; }
      if (java && v === 'new' && id(k + 1)) {
        let q = k + 1; while (id(q) || V(q) === '.') q++; if (V(q) === '<') { const z = angles(q); if (z > 0) q = z; }
        if (V(q) === '(' && V(M[q] + 1) === '{' && M[q] > 0) {
          const bo = M[q] + 1, be = close(bo, b), ty = { name: V(k + 1) + ' (adsız)', kw: 'class', fields: [], bases: [V(k + 1)], l1: L1(k), l2: L2(be + 1), doc: '', anon: 1 };
          const n0 = fns.length; list(bo + 1, be, { kind: 'class', cls: ty, fn: ctx.fn }); out.fns.push(...fns.slice(n0).filter(f => f.cls === ty.name)); out.fns.forEach(f => f.cb = true); k = be + 1; continue;
        }
      }
      if (cs && v === 'delegate') { let q = k + 1, po = null, pc = null; if (V(q) === '(') { po = q; pc = close(q, b); q = pc + 1; } if (V(q) === '{') { const be = close(q, b); add({ start: k, po, pc, bo: q, be, end: be + 1 }); continue; } }
      if (cpp && v === '[' && M[k] > 0 && !(id(k - 1) && !KW.has(V(k - 1))) && ![')', ']'].includes(V(k - 1)) && V(k - 1) !== 'delete' && V(k - 1) !== 'operator') {
        let q = M[k] + 1, po = null, pc = null; if (V(q) === '<') { const z = angles(q); if (z > 0) q = z; } if (V(q) === '(') { po = q; pc = close(q, b); q = pc + 1; }
        while (q < b && (id(q) || ['->', '::', '*', '&', '<'].includes(V(q)))) { if (V(q) === '<') { const z = angles(q); if (z < 0) break; q = z; } else q++; }
        if (V(q) === '{' && M[q] > 0) { add({ start: k, po, pc, bo: q, be: M[q], end: M[q] + 1 }); continue; }
      }
      if (t.t === 'jsx') { if (/^[A-Z]/.test(t.v)) { const c = { name: t.v.split('.').pop(), recv: '', jsx: 1, at: k }; out.calls.push(c); own.calls.push(c); } k++; continue; }
      if (t.t === 'id' && (!KW.has(v) || (rules ? DOT.has(V(k - 1)) : V(k - 1) === '.'))) {
        let q = k + 1; if (V(q) === '<' && !(js && !ts) && !rules) { const z = angles(q, true); if (z > 0 && V(z) === '(') q = z; }
        const nw = V(k - 1) === 'new';
        if (V(q) === '(' || nw) { const c = { name: v, recv: receiver(k), nw, at: V(q) === '(' && M[q] > 0 ? M[q] : k }; if (rules) { let z = k; while (V(z - 1) === '.' && id(z - 2)) z -= 2; if (z < k) c.root = V(z); callAt.set(k, c); if (c.recv === '?' && V(k - 2) === ')') c.via = callAt.get(M[k - 2] - 1); if (v[0] === '$') { c.name = plain(v); c.dyn = true; } } out.calls.push(c); own.calls.push(c); }
        else if (php) { }
        else if (k >= lhs && V(k + 1) !== '=' && !(V(k + 1) === ':' && (V(k - 1) === '{' || V(k - 1) === ',')) && (!['.', '->', '::', '?.'].includes(V(k - 1)) || (py ? /^(self|cls)$/.test(V(k - 2)) : V(k - 2) === 'this'))) own.refs.add(v);
        else if (js && k > lhs + 1 && V(k - 1) === '.' && V(k + 1) !== '=' && id(k - 2) && !DOT.has(V(k - 3))) own.dots.add(V(k - 2) + '.' + v); // çağrılmadan verilen: liste.map(Sepet.topla)
      }
      k++;
    }
    return out;
  }
  const callAt = new Map; // zincirler için: sepet().ekle() içindeki ekle, sepet()'in verdiği nesnenindir
  const plain = s => php ? s.replace(/\$/g, '') : s, ME = py ? words('self cls') : php ? words('$this self static') : words('this');
  function receiver(k) {
    if (!DOT.has(V(k - 1))) return '';
    const p = k - 2; if (id(p)) return rules && ME.has(V(p)) && V(p - 1) !== '.' ? 'this' : php && V(p) === 'parent' ? 'super' : V(p); if (py && V(p) === ')' && V(M[p] - 1) === 'super') return 'super'; if (php && V(p) === ')' && V(M[p] + 1) === 'new') return V(M[p] + 2); if (V(p) === ')' && id(M[p] - 1) && V(M[p] - 2) === 'new') return V(M[p] - 1); return '?';
  }
  const chain = k => id(k) ? plain(DOT.has(V(k - 1)) && id(k - 2) && !ME.has(V(k - 2)) ? V(k - 2) + '.' + V(k) : V(k)) : '';
  function literal(o, a, ctx, hint) {
    const s = o.start, pv = V(s - 1); let name = o.name, cb = false, iife = false, cls;
    if (o.own) return mk({ ...o, name, prop: true }, ctx); let prop = pv === ':';
    if (hint && hint.eq === s - 1) name = hint.name;
    else if (go && (pv === 'go' || pv === 'defer')) { iife = true; name = pv === 'go' ? 'arka planda çalışan iş' : 'çıkarken çalışan iş'; }
    else if (php && pv === '=>') { prop = true; name = T[s - 2]?.t === 'p' ? 'adsız fonksiyon' : plain(T[s - 2].v.replace(/^['"]|['"]$/g, '')); }
    else if (pv === '=' || pv === ':=' || pv === '??=' || pv === '||=') {
      const z = s - 2; let d = declName(z, a);
      if (!d && id(z)) { if (V(z - 2) === 'prototype') { d = V(z); cls = V(z - 4); } else if (V(z) === 'exports') d = o.name || 'dışa verilen fonksiyon'; else if (V(z - 2) === 'exports') { d = V(z); prop = true; } else d = chain(z); }
      name = d || name || 'adsız fonksiyon';
    } else if (pv === ':') name = T[s - 2] && T[s - 2].t !== 'p' ? T[s - 2].v.replace(/^['"]|['"]$/g, '') : name || 'adsız fonksiyon';
    else if (pv === '+=') { name = chain(s - 2) + ' olunca'; cb = true; }
    else if (pv === '(' || pv === ',') {
      let q = s - 1; while (q >= a && !(V(q) === '(' && M[q] > s)) q = isClose(q) && M[q] >= 0 ? M[q] - 1 : q - 1;
      cb = true;
      const cal = q > a ? chain(q - 1) : '';
      if (!cal || KW.has(cal)) { iife = true; name = name || 'hemen çalışan kod'; }
      else {
        const last = cal.split('.').pop(); let z = -1; if (WRAPPER.test(last)) { z = q - 2; while (z > a && (DOT.has(V(z)) || id(z) && V(z) !== 'await')) z--; if (V(z) !== '=') z = -1; }
        if (z > 0) { name = declName(z - 1, a) || chain(z - 1) || name; cb = false; }
        else { const st = T[q + 1]?.t === 'str' ? T[q + 1].v : ''; name = name || cal + (st && st.length < 40 ? ' ' + st : ''); if (/^(ready|DOMContentLoaded)$/.test(last) || /DOMContentLoaded|["']load["']/.test(st)) iife = true; }
      }
    } else { cb = true; name = name || (pv === 'return' || pv === '=>' ? 'döndürülen fonksiyon' : 'adsız fonksiyon'); }
    return mk({ ...o, name, cb, iife, cls, prop, docAt: o.start }, ctx);
  }

  /* cümleler */
  const base = (k, i, j) => ({ k, i, j, l1: L1(i), l2: L2(Math.max(j, i + 1)), gap: i > 0 && /\n[ \t\r]*\n/.test(src.slice(T[i - 1].e, T[i].s)), doc: docAt(i), calls: [], fns: [] });
  const mkEnd = (k, i, a, b, ctx) => { const n = base(k, i, b), r = scan(a, b, ctx); n.a = a; n.calls = r.calls; n.fns = r.fns; return n; };
  function list(i, end, ctx) { const out = []; while (i < end) { const r = stmt(i, end, ctx, i); if (r.n) Array.isArray(r.n) ? out.push(...r.n) : out.push(r.n); i = Math.max(r.i, i + 1); } return out; }
  function sub(i, end, ctx) { if (i >= end || V(i) === ';') return { n: [], i: i + 1 }; if (V(i) === '{') { const e = close(i, end); return { n: list(i + 1, e, ctx), i: e + 1 }; } const r = stmt(i, end, ctx, i); return { n: r.n ? [].concat(r.n) : [], i: r.i }; }
  const afterSemi = (k, end) => k < end && V(k) === ';' ? k + 1 : k;

  function stmt(i, end, ctx, start) {
    if (rules) return rules.stmt(i, end, ctx, start);
    const t = T[i], v = V(i), inFn = ctx.kind === 'fn' || ctx.kind === 'file';
    if (t.t === 'p') {
      if (v === '{') { const e = close(i, end); if (ctx.kind === 'class') { mk({ name: 'başlangıç bloğu', start: i, bo: i, be: e, end: e + 1 }, ctx); return { i: e + 1 }; } return { n: list(i + 1, e, ctx), i: e + 1 }; }
      if (v === '[' && (cs && !ctx.fn || cpp && V(i + 1) === '[')) { const e = skip(i, end); return e < end ? stmt(e, end, ctx, start) : { i: e }; }
      if (v === '@' && (js || java) && V(i + 1) !== 'interface') { let k = i + 2; while (DOT.has(V(k))) k += 2; if (V(k) === '(') k = skip(k, end); return k < end ? stmt(k, end, ctx, start) : { i: k }; }
      if (';)],}'.includes(v) || v === '}$') return { i: i + 1 };
    }
    if (t.t === 'id') {
      if (ctx.kind === 'class' && !js && ACCESS.has(v)) { let k = i + 1; if (ACCESS.has(V(k))) k++; if (V(k) === ':') return { i: k + 1 }; }
      if (inFn && V(i + 1) === ':' && !KW.has(v) && !(js && ctx.kind === 'file' && !ctx.fn && false)) return { i: i + 2 };
      if (v === 'template' && cpp) { let k = i + 1; if (V(k) === '<') { const z = angles(k); k = z > 0 ? z : k + 1; } if (V(k) === 'requires') { while (k < end && !['class', 'struct', 'void', 'auto', 'inline', 'constexpr'].includes(V(k)) && V(k) !== '{') k = skip(k, end); } return k < end ? stmt(k, end, ctx, start) : { i: k }; }
      if (js && v === 'export') { let k = i + 1; if (V(k) === 'default') k++; if (V(k) === '*' || V(k) === '{' && V(i + 1) !== 'default') return { i: afterSemi(simpleEnd(k, end), end) }; if (V(k) === '=') k++; return k < end ? stmt(k, end, ctx, start) : { i: k }; }
      if (js && v === 'import' && V(i + 1) !== '(' && V(i + 1) !== '.') return { i: afterSemi(simpleEnd(i + 1, end), end) };
      if (js && ts && v === 'declare' && id(i + 1)) return stmt(i + 1, end, ctx, start);
      if (ts && v === 'type' && id(i + 1) && (V(i + 2) === '=' || V(i + 2) === '<')) {
        const e = simpleEnd(i + 1, end), ty = { name: V(i + 1), kw: 'type', fields: [], bases: [], l1: L1(i), l2: L2(e), doc: docAt(start) };
        for (let k = i + 2; k < e; k++) if (V(k) === '{' && M[k] > 0) { memberNames(k + 1, M[k], ty); k = M[k]; } types.push(ty); return { i: afterSemi(e, end) };
      }
      if (java && (v === 'package' || v === 'import')) return { i: afterSemi(simpleEnd(i, end), end) };
      if (v === 'using' && !js) {
        if (V(i + 1) === '(') { const c = close(i + 1, end), n = base('group', i, c + 1); Object.assign(n, { a: i + 2, b: c, tag: 'kullan ve kapat' }, scan(i + 2, c, ctx)); const r = sub(c + 1, end, ctx); n.body = r.n; n.l2 = L2(r.i); return { n, i: r.i }; }
        if (!(cs && ctx.fn && V(i + 2) !== ';' && V(i + 2) !== '.') && !(cs && V(i + 1) === 'var')) return { i: afterSemi(simpleEnd(i, end), end) };
      }
      if (v === 'namespace' || ts && v === 'module' && (id(i + 1) || T[i + 1]?.t === 'str')) { let k = i + 1; while (k < end && V(k) !== '{' && V(k) !== ';' && V(k) !== '=') k++; if (V(k) === '{') { const e = close(k, end); return { n: list(k + 1, e, { ...ctx, kind: ctx.kind === 'file' ? 'ns' : ctx.kind }), i: e + 1 }; } return { i: afterSemi(simpleEnd(k, end), end) }; }
      if (cpp && v === 'extern' && T[i + 1]?.t === 'str') { if (V(i + 2) === '{') { const e = close(i + 2, end); return { n: list(i + 3, e, ctx), i: e + 1 }; } return stmt(i + 2, end, ctx, start); }
      const ty = typeDecl(i, end, ctx, start); if (ty) return ty;
      if (inFn) { const r = control(i, end, ctx); if (r) return r; }
      if (js && (v === 'function' || v === 'async' && V(i + 1) === 'function' && !nl(i + 1))) {
        const k = v === 'async' ? i + 1 : i; let q = k + 1; if (V(q) === '*') q++; let name = 'varsayılan fonksiyon'; if (id(q)) name = V(q++); if (V(q) === '<') { const z = angles(q); if (z > 0) q = z; }
        if (V(q) === '(') { const pc = close(q, end); let bo = pc + 1; if (V(bo) === ':') bo = skipType(bo + 1, end, '{'); if (V(bo) === '{') { const be = close(bo, end), f = mk({ name, start: i, docAt: start, po: q, pc, bo, be, end: be + 1 }, ctx); if (!ctx.fn) return { i: be + 1 }; const n = base('def', i, be + 1); n.fns = [f]; return { n, i: be + 1 }; } return { i: afterSemi(Math.max(bo, pc + 1), end) }; }
      }
    }
    if (js) { if (ctx.kind === 'class') return memberJS(i, end, ctx, start); return simple(i, end, ctx); }
    if (ctx.kind !== 'fn') {
      if (cs && ctx.kind === 'file') { const n0 = fns.length, r = memberC(i, end, ctx, start); if (fns.length > n0 || r.type) return r; return simple(i, end, ctx); }
      return memberC(i, end, ctx, start);
    }
    if (cs && localFn(i, end)) { const n0 = fns.length, r = memberC(i, end, ctx, start), f = fns[n0]; if (f) { const n = base('def', i, r.i); n.fns = [f]; return { n, i: r.i }; } }
    if (cpp && id(i) && V(i + 1) === '(' && M[i + 1] > 0 && V(M[i + 1] + 1) === '{') {
      const c = M[i + 1], each = /each|for|while|loop/i.test(v), n = base(each ? 'loop' : 'group', i, c + 1); Object.assign(n, { a: i, b: c + 1, kind: 'macro', tag: 'blok' }, scan(i + 2, c, ctx)); const r = sub(c + 1, end, ctx); n.body = r.n; n.l2 = L2(r.i); return { n, i: r.i };
    }
    return simple(i, end, ctx);
  }
  function localFn(i, end) {
    let k = i, c = 0; while (k < end && k < i + 24) { const v = V(k); if (id(k)) { if (v === 'new' || v === 'return' || v === 'await') return false; c++; k++; } else if (v === '<') { const z = angles(k); if (z < 0) return false; k = z; } else if (v === '[' || v === '?' || v === '.' || v === ']') k++; else break; }
    if (V(k) !== '(' || c < 2 || DOT.has(V(k - 2)) || M[k] < 0) return false; const a = V(M[k] + 1); return a === '{' || a === '=>' || a === 'where';
  }
  function eachLoop(i, e, ctx) { // liste.forEach(x => { ... }) aslında bir döngüdür
    let k = i; while (k < e && !(id(k) && /^(forEach|ForEach)$/.test(V(k)) && V(k + 1) === '(')) { if (V(k) === '=') return null; k = skip(k, e); }
    if (k >= e || k === i || M[k + 1] < 0 || M[k + 1] < e - 1) return null;
    let q = k + 2, po, pc; const lim = M[k + 1]; if (V(q) === 'async') q++;
    if (V(q) === 'function') { q++; if (id(q)) q++; }
    if (V(q) === '(') { po = q; pc = M[q]; q = pc + 1; if (V(q) === ':') q = skipType(q + 1, lim, '=>'); } else if (id(q)) { po = q - 1; pc = q + 1; q++; } else return null;
    if (V(q) === '=>' || V(q) === '->') q++; if (V(q) !== '{' || M[q] < 0) return null;
    const n = base('loop', i, k); n.kind = 'each'; n.a = i; n.b = k - 1; n.vars = params(po, pc); if (js) binds(po + 1, pc, (ctx.fn || top).locals); n.calls = scan(i, k - 1, ctx).calls; n.body = list(q + 1, M[q], { ...ctx, cb: true }); n.l2 = L2(e); return n;
  }
  function simple(i, end, ctx) {
    const e = simpleEnd(i, end); if (e <= i) return { i: i + 1 };
    if (js || cs || java) { const n = eachLoop(i, e, ctx); if (n) return { n, i: afterSemi(e, end) }; }
    const n = base('step', i, e); Object.assign(n, scan(i, e, ctx));
    if (n.fns.length && n.fns.every(f => !f.cb)) n.k = 'def';
    return { n, i: afterSemi(e, end) };
  }

  function control(i, end, ctx) {
    const v = V(i), po = V(i + 1) === '(' ? i + 1 : -1;
    if (v === 'if') {
      let o = i + 1; while (o < end && V(o) !== '(') { if (!id(o) && V(o) !== '!') return null; o++; }
      if (V(o) !== '(') return null; const c = close(o, end), n = base('if', i, c + 1), pre = go ? before(o + 1, c, n, ctx) : null; Object.assign(n, { a: pre ? pre.j + 1 : o + 1, b: c }, scan(pre ? pre.j + 1 : o + 1, c, ctx));
      let r = sub(c + 1, end, ctx); n.then = r.n; n.els = null; if (V(r.i) === ';' && V(r.i + 1) === 'else') r.i++;
      if (V(r.i) === 'else' && r.i < end) { r = sub(r.i + 1, end, ctx); n.els = r.n; } n.l2 = L2(Math.min(r.i, end)); return { n: pre ? [pre, n] : n, i: r.i };
    }
    if (v === 'for' || v === 'foreach' || v === 'while' || v === 'await' && (V(i + 1) === 'foreach' || V(i + 1) === 'for')) {
      let o = i + 1; if (id(o)) o++; if (V(o) !== '(') return null; const c = close(o, end), n = base('loop', i, c + 1); Object.assign(n, { a: o + 1, b: c }, scan(o + 1, c, ctx));
      n.kind = v === 'while' || go && !has(o + 1, c, 'range') && !has(o + 1, c, ';') ? 'while' : 'for'; let r = sub(c + 1, end, { ...ctx, cb: false, loop: true }); n.body = r.n; n.l2 = L2(Math.min(r.i, end));
      if (py && V(r.i) === 'else' && r.i < end) { const g = base('group', r.i, r.i + 1); g.a = g.b = r.i; g.tag = 'Yarıda kesilmediyse'; r = sub(r.i + 1, end, ctx); g.body = r.n; g.l2 = L2(Math.min(r.i, end)); return { n: [n, g], i: r.i }; }
      return { n, i: r.i };
    }
    if (v === 'do') {
      const n = base('loop', i, i + 1); n.kind = 'do'; const r = sub(i + 1, end, { ...ctx, cb: false }); n.body = r.n; let k = r.i; n.a = n.b = k;
      if (V(k) === 'while' && V(k + 1) === '(') { const c = close(k + 1, end); n.a = k + 2; n.b = c; Object.assign(n, scan(k + 2, c, ctx)); k = afterSemi(c + 1, end); } n.l2 = L2(Math.min(k, end)); return { n, i: k };
    }
    if ((v === 'switch' || v === 'select') && po > 0) {
      const c = close(po, end), n = base('switch', i, c + 1); if (V(c + 1) !== '{') return null; const pre = go ? before(po + 1, c, n, ctx) : null; Object.assign(n, { a: pre ? pre.j + 1 : po + 1, b: c, cases: [], sel: v === 'select' }, scan(pre ? pre.j + 1 : po + 1, c, ctx)); if (go && V(n.a + 1) === ':=') n.a += 2;
      const e = close(c + 1, end); let k = c + 2, cur = null; const at = q => V(q) === 'case' || V(q) === 'default' && (V(q + 1) === ':' || V(q + 1) === '->'), cx = { ...ctx, sw: true };
      while (k < e) {
        if (at(k)) {
          let q = k + 1; const def = V(k) === 'default' || py && V(q) === '_' && V(q + 1) === ':'; while (q < e && V(q) !== ':' && V(q) !== '->') q = skip(q, e); if (rules && q > k + 1) scan(k + 1, q, ctx);
          if (!cur || cur.body.length || cur.closed || go || py) { cur = { labels: [], body: [], l1: L1(k), l2: L1(k) }; n.cases.push(cur); }
          cur.labels.push(def ? null : [k + 1, q]); const arrow = V(q) === '->'; k = q + 1; if (arrow) { const r = sub(k, e, cx); cur.body = r.n; cur.closed = true; k = r.i; } continue;
        }
        const r = stmt(k, e, cx, k); if (cur && r.n) { cur.body.push(...[].concat(r.n)); } k = Math.max(r.i, k + 1); if (cur) { cur.l2 = L2(Math.min(k, e)); cur.closed = true; }
      }
      if (!py) for (const s of n.cases) if (s.body[s.body.length - 1]?.k === 'break') s.body.pop();
      n.l2 = L2(Math.min(e + 1, end)); return { n: pre ? [pre, n] : n, i: e + 1 };
    }
    if (v === 'try' && (V(i + 1) === '{' || po > 0)) {
      const n = base('try', i, i + 1); let k = i + 1; if (po > 0) { const c = close(po, end); Object.assign(n, scan(po + 1, c, ctx)); k = c + 1; }
      let r = sub(k, end, ctx); n.body = r.n; n.catches = []; k = r.i;
      while (k < end && V(k) === 'catch') { const q = { a: k, b: k, l1: L1(k) }; k++; if (V(k) === '(') { const c = close(k, end); q.a = k + 1; q.b = c; k = c + 1; } if (V(k) === 'when') k = skip(k + 1, end); r = sub(k, end, ctx); q.body = r.n; k = r.i; q.l2 = L2(Math.min(k, end)); n.catches.push(q); }
      if (py && V(k) === 'else' && k < end) { const g = base('group', k, k + 1); g.a = g.b = k; g.tag = 'Hata çıkmadıysa'; r = sub(k + 1, end, ctx); g.body = r.n; k = r.i; g.l2 = L2(Math.min(k, end)); n.body.push(g); }
      if (V(k) === 'finally' && k < end) { r = sub(k + 1, end, ctx); n.fin = r.n; n.finL = L1(k); k = r.i; } n.l2 = L2(Math.min(k, end)); return { n, i: k };
    }
    if (v === 'return' || v === 'throw' || v === 'co_return') {
      const e = js && nl(i + 1) && v === 'return' ? i + 1 : simpleEnd(i + 1, end); const n = mkEnd(v === 'throw' ? 'throw' : 'return', i, i + 1, Math.max(e, i + 1), ctx);
      if (v === 'return' && ctx.cb && e <= i + 1) n.k = 'continue'; return { n, i: afterSemi(e, end) };
    }
    if (v === 'break' || v === 'continue' || v === 'goto') { const e = simpleEnd(i, end), n = base(v, i, Math.max(e, i + 1)); n.sw = !!ctx.sw && !ctx.loop; return { n, i: afterSemi(e, end) }; }
    if (v === 'yield' && V(i + 1) === 'break') { const e = simpleEnd(i, end), n = base('return', i, i + 1); n.a = i + 1; return { n, i: afterSemi(e, end) }; }
    if ((v === 'lock' || v === 'fixed' || v === 'synchronized' || v === 'with') && po > 0) { const c = close(po, end), n = base('group', i, c + 1); Object.assign(n, { a: po + 1, b: c, tag: v === 'with' ? 'kullan ve kapat' : v === 'fixed' ? 'sabitle' : 'kilitle' }, scan(po + 1, c, ctx)); const r = sub(c + 1, end, ctx); n.body = r.n; n.l2 = L2(r.i); return { n, i: r.i }; }
    if ((v === 'unsafe' || v === 'checked' || v === 'unchecked') && V(i + 1) === '{') { const r = sub(i + 1, end, ctx); return { n: r.n, i: r.i }; }
    if (v === 'else') return { i: i + 1 };
    return null;
  }

  const has = (a, b, v) => { for (let k = a; k < b; k = skip(k, b)) if (V(k) === v) return k; return 0; };
  function before(a, b, n, ctx) { // Go: "if x := f(); x > 0" içindeki ilk deyim ayrı bir adımdır
    const s = has(a, b, ';'); if (!s || s === a) return null; const p = base('step', a, s); Object.assign(p, { doc: n.doc, gap: n.gap }, scan(a, s, ctx)); n.doc = ''; n.gap = false; return p;
  }

  function memberNames(a, b, ty) { for (let k = a; k < b; k = skip(k, b)) if (id(k) && (k === a || [',', ';'].includes(V(k - 1)) || js && nl(k))) { if (V(k) === 'readonly') continue; ty.fields.push(V(k)); } }
  function typeDecl(i, end, ctx, start, hint) {
    let j = i, td = false; while (j < end && MOD_TYPE.has(V(j)) && id(j)) { if (V(j) === 'typedef') td = true; j++; }
    const kw = V(j), at = java && kw === '@' && V(j + 1) === 'interface'; if (at) j++;
    const ok = kw === 'class' || at || (ts || java || cs || php) && (kw === 'interface' || kw === 'enum') || php && kw === 'trait' || (cs || cpp) && kw === 'struct' || cpp && (kw === 'union' || kw === 'enum') || (cs || java) && kw === 'record' && id(j + 1);
    if (!ok) return td ? { i: afterSemi(simpleEnd(j, end), end) } : null;
    if (js && ['(', '=', '.', ':', ',', ';', ')'].includes(V(j + 1))) return null;
    let k = j + 1; if ((kw === 'enum' || kw === 'record') && (V(k) === 'class' || V(k) === 'struct')) k++;
    let name = '';
    while (k < end) {
      if (id(k)) { if (ATTR_CALL.has(V(k)) && V(k + 1) === '(') { k = skip(k + 1, end); continue; } if (['extends', 'implements', 'final', 'where', 'permits'].includes(V(k))) break; name = V(k); k++; }
      else if (V(k) === '::') k++; else if (V(k) === '[' && cpp) k = skip(k, end); else break;
    }
    const st = V(k);
    if (cpp && !['{', ':', 'final', '<'].includes(st)) return td ? { i: afterSemi(simpleEnd(j, end), end), type: 1 } : null;
    if (kw === 'record' && !['(', '{', ':', '<', ';', 'implements', 'where'].includes(st)) return null;
    const bases = []; let q = k, pars = null;
    while (q < end && V(q) !== '{' && V(q) !== ';') { if (V(q) === '<') { const z = angles(q); q = z > 0 ? z : q + 1; continue; } if (V(q) === '(') { if (!pars && !bases.length) pars = params(q, close(q, end)); q = skip(q, end); continue; } if (id(q) && !KW.has(V(q)) && !['extends', 'implements', 'virtual', 'final', 'permits'].includes(V(q)) && !DOT.has(V(q + 1))) bases.push(V(q)); if (V(q) === 'where') { while (q < end && V(q) !== '{' && V(q) !== ';') q = skip(q, end); break; } q++; }
    const ty = { name: name || hint || 'adsız', kw, fields: pars ? [...pars] : [], bases, l1: L1(start), l2: 0, doc: docAt(start), local: !!ctx.fn };
    if (V(q) !== '{') { if (cpp) return null; ty.l2 = L2(Math.min(q + 1, end)); types.push(ty); return { i: q + 1, type: 1 }; }
    const e = close(q, end); let nx = e + 1; ty.l2 = L2(Math.min(e + 1, N));
    if (cpp) { let z = e + 1; while (z < end && V(z) !== ';' && !(V(z) === '{')) { if (id(z) && (td || !name) && !ATTR_CALL.has(V(z))) ty.name = V(z); z = skip(z, end); } nx = afterSemi(z, end); }
    types.push(ty);
    if (kw === 'enum' && !php) { let z = q + 1; while (z < e && V(z) !== ';') { if (id(z) && (z === q + 1 || V(z - 1) === ',' || V(z - 1) === ']')) ty.fields.push(V(z)); z = skip(z, e); } if (V(z) === ';' && z < e) list(z + 1, e, { kind: 'class', cls: ty, fn: ctx.fn }); }
    else list(q + 1, e, { kind: 'class', cls: ty, fn: ctx.fn });
    return { i: nx, type: 1 };
  }

  function memberJS(i, end, ctx, start) {
    let k = i, acc = ''; while (k < end && MOD_JS.has(V(k)) && !['(', '=', ':', ';', '?', '}', ',', '<', '!'].includes(V(k + 1)) && !(nl(k + 1) && V(k + 1) !== '{')) { if (V(k) === 'get' || V(k) === 'set') acc = V(k); k++; if (V(k) === '{') break; }
    if (V(k) === '*') k++; if (k >= end) return { i: k };
    if (V(k) === '{') { const e = close(k, end); mk({ name: 'başlangıç bloğu', start: i, bo: k, be: e, end: e + 1 }, ctx); return { i: e + 1 }; }
    let name; if (V(k) === '[') { const e = close(k, end); name = text(k, e + 1); k = e + 1; } else if (T[k].t !== 'p') { name = T[k].v.replace(/^['"]|['"]$/g, ''); k++; } else return { i: i + 1 };
    if (V(k) === '?' || V(k) === '!') k++; if (V(k) === '<') { const z = angles(k); if (z > 0) k = z; }
    if (V(k) === '(') {
      const pc = close(k, end); let q = pc + 1; if (V(q) === ':') q = skipType(q + 1, end, '{');
      if (V(q) === '{' && q < end) { const e = close(q, end); mk({ name: name === 'constructor' ? 'constructor' : name, kind: name === 'constructor' ? 'ctor' : acc, start: i, docAt: start, po: k, pc, bo: q, be: e, end: e + 1 }, ctx); return { i: e + 1 }; }
      return { i: Math.max(q, pc + 1) };
    }
    const e = simpleEnd(k, end, true); let eq = k; while (eq < e && V(eq) !== '=') eq = skip(eq, e);
    const r = eq < e ? scan(eq + 1, e, { kind: 'fn', fn: ctx.fn, cls: ctx.cls }, { eq, name }) : { fns: [] };
    if (!r.fns.some(f => f.name === name)) ctx.cls.fields.push(name); return { i: Math.max(e, i + 1) };
  }

  function memberC(i, end, ctx, start) {
    let k = i, nm = -1, name = '', po = -1, cls;
    const field = () => { if (nm >= 0 && ctx.kind === 'class' && !KW.has(V(nm))) ctx.cls.fields.push(V(nm)); };
    while (k < end) {
      const v = V(k);
      if (id(k)) {
        if (v === 'operator' && !cs || v === 'operator' && cs) { let q = k + 1; name = 'operator'; if (V(q) === '(' && V(q + 1) === ')') { name += '()'; q += 2; } else while (q < end && V(q) !== '(') name += (id(q) ? ' ' : '') + T[q++].v; nm = k; po = q; break; }
        if (ATTR_CALL.has(v) && V(k + 1) === '(') { k = skip(k + 1, end); continue; }
        nm = k++; continue;
      }
      if (v === '<') { const q = angles(k); k = q > 0 ? q : k + 1; continue; }
      if (v === '(') {
        if (nm < 0 || MOD_TYPE.has(V(nm)) || V(nm) === 'async' || V(nm) === 'virtual') { k = skip(k, end); continue; } // demet dönüş türü
        if (V(k + 1) === '*' && id(k - 1) && cpp && V(M[k] + 1) === '(') return { i: afterSemi(simpleEnd(k, end), end) };
        po = k; break;
      }
      if (v === ';') { field(); return { i: k + 1 }; }
      if (v === ',') { field(); k++; continue; }
      if (v === ':' && ACCESS.has(V(k - 1))) return { i: k + 1 };
      if (v === '=') { field(); const e = simpleEnd(k, end), h = nm >= 0 ? { eq: k, name: V(nm) } : null; if (ctx.kind === 'class' || cs) scan(k + 1, e, { kind: 'fn', fn: ctx.fn, cls: ctx.cls }, h); return { i: afterSemi(e, end) }; }
      if (v === '=>' && cs && nm >= 0) { const e = simpleEnd(k + 1, end); mk({ name: V(nm), kind: 'prop', start: i, docAt: start, ea: k + 1, eb: e, end: e }, ctx); return { i: afterSemi(e, end) }; }
      if (v === '{') {
        const e = close(k, end);
        if (cs && ctx.kind === 'class' && nm >= 0) {
          field(); for (let q = k + 1; q < e;) { const w = V(q); if (['get', 'set', 'init', 'add', 'remove'].includes(w)) { if (V(q + 1) === '{') { const z = close(q + 1, e); mk({ name: V(nm), kind: w, start: q, bo: q + 1, be: z, end: z + 1, doc: '' }, ctx); q = z + 1; continue; } if (V(q + 1) === '=>') { const z = simpleEnd(q + 2, e); mk({ name: V(nm), kind: w, start: q, ea: q + 2, eb: z, end: z, doc: '' }, ctx); q = z + 1; continue; } } q = skip(q, e); }
          let q = e + 1; if (V(q) === '=') q = afterSemi(simpleEnd(q, end), end); return { i: q };
        }
        if (java && ctx.kind === 'class') { mk({ name: 'başlangıç bloğu', start: i, bo: k, be: e, end: e + 1 }, ctx); return { i: e + 1 }; }
        if (ctx.kind === 'class') { field(); return { i: afterSemi(e + 1, end) }; }
        return { n: list(k + 1, e, ctx), i: e + 1 };
      }
      k = skip(k, end);
    }
    if (po < 0 || po >= end) return { i: Math.max(k, i + 1) };
    const pc = close(po, end); let q = pc + 1, constraint = false; name = name || V(nm);
    if (V(nm - 1) === '~') { name = '~' + name; if (V(nm - 2) === '::') cls = V(nm - 3); } else if (V(nm - 1) === '::' && id(nm - 2)) cls = V(nm - 2); else if (V(nm - 1) === '::' && V(nm - 2) === '>') { let z = nm - 2; while (z > i && V(z) !== '<') z--; cls = V(z - 1); }
    while (q < end) {
      const v = V(q);
      if (v === '{') {
        const e = close(q, end), macro = /^[A-Z][A-Z\d_]+$/.test(name) && nm === i, owner = cls || (ctx.cls ? ctx.cls.name : '');
        mk({ name: macro ? text(nm, pc + 1) : name, cls, kind: owner && name === owner ? 'ctor' : name[0] === '~' ? 'dtor' : '', start: i, docAt: start, po: macro ? null : po, pc, bo: q, be: e, end: e + 1 }, ctx); return { i: e + 1 };
      }
      if (v === ';') return { i: q + 1 };
      if (v === '=>' && cs) { const e = simpleEnd(q + 1, end); mk({ name, start: i, docAt: start, po, pc, ea: q + 1, eb: e, end: e }, ctx); return { i: afterSemi(e, end) }; }
      if (v === '=') return { i: afterSemi(simpleEnd(q, end), end) };
      if (v === ':' && !constraint) { q++; for (;;) { while (q < end && (id(q) || V(q) === '::' || V(q) === '...')) q++; if (V(q) === '<') { const z = angles(q); q = z > 0 ? z : q + 1; } if (V(q) === '(' || V(q) === '{') q = skip(q, end); else break; if (V(q) === '...') q++; if (V(q) === ',') { q++; continue; } break; } if (V(q) !== '{') return { i: afterSemi(simpleEnd(q, end), end) }; continue; }
      if (id(q) && nm === i && /^[A-Z][A-Z\d_]+$/.test(name) && !QUAL.has(v)) return { i: q };
      if (v === 'where') constraint = true;
      if (v === '<') { const z = angles(q); q = z > 0 ? z : q + 1; continue; }
      if (id(q) || ['&', '&&', '->', '::', '*', ',', '(', '[', ':', '.', '?', '@'].includes(v)) { q = skip(q, end); continue; }
      return { i: afterSemi(simpleEnd(q, end), end) };
    }
    return { i: q };
  }

  const rules = py || go || php ? rulesFor(lg, { T, M, N, V, id, skip, close, text, L1, L2, base, mk, mkEnd, list, simple, simpleEnd, afterSemi, control, scan, typeDecl, docAt, types, fns, top, file, KW, DOT, isClose }) : null;
  top.body = list(0, N, { kind: 'file', fn: null, cls: null });
  const idle = n => n.k === 'def' || rules && (n.k === 'try' && !real(n.body) && !n.catches.some(c => real(c.body)) || n.k === 'if' && !real(n.then) && !real(n.els || []));
  const real = b => b.some(n => n.k === 'step' ? T[n.i]?.t === 'html' || n.calls.some(c => !(rules ? /^(getLogger|TypeVar|namedtuple|define|ini_set|error_reporting)$/ : /^require$/).test(c.name) && !c.nw) : !idle(n));
  if ((js || cs || py || php) && real(top.body)) fns.unshift(top); else top.off = true;
  if (rules) { rules.typed(0, N, vt); for (const f of fns) if (f !== top) rules.typed(f.s, Math.min(f.e, N), f.vt = new Map); }

  // içe aktarmalar (yalnız JS/TS): yorumları ve boşluklu/çok satırlı yazıları boşaltıp metinden oku
  const imports = [];
  if (js) {
    let s = '', p = 0; for (const c of [...C, ...T.filter(t => t.t === 'str' && /[\s`]/.test(src.slice(t.s, t.e)))].sort((a, b) => a.s - b.s)) if (c.s >= p) { s += src.slice(p, c.s) + ' '; p = c.e; } s += src.slice(p);
    const names = q => { const r = {}; q = q.replace(/\btype\s+(?=[\w${])/g, ''); const b = /\{([^}]*)\}/.exec(q); if (b) for (const x of b[1].split(',')) { const m = /^\s*([\w$]+)\s*(?:(?:as|:)\s*([\w$]+))?/.exec(x); if (m) r[m[2] || m[1]] = m[1]; } const st = /\*\s*as\s+([\w$]+)/.exec(q); if (st) r[st[1]] = '*'; const d = /^\s*([\w$]+)/.exec(q.replace(/\{[^}]*\}/, '')); if (d) r[d[1]] = 'default'; return r; };
    for (const m of s.matchAll(/(?:^|[\n;}])\s*(?:import|export)\s+(?:type\s+)?([\w$*{}\s,]*?)\s*from\s*['"]([^'"\n]+)['"]/g)) imports.push({ spec: m[2], names: names(m[1]) });
    for (const m of s.matchAll(/(?:^|[\n;])\s*import\s*['"]([^'"\n]+)['"]/g)) imports.push({ spec: m[1], names: {} });
    for (const m of s.matchAll(/(?:(?:const|let|var)\s+(\{[^}]*\}|[\w$]+)\s*=\s*(?:await\s+)?)?\b(?:require|import)\(\s*['"]([^'"\n]+)['"]\s*\)/g)) imports.push({ spec: m[2], names: m[1] ? m[1][0] === '{' ? names(m[1]) : { [m[1]]: '*' } : {} });
  }
  let doc = ''; const f0 = [...docs.values()][0], near = f0 && f0.l1 <= 2 && fns.find(f => f.doc && f.kind !== 'top' && L1(f.s) === f0.l2 + 1); if (near && near.iife) near.doc = ''; else if (near && L2(near.e) - L1(near.s) < 3 && fns.filter(f => !f.cb && f.kind !== 'top').length > 3 && !/[@\\](param|returns?|brief)\b/.test(f0.raw)) near.doc = ''; // baştaki açıklama dosyanındır, altındaki küçük yardımcının değil
  if (f0 && f0.l1 <= 3 && (N === 0 || !fns.some(f => f.doc && L1(f.s) === f0.l2 + 1))) doc = cleanComment(f0.raw);
  const way = outline(X, fns, src, js);
  return { path, src, lang, lines: LS.length, fns, types, frees, ...way, imports: rules ? file.imports : imports, inc: X.inc.concat(file.inc), ids, vt, says: saysOf(T), doc: file.doc || doc, globals: top.locals, pkg: file.pkg || '', ns: file.ns || '', entry: !!file.entry };
}
