/* Dosyanın ana hatları: bölüm başlıkları, işlerini { ekle, sil } diye sunan demetler, başka dosyalardan görünen adlar
   ve fonksiyonun yanına yazılmış açıklamalar. Okuyucu (parser.js) her dosyanın sonunda buraya sorar. */
function outline(X, fns, src, js) {
  const { T, M, C } = X, N = T.length, V = k => { const t = T[k]; return t && (t.t === 'p' || t.t === 'id') ? t.v : ''; }, id = k => T[k]?.t === 'id', skip = k => M[k] > k ? M[k] + 1 : k + 1;
  sideDocs(X, fns, src); const out = { bars: barsOf(C, src), kits: [], menus: [], alias: new Map, tops: new Set }; if (!js) return out;
  const named = new Map; for (const f of fns) if (!f.cb && f.kind !== 'top') { if (!named.has(f.name)) named.set(f.name, []); named.get(f.name).push(f); }
  const DECL = words('const let var'), WIN = words('window globalThis self exports'), by = new Map(fns.filter(f => f.kind !== 'top').map(f => [f.s, f])), last = k => k >= N || V(k) === ';' || V(k) === ',' || V(k) === '}' || T[k].l > T[k - 1].l;

  /* { ekle, sil: kaldir, bul() {…} } içindeki ad -> fonksiyon; owner: demetin içinde durduğu fonksiyon */
  function members(a, owner, spots) {
    const g = new Map, b = M[a], local = n => { const l = named.get(n) || []; return l.find(f => f.parent === owner) || l.find(f => !f.parent && !f.cls); };
    for (let k = a + 1; k < b;) {
      let n = k, e = k; while (/^(async|get|set|\*)$/.test(V(n)) && !/^[,:(}]$/.test(V(n + 1))) n++; while (e < b && V(e) !== ',') e = skip(e);
      const name = !T[n] || T[n].t === 'p' ? '' : T[n].v.replace(/^['"]|['"]$/g, ''), v = V(n + 1) === ':' ? n + 2 : -1, f = !name ? null : v > 0 ? by.get(v) || id(v) && v + 1 >= e && local(V(v)) : V(n + 1) === '(' ? by.get(k) || by.get(n) : n + 1 >= e ? local(name) : null;
      if (f) g.set(name, f); if (spots && v > 0) spots.set(name, v); k = e + 1;
    } return g;
  }
  function given(f) { // const Sepet = (() => { ...; return { ekle, sil } })()
    const r = [...f.body].reverse().find(n => n.k === 'return' && n.a < n.j); if (!r) return null; if (V(r.a) === '{' && M[r.a] > 0) return members(r.a, f); if (!id(r.a) || r.a + 1 < r.j) return null;
    const n = V(r.a), g = new Map; for (let k = f.s; k < f.e; k++) if (V(k) === '=' && V(k - 1) === n && V(k + 1) === '{' && M[k + 1] > 0) members(k + 1, f).forEach((x, w) => g.set(w, x)); for (const x of fns) if (x.parent === f && x.name.startsWith(n + '.')) g.set(x.name.slice(n.length + 1), x); return g;
  }
  let depth = 0, shut = false; for (let k = 0; k < N; k++) {
    const v = V(k); if (v === '{' || v === '(' || v === '[' || v === '${') depth++; else if (v === '}' || v === ')' || v === ']' || v === '}$') depth--;
    if (!depth && (v === 'export' || v === 'module' && V(k + 2) === 'exports')) shut = true; if (!depth && DECL.has(v)) for (let q = k; q < N && V(q) !== ';' && !(q > k + 1 && T[q].l > T[q - 1].l && (DECL.has(V(q)) || V(q) === 'function')); q = skip(q)) if ((q === k || V(q) === ',') && id(q + 1)) out.tops.add(V(q + 1));
    if (v !== '=' || !id(k - 1)) continue; const name = V(k - 1), dot = V(k - 2) === '.'; if (dot && !WIN.has(V(k - 3))) continue;
    if (id(k + 1) && !KW.has(V(k + 1)) && last(k + 2)) { if (!dot) out.alias.set(name, V(k + 1)); continue; }
    let g = null, whole = false; const spots = new Map, o = V(k + 1) === 'Object' && V(k + 3) === 'freeze' && V(k + 4) === '(' ? k + 5 : k + 1, f = V(k + 1) === '(' ? by.get(k + 2) : by.get(k + 1);
    if (V(o) === '{' && M[o] > 0) { g = members(o, null, spots); if (spots.size && !dot) out.menus.push({ name, spots }); } else if (f && (V(f.e) === '(' || V(k + 1) === '(' && V(M[k + 1] + 1) === '(')) { g = given(f); whole = !!g; }
    if (g) for (const x of fns) if (!x.parent && x.name.startsWith(name + '.')) g.set(x.name.slice(name.length + 1), x); if (!g?.size) continue;
    const home = fns.reduce((a, x) => x.kind !== 'top' && x !== f && x.s <= k && k < x.e && (!a || x.e - x.s < a.e - a.s) ? x : a, null); out.kits.push({ name, give: g, whole, home, win: dot, open: !depth });
  }
  /* { ac: () => goster(), … }: açılırken değil, istendiğinde çalışan çağrılar */
  const top = fns.find(f => f.kind === 'top'); if (top?.calls.length) for (let k = 1; k < N; k++) if (V(k) === '=>' && V(V(k - 1) === ')' ? M[k - 1] - 1 : k - 2) === ':') { let e = k + 1; while (e < N && !/^[,;)}\]]$/.test(V(e))) e = skip(e); for (const c of top.calls) if (c.at > k && c.at < e) c.late = true; }
  if (shut) out.tops.clear(); out.kits.forEach(k => k.open = k.win || k.open && !shut); return out;
}

