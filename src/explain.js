/* Kod satırlarını kısa, sade etiketlere çevirir: "sonucu al · toplam ← hesapla(sepet)". */
const cut = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
const NULLISH = words('null undefined nullptr NULL None nil');
const YESNO = { test: s => /^(is|has|can|should|was|did|will|are|use|allow|enable)[A-Z_]/.test(s) || /(ed|ing|ok|valid|ready|empty|success|open|done|found|active|running|visible)$/i.test(s) };
const PRINT = /^(?:(?:console|Console|System\.out|System\.err|Debug|std|fmt|Serial|logger|log|Log|Trace)\.(?:log|error|warn|info|debug|Write|WriteLine|println|print|printf|Log|LogError|LogWarning)|printf|fprintf|puts|print|println)$/;

const HINT = {
  main: 'Programın başladığı yer', Main: 'Programın başladığı yer', Awake: 'Nesne oluşur oluşmaz bir kez çalışır', Start: 'Sahne başlarken bir kez çalışır', Update: 'Her karede yeniden çalışır', FixedUpdate: 'Sabit aralıklarla, fizik adımında çalışır', LateUpdate: 'Her karenin sonunda çalışır',
  OnCollisionEnter: 'Bir şeye çarpınca çalışır', OnCollisionEnter2D: 'Bir şeye çarpınca çalışır', OnTriggerEnter: 'Bir alana girince çalışır', OnTriggerEnter2D: 'Bir alana girince çalışır', OnDestroy: 'Nesne yok edilirken çalışır', OnEnable: 'Nesne etkinleşince çalışır', OnDisable: 'Nesne kapanınca çalışır',
  BeginPlay: 'Oyun başlayınca bir kez çalışır', Tick: 'Her karede yeniden çalışır', setup: 'Kart açılınca bir kez çalışır', loop: 'Kart açık kaldıkça tekrar tekrar çalışır', onCreate: 'Ekran ilk açılırken çalışır', render: 'Ekranda görünecek şeyi hazırlar', componentDidMount: 'Ekrana ilk çizilince çalışır'
};
function hintFor(f) {
  if (f.kind === 'ctor') return `Yeni ${f.cls || 'nesne'} oluşturulurken çalışır`;
  if (f.kind === 'dtor') return `${f.cls || 'Nesne'} yok edilirken çalışır`;
  if (f.kind === 'get' || f.kind === 'prop') return `${f.name} okununca çalışır`;
  if (f.kind === 'set' || f.kind === 'init') return `${f.name} değiştirilince çalışır`;
  if (f.kind === 'top') return f.page ? 'Sayfa açılınca çalışır' : 'Dosya açıldığında yukarıdan aşağı çalışır'; if (f.kind === 'act') return f.press ? f.press + ', bu iş çalışır' : 'Sayfada bir şey olunca çalışır';
  if (NEW_LANG.has(f.file.lang)) return f.name === 'main' && !f.cls ? HINT.main : Object.hasOwn(LHINT[f.file.lang], f.name) ? LHINT[f.file.lang][f.name] : '';
  if (/^useEffect|\.useEffect/.test(f.name)) return 'Ekran çizildikten sonra çalışır';
  return Object.hasOwn(HINT, f.name) ? HINT[f.name] : '';
}

const lexCache = [];
function tokens(file) {
  let c = lexCache.find(x => x.file === file); if (!c) { c = { file, X: lex(file.src, LANG[file.lang]) }; lexCache.unshift(c); lexCache.length = Math.min(lexCache.length, 4); } return c.X;
}

