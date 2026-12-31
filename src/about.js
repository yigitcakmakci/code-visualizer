/* Projenin kendini tanıtması (README) ve arama: yalnız adlarda değil, ne yaptığını anlatan cümlelerde de arar. */
const About = (() => {
  const README = /^(?:readme|read[_-]me|oku(?:beni)?|beni[_-]?oku)(?:[._-]([a-z]{2}(?:[-_][a-z]{2})?|turkish|turkce|türkçe))?(?:\.(?:md|markdown|mdown|txt|rst|adoc))?$/i, isReadme = p => README.test(baseOf(p)) && p.split('/').length < 3;
  function readmeOf(l) { // en üstteki; Türkçesi varsa o
    const rank = p => { const m = README.exec(baseOf(p)); return p.split('/').length * 10 + (/^(tr|tu)/i.test(m[1] || '') || /oku/i.test(baseOf(p)) ? 0 : m[1] ? 5 : 1); }; return l.filter(f => isReadme(f.path)).sort((a, b) => rank(a.path) - rank(b.path))[0] || null;
  }
  const plain = s => s.replace(/\[?!\[[^\]]*\]\([^)]*\)(\]\([^)]*\))?/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)|\[([^\]]*)\]\[[^\]]*\]/g, '$1$2').replace(/`([^`<]*?)\s*<[^>]*>`_+/g, '$1').replace(/<\/?[a-z][^>]*>/gi, ' ').replace(/(\*\*|__|``?|~~)/g, '').replace(/(^|\s)[*_](\S[^*_]*)[*_](?=\W|$)/g, '$1$2').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/:[a-z_]+:/g, '').replace(/\s+/g, ' ').trim();
  function introOf(src) { // ilk gerçek paragraf: başlık, rozet, liste, tablo ve kod atlanır
    const s = src.replace(/^\uFEFF?---\n[^]*?\n---\n/, '').replace(/<!--[^]*?-->/g, '').replace(/(```|~~~)[^]*?(\1|$)/g, '\n\n').replace(/<(details|table|picture|pre|h1|h2)\b[^]*?<\/\1>/gi, '\n\n').replace(/^.+\n[=~^-]{3,}[ \t]*$/gm, '\n');
    for (const p of s.split(/\n[ \t]*\n/).slice(0, 80)) {
      const l = p.split('\n'); if (/^( {4}|\t)/.test(l[0])) continue; const raw = l.filter(x => !/^\s*(#|\||[-*+]\s|\d+[.)]\s|[-=*_]{3,}\s*$|\.\.|\[[^\]]+\]:)/.test(x)).map(x => x.replace(/^\s*>\s?(\[!\w+\])?/, '')).join(' '), t = plain(raw), links = [...raw.matchAll(/\[([^\]]*)\]\(/g)].reduce((n, m) => n + m[1].length, 0);
      if (t.length < 25 || t.split(' ').length < 4 || links > t.length * .6 || /:$/.test(t) || /^(read this|(other |available )?languages?\b|translations?\b|table of contents|içindekiler|diller\b|copyright|licen[sc]e|lisans|warning\b|uyarı\b|note\b|https?:)/i.test(t)) continue; return short(t, 230);
    } return '';
  }
  function short(t, max) { let o = ''; for (const m of t.matchAll(/[^]+?[.!?](?=\s|$)|[^]+$/g)) { if (o && o.length + m[0].length > max) break; o += m[0]; if (o.length > max * .55) break; } return o.length > max ? Story.brief(o, max) : o.trim(); }
  const tell = (text, from) => text ? { text, from } : null, desc = src => { try { const d = JSON.parse(src).description; return typeof d === 'string' ? d.trim() : ''; } catch { return ''; } };
  /* bu proje ne yapar: README, yoksa package.json, sayfanın tanıtımı ya da başlangıç dosyasının açıklaması */
  function of(P, readme, mats) {
    const a = readme && tell(introOf(readme.src), baseOf(readme.path)); if (a) return a; for (const m of [...mats].filter(m => m.src && /(^|\/)(package|composer)\.json$/.test(m.path)).sort((x, y) => x.path.length - y.path.length).slice(0, 1)) { const d = desc(m.src); if (d.length > 11) return { text: short(d, 230), from: baseOf(m.path) }; }
    for (const f of P.files) if (f.page) { const m = /<meta[^>]+name=["']description["'][^>]*>/i.exec(f.full || ''), d = m && /content=["']([^"']{12,})["']/i.exec(m[0]); if (d) return { text: short(plainText(d[1]), 230), from: baseOf(f.path) }; }
    const e = Read.entry(P), d = e && !e.file.page && Story.docOf(e.file.mod); return d ? { text: short(d, 230), from: baseOf(e.file.path) } : null;
  }

  /* ---------- arama ---------- */
  const low = s => s.toLocaleLowerCase('tr'), flat = s => plainTR(low(s)), parts = s => flat(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1);
  function index(P) {
    if (P.index) return P.index; const out = [], add = (x, name, where, say) => out.push({ x, name: low(name), flat: flat(name), where, say, words: null, test: inTests(where) });
    for (const m of P.mods) { add(m, m.name, m.path, Story.docOf(m) ? Story.first(Story.docOf(m)) : ''); for (const f of m.fns) if (!f.cb && f.kind !== 'top') add(f, f.name, m.path, f.kind === 'act' ? f.press || '' : f.doc ? Story.first(f.doc) : Names.gloss(f)); } for (const m of P.mats || []) add(m, m.name, m.path, m.name === 'package.json' ? 'Projenin kimliği ve komutları' : MAT_WORD[m.kind]); return P.index = out;
  }
  const near = (a, b) => { if (b.startsWith(a)) return 0; if (b.length > 2 && a.length - b.length < 3 && a.startsWith(b)) return 1.5; if (a.length < 4 || b.length < 4) return -1; let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= 4 && i >= Math.max(a.length, Math.min(b.length, a.length + 1)) - 2 ? 1 : -1; }; // "ödeme" ile "ödemeyi", "sipariş" ile "siparişi" aynı söz sayılır
  function find(P, text, max = 14) { // [{x, where, say}], en iyisi önce
    const s = low(text.trim()), z = flat(s), ws = parts(s), out = []; if (!s) return out;
    for (const e of index(P)) {
      let k = e.name === s || e.flat === z ? 0 : e.flat.startsWith(z) ? 1 : e.flat.includes(z) ? 2 : 9, why = '';
      if (k === 9 && ws.length) { e.words ??= [...new Set([...parts(e.say), ...wordsIn(e.x.name).map(flat), ...parts(e.x.name)])]; let sum = 0; for (const w of ws) { const l = e.words.map(b => near(w, b)).filter(n => n >= 0); if (!l.length) { sum = -1; break; } sum += Math.min(...l); } if (sum >= 0) { k = 3 + sum / ws.length + (e.x.kind === 'act' || e.x.show ? 0 : .2); why = e.say; } }
      if (k < 9) out.push([k + (e.test ? 2.5 : 0) + (k < 3 && !e.x.show ? .1 : 0), e, why]);
    }
    return out.sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, max).map(([, e, why]) => ({ x: e.x, where: e.x.show || e.x.users ? dirOf(e.where) : e.x.file.mod.name, say: why || e.say }));
  }
  return { isReadme, readmeOf, introOf, of, find };
})();