/* Bölüm başlıkları: "---- klasör okuma ----", "#region Kayıt", "// MARK: Ekran" ve üç satırlık çerçeveler */
function barsOf(C, src) {
  const out = [], line = /^[-=*_#~/─═\s]{4,}$/, bare = c => src.slice(c.s, c.e).replace(/^(?:\/\*+|\/\/|#)|\*+\/$/g, ''), put = (l, s) => { s = s.replace(/^[-=*_#~/─═\s]+|[-=*_#~/─═\s:.]+$/g, ''); if (/\p{L}{3}/u.test(s) && s.length < 90 && !/[;{}]|copyright|licen[sc]e|^(end|son)\b/i.test(s)) out.push({ l, name: s }); };
  C.forEach((c, i) => {
    if (!c.own) return; const t = bare(c), m = /^\s*(?:MARK|SECTION|BÖLÜM|region)\b\s*:?\s*-?\s*(\S.*)$/i.exec(t); if (m) return put(c.l1, m[1]);
    if (c.l1 === c.l2) { if (/^\s*[-=*_#~/─═]{3,}\s*\S/.test(t) && !line.test(t)) return put(c.l1, t); const p = C[i - 1], n = C[i + 1]; if (p && n && p.l2 === c.l1 - 1 && n.l1 === c.l1 + 1 && line.test(bare(p)) && line.test(bare(n))) put(c.l1, t); return; }
    const L = t.split('\n').map(x => x.trim()).filter(Boolean), mid = L.filter(x => !line.test(x)); if (mid.length === 1 && L.some(x => /^[-=*_#~/─═]{8,}$/.test(x))) put(c.l1, mid[0]);
  });
  for (const m of src.matchAll(/^[ \t]*#[ \t]*(?:pragma[ \t]+)?region[ \t]+(\S.*)$/gm)) { let l = 1; for (let i = src.indexOf('\n'); i >= 0 && i < m.index; i = src.indexOf('\n', i + 1)) l++; if (!out.some(b => b.l === l)) put(l, m[1]); }
  return out.sort((a, b) => a.l - b.l);
}

/* Fonksiyonun üstünde açıklama yoksa yanındakine bak: "function sil(n) { // notu siler" ya da "const topla = l => …; // sayıları toplar" */
function sideDocs({ T, C }, fns, src) {
  const side = new Map; for (const c of C) if (!c.own && c.l1 === c.l2) side.set(c.l1, c); const one = new Map; if (side.size) for (const f of fns) if (!f.cb && f.kind !== 'top' && f.l1 === f.l2 && f.parent?.l1 !== f.l1) one.set(f.l1, one.has(f.l1) ? null : f);
  for (const f of fns) {
    if (f.kind === 'top') continue; if (!f.doc && !f.cb && side.size) {
      let c = f.bo != null && T[f.bo] && side.get(T[f.bo].l); if (c && !(c.s >= T[f.bo].e && (T[f.bo + 1]?.s ?? 1e12) > c.s)) c = null;
      if (!c && one.get(f.l1) === f && (c = side.get(f.l1))) { let k = f.e; while (T[k] && T[k].s < c.s && /^[;,)}\]]$/.test(T[k].v)) k++; if (c.s < T[f.e - 1]?.e || T[k] && T[k].s < c.s) c = null; }
      if (c) { const s = cleanComment(src.slice(c.s, c.e)); if (/\S\s+\S/.test(s) && s.length > 9 && !/^(todo|fixme|hack|xxx|bug)\b/i.test(s)) { f.doc = s; f.side = true; } }
    }
    if (f.doc) { f.doc = gist(f.doc, f.params); if (f.side) f.doc = capital(f.doc); }
  }
}

/* Açıklamanın başındaki teknik kısmı at: "mats: [{path, kind}]. Kullananları bulur" -> "Kullananları bulur" */
const capital = s => s.replace(/^\p{Ll}/u, c => /[çğıöşü]/i.test(s) ? c.toLocaleUpperCase('tr') : c.toUpperCase());
function gist(s, params = []) {
  if (/^[\w$.]+ = [[{]|^[\w$]+\([\w$\s,?.:=[\]{}]*\)\s*(,|;|$)|^\S+ (->|=>|→) \S+$/.test(s)) return ''; const all = s; for (let i = 0; i < 6; i++) {
    const m = /^(?:([\w$]+(?:, [\w$]+)*)\s*:\s*)?(?=[[{])/.exec(s); if (m) { let d = 0, k = m[0].length; for (; k < s.length; k++) { if ('[{('.includes(s[k])) d++; else if (']})'.includes(s[k]) && !--d) break; } if (d) break; s = s.slice(k + 1).replace(/^[\s.;,:]+/, ''); continue; }
    const p = /^([\w$]+)\s*:\s/.exec(s); if (!p || !params.some(q => new RegExp(`(^|[^\\w$])${p[1].replace(/\$/g, '\\$')}($|[^\\w$])`).test(q))) break; const e = s.search(/\.\s/); s = e < 0 ? '' : s.slice(e + 1).trim();
  } if (s === all) return s; const back = /^(?:->|=>|→)\s*(.+)$/.exec(s); return back ? 'Verdiği: ' + back[1] : s.length > 3 ? capital(s) : '';
}