function explainer(file) {
  const lg = LANG[file.lang], { T, M } = tokens(file), src = file.src, js = !!lg.js, cpp = !!lg.cpp, fresh = NEW_LANG.has(file.lang), PRE = fresh ? PRE_NEW : PRE_EXPR;
  const V = k => { const t = T[k]; return t && (t.t === 'p' || t.t === 'id') ? t.v : ''; }, id = k => T[k]?.t === 'id';
  const DOT = dotOf(lg), raw = (a, b) => b > a ? src.slice(T[a].s, T[b - 1].e).replace(/\s+/g, ' ') : '';
  const jump = (k, j) => M[k] > k ? Math.min(M[k] + 1, j) : k + 1;
  const unary = (k, i) => k === i || (T[k - 1].t === 'p' ? ![')', ']', '}'].includes(V(k - 1)) : id(k - 1) && PRE.has(V(k - 1)));
  const chainEnd = (k, j) => { let q = k; if (V(q) === '(') return jump(q, j); while (V(q) === '*' || V(q) === '&') q++; q++; while (q < j) { if (DOT.has(V(q))) q += 2; else if (V(q) === '(' || V(q) === '[') q = jump(q, j); else break; } return Math.min(q, j); };
  const deny = s => { const last = (/([\p{L}\p{N}_$]+)(\([^()]*\))?$/u.exec(s) || [])[1] || ''; return / boş$/.test(s) ? s.replace(/ boş$/, ' dolu') : s + (/\)$/.test(s) || YESNO.test(last) ? ' değil' : ' yok'); };

  function show(i, j, cond, fns) {
    let o = '', k = i, mark = 0; const marks = []; // mark: koşulun o anki parçasının başladığı yer
    const add = (s, sp) => { o += (sp && o && !/[\s(\[]$/.test(o) ? ' ' : '') + s; };
    while (k < j) {
      const t = T[k], v = V(k), sp = k > i && t.s > T[k - 1].e, fn = fns?.find(f => f.s === k);
      if (fn) { add('ƒ', sp); k = Math.max(fn.e, k + 1); continue; }
      if (t.t === 'jsx') { add(t.v ? `<${t.v}>` : '<…>', sp); k = jump(k, j); continue; }
      const own = say?.part(k, i, j, cond, fns, o, mark, sp); if (own) { ({ o, k } = own); continue; }
      if (t.t === 'str') { add(cut(t.v.replace(/\s+/g, ' '), 46), sp); k++; continue; }
      if (t.t === 'id') {
        if (v === 'this' && (V(k + 1) === '.' || V(k + 1) === '->') || v === 'std' && V(k + 1) === '::') { if (sp) o += ' '; k += 2; continue; }
        if (v === 'await' || v === 'co_await') { if (sp) o += ' '; k++; continue; }
        if (cond) {
          if (v === 'true' || v === 'false') { add(v === 'true' ? 'doğru' : 'yanlış', sp); k++; continue; }
          if (v === 'is' && !js) { const neg = V(k + 1) === 'not', z = k + (neg ? 2 : 1); if (NULLISH.has(V(z))) { add(neg ? 'dolu' : 'boş', true); k = z + 1; continue; } add(neg ? 'türü değil' : 'türü', true); k = z; continue; }
          if (v === 'instanceof') { add('türü', true); k++; continue; }
          if (v === 'and' || v === 'or') { add(v === 'and' ? 've' : 'veya', true); o += ' '; mark = o.length; k++; continue; }
        }
        add(v, sp || k > i && id(k - 1)); k++; continue;
      }
      if (t.t === 'num') { add(t.v, sp); k++; continue; }
      if (v === '(' || v === '[' || v === '{') {
        const e = M[k]; if (e > k && e < j) {
          const len = T[e].s - t.e, group = v === '(' && unary(k, i), has = fns?.some(f => f.s > k && f.s < e);
          if (v === '{' && len > 52 && !has) { add('{…}', sp); k = e + 1; continue; }
          if (!has && !(cond && group) && len > (v === '(' ? 42 : 36)) { add(v === '(' ? '(…)' : '[…]', sp); k = e + 1; continue; }
          if (cond && v === '(' && len === 0 && /\.(empty|isEmpty)$/.test(o)) { o = o.replace(/\.(empty|isEmpty)$/, ' boş'); k = e + 1; continue; }
        }
        add(v, sp); marks.push(mark); mark = o.length; k++; continue;
      }
      if (v === ')' || v === ']' || v === '}') mark = marks.pop() ?? 0;
      if (v === '${') { add('${', false); k++; continue; } if (v === '}$') { o += '}'; k++; continue; }
      if (v === '?.' || v === '->') { o += '.'; k++; continue; }
      if (cpp && (v === '*' || v === '&') && unary(k, i)) { if (sp) o += ' '; k++; continue; }
      if (cond) {
        if ((v === '==' || v === '===' || v === '!=' || v === '!==')) {
          const no = v[0] === '!';
          if (NULLISH.has(V(k + 1)) && !DOT.has(V(k + 2))) { add(no ? 'dolu' : 'boş', true); k += 2; continue; }
          if (V(k + 1) === 'true' || V(k + 1) === 'false') { if ((V(k + 1) === 'false') !== no) add('değil', true); k += 2; continue; }
          if (T[k + 1]?.v === '0' && LEN.test(o)) { o = o.replace(LEN, no ? ' dolu' : ' boş'); k += 2; continue; }
          add(no ? '≠' : '=', true); o += ' '; k++; continue;
        }
        if (v === '>' && T[k + 1]?.v === '0' && LEN.test(o)) { o = o.replace(LEN, ' dolu'); k += 2; continue; }
        if (v === '&&') { add('ve', true); o += ' '; k++; continue; } if (v === '||') { add('veya', true); o += ' '; k++; continue; }
        if (v === '<=') { add('≤', true); o += ' '; k++; continue; } if (v === '>=') { add('≥', true); o += ' '; k++; continue; }
        if (v === '!' && unary(k, i)) {
          if (V(k + 1) === '!') { k += 2; continue; }
          const e = chainEnd(k + 1, j), s = show(k + 1, e, true, fns); add(V(k + 1) === '(' ? s + ' değil' : deny(s), sp); k = e; continue;
        }
      }
      add(v, sp); k++;
    }
    return o.replace(/\s+/g, ' ').replace(/ ([,;)])/g, '$1').trim();
  }
  /* ifadenin iskeleti: ayraçların ve yazıların içi boş, "liste.find(x => x.a === b)" -> "liste.find()" */
  const bones = (i, j) => { let o = ''; for (let k = i; k < j;) { const t = T[k], v = V(k), sp = k > i && t.s > T[k - 1].e ? ' ' : ''; if (t.t === 'str') { if (!o.endsWith('""')) o += sp + '""'; k++; } else if (v === '${') k = jump(k, j); else if (M[k] > k && M[k] < j && t.t !== 'jsx') { o += sp + v + V(M[k]); k = M[k] + 1; } else if (v === '=>' && V(k - 1) !== '=>') return o + ' =>'; else { o += sp + (t.t === 'jsx' ? '<>' : t.v); k = t.t === 'jsx' ? jump(k, j) : k + 1; } } return o; };
  const LEN = /\.(length|Length|Count|size\(\)|length\(\)|Count\(\))$/;
  const isCall = (a, b) => { // baştan sona tek bir çağrı mı?
    let q = a; if (!id(q) || KW.has(V(q)) && !['this', 'super', 'base'].includes(V(q))) return false; let c = false;
    while (q < b) { if (id(q) || DOT.has(V(q))) q++; else if (V(q) === '<') { let d = 0; while (q < b) { if (V(q) === '<') d++; if (V(q) === '>' && !--d) break; q++; } q++; } else if (V(q) === '(') { c = true; q = jump(q, b); } else if (V(q) === '[' || V(q) === '!') q = jump(q, b); else return false; }
    return c;
  };
  const DECL = words('const let var final static auto readonly export extern register volatile mutable constexpr await using');

  const say = fresh ? sayFor(lg, { T, M, V, id, show, raw, jump, chainEnd, unary, deny }) : null;

  const step = n => { const at = {}; return { ...(say ? say.step(n, at) : stepOf(n, at)), at }; }; // at: adımın parçaları {i, j} ya da atamada {L: hedef, R: değer, op}; plain.js cümleyi bunlardan kurar
  function stepOf(n, at) {
    let i = n.i, j = n.j; const fns = n.fns; let decl = false;
    while (i < j && DECL.has(V(i))) { decl = true; i++; } if (i >= j) return { tag: 'yap', text: raw(n.i, n.j) }; at.i = i; at.j = j;
    let a = -1; for (let k = i; k < j; k = jump(k, j)) if (/^([-+*/%&|^]|\*\*|&&|\|\||\?\?|<<|>>)?=$/.test(V(k))) { a = k; break; }
    if (a > i) {
      let s = i, e = a;
      if (js) { for (let k = i; k < a; k = jump(k, a)) if (V(k) === ':') { e = k; break; } }
      else { s = a - 1; for (;;) { if (V(s) === ']' && M[s] >= i) { s = M[s] - 1; continue; } if (s - 1 > i && DOT.has(V(s - 1))) { s -= 2; continue; } break; } if (s < i) s = i; }
      const L = show(s, e, false, fns), op = V(a); let r = a + 1; while (V(r) === 'await' || V(r) === 'co_await') r++;
      const R = show(r, j, false, fns); at.L = [s, e]; at.R = [r, j]; at.op = op;
      if (op === '=') {
        if (V(r) === 'new' || cpp && /^make_(unique|shared)$/.test(V(r + 2))) return { tag: 'oluştur', text: `${L} ← ${R.replace(/^new\s*/, '')}` };
        if (isCall(r, j)) return { tag: 'sonucu al', text: `${L} ← ${R}` };
        for (let k = r; k < j; k = jump(k, j)) if (V(k) === '?') { let c = k + 1; while (c < j && V(c) !== ':') c = jump(c, j); return { tag: 'seç', text: `${L} ← ${show(r, k, true, fns)} ise ${show(k + 1, c, false, fns)}, değilse ${show(c + 1, j, false, fns)}` }; }
        return { tag: 'ayarla', text: `${L} = ${R}` };
      }
      if (op === '+=') return fns.length || !js && /^(On|Handle)|[a-z](Handler|Changed|Clicked?)$/.test(R) ? { tag: 'dinle', text: `${L} olunca ${R}` } : { tag: 'ekle', text: `${L} + ${R}` };
      if (op === '-=') return { tag: 'çıkar', text: `${L} − ${R}` };
      return { tag: 'güncelle', text: `${L} ${op} ${R}` };
    }
    const inc = V(i) === '++' || V(i) === '--' ? V(i) : V(j - 1) === '++' || V(j - 1) === '--' ? V(j - 1) : '';
    if (inc) return { tag: inc === '++' ? 'bir artır' : 'bir azalt', text: show(V(i) === inc ? i + 1 : i, V(i) === inc ? j : j - 1) };
    const s0 = V(i) === 'std' ? i + 2 : i;
    if (V(s0) === 'cout' || V(s0) === 'cerr') { const p = []; let b = s0 + 1; for (let k = b; k <= j; k = k < j ? jump(k, j) : k + 1) if (k === j || V(k) === '<<') { if (k > b) { const x = show(b, k); if (!/^(endl|flush)$/.test(x) && !/^["']\\n["']$/.test(x)) p.push(x); } b = k + 1; } return { tag: 'ekrana yaz', text: p.join(' ') || 'boş satır' }; }
    if (V(s0) === 'cin') return { tag: 'girdi al', text: show(s0 + 1, j).replace(/^>\s*>\s*/, '').replace(/\s*>\s*>\s*/g, ', ') };
    if (V(i) === 'delete') return { tag: 'sil', text: show(V(i + 1) === '[' ? i + 3 : i + 1, j) };
    if (V(i) === 'yield') { at.i = V(i + 1) === 'return' ? i + 2 : i + 1; return { tag: 'sırayla ver', text: show(at.i, j, false, fns) }; }
    if (V(i) === 'new') return { tag: 'oluştur', text: show(i + 1, j, false, fns) };
    if (isCall(i, j)) {
      let o = j - 1; o = V(o) === ')' ? M[o] : -1; const nm = o > i ? raw(i, o).replace(/\s|\?/g, '') : '';
      if (PRINT.test(nm)) return { tag: 'ekrana yaz', text: show(o + 1, j - 1, false, fns) || 'boş satır' };
      if (/^(std::)?free$/.test(nm)) return { tag: 'sil', text: show(o + 1, j - 1) };
      if (/^(scanf|sscanf|fgets|getline|std::getline)$/.test(nm)) return { tag: 'girdi al', text: show(o + 1, j - 1) };
      return { tag: 'çalıştır', text: show(i, j, false, fns) };
    }
    if (!js && id(i) && id(j - 1) || decl) at.i = js ? i : j - 1; if (!js && id(i) && id(j - 1) || decl) return { tag: 'hazırla', text: js ? show(i, j) : V(j - 1) };
    return { tag: 'yap', text: show(i, j, false, fns) };
  }
  function loop(n) {
    const own = say?.loop(n); if (own) return own;
    if (n.kind === 'each') return `${show(n.a, n.b)} içindeki her ${n.vars[0] || 'öğe'} için`;
    if (n.kind === 'macro') return raw(n.a, n.b);
    if (n.kind === 'do') return n.b > n.a ? `Önce yap, sonra ${show(n.a, n.b, true)} oldukça tekrarla` : 'Tekrarla';
    if (n.kind === 'while') { const c = show(n.a, n.b, true); return /^(doğru|1)$/.test(c) ? 'Durdurulana kadar tekrarla' : `${c} oldukça tekrarla`; }
    const semi = []; let mid = -1; for (let k = n.a; k < n.b; k = jump(k, n.b)) { const v = V(k); if (v === ';') semi.push(k); else if (mid < 0 && (v === 'of' || v === 'in' || v === ':' && !js) && k > n.a) mid = k; }
    if (semi.length < 2 && mid > 0) { let s = mid - 1; if (V(s) === ']' || V(s) === '}') s = M[s]; return `${show(mid + 1, n.b)} içindeki her ${show(s, mid)} için`; }
    if (semi.length >= 2) {
      const [p, q] = semi; if (p === n.a && q === p + 1 && q + 1 >= n.b) return 'Durdurulana kadar tekrarla';
      const c = show(p + 1, q, true), m = /^([\w$]+) (<|≤|>|≥|≠) (.+)$/.exec(c), init = fresh ? raw(n.a, p).replace(/\$|:(?==)/g, '') : raw(n.a, p), z = m && new RegExp(`\\b${m[1].replace(/\$/g, '\\$')}\\s*=\\s*([^,]+)`).exec(init);
      if (z && !/ (ve|veya) /.test(m[3])) return `${m[1]}: ${cut(z[1].trim(), 20)} → ${m[3]}${/[<>≠]/.test(m[2]) ? ' (hariç)' : ' (dahil)'}`;
      return c ? `${c} oldukça tekrarla` : 'Durdurulana kadar tekrarla';
    }
    return raw(n.a, n.b);
  }
  return {
    T, M, raw, show, step, loop,
    cond: n => show(n.a, n.b, true, n.fns),
    range: (a, b, c, f) => show(a, b, c, f),
    pick: n => say?.pick(n) || show(n.a, n.b, true) + ' hangisi?',
    label: (n, l) => say ? say.label(n, l) : l ? show(l[0], l[1]) : 'Hiçbiri değilse',
    split(n) { // "const a = 1, b = topla(x)": her atama kendi adımı olur
      if (!js || n.k !== 'step' || !T[n.i]) return [n]; let i = n.i; const decl = /^(const|let|var)$/.test(V(i)); if (decl) i++; const at = [i]; for (let k = i; k < n.j; k = jump(k, n.j)) if (V(k) === ',') at.push(k + 1); if (at.length < 2) return [n];
      const l = at.map((a, x) => { const b = x + 1 < at.length ? at[x + 1] - 1 : n.j; return { ...n, i: a, j: b, decl, doc: x ? '' : n.doc, l1: T[a].l, l2: T[b - 1]?.l ?? n.l2, calls: n.calls.filter(c => c.at == null || c.at >= a && c.at < b), fns: n.fns.filter(f => f.s >= a && f.s < b) }; }).filter(x => x.j > x.i), sets = x => { for (let k = x.i; k < x.j; k = jump(k, x.j)) if (/=$/.test(V(k)) && !/^[=!<>]=/.test(V(k)) && V(k) !== '<=' && V(k) !== '>=') return true; return false; };
      if (!decl) return l.every(sets) ? l : [n]; const idle = l.filter(x => !sets(x)), busy = l.filter(sets); return busy.length > 1 || busy.length && idle.length ? busy : [n];
    },
    caught: c => say ? say.caught(c) : raw(c.a, c.b), bones: n => bones(n.a, n.j),
    ret(n) {
      if (say) return say.ret(n);
      if (n.k === 'throw') { for (let k = n.a; k < n.j; k++) if (T[k].t === 'str' && T[k].v.length > 3) return { tag: 'hata ver', text: cut(T[k].v, 80) }; return { tag: 'hata ver', text: n.a < n.j ? show(n.a, n.j, false, n.fns).replace(/^new\s*/, '') : 'aynı hatayı yeniden' }; }
      if (n.a >= n.j) return { tag: 'çık', text: 'Burada biter' };
      let k = n.a; if (V(k) === '(' && T[k + 1]?.t === 'jsx') k++; if (T[k].t === 'jsx') { const c = [...new Set(n.calls.filter(x => x.jsx).map(x => x.name))]; return { tag: 'ekrana çiz', text: c.length ? c.map(x => `<${x}>`).join(' ') : show(k, k + 1) }; }
      return { tag: 'geri ver', text: show(n.a, n.j, false, n.fns) };
    }
  };
}

/* bir fonksiyonun karnesi */
function tally(list, r = { ifs: 0, loops: 0, tries: 0, rets: 0 }) {
  for (const n of list) {
    if (n.k === 'if') { r.ifs++; tally(n.then, r); if (n.els) tally(n.els, r); }
    else if (n.k === 'loop') { r.loops++; tally(n.body, r); } else if (n.k === 'switch') { r.ifs++; n.cases.forEach(c => tally(c.body, r)); }
    else if (n.k === 'try') { r.tries++; tally(n.body, r); n.catches.forEach(c => tally(c.body, r)); if (n.fin) tally(n.fin, r); } else if (n.k === 'group') tally(n.body, r);
    else if (n.k === 'return' && n.a < n.j) r.rets++;
  }
  return r;
}
