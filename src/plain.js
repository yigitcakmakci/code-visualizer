/* Adımları kod işaretleri olmadan anlatır: "const p = findProduct(code)" -> "Ürünü bulur (findProduct), buna p der".
   1) okuyucu: tek bir kod ifadesini küçük bir ağaca çevirir   2) anlatıcı: ağacı Türkçe söze çevirir.
   Çözülemeyen ya da uzun kaçan yer uydurulmaz, "hesaplar" denip geçilir; satırın aslı üstünde durunca ve Kod sekmesinde görünür. */
const Plain = (() => {
  /* metnin içindeki işaretler: \1 koddaki ad \2, \3 iş numarası \4 iş adı \5; en sonda dress() ile etikete döner */
  const nm = v => `\u0001${v}\u0002`, goTo = (f, w) => `\u0003${f.id}\u0004${w}\u0005`, bare = s => s.replace(/\u0003[^\u0004]*\u0004/g, '').replace(/[\u0001\u0002\u0005]/g, '');
  const dress = s => esc(s).replace(/\u0001([^\u0002]*)\u0002/g, '<var>$1</var>').replace(/\u0003([^\u0004]*)\u0004([^\u0005]*)\u0005/g, '<a class="go" data-fn="$1" role="button" tabindex="0">$2</a>');
  const up = s => /^[\u0001\u0003“]/.test(s) ? s : s.charAt(0).toLocaleUpperCase('tr') + s.slice(1), listed = (l, w = ' ve ') => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + w + l[l.length - 1], either = l => listed(l, ' ya da ');

  /* ---------- 1) okuyucu ---------- */
  const PREC = { '??': 3, '||': 4, or: 4, xor: 4, '&&': 5, and: 5, '==': 7, '===': 7, '!=': 7, '!==': 7, '<': 7, '>': 7, '<=': 7, '>=': 7, '<=>': 7, in: 7, 'not in': 7, is: 7, '!is': 7, '|': 8, '^': 8, '&': 8, '<<': 9, '>>': 9, '+': 10, '-': 10, '.': 10, '*': 11, '/': 11, '%': 11, '//': 11, '**': 12 };
  const SETS = /^(=|:=|(?:[-+*/%&|^.]|\*\*|\/\/|<<|>>|&&|\|\||\?\?)=)$/, QM = { k: '?' }, STOP = {};
  function reader(X, lg) {
    const { T, M } = X, { js, py, go, php, cpp, cs, java } = lg, DOT = dotOf(lg), typed = cs || java || cpp;
    const V = k => { const t = T[k]; return t && (t.t === 'p' || t.t === 'id') ? t.v : ''; }, id = k => T[k]?.t === 'id', no = () => { throw STOP; };
    const bareId = v => php ? v.replace(/^\$+/, '') : v, opWord = v => js ? /^(in|instanceof)$/.test(v) : py ? /^(in|is|and|or|not|if|else)$/.test(v) : php ? /^(and|or|xor|instanceof)$/.test(v) : cs ? /^(is|as)$/.test(v) : v === 'instanceof';
    let k = 0, z = 0, fns = [];
    const cur = () => k < z ? V(k) : '', shut = q => M[q] > q && M[q] < z ? M[q] : no(), jump = (q, e) => M[q] > q && M[q] < e ? M[q] + 1 : q + 1;
    const segs = (a, b, v = ',') => { const r = []; let s = a; for (let q = a; q < b; q = jump(q, b)) if (V(q) === v) { r.push([s, q]); s = q + 1; } if (b > s) r.push([s, b]); return r; }, at = (a, b, ...v) => { for (let q = a; q < b; q = jump(q, b)) if (v.includes(V(q))) return q; return -1; };
    const angle = q => { let d = 0; for (let i = q; i < z && i < q + 60; i++) { const v = V(i); if (v === '<') d++; else if (v === '>') { if (!--d) return i + 1; } else if (!id(i) && T[i].t !== 'str' && ![',', '.', '::', '?', '*', '&', '[', ']', '|', '(', ')', '{', '}', ':', ';', '=>'].includes(v)) return -1; } return -1; }; // <Tür> yazımının sonu
    const type = () => { for (;;) { if (['{', '(', '['].includes(cur())) k = shut(k) + 1; else if (k < z && (id(k) || T[k].t === 'str')) k++; else no(); if (cur() === '<') { const e = angle(k); if (e < 0) no(); k = e; } while (cur() === '[') k = shut(k) + 1; if (cur() === '|' || cur() === '&' || DOT.has(cur())) { k++; continue; } return; } };
    const inside = (a, b, f) => { const s = [k, z]; k = a; z = b; try { const r = f(); return k === z ? r : QM; } catch (e) { if (e !== STOP) throw e; return QM; } finally { [k, z] = s; } }; // iç parça çözülmezse yalnız o parça bilinmez olur
    const pars = (a, b) => segs(a, b).map(([s, e]) => { const q = at(s, e, '=', ':'), l = []; for (let i = s; i < (q > s ? q : e); i++) if (id(i)) l.push(bareId(V(i))); return (typed && !['{', '['].includes(V(s)) ? l[l.length - 1] : l[0]) || ''; });
    const one = ([a, b]) => { while (cs && /^(out|ref|in)$/.test(V(a)) && a + 1 < b) a++; if (id(a) && V(a + 1) === ':' && !js && a + 2 < b) a += 2; if (py) { const f = at(a, b, 'for'), n = f > a ? at(f, b, 'in') : -1; if (n > 0) return { k: 'comp', y: inside(a, f, () => expr(2)), v: V(f + 1), src: inside(n + 1, (c => c > 0 ? c : b)(at(n, b, 'if', 'for')), () => expr(3)) }; if (at(a, b, ':') > 0) return { k: 'cut' }; } return inside(a, b, () => expr(1)); };
    const items = (a, b) => segs(a, b).map(one);
    const obj = (a, b) => ({ k: 'obj', l: segs(a, b).map(([s, e]) => { if (V(s) === '...' || V(s) === '**') return { key: '', more: 1, x: inside(s + 1, e, () => expr(1)) }; const q = at(s, e, ':', '=', '=>'), t = T[s], key = t.t === 'str' ? t.v.replace(/^[a-z]*["'`]|["'`]$/g, '') : id(s) || t.t === 'num' ? bareId(t.v) : ''; return q > s ? { key: V(q) === '=>' && js ? '' : key, x: inside(q + 1, e, () => expr(1)) } : { key, x: id(s) && e === s + 1 ? { k: 'id', v: key } : QM }; }) });

    function lambda() { // x => …, (a, b) => …, function (…) {…}, lambda a: …, func(…) {…}, x -> …, [&](…) {…}
      let q = k, ps = null; const body = q => { if (V(q) === '=>' || V(q) === '->') q++; else if (V(q) !== '{') return null; if (V(q) === '{' && !(q === k)) { const e = shut(q), r = V(q + 1) === 'return' && e - q < 40 && at(q + 1, e, ';') < 0 ? inside(q + 2, e, () => expr(1)) : V(q + 1) === 'return' && at(q + 1, e, ';') === e - 1 ? inside(q + 2, e - 1, () => expr(1)) : null; k = e + 1; return { k: 'fn', ps, x: r === QM ? null : r }; } k = q; const x = expr(1); return { k: 'fn', ps, x }; };
      if (V(q) === 'async') q++; if (py) { if (V(q) !== 'lambda') return null; const c = at(q, z, ':'); if (c < 0) no(); ps = pars(q + 1, c); k = c + 1; return { k: 'fn', ps, x: expr(2) }; }
      if ((js || php || go) && /^(function|func|fn|static)$/.test(V(q))) { if (V(q) === 'static') q++; q++; while (V(q) === '*' || V(q) === '&') q++; if (id(q) && V(q + 1) === '(') q++; if (V(q) !== '(') return null; const e = shut(q); ps = pars(q + 1, e); q = e + 1; while (q < z && V(q) !== '{' && V(q) !== '=>') q = jump(q, z); return q < z ? body(q) : null; }
      const arrow = java ? '->' : '=>'; if (id(q) && V(q + 1) === arrow) { ps = [V(q)]; return body(q + 1); }
      if (V(q) === '(' && M[q] > 0 && M[q] < z) { let e = M[q] + 1; if (js && V(e) === ':') { let n = e; while (n < z && n < e + 24 && V(n) !== '=>') n = jump(n, z); e = n; } if (V(e) === arrow) { ps = pars(q + 1, M[q]); return body(e); } }
      if (cpp && V(q) === '[' && M[q] > 0 && /^[({]$/.test(V(M[q] + 1))) { let e = M[q] + 1; if (V(e) === '(') { ps = pars(e + 1, shut(e)); e = M[e] + 1; } while (e < z && V(e) !== '{') e = jump(e, z); if (e < z) { k = shut(e) + 1; return { k: 'fn', ps: ps || [], x: null }; } }
      return null;
    }
    function text() { // `Merhaba ${ad}`: parçaları sırayla
      const l = [{ k: 'str', v: T[k++].v }]; while (cur() === '${') { const e = shut(k); l.push(inside(k + 1, e, () => expr(1))); k = e + 1; if (T[k]?.t !== 'str' || k >= z) no(); l.push({ k: 'str', v: T[k++].v }); } return l.length > 1 ? { k: 'tpl', l } : l[0];
    }
    function made() { // new Ad(…) { … }
      k++; if (cur() === '[') { while (cur() === '[') k = shut(k) + 1; if (cur() !== '{') return { k: 'list', l: [] }; const e = shut(k), l = items(k + 1, e); k = e + 1; return { k: 'list', l }; }
      let n = '', w = k; if (cur() !== '(') { if (!id(k)) no(); n = V(k); w = k++; while (DOT.has(cur()) && id(k + 1)) { n = V(k + 1); w = k + 1; k += 2; } } if (cur() === '<') { const e = angle(k); if (e > 0) k = e; }
      const r = { k: 'new', n: bareId(n), l: [], at: w }; if (cur() === '(') { const e = shut(k); r.at = e; r.l = items(k + 1, e); k = e + 1; } else while (cur() === '[') { r.arr = 1; k = shut(k) + 1; } if (cur() === '{') { const e = shut(k); r.o = obj(k + 1, e); k = e + 1; } return r;
    }
    function prefix() {
      if (cpp && cur() === '::') k++; if (k >= z) no(); const t = T[k], v = V(k), fn = fns.find(f => f.s === k && f.e > k && f.e <= z), from = k;
      let l = null; try { l = lambda(); } catch (e) { if (e !== STOP || !fn) throw e; } if (fn) { if (!l || k > fn.e) { k = fn.e; l = { k: 'fn', ps: fn.params || [], x: null }; } l.f = fn; } if (l) return post(l); k = from;
      if (t.t === 'str') { const q = text(); if (py || cpp) while (k < z && T[k].t === 'str') q.v = q.v.replace(/["']{1,3}$/, '') + T[k++].v.replace(/^[a-z]*["']{1,3}/i, ''); return post(q); } /* "a" "b": yan yana iki yazı tektir */ if (t.t === 'num') { k++; return post({ k: 'num', v: t.v }); } if (t.t === 'jsx') { k = shut(k) + 1; return { k: 'jsx', v: t.v }; }
      if (t.t === 'p') {
        if (v === '(') {
          const e = shut(k), a = k + 1; k = e + 1; if (cpp && V(e - 1) === '*' && e > a + 1) return prefix(); const s = segs(a, e), l = s.map(one); if (l.length !== 1 || V(e - 1) === ',') return post({ k: 'list', l, tup: 1 });
          if ((typed || php) && l[0].k === 'id' && k < z && (T[k].t !== 'p' && !opWord(V(k)) || cur() === '(')) return prefix(); /* (float)x */ return post(l[0].k === 'bin' || l[0].k === 'if' ? { ...l[0], par: 1 } : l[0]);
        }
        if (v === '[') { const e = shut(k), a = k + 1; k = e + 1; if (go && id(k)) { type(); if (cur() === '{') { const q = shut(k), l = items(k + 1, q); k = q + 1; return { k: 'list', l }; } return post({ k: 'id', v: 'list' }); } return post(php && at(a, e, '=>') > 0 ? obj(a, e) : { k: 'list', l: items(a, e) }); }
        if (v === '{') { const e = shut(k), a = k + 1; k = e + 1; return typed || py && a < e && at(a, e, ':') < 0 ? { k: 'list', l: items(a, e) } : post(obj(a, e)); }
        if (js && v === '!' && k + 1 < z && /^[01]$/.test(T[k + 1].v)) { k += 2; return { k: 'id', v: T[k - 1].v === '0' ? 'true' : 'false' }; } /* sıkıştırılmış kodda !0 evet demektir */ if (['!', '-', '+', '~', '*', '&', '...', '++', '--', '**', '<-', '^', '@'].includes(v)) { k++; return { k: 'un', op: v, x: expr(12) }; } no();
      }
      if (v === 'not' && py) { k++; return { k: 'un', op: '!', x: expr(6) }; } if (v === 'new' && !py && !go) return post(made());
      if (v === 'void' && js && k + 1 < z) { k++; expr(11); return { k: 'id', v: 'undefined' }; } /* void 0 boş demektir */
      if (/^(await|co_await|yield|void|clone)$/.test(v) && k + 1 < z && !go) { k++; return expr(11); } if (v === 'typeof' && js || v === 'delete' && !go) { k++; return { k: 'un', op: v, x: expr(12) }; }
      if (/^(class|return|throw|if|for|while|switch|case|function|import)$/.test(v) && !(v === 'import' && V(k + 1) === '(') || opWord(v)) no();
      k++; if ((/^(this|self|\$this|cls)$/.test(v) || v === 'std') && DOT.has(cur()) && id(k + 1)) { k += 2; return post({ k: 'id', v: V(k - 1), own: 1 }); } return post({ k: 'id', v: bareId(v) });
    }
    function post(a) {
      for (;;) {
        if (k >= z) return a; const v = V(k);
        if ((typed || js) && v === '<' && (a.k === 'id' || a.k === 'dot')) { const e = angle(k); if (e > 0 && e < z && ['(', '::', '{'].includes(V(e))) { a = { ...a, g: V(e - 2) }; k = e; continue; } }
        if (DOT.has(v)) { if (id(k + 1)) { a = { k: 'dot', o: a, p: bareId(V(k + 1)) }; k += 2; } else if (['(', '['].includes(V(k + 1))) k++; else no(); continue; }
        if (v === '(') { const e = shut(k); a = { k: 'call', f: a, l: items(k + 1, e), at: e }; k = e + 1; continue; } // at: çağrının parser.js'teki yeri, kapanan ayraç
        if (v === '[') { const e = shut(k), l = items(k + 1, e); a = { k: 'idx', o: a, x: l[0] || QM }; k = e + 1; continue; }
        if (v === '++' || v === '--') { a = { k: 'un', op: v, x: a }; k++; continue; }
        if (v === '{' && (go || cpp) && (a.k === 'id' || a.k === 'dot')) { const e = shut(k); a = { k: 'new', n: a.v || a.p, l: [], o: obj(k + 1, e), at: k }; k = e + 1; continue; }
        if (v === '!' && (js || cs) && (k + 1 >= z || T[k + 1].t === 'p' && !['(', '['].includes(V(k + 1)))) { k++; continue; }
        return a;
      }
    }
    function expr(min) {
      let a = prefix();
      for (;;) {
        const v = cur(); if (!v) return a;
        if (v === '?' && min <= 2) { k++; if (cur() === ':') { k++; a = { k: 'bin', op: '||', a, b: expr(2) }; continue; } const b = expr(1); if (cur() !== ':') no(); k++; a = { k: 'if', c: a, a: b, b: expr(2) }; continue; }
        if (py && v === 'if' && min <= 2) { k++; const c = expr(3); if (cur() !== 'else') no(); k++; a = { k: 'if', c, a, b: expr(2) }; continue; }
        if (SETS.test(v) && min <= 1) { k++; a = { k: 'set', op: v, a, b: expr(1) }; continue; } if ((js || cs) && /^(as|satisfies)$/.test(v)) { k++; type(); continue; }
        let op = v, q = 1; if (py && v === 'not' && V(k + 1) === 'in') { op = 'not in'; q = 2; } else if (py && v === 'is') { op = V(k + 1) === 'not' ? '!=' : '=='; q = op === '==' ? 1 : 2; } else if (v === 'instanceof') op = 'is'; else if (cs && v === 'is' && V(k + 1) === 'not') { op = '!is'; q = 2; }
        const p = Object.hasOwn(PREC, op) && !(op === '.' && !php) ? PREC[op] : 0; if (!p || p < min) return a; k += q; const b = expr(op === '**' ? p : p + 1); if (/is$/.test(op) && id(k) && k < z && !opWord(V(k))) k++; /* x is Tür ad */ a = { k: 'bin', op, a, b };
      }
    }
    const tree = (a, b, f = []) => { fns = f; if (b <= a) return null; if ((py || go) && at(a, b, ',') > 0) { z = b; const l = items(a, b); return l.length > 1 ? { k: 'list', l, tup: 1 } : l[0]; } const r = (z = b, inside(a, b, () => expr(1))); return r === QM ? null : r; };
    return { tree, items: (a, b, f = []) => { fns = f; z = b; return items(a, b); }, at, segs, V, id, jump };
  }

  /* ---------- hazır işler: ad|ne yapar|ne verir; {o} sahibi, {0} ilk girdisi; büyük harf: O -i hâli, G -in hâli, D -e hâli; {m} "türü X olan", {f} verilen iş; ~ iyelikli biter ---------- */
  const READY = new Map; const ready = s => { for (const x of s.trim().split('\n')) { const [n, v, w = ''] = x.trim().split('|'); for (const y of n.split(',')) READY.set(y, { v, n: w.replace(/~$/, ''), pos: w.endsWith('~') }); } };
  ready(`.filter,.Where,.FindAll,.findAll|{o} içinden {m}ları seçer|{o} içinden {m}lar
    .find,.First,.FirstOrDefault,.Find,.findLast,.Single,.SingleOrDefault|{o} içinden {m}ı bulur|{o} içinden {m}
    .findIndex,.FindIndex|{o} içinde {m}ın yerini bulur|{o} içinde {m}ın yeri~
    .map,.Select,.flatMap|{o} içindeki her öğeden yenisini üretir|{o} içindekilerden üretilen liste
    .reduce,.Aggregate|{o} içindekileri tek sonuçta toplar|{o} içindekilerin toplu sonucu~
    .push,.append,.add,.Add,.push_back,.emplace_back,.unshift,.enqueue,.Enqueue,.Push,.addAll,.AddRange,.extend,.appendChild,.prepend,.insert,.Insert,.offer|{A0} {D} ekler|
    .pop,.Pop,.pop_back|{o} içinden son öğeyi çıkarır|{o} içinden çıkan son öğe
    .shift,.Dequeue,.popleft,.poll|{o} içinden ilk öğeyi çıkarır|{o} içinden çıkan ilk öğe
    .splice|{o} içinde öğe çıkarır ya da araya koyar|{o} içinden çıkan öğeler
    .sort,.Sort,.OrderBy,.OrderByDescending,.toSorted|{O} sıralar|{G} sıralı hâli~
    sorted,sort,usort,ksort|{A0} sıralar|{G0} sıralı hâli~
    .reverse,.Reverse|{O} ters çevirir|{G} tersi~
    .split,.Split,.splitlines|{O} parçalara böler|{G} parçaları~
    .slice,.substring,.substr,.Substring,.subarray|{G} bir bölümünü alır|{G} bir bölümü~
    .replace,.replaceAll,.Replace|{O} düzenler|{G} düzenlenmiş hâli~
    re.sub,preg_replace,str_replace|{A2} düzenler|{G2} düzenlenmiş hâli~
    .trim,.trimEnd,.trimStart,.strip,.rstrip,.lstrip,.Trim|{G} kenar boşluklarını atar|{G} kırpılmış hâli~
    trim|{G0} kenar boşluklarını atar|{G0} kırpılmış hâli~
    .toLowerCase,.lower,.ToLower,.toLocaleLowerCase|{O} küçük harfe çevirir|{G} küçük harfli hâli~
    .toUpperCase,.upper,.ToUpper,.toLocaleUpperCase|{O} büyük harfe çevirir|{G} büyük harfli hâli~
    strtolower,strings.ToLower|{A0} küçük harfe çevirir|{G0} küçük harfli hâli~
    .toString,.ToString,.toFixed,.toLocaleString,.format,.isoformat|{O} yazıya çevirir|{G} yazı hâli~
    String,str,string,strconv.Itoa,strval|{A0} yazıya çevirir|{G0} yazı hâli~
    .concat|{O} {0} ile birleştirir|{o} ile {G0} birleşimi~
    .indexOf,.IndexOf,.lastIndexOf,.index|{o} içinde {G0} yerini arar|{o} içinde {G0} yeri~
    .charCodeAt,.charAt,.at|{o} içinden bir öğe alır|{o} içindeki bir öğe
    .keys|{o} içindeki anahtarları alır|{o} içindeki anahtarlar
    .values|{o} içindeki değerleri alır|{o} içindeki değerler
    .entries,.items|{o} içindeki kayıtları alır|{o} içindeki kayıtlar
    Object.keys,array_keys|{0} içindeki adları alır|{0} içindeki adlar
    Object.values,array_values|{0} içindeki değerleri alır|{0} içindeki değerler
    Object.entries|{0} içindeki kayıtları alır|{0} içindeki kayıtlar
    .get,.TryGetValue|{o} içinden {A0} alır|{o} içindeki {0}
    .set,.put|{o} içine {0} için {1} yazar|
    .setdefault|{o} içinde {0} yoksa ekler|{o} içindeki {0}
    .delete,.Remove,.discard,.removeChild|{o} içinden {A0} çıkarır|
    .remove|{o} içinden {A0} çıkarır|
    .clear,.Clear|{O} boşaltır|
    .forEach|{o} içindeki her öğe için aynı işi yapar|
    .write,.writelines,.Write,.WriteLine,.WriteString|{A0} {D} yazar|
    .update|{O} {0} ile günceller|
    .decode,.encode|{O} başka yazı biçimine çevirir|{G} çevrilmiş hâli~
    .group,.groups|kalıbın yakaladığı parçayı alır|kalıbın yakaladığı parça
    re.compile,regexp.MustCompile|{A0} yazı kalıbı olarak hazırlar|bir yazı kalıbı
    re.search,re.match,re.fullmatch|{1} içinde kalıba uyan yeri arar|{1} içinde kalıba uyan yer
    re.findall,re.finditer|{1} içinde kalıba uyan yerleri arar|{1} içinde kalıba uyan yerler
    os.path.dirname,dirname,path.dirname|{G0} klasörünü alır|{G0} klasörü~
    os.path.abspath,os.path.normpath,os.path.realpath,os.path.expanduser,path.resolve,realpath|{G0} tam yolunu bulur|{G0} tam yolu~
    os.path.relpath,path.relative|{G0} göreli yolunu bulur|{G0} göreli yolu~
    os.path.splitext,path.extname|{G0} uzantısını ayırır|{G0} uzantısı~
    os.makedirs,os.mkdir,os.Mkdir,os.MkdirAll,fs.mkdirSync|{0} klasörünü açar|
    os.remove,os.unlink,os.Remove,unlink,fs.unlinkSync,File.Delete|{0} dosyasını siler|
    shutil.rmtree|{0} klasörünü siler|
    shutil.copy,shutil.copy2,shutil.copyfile|{A0} {1} üzerine kopyalar|
    os.listdir|{0} klasöründeki dosyalara bakar|{0} klasöründeki dosyalar
    os.environ.get,os.getenv,getenv,os.Getenv|bilgisayar ayarlarından {0} değerini okur|bilgisayar ayarlarındaki {0}
    getattr|{G0} {1} bilgisini alır|{G0} {1} bilgisi~
    hash|{G0} kimlik sayısını çıkarır|{G0} kimlik sayısı~
    set,frozenset|{G0} tekrarsız hâlini alır|{G0} tekrarsız hâli~
    iter|{A0} sırayla gezmeye hazırlar|{0}
    next|{0} içinden sıradakini alır|{0} içindeki sıradaki öğe
    bool,Boolean|{0} dolu mu diye bakar|{0} dolu mu
    repr|{A0} yazıya çevirir|{G0} yazı hâli~
    bytes,bytearray|{A0} ham veriye çevirir|{G0} ham hâli~
    warnings.warn,warnings.simplefilter|uyarı verir|
    logging.getLogger|kayıt defterini alır|kayıt defteri
    .then|bitince yapılacak {f} belirler|sonra gelecek sonuç
    .catch|hata olursa yapılacak {f} belirler|sonra gelecek sonuç
    .removeEventListener,.off|{o} için bekleyen işi kaldırır|
    .querySelector,.closest|{o} içinde {0} parçasını bulur|{o} içindeki {0} parçası~
    .querySelectorAll|{o} içinde {0} parçalarını bulur|{o} içindeki {0} parçaları~
    document.querySelector,document.getElementById|sayfada {0} parçasını bulur|sayfadaki {0} parçası~
    document.querySelectorAll|sayfada {0} parçalarını bulur|sayfadaki {0} parçaları~
    document.createElement|yeni bir {0} parçası oluşturur|yeni bir {0} parçası
    .setAttribute|{G} {0} özelliğini {1} yapar|
    .getAttribute|{G} {0} özelliğini okur|{G} {0} özelliği~
    .preventDefault|tarayıcının kendi yapacağı işi durdurur|
    .stopPropagation|olayın dışarı yayılmasını durdurur|
    .focus|imleci {D} getirir|
    .blur|imleci {o} üzerinden alır|
    .scrollIntoView|{O} görünür yere kaydırır|
    .scrollTo,.scrollBy,window.scrollTo|sayfayı kaydırır|
    .replaceChildren|{G} içini yeniden doldurur|
    .insertAdjacentHTML,.insertAdjacentElement,.insertBefore,.after,.before|{D} yeni bir parça ekler|
    .animate|{O} hareketlendirir|başlayan hareket
    .getContext|{G} çizim kalemini alır|{G} çizim kalemi~
    .observe|{O} izlemeye alır|
    .disconnect|{G} bağlantısını keser|
    .padStart,.padEnd,.PadLeft|{O} belli uzunluğa tamamlar|{G} belli uzunluğa tamamlanmış hâli~
    .repeat|{O} birkaç kez yineler|{G} yinelenmiş hâli~
    .fill|{O} aynı değerle doldurur|{o} doldurulmuş hâli~
    Math.hypot|iki nokta arasındaki uzaklığı ölçer|iki nokta arasındaki uzaklık
    URL.createObjectURL|{A0} indirilebilir hâle getirir|geçici bir adres
    alert|kullanıcıya {A0} gösterir|
    confirm|kullanıcıya “{0}” diye sorar|kullanıcının cevabı~
    window.open,location.assign|{A0} açar|açılan pencere
    .getBoundingClientRect|{G} ekrandaki yerini ölçer|{G} ekrandaki yeri~
    setTimeout|{1} milisaniye sonra yapılacak {f} kurar|kurulan bekleyiş
    setInterval|her {1} milisaniyede bir yapılacak {f} kurar|kurulan tekrar
    requestAnimationFrame|ekran yenilenirken yapılacak {f} kurar|kurulan bekleyiş
    clearTimeout,clearInterval,cancelAnimationFrame|kurulu bekleyişi iptal eder|
    localStorage.setItem,sessionStorage.setItem|{A1} tarayıcıda {0} adıyla saklar|
    localStorage.getItem,sessionStorage.getItem|tarayıcıda saklanan {0} kaydını okur|tarayıcıda saklanan {0} kaydı~
    localStorage.removeItem,sessionStorage.removeItem|{0} kaydını tarayıcıdan siler|
    JSON.parse,json.loads,json_decode,json.load|{G0} içindeki bilgiyi çözer|{0} içinden çözülen bilgi
    JSON.stringify,json.dumps,json_encode|{A0} yazıya çevirir|{G0} yazı hâli~
    fetch|{0} adresinden bilgi ister|{0} adresinden gelen yanıt
    Math.round,Math.floor,Math.ceil,Math.trunc,round,int,floor,ceil,intval|{A0} tam sayıya çevirir|{G0} tam sayı hâli~
    Math.abs,abs|{G0} büyüklüğünü alır|{G0} büyüklüğü~
    Math.sqrt,sqrt,math.sqrt|{G0} karekökünü alır|{G0} karekökü~
    Math.random,random.random,rand|rastgele bir sayı seçer|rastgele bir sayı
    random.randint,Random.Range,mt_rand|rastgele bir sayı seçer|rastgele bir sayı
    random.choice|{0} içinden rastgele birini seçer|{0} içinden rastgele biri
    Date.now,performance.now,time.time,time.Now,time,microtime,datetime.now,datetime.utcnow|şu anki zamana bakar|şu anki zaman
    parseInt,parseFloat,Number,float,int.Parse,float.Parse,strconv.Atoi,floatval|{A0} sayıya çevirir|{G0} sayı hâli~
    Object.assign|{D0} yeni bilgiler ekler|{0} ve eklenenler
    Object.fromEntries,dict|{A0} kayda çevirir|{0} kayıtları~
    Array.from,list,tuple|{A0} listeye çevirir|{G0} liste hâli~
    .ToList,.ToArray,.toArray,.toList|{O} listeye çevirir|{G} liste hâli~
    Promise.all,asyncio.gather|{0} içindekilerin hepsinin bitmesini bekler|{0} içindekilerin sonuçları~
    open,os.Open,fopen|{A0} açar|açılan dosya
    os.ReadFile,file_get_contents,File.ReadAllText|{A0} okur|{G0} içeriği~
    os.WriteFile,file_put_contents,File.WriteAllText|{A1} {D0} yazar|
    time.sleep,time.Sleep,asyncio.sleep,sleep,Thread.Sleep|{0} süre bekler|
    os.path.join,path.join,Path.Combine,filepath.Join|dosya yolunu birleştirir|birleşen dosya yolu~
    os.path.basename,basename,path.basename|{0} yolundan dosya adını alır|{0} yolundaki dosya adı~
    explode,strings.Split|{0} yardımıyla parçalara böler|bölünen parçalar
    implode|{A1} tek yazıda birleştirir|{1} birleşik hâli~
    structuredClone,copy.copy,copy.deepcopy|{G0} kopyasını çıkarır|{G0} kopyası~
    .copy,.clone,.Clone|{G} kopyasını çıkarır|{G} kopyası~
    .exec|{0} içinde kalıba uyan yeri arar|{0} içinde kalıba uyan yer
    .match|{o} içinde kalıba uyan yeri arar|{o} içinde kalıba uyan yer
    .matchAll|{o} içinde kalıba uyan yerleri arar|{o} içinde kalıba uyan yerler
    .now|şu anki zamana bakar|şu anki zaman
    process.exit,sys.exit,os.Exit,exit,die|programı kapatır|
    require,include|{A0} kullanıma alır|{0}
    .read,.readlines,.text,.json,.ReadToEnd|{G} içeriğini okur|{G} içeriği~
    .close,.Close,.Dispose|{O} kapatır|
    .click|{o} üzerine tıklar|
    .play|{O} oynatır|
    .pause|{O} duraklatır|
    .test|{0} kalıba uyuyor mu, bakar|
    enumerate|{0} içindekileri sırasıyla alır|{0} içindekiler
    zip|{0} ile {A1} eşleştirir|{0} ile {G1} eşleri~
    sum,array_sum|{0} içindekileri toplar|{0} toplamı~
    errors.New,fmt.Errorf|yeni bir hata hazırlar|yeni bir hata
    fmt.Sprintf,sprintf,string.Format,String.format|bir metin hazırlar|hazırlanan metin
    GetComponent,.GetComponent|{T} bileşenini alır|{T} bileşeni~
    Instantiate|{G0} yeni bir kopyasını sahneye koyar|sahneye konan kopya
    Destroy|{A0} sahneden kaldırır|
    std::move,move|{A0} devreder|{0}`);
  const EVENT = { click: 'tıklanınca', dblclick: 'çift tıklanınca', submit: 'gönderilince', change: 'değişince', input: 'içine yazılınca', keydown: 'tuşa basılınca', keyup: 'tuş bırakılınca', load: 'açılınca', resize: 'boyutu değişince', scroll: 'kaydırılınca', wheel: 'fare tekerleği dönünce', pointerdown: 'basılınca', pointermove: 'üstünde gezinince', pointerup: 'bırakılınca', mousedown: 'basılınca', mousemove: 'üstünde gezinince', mouseup: 'bırakılınca', drop: 'üstüne bir şey bırakılınca', dragover: 'üstüne bir şey sürüklenince', error: 'hata olunca', message: 'mesaj gelince', close: 'kapanınca', popstate: 'geri dönülünce' };
  const MADE = { Map: 'boş bir eşleşme tablosu', WeakMap: 'boş bir eşleşme tablosu', Dictionary: 'boş bir eşleşme tablosu', HashMap: 'boş bir eşleşme tablosu', dict: 'boş bir eşleşme tablosu', defaultdict: 'boş bir eşleşme tablosu', Set: 'boş bir küme', WeakSet: 'boş bir küme', HashSet: 'boş bir küme', set: 'boş bir küme', Array: 'boş bir liste', List: 'boş bir liste', ArrayList: 'boş bir liste', list: 'boş bir liste', vector: 'boş bir liste', LinkedList: 'boş bir liste', Queue: 'boş bir sıra', Stack: 'boş bir yığın', make: 'boş bir liste' };
  /* koşul sonları: ek almış hâli (ise), sürerken (iken), soru, tersi */
  const END = { var: ['varsa', 'varken', 'var mı', 'yok'], yok: ['yoksa', 'yokken', 'yok mu', 'var'], boş: ['boşsa', 'boşken', 'boş mu', 'dolu'], dolu: ['doluysa', 'doluyken', 'dolu mu', 'boş'], evet: ['evet ise', 'evet iken', 'evet mi', 'hayır'], hayır: ['hayır ise', 'hayır iken', 'hayır mı', 'evet'], değil: ['değilse', 'değilken', 'değil mi', ''], aynı: ['aynıysa', 'aynıyken', 'aynı mı', 'farklı'], farklı: ['farklıysa', 'farklıyken', 'farklı mı', 'aynı'], 'evet derse': ['evet derse', 'evet dedikçe', 'evet der mi', 'hayır derse'], 'hayır derse': ['hayır derse', 'hayır dedikçe', 'hayır der mi', 'evet derse'], başlıyor: ['başlıyorsa', 'başladıkça', 'başlıyor mu', 'başlamıyor'], başlamıyor: ['başlamıyorsa', 'başlamadıkça', 'başlamıyor mu', 'başlıyor'], bitiyor: ['bitiyorsa', 'bittikçe', 'bitiyor mu', 'bitmiyor'], bitmiyor: ['bitmiyorsa', 'bitmedikçe', 'bitmiyor mu', 'bitiyor'], uyuyor: ['uyuyorsa', 'uydukça', 'uyuyor mu', 'uymuyor'], uymuyor: ['uymuyorsa', 'uymadıkça', 'uymuyor mu', 'uyuyor'] };
  const FLIP = { '<': '≥', '>': '≤', '<=': '>', '>=': '<' }, SIGN = { '<': '<', '>': '>', '<=': '≤', '>=': '≥' }, MATH = { '+': '+', '-': '−', '*': '×', '/': '÷', '//': '÷', '**': 'üssü', '%': 'mod' }, SIZE = /^(length|size|Length|Count|Size)$/, NTH = ['ilk', 'ikinci', 'üçüncü'];
  const isStr = x => x.k === 'str' || x.k === 'tpl' || x.k === 'bin' && (x.op === '.' || x.op === '+') && (isStr(x.a) || isStr(x.b)), nil = x => x.k === 'id' && NULLISH.has(x.v), yes = x => x.k === 'id' && /^(true|false)$/i.test(x.v), empty = x => x.k === 'str' && /^[a-z]*(""|''|``)$/i.test(x.v), flat = (x, op) => x.k === 'bin' && x.op === op ? [...flat(x.a, op), ...flat(x.b, op)] : [x], and = x => x.op === '&&' || x.op === 'and', or = x => x.op === '||' || x.op === 'or', plainId = x => x.k === 'id' || x.k === 'dot' && plainId(x.o), pathOf = x => x.k === 'id' ? x.v : pathOf(x.o) + '.' + x.p;
  const oneOf = x => x.k === 'call' ? x.f.k === 'dot' ? x.f.p : x.f.v || '' : '', shorten = v => v.length > 34 ? v.split('.').slice(-2).join('.') : v;

  /* ---------- 2) anlatıcı: bir fonksiyonun adımları için kurulur ---------- */
  function of(f, X = explainer(f.file)) {
    const file = f.file, lg = LANG[file.lang], R = reader(X, lg), { T } = X, { V, id } = R, shop = /\b(cart|customer|product|payment|checkout|invoice|receipt)/i.test(file.src);
    /* adların Türkçesi; aynı işteki iki ad aynı söze düşüyorsa ikisi de koddaki gibi kalır */
    const raws = v => { const w = /order/i.test(v) && !shop ? '' : Names.exact(v); return w; }, twin = new Map; for (let i = Math.max(0, f.s || 0), e = Math.min(f.e ?? T.length, T.length), s = new Set; i < e; i++) if (id(i) && !/^(\.|->|::|\?\.)$/.test(V(i - 1)) && !s.has(V(i))) { s.add(V(i)); const v = V(i).replace(/^\$/, ''), w = raws(v); if (w) twin.set(w, twin.has(w) && twin.get(w) !== v.toLowerCase() ? null : v.toLowerCase()); }
    const tr = v => { const w = /^[A-Z][A-Z\d_]+$|^_/.test(v) ? '' : raws(v); return w && twin.get(w) !== null ? w : ''; };
    let calls = [], used = new Set; const enter = n => { calls = n.calls || []; used = new Set; }, target = x => x.at == null ? null : calls.find(c => c.at === x.at && c.to)?.to, link = (g, w = g.kind === 'ctor' && g.cls || g.name) => { used.add(g); return goTo(g, w); };

    /* ad öbeği: {s: söz, k: t ek alır, n koddaki ad, s yazı, d sayı, p ek almaz; pos: "adı" gibi iyelikli} */
    const t = (s, pos) => ({ s, k: 't', pos: pos ?? Names.owned(s) }), raw = v => ({ s: nm(shorten(v)), k: 'n' }), p = s => ({ s, k: 'p' });
    const what = n => n.k === 's' ? ' yazısı' : n.k === 'd' ? ' sayısı' : n.k === 'p' ? ' sonucu' : ' değeri', acc = n => n.k === 't' ? Names.it(n.s, !!n.pos) : n.s + what(n) + 'n' + Names.tone(what(n)), gen = n => n.k === 't' ? Names.of(n.s, !!n.pos) : acc(n) + 'n', self = n => n.k === 'n' ? n.s + ' değeri' : n.s, dat = n => n.k === 't' ? (x => x.slice(0, -1) + ('ıu'.includes(x.slice(-1)) ? 'a' : 'e'))(acc(n)) : n.s + ' içine';
    const own = v => { const w = Names.its(v); return w && !(/order/i.test(v) && !shop) ? w : ''; }, many = s => /l[ae]r[ıi]?$/.test(s), short = (n, m = 60) => n && bare(n.s).length <= m ? n : null;

    function np(x) { const n = np0(x); return n && bare(n.s).length <= 90 ? n : null; }
    const spare = x => x.k === 'bin' && (or(x) || x.op === '??') && (empty(x.b) || nil(x.b) || x.b.k === 'list' && !x.b.l.length || x.b.k === 'obj' && !x.b.l.length || x.b.k === 'num' && +x.b.v === 0) ? x.a : x; // "liste || []": yedeği boş olan, yedeksiz anlatılır
    function np0(x) {
      if (!x) return null; x = spare(x);
      switch (x.k) {
        case 'id': { const v = x.v; if (lg.php && /^_(SESSION|GET|POST|COOKIE|FILES|SERVER)$/.test(v)) return t({ SESSION: 'oturum', GET: 'adresle gelen bilgi', POST: 'gelen form', COOKIE: 'tarayıcıda saklanan bilgi', FILES: 'yüklenen dosyalar', SERVER: 'sunucu bilgileri' }[v.slice(1)]); if (lg.go && v === 'err') return t('hata'); if (/^(this|self|\$this)$/.test(v)) return t('kendisi', true); if (NULLISH.has(v)) return p('boş'); if (yes(x)) return p(/^t/i.test(v) ? 'evet' : 'hayır'); const w = tr(v); return w ? t(w) : raw(v); }
        case 'str': { const v = x.v; if (v[0] === '/' && v.length > 2) return t('belirli bir yazı kalıbı', true); const c = v.replace(/^[a-z$@]*("""|'''|"|'|`)/i, '').replace(/("""|'''|"|'|`)$/, ''); if (!c) return t('boş yazı', false); const y = c.replace(/%[-\d.]*[sdrfiuxlz]+\b|\{\d*(![rs])?\}/g, '…').replace(/\\[nrt]/g, ' ').replace(/\\(.)/g, '$1').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); if (!y) return /\\n|\n/.test(c) ? t('satır sonu', true) : /</.test(c) ? t('sayfa parçası', true) : t('boşluk'); return { s: `“${cut(y, 52)}”`, k: 's' }; }
        case 'num': return { s: x.v.replace(/(\d)[fFmMlLuU]+$/, '$1').replace(/_/g, ''), k: 'd' };
        case 'tpl': { const h = x.l.some(y => y.k === 'str' && /<\/?[a-z]/i.test(y.v)); if (h) return t('hazırlanan sayfa parçası', true); const l = x.l.map(y => y.k === 'str' ? y.v.replace(/^`|`$/g, '').replace(/\\n/g, ' ') : np(y)?.s ?? '…').join('').replace(/\s+/g, ' ').trim(); return bare(l).length > 56 ? t('hazırlanan metin', false) : { s: `“${l}”`, k: 's' }; }
        case 'jsx': return x.v ? { s: nm(`<${x.v}>`), k: 'n' } : t('ekran parçaları', true);
        case 'dot': return member(x);
        case 'idx': {
          const n = np(x.o); if (!n) return null; const y = x.x, i = y.k === 'num' ? +y.v : y.k === 'un' && y.op === '-' && y.x.k === 'num' ? -y.x.v : NaN, one = s => t(`${n.s} içindeki ${s} öğe`, false);
          if (i >= 0 && i < 3) return one(NTH[i]); if (i === -1 || y.k === 'bin' && y.op === '-' && y.b.v === '1' && (y.a.k === 'dot' && SIZE.test(y.a.p) || oneOf(y.a) === 'len')) return one('son'); if (y.k === 'cut') return t(`${gen(n)} bir bölümü`, true); if (y.k === 'id' && y.v.length < 2) return one('sıradaki'); if (y.k === 'bin' && y.a.k === 'id' && y.a.v.length < 2 && y.b.v === '1') return one(y.op === '+' ? 'sonraki' : 'önceki');
          const q = np(y); return q ? q.k === 't' ? t(`${n.s} içindeki ${q.s}`, q.pos) : { s: `${n.s} içindeki ${q.s}`, k: 'n' } : t(`${n.s} içindeki bir öğe`, false);
        }
        case 'call': return result(x);
        case 'new': { if (x.n === 'Date') return x.l.length ? t('tarih') : t('şu anki zaman'); if (/Error$|Exception$/.test(x.n)) return t('hata'); if (!x.l.length && !x.o?.l.length && Object.hasOwn(MADE, x.n)) return t(MADE[x.n]); if (Object.hasOwn(MADE, x.n)) return t(MADE[x.n].replace('boş', 'yeni')); const g = target(x), w = Names.exact(x.n); if (g) return { s: 'yeni bir ' + link(g), k: 'n' }; return w ? t('yeni bir ' + w) : { s: 'yeni bir ' + nm(x.n || 'nesne'), k: 'n' }; }
        case 'list': { const l = x.l; if (!l.length) return t('boş liste', false); if (l.length === 1 && l[0].k === 'comp') return np0(l[0]); if (l.length === 1 && l[0].k === 'un' && l[0].op === '...') { const n = np(l[0].x); return n && t(`${gen(n)} listesi`, true); } if (l.length < 4 && l.every(y => ['id', 'str', 'num', 'dot'].includes(y.k))) { const n = l.map(np); if (n.every(Boolean) && bare(n.map(y => y.s).join()).length < 46) return p(listed(n.map(y => y.s))); } if (x.tup) { const n = l.length < 5 ? l.map(y => short(np(y), 40)) : []; return n.length && n.every(Boolean) ? p(listed(n.map(y => y.s))) : t(`${l.length} değer`, false); } return t(`${l.length} öğelik liste`, false); }
        case 'obj': { const l = x.l.filter(y => y.key); if (!x.l.length) return t('boş kayıt', false); if (!l.length) { const n = np(x.l[0].x); return n && t(`${gen(n)} kopyası`, true); } const w = l.slice(0, 4).map(y => keyName(y.key)); return t(l.length > 4 ? `${w.slice(0, 3).join(', ')} gibi ${l.length} bilgi` : listed(w) + (l.length > 1 ? ' bilgileri' : ' bilgisi'), l.length <= 4); }
        case 'comp': { const n = np(x.src); return n && t(`${n.s} içindekilerden yapılan liste`, false); }
        case 'fn': return t(x.f ? link(x.f, 'küçük bir iş') : 'küçük bir iş', false);
        case 'if': { const c = cond(x.c), a = np(open(x.a)), b = np(open(x.b)); return c && a && b ? p(`${told(c)} ${a.s}, değilse ${b.s}`) : null; }
        case 'set': return np(x.a);
        case 'un': { if (x.op === '!') { const c = cond(x); return c && p(told(c, 2)); } const n = np(x.x); if (!n) return null; if (x.op === '...' || x.op === '**') return t(`${n.s} içindekiler`, false); if (x.op === 'typeof') return t(`${gen(n)} türü`, true); return x.op === '-' ? { s: '−' + n.s, k: n.k === 'd' ? 'd' : 'p' } : n; }
        case 'bin': {
          if (or(x) || x.op === '??') { const l = flat(x, x.op).map(np); return l.every(Boolean) && l.length < 4 ? p(`${l[0].s}, o yoksa ${l.slice(1).map(y => y.s).join(', o da yoksa ')}`) : null; }
          if (and(x)) { const c = cond(x.a), b = np(x.b); return c && b ? p(`${told(c)} ${b.s}`) : null; }
          if (x.op === '%' && isStr(x.a)) return np(x.a); if (isStr(x)) { const l = flat(x, x.op).filter(y => !(y.k === 'str' && !/[\p{L}\p{N}]/u.test(y.v))).map(np); return l.every(Boolean) && l.length && l.length < 5 ? l.length === 1 ? l[0] : p(`${listed(l.map(y => y.s))} yan yana`) : t('hazırlanan metin', false); }
          if (Object.hasOwn(MATH, x.op)) { const a = np(x.a), b = np(x.b); return a && b && bare(a.s + b.s).length < 64 ? { s: x.par ? `(${a.s} ${MATH[x.op]} ${b.s})` : `${a.s} ${MATH[x.op]} ${b.s}`, k: 'p', sum: 1 } : null; }
          const c = asks(x) && cond(x); return c ? p(told(c, 2)) : null;
        }
      }
      return null;
    }
    const open = x => x.par ? { ...x, par: 0 } : x, bags = new Map, bag = v => { let b = bags.get(v); if (b === undefined) { const e = v.replace(/[$]/g, '\\$&'); bags.set(v, b = new RegExp(`(?:^|[^\\w$])${e}(?:\\[|\\.(?:append|push|pop|length|shift|add|Add|Count|size|forEach|map|filter|extend|remove|items|get)\\b)|(?:\\b(?:in|of) |len\\()(?:self\\.|this\\.)?${e}\\b`).test(file.src)); } return b; }; // bag: adı "scheduled" gibi evet/hayır sanılabilecek, ama aslında liste olan
    const keyName = v => tr(v) || nm(shorten(v));
    function count(x) { const n = np(x); if (!n) return null; return n.k === 't' ? many(n.s) ? t(n.s.replace(/l[ae]r[ıi]?$/, '') + ' sayısı', true) : t(`${gen(n)} uzunluğu`, true) : t(`${n.s} uzunluğu`, true); }
    function member(x) { // siparişin toplamı, f.name, X uzunluğu
      if (SIZE.test(x.p)) return count(x.o); const w = own(x.p); if (plainId(x.o)) { const n = np(x.o); return n && w && n.k === 't' && n.s !== 'kendisi' ? t(`${gen(n)} ${w}`, true) : raw(pathOf(x)); }
      const n = np(x.o); return n && short(n, 50) ? n.k === 't' ? t(`${gen(n)} ${w || nm(x.p) + ' değeri'}`, true) : { s: `${n.s} içindeki ${nm(x.p)}`, k: 'n' } : null;
    }
    function find(x) { // hazır işler sözlüğündeki karşılığı
      const c = x.f; if (c.k === 'id') return !lg.py && /^(list|set|iter|next|bool|repr|bytes|bytearray|hash|frozenset|sorted|reversed|str)$/.test(c.v) || c.v === 'string' && !lg.go ? null : READY.get(c.v); if (c.k !== 'dot') return null; const q = plainId(c) ? pathOf(c) : ''; return q && READY.get(q) || READY.get('.' + c.p) || (c.o.k === 'id' && /^[A-Z]/.test(c.o.v) && c.o.v !== c.o.v.toUpperCase() ? null : null);
    }
    function match(x, no) { // filter/find içindeki şart, "… olan" diye
      const FIT = 'uygun olan'; if (!x || x.k !== 'fn' || !x.x) return FIT; const a = x.ps[0], end = y => y ? 'olmayan' : 'olan', mine = y => y.k === 'id' && y.v === a, of1 = y => y.k === 'dot' && mine(y.o) ? SIZE.test(y.p) ? 'uzunluğu' : own(y.p) || `${nm(y.p)} değeri` : '';
      const go = (y, no) => {
        if (y.k === 'un' && y.op === '!') return go(y.x, !no); if (mine(y)) return no ? 'boş olan' : 'boş olmayan'; const w = of1(y); if (w) return YESNO.test(y.p) ? `${w} ${no ? 'hayır' : 'evet'} olan` : SIZE.test(y.p) ? no ? 'boş olan' : 'boş olmayan' : `${w} ${end(no)}`;
        if (y.k === 'bin') { if (and(y) && !no) { const l = flat(y, y.op).map(q => go(q, false)); return l.length < 3 && l.every(q => q !== FIT) ? l.join(' ve ') : FIT; } const eq = /^([!=])==?$/.exec(y.op), l = of1(y.a) || (mine(y.a) ? '' : null); if (l === null) return FIT; if (eq) { const e = (eq[1] === '!') !== no; if (nil(y.b)) return l ? `${l} ${end(!e)}` : FIT; if (empty(y.b)) return `${l} ${e ? 'dolu' : 'boş'} olan`.trim(); const r = np(y.b); return r && short(r, 34) ? `${l} ${r.s}${['s', 'd', 'p'].includes(r.k) ? '' : ' ile aynı'} ${end(e)}`.trim() : FIT; } if (SIGN[y.op]) { const r = np(y.b); return r && l && short(r, 30) ? `${l} ${no ? FLIP[y.op] : SIGN[y.op]} ${r.s} olan` : FIT; } return FIT; }
        if (y.k === 'call') { const n = oneOf(y); if (/^(has|includes|Contains|contains|ContainsKey)$/.test(n) && y.f.k === 'dot' && y.l.length === 1) { const w = np(y.f.o); if (w && short(w, 34) && mine(y.l[0])) return `${w.s} içinde ${end(no)}`; if (w && short(w, 34) && of1(y.l[0])) return `${of1(y.l[0])} ${w.s} içinde ${end(no)}`; if (of1(y.f.o)) { const r = np(y.l[0]); return r ? `${of1(y.f.o)} içinde ${r.s} ${end(no)}` : FIT; } } const g = target(y); if (g || n && !READY.has('.' + n) && !READY.has(n)) return `${g ? link(g) : nm(n)} cevabı ${no ? 'hayır' : 'evet'} olan`; }
        return FIT;
      }; const r = go(x.x, !!no); return bare(r).length > 60 ? FIT : r;
    }
    function fill(s, x) { // sözlükteki kalıbı doldurur
      const o = x.f.k === 'dot' ? np(x.f.o) : null, O = short(o, 46) || t('liste'), arg = i => { const a = x.l[i]; return a && short(np(a), 46) || t('değer'); };
      return s.replace(/\{A0\} (okur|açar|siler)$|\{0\} dosyasını siler$/, (z, w) => np(x.l[0])?.s === 'dosya yolu' ? `dosyayı ${w || 'siler'}` : z).replace(/\{([oOGDmfT]|[AGD]?\d)\}/g, (_, q) => {
        if (q === 'o') return O.s; if (q === 'O') return acc(O); if (q === 'G') return gen(O); if (q === 'D') return dat(O); if (q === 'm') return match(x.l[0]); if (q === 'T') return x.f.g ? nm(x.f.g) : 'istenen'; if (q === 'f') { const c = x.l.find(y => y.k === 'fn'); if (c?.f) return link(c.f, 'işi'); const g = x.l[0]?.k === 'id' && calls.find(c => c.name === x.l[0].v && c.to)?.to; return g ? link(g) + ' işini' : 'işi'; }
        const a = arg(+q.slice(-1)); return q.length < 2 ? a.s : q[0] === 'A' ? acc(a) : q[0] === 'G' ? gen(a) : dat(a);
      });
    }
    function result(x) { // çağrının verdiği şey
      if (x.f.k === 'id' && /^(\$+|qs|byId)$/.test(x.f.v) && x.l[0]?.k === 'str') return t(`sayfadaki ${np(x.l[0]).s} parçası`, true); const g = target(x); if (g) return t(`${link(g)} sonucu`, true); const n = oneOf(x), a = x.l[0]; if (!n) return null; if (/^(len|count|sizeof|strlen|mb_strlen)$/.test(n) && x.f.k === 'id' && a || SIZE.test(n) && x.f.k === 'dot') return count(x.f.k === 'dot' ? x.f.o : a);
      if (x.f.k === 'id' && !x.l.length && Object.hasOwn(MADE, n)) return t(MADE[n]); if (/^(Math\.)?(max|min)$/.test(plainId(x.f) ? pathOf(x.f) : '') && x.l.length > 1) { const l = x.l.map(np); return l.every(Boolean) && l.length < 4 && bare(l.map(y => y.s).join()).length < 70 ? t(`${listed(l.map(y => y.s))} arasından ${/max$/.test(n) ? 'büyük' : 'küçük'} olan`, false) : null; }
      if (n === 'format' && x.f.k === 'dot' && isStr(x.f.o)) return np(x.f.o); if (n === 'cast' && x.l[1]) return np(x.l[1]); if (n === 'join' && x.f.k === 'dot' && !isPath(x.f.o)) { const o = np(lg.py ? a : x.f.o); return o && t(`${gen(o)} tek yazı hâli`, true); } if (n === 'get' && !x.l.length && x.f.k === 'dot') return np(x.f.o); const c = test(x); if (c) return p(told(c, 2));
      if (lg.py && /^[A-Z][a-z]/.test(n)) return np0({ k: 'new', n, l: x.l, at: x.at }); const r = find(x); if (r?.n) { if (/\{m\}/.test(r.n) || /[\dA-Z]\}/.test(r.n) || /\{o\}/.test(r.n)) { const s = fill(r.n, x); return bare(s).length > 80 ? null : r.n === '{0}' ? np(a) : t(s, r.pos); } return t(r.n, r.pos); }
      return t(`${nm(shorten(plainId(x.f) ? pathOf(x.f) : n))} sonucu`, true);
    }

    /* koşullar: {s, e} ya da {l: [koşullar], or} */
    const isPath = o => plainId(o) && /(^|\.)(path|posixpath|ntpath|filepath|Path)$/.test(pathOf(o)), claim = x => x && and(x) && isStr(x.b) ? x.a : x; // claim: assert(şart && "mesaj")
    const YES = v => YESNO.test(v) || /^(is|has|can|should|was|did|will|are|use|allow|enable)$/.test(wordsIn(v)[0]);
    function test(x) { // sorusu belli çağrılar
      const n = oneOf(x), a = x.l[0]; let o = x.f.k === 'dot' ? x.f.o : null; if (target(x)) return null; const inn = (w, y) => { const A = np(w), b = np(y); if (w.k === 'list' && w.l.length && b) { const l = w.l.map(np); return l.every(Boolean) && l.length < 7 ? { s: `${b.s} ${either(l.map(y => y.s))}`, e: '' } : null; } return A && b ? { s: `${A.s} içinde ${b.s}`, e: 'var' } : null; };
      if (o && /^(includes|has|contains|Contains|ContainsKey|containsKey|hasOwnProperty|count)$/.test(n) && x.l.length === 1 && a.k !== 'fn') { if (o.k === 'dot' && o.p === 'classList') { const e = np(o.o), c = np(a); return e && c && { s: `${gen(e)} görünümünde ${c.s}`, e: 'var' }; } return inn(o, a); } if (n === 'hasOwn' && x.l.length === 2) return inn(a, x.l[1]); if (/^(in_array|array_key_exists)$/.test(n) && x.l[1]) return inn(x.l[1], a); if (/^(Contains|HasPrefix|HasSuffix)$/.test(n) && o?.v === 'strings' && x.l[1]) return n === 'Contains' ? inn(a, x.l[1]) : null;
      if (o && /^(starts|ends)_?with$/i.test(n)) { const A = np(o), b = np(a); return A && b ? { s: `${A.s} ${b.s} ile`, e: /^s/i.test(n) ? 'başlıyor' : 'bitiyor' } : null; } if (o && n === 'test' && x.l.length === 1) { const b = np(a); return b && { s: `${b.s} ${plainId(o) ? nm(shorten(pathOf(o))) + ' kalıbına' : 'belirli bir kalıba'}`, e: 'uyuyor' }; }
      if (o && /^(some|Any|any)$/.test(n)) { const A = np(o); return A && (x.l.length ? { s: `${A.s} içinde ${match(a)}`, e: 'var' } : { s: A.s, e: 'dolu' }); } if (o && /^(every|All)$/.test(n)) { const A = np(o); return A && { s: `${A.s} içindekilerin hepsi şarta`, e: 'uyuyor' }; } if (o && /^(is_?empty|empty)$/i.test(n) && !x.l.length || n === 'empty' && !o && a || /^IsNullOr(Empty|WhiteSpace)$/.test(n) && (o = null, a)) { const A = np(o || a); return A && { s: A.s, e: 'boş' }; }
      if (n === 'isset' && a) { const A = np(a); return A && { s: A.s, e: 'var' }; } if (n === 'is_null' && a) { const A = np(a); return A && { s: A.s, e: 'yok' }; } if (n === 'isArray' || n === 'is_array') { const A = np(a); return A && { s: `${A.s} bir liste`, e: '' }; } if (/^(isNaN|is_nan)$/.test(n)) { const A = np(a); return A && { s: `${A.s} bir sayı`, e: 'değil' }; } if (n === 'isinstance' && x.l[1]) { const A = np(a), b = x.l[1].k === 'list' ? x.l[1].l : [x.l[1]]; return A && { s: `${gen(A)} türü ${either(b.map(y => plainId(y) ? nm(shorten(pathOf(y))) : np(y)?.s || 'başka bir tür'))}`, e: '' }; } if (/^(exists|Exists|file_exists|is_file|is_dir|isfile|isdir)$/.test(n) && x.l.length === 1) { const A = np(a); return A && { s: `${A.s} diye bir dosya`, e: 'var' }; }
      return null;
    }
    const turn = (c, no) => no ? { ...c, e: c.e ? END[c.e][3] : 'değil' } : c;
    function cond(x, no = false) {
      if (!x) return null; if (x.k === 'un' && x.op === '!') return cond(x.x, !no); if (x.k === 'set') { const c = cond(x.a, no); return c; }
      if (x.k === 'bin') {
        if (and(x) || or(x)) {
          const l = flat(x, x.op).map(y => cond(y, no)), any = or(x) !== no; if (!l.every(Boolean)) return null; const o = []; // "tür “a” veya tür “b”" -> "tür “a” ya da “b”"
          for (const c of l) { const q = o[o.length - 1]; if (c.on && q?.on === c.on && q.e === c.e && c.e === (any ? '' : 'değil')) { q.to = [...(q.to || [q.b]), c.b]; q.s = `${q.on} ${either(q.to)}`; } else o.push({ ...c }); } return o.length < 2 ? o[0] : { l: o, or: any };
        }
        const m = /^([!=])==?$/.exec(x.op), ne = m && (m[1] === '!') !== no, { a, b } = x;
        if (m) {
          if (nil(b) || nil(a)) { const n = np(nil(b) ? a : b); return n && { s: n.s === 'hata' || bare(n.s) === 'err' ? 'hata' : n.s, e: ne ? 'var' : 'yok' }; } if (yes(b)) return cond(a, ne !== /^f/i.test(b.v)); if (empty(b)) { const n = np(a); return n && { s: n.s, e: ne ? 'dolu' : 'boş' }; }
          if (b.k === 'num' && +b.v === 0) { const c = size(a); if (c) return { s: c.s, e: ne ? 'dolu' : 'boş' }; } if (b.k === 'un' && b.op === '-' && b.x.v === '1' && a.k === 'call' && /^(indexOf|IndexOf|find)$/.test(oneOf(a)) && a.f.k === 'dot') { const A = np(a.f.o), B = np(a.l[0]); return A && B && { s: `${A.s} içinde ${B.s}`, e: ne ? 'var' : 'yok' }; }
          const A = np(a), B = np(b); if (!A || !B) return null; return ['s', 'd'].includes(B.k) || B.k === 'p' && !B.sum ? { s: `${A.s} ${B.s}`, e: ne ? 'değil' : '', on: A.s, b: B.s } : { s: `${A.s} ile ${B.s}`, e: ne ? 'farklı' : 'aynı' };
        }
        if (SIGN[x.op]) { const zero = b.k === 'num' && +b.v === 0, c = zero && size(a); if (c && x.op === '>') return { s: c.s, e: no ? 'boş' : 'dolu' }; if (zero && a.k === 'call' && /^(indexOf|IndexOf|search)$/.test(oneOf(a)) && a.f.k === 'dot' && (x.op === '>=' || x.op === '<')) { const A = np(a.f.o), B = np(a.l[0]); return A && B && { s: `${A.s} içinde ${B.s}`, e: (x.op === '>=') !== no ? 'var' : 'yok' }; } const A = np(a), B = np(b); return A && B ? { s: `${A.s} ${no ? FLIP[x.op] : SIGN[x.op]} ${B.s}`, e: '' } : null; }
        if (/in$/.test(x.op) && b.k === 'list') { const c = test({ k: 'call', f: { k: 'dot', o: b, p: 'includes' }, l: [a] }); return c && turn(c, (x.op === 'not in') !== no); } if (x.op === 'in' || x.op === 'not in') { const A = np(b), B = np(a); return A && B && { s: `${A.s} içinde ${B.s}`, e: (x.op === 'in') !== no ? 'var' : 'yok' }; } if (/is$/.test(x.op)) { if (nil(b)) { const A = np(a); return A && { s: A.s, e: (x.op === 'is') !== no ? 'yok' : 'var' }; } const A = np(a); return A && plainId(b) ? { s: `${gen(A)} türü ${nm(shorten(pathOf(b)))}`, e: (x.op === 'is') !== no ? '' : 'değil' } : null; }
        const n = Object.hasOwn(MATH, x.op) || x.op === '??' ? np(x) : null; return n && { s: n.s, e: no ? 'yok' : 'var' };
      }
      if (x.k === 'call') { const c = test(x); if (c) return turn(c, no); const n = oneOf(x), g = target(x), s = size(x); if (s) return { s: s.s, e: no ? 'boş' : 'dolu' }; if (g ? YES(g.name) || /^(evet|is)/.test(Read.gives?.(g) || '') : n && YES(n)) { const a = x.l.length === 1 && np(x.l[0]); return { s: `${g ? link(g) : nm(shorten(plainId(x.f) ? pathOf(x.f) : n))}${a && short(a, 30) ? ` ${a.s} için` : ''}`, e: no ? 'hayır derse' : 'evet derse' }; } }
      if (x.k === 'dot' && SIZE.test(x.p)) { const n = np(x.o); return n && { s: n.s, e: no ? 'boş' : 'dolu' }; } if (yes(x)) return { s: 'her zaman', e: '' }; if (x.k === 'if') return null;
      const n = np(x); if (!n) return null; const last = x.k === 'id' ? x.v : x.k === 'dot' ? x.p : ''; return { s: n.s, e: last && YES(last) && !bag(last) ? no ? 'hayır' : 'evet' : no ? 'yok' : 'var' };
    }
    const mi = s => { const d = /(\d)\D*$/.exec(s), z = /\p{L}[^\p{L}\d]*$/u.test(s); return !z && d ? 'ıiiüüiıiiu'[+d[1]] : Names.tone(s.replace(/[^\p{L}]/gu, '') || 'i'); }; // "4 mü", "act mi"
    const size = x => x.k === 'dot' && SIZE.test(x.p) ? np(x.o) : x.k === 'call' ? SIZE.test(oneOf(x)) && x.f.k === 'dot' ? np(x.f.o) : /^(len|count|sizeof|strlen)$/.test(oneOf(x)) && x.f.k === 'id' && x.l[0] ? np(x.l[0]) : null : null;
    function told(c, how = 0) { // 0: "ürün yoksa", 1: "ürün yokken", 2: "ürün yok mu"
      const end = c => c.e ? `${c.s} ${END[c.e][how]}` : `${c.s} ${how === 2 ? 'm' + mi(bare(c.s)) : ['ise', 'iken'][how]}`, base = c => c.l ? c.l.map(base).join(c.or ? ' veya ' : ' ve ') : c.e ? `${c.s} ${c.e.replace(/ derse$/, ' diyor')}` : c.s; if (!c.l) return end(c);
      const w = c.or ? ' veya ' : ' ve ', l = c.l.map(y => y.l ? y.or && !c.or ? `(${base(y)})` : base(y) : base(y)), z = c.l[c.l.length - 1]; if (l.length > 3 || bare(l.join(w)).length > 104) { const n = Math.max(1, l.slice(0, 2).join().length > 96 ? 1 : 2); if (l.length > n) return `${l.slice(0, n).join(', ')}${w}${l.length - n} ${c.or ? 'başka durumdan biri' : 'şart daha'} ${['uyuyorsa', 'uydukça', 'uyuyor mu'][how]}`; }
      return `${l.slice(0, -1).join(l.length > 2 ? ', ' : w)}${w}${z.l ? `${l[l.length - 1]} ${['ise', 'iken', 'mi'][how]}` : end(z)}`;
    }

    /* işler: "… yapar" diye biten söz */
    function act(x) {
      if (!x) return null;
      if (x.k === 'call') {
        const g = target(x), n = oneOf(x), sup = y => y.k === 'id' && /^(super|base|parent)$/.test(y.v) || y.k === 'call' && sup(y.f); if (sup(x.f)) return 'üst sınıfın kurulumunu yapar'; if (x.f.k === 'dot' && sup(x.f.o)) return /^(__init__|__construct|constructor)$/.test(n) ? 'üst sınıfın kurulumunu yapar' : `üst sınıfın ${g ? link(g) : nm(n)} işini çalıştırır`; if (n === 'cls' && lg.py) return 'bu türden yeni bir nesne oluşturur'; if (n === 'cast' && x.l[1]) return act(x.l[1]) || (y => y && `${acc(y)} alır`)(np(x.l[1])); if (g) { const said = Read.phrase(g), ph = /[A-Z]|\b(the|and|of|if|to|for|with|is|are|this|return|an)\b/.test(said) ? '' : said, a = x.l.map(y => plainId(y) && np(y)).filter(y => y && y.k === 't' && y.s !== 'kendisi'); return ph ? `${!/ /.test(ph) && a.length === 1 ? acc(a[0]) + ' ' : ''}${ph} (${link(g)})` : `${link(g)} işini çalıştırır`; } if (!n) { const y = np(x.f); return y && short(y, 60) ? `${y.s} işini çalıştırır` : null; }
        const o = x.f.k === 'dot' ? x.f.o : null; if (n === 'then' && o?.k === 'call') { const y = act(o); if (y && bare(y).length < 70) return `${y}, bitince yapılacak ${fill('{f}', x)} belirler`; } if (o && /^(addEventListener|on|addListener)$/.test(n) && x.l[0]?.k === 'str') { const e = x.l[0].v.slice(1, -1), w = Object.hasOwn(EVENT, e) ? EVENT[e] : `“${e}” olunca`, A = plainId(o) && /^(window|document|document\.body)$/.test(pathOf(o)) ? { s: 'sayfa' } : np(o); return `${A ? A.s + ' ' : ''}${w} yapılacak ${fill('{f}', x)} belirler`; }
        if (o && o.k === 'dot' && o.p === 'classList' && x.l[0]) { const A = np(o.o), c = np(x.l[0]); return A && c && /^(add|remove|toggle)$/.test(n) ? `${gen(A)} görünümü${{ add: `ne ${c.s} ekler`, remove: `nden ${c.s} çıkarır`, toggle: `nde ${c.s} açar ya da kapatır` }[n]}` : null; }
        if (n === 'join' && o && !isPath(o)) { const A = np(lg.py ? x.l[0] : o); return A && `${acc(A)} tek yazıda birleştirir`; } if (/^(\.?map|Select|array_map)$/.test(n) && o) { const m = x.l[0], w = m?.k === 'fn' && m.x?.k === 'dot' && m.x.o.k === 'id' && m.x.o.v === m.ps[0] && Names.exact(m.x.p), A = np(o); if (A && short(A, 76)) return w ? `${/(olan|uyan)lar$/.test(A.s) ? A.s + 'ın' : A.s + ' içindekilerin'} ${own(m.x.p) ? Names.it(own(m.x.p), true) : `${nm(m.x.p)} değerini`} alır` : m?.f ? `${A.s} içindeki her öğe için ${link(m.f, 'aynı işi')} yapıp sonuçları toplar` : m?.k === 'fn' && m.x?.k === 'call' && target(m.x) ? `${A.s} içindeki her öğe için ${link(target(m.x))} çalıştırıp sonuçları toplar` : `${A.s} içindeki her öğeden yenisini üretir`; }
        if (/^(\.?remove|Remove|delete|kill|stop|start)$/.test(n) && o && !x.l.length) { const A = np(o); return A && `${acc(A)} ${n === 'start' ? 'başlatır' : n === 'stop' || n === 'kill' ? 'durdurur' : 'kaldırır'}`; } const add = o && READY.get('.' + n); if (add && add === READY.get('.push') && (x.l.length > 1 && n !== 'insert' || !np(x.l[0]))) { const A = np(o); return `${A ? dat(A) : 'listeye'} ${x.l.length > 1 ? x.l.length + ' öğe' : 'yeni bir öğe'} ekler`; }
        if (/^(Math\.)?(max|min)$/.test(plainId(x.f) ? pathOf(x.f) : '') && x.l.length > 1) { const y = result(x); return y ? acc(y).replace(/olanı$/, 'olanı seçer') : `verilenlerin en ${n === 'max' ? 'büyüğünü' : 'küçüğünü'} seçer`; } if (n === 'append' && !o && lg.go) { const A = np(x.l[0]), b = np(x.l[1]); return A && `${b && x.l.length === 2 ? acc(b) : 'yeni öğeleri'} ${dat(A)} ekler`; } const c = test(x); if (c) return `${told(c, 2)} diye bakar`; const r = find(x); if (r) { const s = fill(r.v, x); if (bare(s).length < 110) return s; }
        if (lg.py && /^[A-Z][a-z]/.test(n)) return act({ k: 'new', n, l: x.l, at: x.at }); if (/^(assert|ASSERT|Assert)$/.test(n) && x.l[0]) { const c = cond(claim(x.l[0])); return c && bare(told(c, 2)).length < 90 ? `${told(c, 2)} diye denetler, uymazsa hata verir` : 'bir şartı denetler'; }
        if (/^(len|count|sizeof|strlen|mb_strlen)$/.test(n) && !o && x.l[0] || SIZE.test(n) && o) { const y = result(x); return y && `${dat(y)} bakar`; }
        /* projede bulunamayan iş: adı bilinen bir sözse o söylenir, yoksa yalnız adı */
        const name = nm(shorten(plainId(x.f) ? pathOf(x.f) : n)), w = wordsIn(n), say = w.length < 4 && Names.tell(n); if (say && !/sonra yapılacak/.test(say)) { const l = say.charAt(0).toLocaleLowerCase('tr') + say.slice(1); if (w.length > 1) return `${l} (${name})`; const y = x.l.length === 1 ? short(np(x.l[0]), 44) : x.l.length || !o ? null : short(np(o), 44); return `${y && y.k !== 'p' ? acc(y) + ' ' : ''}${l} (${name})`; } return `${name} işini çalıştırır`;
      }
      if (x.k === 'new') { const n = np(x); return n && `${n.s} oluşturur`; } if (x.k === 'comp' || x.k === 'list' && x.l[0]?.k === 'comp') { const c = x.k === 'comp' ? x : x.l[0], n = np(c.src); return n && `${n.s} içindeki her ${c.v ? keyName(c.v) : 'öğe'} için bir liste yapar`; }
      if (x.k === 'bin' && (and(x) || or(x))) { const c = cond(x.a, or(x)), b = deed(x.b); return c && b && `${told(c)} ${b}`; } if (x.k === 'if') { const c = cond(x.c), a = deed(x.a), b = deed(x.b); return c && a && b && `${told(c)} ${a}, değilse ${b}`; } if (x.k === 'un' && x.op === '...') return act(x.x);
      return null;
    }
    const deed = x => x.k === 'set' ? put([x.a], x.b, x.op) : x.k === 'un' && /^(\+\+|--)$/.test(x.op) ? bump(x) : act(x), bump = x => { const n = np(x.x); return n && `${acc(n)} bir ${x.op === '++' ? 'artırır' : 'azaltır'}`; };
    const called = (s, l, w = 'buna', field) => {
      if (field) return `${s}, sonucu ${dat(l[0])} yazar`; if (l.length === 1 && l[0].s === 'sonuç') return s; // ", buna ürün der": ad zaten cümlede geçiyorsa söylenmez
      const b = bare(s).toLocaleLowerCase('tr').split(/[^\p{L}\p{N}_$]+/u), q = l.filter(n => { const y = bare(n.s).split(' ').pop().toLocaleLowerCase('tr'), st = Names.it(y, false).slice(0, -1); return n.k !== 't' || !b.some(z => z.startsWith(y) || z.startsWith(st)); }); return q.length ? `${s}, ${w} ${listed(l.map(n => n.s))} der` : s;
    };
    function put(L, r, op = '=') { // atama
      const names = L.flatMap(x => x.k === 'list' ? x.l : x.k === 'obj' ? x.l.map(y => y.x?.k === 'set' ? y.x.a : y.x?.k === 'id' ? y.x : { k: 'id', v: y.key || '…' }) : [x]).filter(x => !(x.k === 'id' && (x.v === '_' || x.v === '…')) && x.k !== '?'), wide = L.length === 1 && (L[0].k === 'obj' || L[0].k === 'list'), l = names.map(x => np(x.k === 'set' ? x.a : x)).filter(Boolean), one = l.length === 1 ? l[0] : null; if (!l.length) return act(r) || 'bir değer hesaplar';
      const run = []; let end = r; while (op === '=' && one && end?.k === 'set' && end.op === '=') { run.push(np(end.a)); end = end.b; } if (run.length && run.every(Boolean)) { const n = short(np(open(end)), 60), w = [one, ...run]; return n ? `${w.length > 4 ? w.slice(0, 3).map(y => y.s).join(', ') + ` ve ${w.length - 3} değer daha` : listed(w.map(y => y.s)) + ' değerlerini'} ${empty(end) || nil(end) ? 'boş' : n.s} yapar`.replace('değer daha ', 'değeri daha ') : `${listed(w.slice(0, 4).map(y => y.s))} değerlerini hesaplar`; } /* a = b = c = 0 tek cümlede */ const all = l.length > 4 ? p(l.slice(0, 3).map(n => n.s).join(', ') + ` ve ${l.length - 3} değer daha`) : p(listed(l.map(n => n.s))), calc = one ? `${acc(one)} hesaplar` : `${all.s} değerlerini hesaplar`, tail = l.length > 4 ? [all] : l, field = one && (L[0].k !== 'id' || L[0].own) && !wide; if (!r) return calc; r = spare(r); if (field && op === '=') { const s = putField(L[0], r); if (s) return s; }
      if (op === '??=' || op === '||=') { const n = np(r); return one && n ? `${one.s} yoksa ${n.s} yapar` : calc; } if (op !== '=' && op !== ':=') { const n = short(np(r), 60); if (!one) return calc; if (!n) return `${acc(one)} günceller`; if (op === '+=' || op === '.=') return r.k === 'num' ? `${acc(one)} ${n.s} artırır` : `${one.s} üzerine ${acc(n)} ekler`; return op === '-=' ? `${acc(one)} ${n.s} azaltır` : op === '*=' ? `${acc(one)} ${n.s} ile çarpar` : op === '/=' ? `${acc(one)} ${n.s} ile böler` : `${acc(one)} günceller`; }
      if (r.k === 'list' && r.tup && r.l.length === names.length && names.length > 1) return r.l.every(y => y.k === 'list' && !y.l.length) ? `${all.s} için boş birer liste açar` : `${all.s} değerlerini hazırlar`; if (wide) { const n = short(np(r), 56); if (r.k === 'call' && target(r)) return called(act(r), tail, 'sonuca'); return n ? `${n.s} içinden ${all.s}${l.length > 1 ? ' değerlerini' : ' değerini'} alır` : calc; }
      if (r.k === 'fn') return `${one ? one.s : all.s} için ${r.f ? link(r.f, 'yapılacak işi') : 'yapılacak işi'} belirler`; if (lg.go && r.k === 'call' && oneOf(r) === 'append' && one && np(r.l[0])?.s === one.s) return act(r);
      if (r.k === 'str' && r.v[0] === '/' && r.v.length > 2) return `${all.s} için bir yazı kalıbı hazırlar`; if (r.k === 'num' || r.k === 'un' && r.op === '-' && r.x.k === 'num' || r.k === 'str' || nil(r) || yes(r)) { const n = np(r); return one ? `${acc(one)} ${empty(r) || nil(r) ? 'boş' : n.s} yapar` : calc; } if (r.k === 'tpl' || isStr(r)) { const n = np(r); return one && n && n.k === 's' ? `${acc(one)} ${n.s} yapar` : `${one ? one.s + ' için ' : ''}bir metin hazırlar`; }
      if (r.k === 'list' && !r.l.length || r.k === 'obj' && !r.l.length) return `${all.s} için boş bir ${r.k === 'list' ? 'liste' : 'kayıt'} açar`; if ((r.k === 'new' || r.k === 'call' && r.f.k === 'id') && !r.l.length && !target(r)) { const m = r.k === 'new' ? r.n : oneOf(r); if (Object.hasOwn(MADE, m)) return `${all.s} için ${MADE[m]} açar`; } if (r.k === 'new' && Object.hasOwn(MADE, r.n) && r.l.length) { const n = short(np(r.l[0]), 44); return n ? called(`${n.s} ile yeni bir ${MADE[r.n].replace('boş bir ', '')} yapar`, tail) : `${all.s} için ${MADE[r.n].replace('boş', 'yeni')} yapar`; }
      if (r.k === 'if') { const c = cond(r.c), a = np(open(r.a)), b = np(open(r.b)); if (one && c && a && b) { const s = `${told(c)} ${self(one)} ${a.s} olur, değilse ${b.s} olur`; if (bare(s).length < 125) return s; } return c && one && bare(told(c)).length < 70 ? `${acc(one)} şuna göre seçer: ${told(c, 2)}` : calc; }
      if (r.k === 'bin' && (or(r) || r.op === '??')) { const f = flat(r, r.op).map(np); if (f.every(Boolean) && f.length < 4 && bare(f.map(n => n.s).join()).length < 90) return called(`${acc(f[0])} alır, o yoksa ${f.slice(1).map(acc).join(', o da yoksa ')}`, tail); return calc; }
      if (r.k === 'list' && r.l.length && r.l[0].k !== 'comp') { const n = np(r); return n ? called(n.k === 'p' ? `${n.s} ile bir liste yapar` : `${acc(n)} hazırlar`, tail) : calc; } if (r.k === 'obj') { const n = np(r); return n ? called(`${acc(n)} ${/kopyası$/.test(n.s) ? 'çıkarır' : 'bir araya getirir'}`, tail) : calc; } if (r.k === 'bin' && Object.hasOwn(MATH, r.op) && !and(r)) { const n = np(r); return n && n.sum ? called(`${n.s} hesaplar`, tail, 'sonuca') : calc; }
      if (r.k === 'bin' && and(r) && !asks(r.b)) { const c = cond(r.a), s = act(r.b), n = s ? null : short(np(r.b), 60), u = c && (s || n) ? `${told(c)} ${s || acc(n) + ' alır'}` : ''; return u && bare(u).length < 130 ? called(u, tail, s ? 'sonuca' : 'buna', field) : calc; }
      if (r.k === 'bin' || r.k === 'un' && r.op === '!') { const c = cond(r); if (c && bare(told(c, 2)).length < 100) return called(`${told(c, 2)} diye bakar`, tail, 'cevaba', field); return calc; }
      if (['call', 'new', 'comp', 'list'].includes(r.k)) { const s = act(r); if (s && bare(s).length < 105) return called(s, tail, r.k !== 'call' ? 'buna' : / bakar$/.test(s) ? 'cevaba' : 'sonuca', field); } if (r.k === 'set') return calc;
      const n = short(np(open(r)), 70); return n ? field ? `${acc(one)} ${n.s} yapar` : called(`${acc(n)} alır`, tail) : calc;
    }
    const giver = x => { const g = target(x); if (g) return !Read.gives || !!Read.gives(g); const r = find(x); return !r || !!r.n; }; // çağrının verdiği bir sonuç var mı
    const FIELD = { textContent: 'yazısı', innerText: 'yazısı', innerHTML: 'içeriği', outerHTML: 'içeriği', className: 'görünümü', cssText: 'görünümü' };
    function putField(x, r) { // ekran parçalarının bilinen alanları: hidden, textContent, onclick
      const n = x.k === 'dot' && np(x.o); if (!n || bare(n.s).length > 44) return ''; if (/^(hidden|disabled)$/.test(x.p) && yes(r)) return `${acc(n)} ${x.p === 'hidden' ? /^t/i.test(r.v) ? 'gizler' : 'gösterir' : /^t/i.test(r.v) ? 'kullanıma kapatır' : 'kullanıma açar'}`; const e = /^on([a-z]+)$/.exec(x.p); if (e && Object.hasOwn(EVENT, e[1]) && !nil(r)) return `${n.s === 'window' ? 'sayfa' : n.s} ${EVENT[e[1]]} yapılacak ${r.f ? link(r.f, 'işi') : 'işi'} belirler`;
      if (!Object.hasOwn(FIELD, x.p)) return ''; const f = t(`${gen(n)} ${FIELD[x.p]}`, true), y = empty(r) ? p('boş') : short(np(r), 60); return y ? /^hazırlanan/.test(y.s) ? `${gen(n)} içine ${acc(y)} koyar` : `${acc(f)} ${y.s} yapar` : `${acc(f)} yeniden yazar`;
    }
    const asks = x => x.k === 'bin' && (SIGN[x.op] || /^[!=]==?$/.test(x.op) || /is$|in$/.test(x.op)) || x.k === 'un' && x.op === '!' || x.k === 'call' && !!test(x) || x.k === 'bin' && (and(x) || or(x)) && asks(x.a) && asks(x.b);
    const rest = n => { // cümleye sığmayan işler yine tıklanabilsin
      const l = [...new Set(calls.filter(c => c.to && !used.has(c.to)).map(c => c.to))], c = n.fns.filter(g => !used.has(g)), o = l.slice(0, 5).map(g => goTo(g, g.kind === 'ctor' && g.cls || g.name)); if (l.length > 5) o.push(`${l.length - 5} iş daha`); return (o.length ? ` (bunun için ${listed(o)})` : '') + (c.length && !n.fns.every(g => used.has(g)) ? ` (${goTo(c[0], 'içini aç')})` : '');
    };
    const done = (n, s) => dress(up(s) + rest(n));

    /* ---------- dışarıya verilenler ---------- */
    const TAG = { 'sırayla ver': 'sırayla verir', 'arka planda başlat': 'arka planda başlatır', 'çıkarken çalıştır': 'çıkarken yapar', bekle: 'bekler', 'bekle ve al': 'bekler ve alır', 'kanala gönder': 'kanala gönderir', 'kontrol et': 'şart koşar', hazırla: 'yer açar', 'ekrana çiz': 'sayfaya yazar', 'ekrana yaz': 'ekrana yazar', 'girdi al': 'kullanıcıdan bilgi alır', sil: 'siler', dinle: 'olunca çalışacak işi bağlar', yap: 'yapar', sakla: 'saklar', 'devam et': 'devam eder' };
    function sentence(n) {
      const s = X.step(n), q = s.at || {}, tree = (a, b) => R.tree(a, b, n.fns); if (q.L) {
        if (s.tag === 'dinle') { const a = np(tree(...q.L)); return `${a ? a.s + ' ' : ''}olunca yapılacak ${n.fns.length ? link(n.fns[0], 'işi') : 'işi'} belirler`; } if (s.tag === 'girdi al') { const l = R.items(...q.L).map(np).filter(Boolean); return `kullanıcıdan bilgi alır${l.length ? `, buna ${listed(l.map(y => y.s))} der` : ''}`; }
        let L = R.items(...q.L, n.fns); if (lg.cpp && q.L[0] > n.i && id(q.L[0] - 1) && L[0]?.k === 'idx') L = [L[0].o]; /* char ad[8] = … */ if (lg.go && L.length > 1) L = L.filter(x => x.v !== 'err'); const r = tree(...q.R); return put(L, r, q.op);
      }
      if (s.tag === 'yap' && lg.cpp && q.j > q.i + 3 && V(q.j - 1) === ']') { let e = q.j - 1; while (V(e) === ']' && X.M[e] > q.i) e = X.M[e] - 1; if (id(e) && e > q.i) return `${keyName(V(e))} için yer açar`; }
      const x = q.i != null ? tree(q.i, q.j) : null;
      switch (s.tag) {
        case 'bir artır': case 'bir azalt': { const y = x && np(x.k === 'un' ? x.x : x); return y ? `${acc(y)} bir ${s.tag === 'bir artır' ? 'artırır' : 'azaltır'}` : 'sayacı değiştirir'; }
        case 'ekrana yaz': { let l = x?.k === 'call' ? x.l : x?.k === 'bin' && x.op === '<<' ? flat(x, '<<').slice(1).filter(y => !/^(endl|flush)$/.test(y.v || '')) : q.i != null ? R.segs(q.i, q.j).map(([a, b]) => tree(a, b)) : []; if (/printf$/i.test(oneOf(x || {})) && l.length > 1 && l[0]?.k === 'str') l = [l[0], ...l.slice(1)]; l = l.filter(y => !(y && y.k === 'str' && !/[\p{L}\p{N}]/u.test(y.v.replace(/\\[nrt]/g, '')))); const w = l.map(y => y && np(y)); let k = w.filter(Boolean); const lead = l[0] && isStr(l[0]) && w[0]; if (lead && (/…/.test(lead.s) || bare(k.map(y => y.s).join(', ')).length >= 90)) k = [lead]; /* biçim yazısı varsa araya girecekler sayılmaz */ if (!l.length) return 'ekrana boş satır yazar'; return k.length && bare(k.map(y => y.s).join(', ')).length < 90 ? `ekrana yazar: ${listed(k.map(y => y.s))}` : 'ekrana bir metin yazar'; }
        case 'girdi al': return 'kullanıcıdan bilgi alır'; case 'sil': { const y = x && np(x.k === 'un' ? x.x : x.k === 'call' && x.l[0] ? x.l[0] : x); return y ? `${acc(y)} siler` : 'bir değeri siler'; }
        case 'sırayla ver': { const y = x && np(x); return y ? `sıradaki değer olarak ${acc(y)} verir` : 'sıradaki değeri verir'; } case 'arka planda başlat': case 'çıkarken çalıştır': { const y = x && (act(x) || x.k === 'call' && x.f.k === 'fn' && `${x.f.f ? link(x.f.f, 'küçük bir iş') : 'küçük bir iş'} yapar`); return `${s.tag[0] === 'a' ? 'arka planda' : 'buradan çıkarken'} ${y || 'bir iş yapar'}`; }
        case 'kontrol et': { const c = x && cond(claim(x)); return c ? `${told(c, 2)} diye denetler, uymazsa hata verir` : 'bir şartı denetler'; } case 'hazırla': { const l = q.i != null ? R.items(q.i, q.j).map(np).filter(Boolean) : []; return l.length ? `${listed(l.map(y => y.s))} için yer açar` : 'yer açar'; }
      }
      const y = x && (x.k === 'str' ? 'bir ayar yazısı koyar' : deed(x) || plainId(x) && `${acc(np(x))} okur`); if (y) return y; if (Object.hasOwn(TAG, s.tag) && s.tag !== 'yap') return `${TAG[s.tag]}: ${nm(cut(s.text, 60))}`; const g = calls.find(c => c.to)?.to; return g ? act({ k: 'call', f: { k: 'id', v: g.name }, l: [], at: calls.find(c => c.to).at }) || 'bir iş yapar' : 'küçük bir işlem yapar';
    }
    const step = n => { enter(n); return done(n, sentence(n)); };
    const ask = (n, how) => { enter(n); const x = R.tree(n.a, n.b, n.fns), c = x && cond(x); let s = c && told(c, how); if (!s || bare(s).length > 150) { used = new Set; const r = X.cond(n); s = r.length < 60 ? `${nm(r)} ${['ise', 'iken', 'doğru mu'][how]}` : ['şart uyuyorsa', 'şart uydukça', 'şart uyuyor mu'][how]; } return dress((how === 2 ? up(s) : s) + rest(n)); };
    function loop(n) {
      enter(n); const { a, b } = n, out = s => dress(up(s) + rest(n)), endless = 'durdurulana kadar tekrarlar'; if (n.kind === 'macro') return out(`${nm(cut(X.raw(a, b), 50))} için tekrarlar`); const inner = x => x?.k !== 'call' ? x : x.f.k === 'dot' && !x.l.length && /^(values|items|entries|ToList|ToArray|iteritems)$/.test(x.f.p) ? x.f.o : /^(Object\.(values|entries)|list|sorted|reversed|iter|tuple)$/.test(plainId(x.f) ? pathOf(x.f) : '') && x.l.length ? x.l[0] : x, every = (x0, v) => { const x = inner(x0), n = x && short(np(x), 64); return `${n ? n.s : 'liste'} içindeki her ${v || 'öğe'} için sırayla`; };
      const vars = (s, e) => { const l = []; for (let i = s; i < e; i++) if (id(i) && !/^(const|let|var|auto|final|_|in|of)$/.test(V(i)) && V(i + 1) !== ':') l.push(V(i).replace(/^\$/, '')); return listed((lg.cs || lg.java || lg.cpp ? V(s) === '(' || V(e - 1) === ']' ? l : l.slice(-1) : l).slice(0, 3).map(v => keyName(v))); };
      if (n.kind === 'each') return out(every(R.tree(a, b), n.vars[0] && keyName(n.vars[0]))); if (n.kind === 'while' || n.kind === 'do') { if (a >= b) return out(endless); const x = R.tree(a, b, n.fns), c = x && cond(x); if (x && (yes(x) && /^t/i.test(x.v) || x.v === '1')) return out(endless); const s = c && told(c, 1); return out((n.kind === 'do' ? 'önce yapar, sonra ' : '') + (s && bare(s).length < 130 ? s : 'şart uydukça') + ' tekrarlar'); }
      const semi = R.segs(a, b, ';'); if (R.at(a, b, ';') < 0) { const go = R.at(a, b, 'range'); if (lg.go && go >= 0) { const x = R.tree(go + 1, b); return out(x?.k === 'num' ? `${x.v} kez tekrarlar` : every(x, vars(a, go))); } const php = lg.php ? R.at(a, b, 'as') : -1, m = php > 0 ? php : R.at(a, b, 'of', 'in', ...(lg.js ? [] : [':'])); if (m < 0) return a >= b ? out(endless) : dress(up(nm(cut(X.raw(a, b), 60)) + ' için tekrarlar')); const s = php > 0 ? [m + 1, b] : [a, m], y = php > 0 ? [a, m] : [m + 1, b], x = R.tree(...y, n.fns);
        if (lg.py && x?.k === 'call' && x.f.v === 'range') { const l = x.l.map(np); if (l.every(Boolean)) return out(l.length === 1 ? `${V(a) === '_' ? '' : `${vars(...s)} sayarak `}${l[0].s} kez tekrarlar` : `${vars(...s)}, ${l[0].s} ile ${l[1].s} arasında ilerledikçe`); } if (lg.py && x?.k === 'call' && x.f.v === 'enumerate') return out(every(x.l[0], vars(...s))); return out(every(x, vars(...s))); }
      const c0 = R.at(a, b, ';'), c1 = R.at(c0 + 1, b, ';'), c = c1 > 0 ? R.tree(c0 + 1, c1) : null, down = /--|-=/.test(X.raw(Math.max(c1, a), b)); if (!c) return out(endless); const i = c.k === 'bin' && SIGN[c.op] && c.a.k === 'id' ? c.a.v : ''; if (i && !down) { const w = size(c.b), from = new RegExp(`${i.replace(/\$/g, '\\$')}\\s*:?=\\s*([^,;]+)`).exec(X.raw(a, c0))?.[1]?.trim(); if (w && from === '0') return out(`${w.s} içindeki her öğe için sırayla`); const e = short(np(c.b), 50); if (from === '0' && e) return out(`${nm(i)} sayarak ${e.s} kez tekrarlar`); if (e && from && from.length < 12) return out(`${nm(i)}, ${nm(from)} ile ${e.s} arasında ilerledikçe`); }
      const s = cond(c); return out(s && bare(told(s, 1)).length < 120 ? `${told(s, 1)} tekrarlar` : 'şart uydukça tekrarlar');
    }
    function gives(n) { // return: {verb: "ürünü bulur"} ya da {noun: "toplam"}
      enter(n); if (n.k === 'throw') { const r = X.ret(n); const bareErr = /^(?:new )?([A-Z]\w+)(?:\(\))?$/.exec(r.text || ''); if (bareErr) return { noun: /NotImplemented|Unsupported/.test(bareErr[1]) ? 'bu iş burada hazır değil' : nm(bareErr[1]) }; return { noun: r.text && /["'`]|^[A-Z]\w+\(/.test(r.text) ? `“${cut(r.text.replace(/^["'`]|["'`]$/g, ''), 80)}”` : r.text }; } const x = R.tree(n.a, n.j, n.fns); if (!x) return { noun: '' };
      if (x.k === 'obj' && x.l.length) { const l = x.l.filter(y => y.key), w = l.slice(0, 4).map(y => { const v = y.x && ['num', 'str'].includes(y.x.k) || y.x?.k === 'id' && (nil(y.x) || yes(y.x)) ? np(y.x) : null; return keyName(y.key) + (v ? ' ' + (empty(y.x) ? 'boş' : v.s) : ''); }); if (l.length) return { noun: listed(l.length > 4 ? [...w, `${l.length - 4} bilgi daha`] : w) }; }
      if (x.k === 'jsx') return { noun: '', draws: 1 }; const v = ['call', 'comp'].includes(x.k) || x.k === 'list' && x.l[0]?.k === 'comp' ? !(x.k === 'call' && test(x)) && act(x) : x.k === 'if' || x.k === 'bin' && (and(x) || or(x)) && [x.a, x.b].some(y => y.k === 'call' && target(y)) && !asks(x) ? null : null; if (v && bare(v).length < 120) return { verb: v, mute: x.k === 'call' && !giver(x) };
      if (x.k === 'id' && tr(x.v) === 'sonuç') return { verb: 'sonucu verir', mute: 1 }; if (asks(x)) { const c = cond(x); if (c && bare(told(c, 2)).length < 120) return { noun: `${told(c, 2)}, evet ya da hayır` }; } used = new Set; const y = np0(x); return { noun: y && bare(y.s).length < 130 ? y.s.replace(/^hazırlanan metin$/, 'hazırladığı metin') : (used = new Set, '') };
    }
    const ret = (n, last) => { // last: işin en son satırı; "burada biter" denmez
      if (n.k === 'return' && n.a >= n.j) return 'burada biter'; const g = gives(n), end = s => dress(s + rest(n)); if (n.k === 'throw') return end(g.noun ? `hata verir: ${g.noun}` : 'hata verir'); if (n.stop) return end('programı bitirir'); if (g.draws) { const c = [...new Set(calls.filter(x => x.jsx && x.to).map(x => x.to))]; return end(`ekrana çizer${c.length ? ': ' + listed(c.slice(0, 5).map(x => link(x))) : ''}`); }
      if (g.verb) return end(g.mute ? `${g.verb}${last ? '' : ' ve biter'}` : `${g.verb}, sonucu verir${last ? '' : ' ve biter'}`); return end(g.noun ? `${last ? '' : 'burada biter, '}sonuç: ${g.noun}` : last ? 'hesapladığı sonucu verir' : 'burada biter, hesapladığı sonucu verir');
    };
    const pick = n => { enter(n); if (n.sel || n.a >= n.b || R.tree(n.a, n.b)?.v === 'true') return dress(X.pick(n)); const x = np(R.tree(n.a, n.b, n.fns)); return dress((x ? up(`${acc(x)} şunlarla karşılaştırır:`) : esc(X.pick(n))) + rest(n)); };
    const label = (n, l) => { if (!l || n.sel) return dress(X.label(n, l)); const x = np(R.tree(l[0], l[1])); return x && x.k !== 't' ? dress(x.s) : dress(nm(X.label(n, l))); };
    const scope = n => { enter(n); if (n.tag === 'kullan ve kapat' && n.b > n.a) { // with open(p) as f: / using (var f = …)
      const o = R.segs(n.a, n.b).map(([a, b]) => { const w = lg.py ? R.at(a, b, 'as') : -1, x = R.tree(a, w > 0 ? w : b, n.fns), r = x?.k === 'set' ? x.b : x, l = w > 0 ? R.tree(w + 1, b) : null, eq = !x && R.at(a, b, '='), v = eq > 0 ? R.tree(eq + 1, b, n.fns) : r, m = l ? np(l) : eq > 0 && id(eq - 1) ? np({ k: 'id', v: V(eq - 1) }) : null, s = v && (act(v) || (y => y && `${acc(y)} tutar`)(np(v))); return s && (m ? called(s, [m]) : s); });
      if (o.every(Boolean) && bare(o.join()).length < 130) return dress(`${o.join(', ')}, işi bitince bırakır` + rest(n)); used = new Set; } const x = n.b > n.a ? R.items(n.a, n.b).map(y => y.k === 'set' ? np(y.b) : np(y)).filter(Boolean) : [], s = listed(x.map(y => y.s)) || nm(cut(X.raw(n.a, n.b), 50)); return dress((n.tag === 'kullan ve kapat' ? `${s} açar, işi bitince kapatır` : n.tag === 'kilitle' ? `${s} başkasına kapalıyken` : n.b > n.a ? `${n.tag}: ${s}` : n.tag) + rest(n)); };
    /* peş peşe gelince tek satırda toplanabilen hazırlık: yalnız yeni bir ada değer koyan, projeden iş çağırmayan adım */
    const quiet = n => { const s = X.step(n), q = s.at; if (s.tag === 'hazırla' && !q.L && !n.calls.length) { const l = R.items(q.i, q.j).filter(x => x.k === 'id').map(x => x.v); return l.length ? l : null; } if (!q?.L || q.op !== '=' && q.op !== ':=' || n.calls.some(c => c.to) || n.fns.some(g => g.cb)) return null; const l = R.items(...q.L, n.fns).flatMap(x => x.k === 'obj' ? x.l.map(y => y.x?.k === 'set' ? y.x.a : y.x?.k === 'id' ? y.x : { k: 'id', v: y.key }) : x.k === 'list' ? x.l : [x]).map(x => x.k === 'set' ? x.a : x); return l.length && l.every(x => x.k === 'id' && x.v && !x.own) ? l.map(x => x.v) : null; };
    const defs = l => { const [f] = l, e = l.length === 1 && /^(.+)\.on([a-z]+)$/.exec(f.name), a = l.map(g => goTo(g, g.name)); return dress(e && Object.hasOwn(EVENT, e[2]) ? `${/^(window|document)$/.test(e[1]) ? 'sayfa' : nm(e[1])} ${EVENT[e[2]]} yapılacak ${goTo(f, 'işi')} belirler` : `${listed(a)} işini tanımlar`); }; // def: iç fonksiyon tanımı
    return { X, step, ask, loop, ret, pick, label, scope, quiet, defs, name: v => dress(keyName(v)), listed: l => listed(l) };
  }
  return { of, dress, bare, up };
})();
