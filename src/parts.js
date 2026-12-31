/* Büyük dosyanın içini bölümlere ayırır; yüzlerce fonksiyon bir anda görünmesin, önce bölümler görünsün.
   Önce kodu yazanın koyduğu başlıklara bakılır, yoksa sınıflara, o da yoksa birbirini çağıran kümelere. */
const Parts = (() => {
  const MANY = 30, up = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
  function of(m) { // [{m, name, say, fns, set}]; küçük dosyada null
    if (m.parts !== undefined) return m.parts; m.parts = null; const l = m.show.filter(f => f.kind !== 'top'); if (l.length <= MANY) return null;
    const ok = g => g && g.length > 2 && Math.max(...g.map(p => p.fns.length)) <= l.length * .75, g = [byBars, byClass, byCalls].map(f => () => f(m, l)).reduce((a, f) => a || (g => ok(g) && g)(f()), null); if (!g) return null;
    const seen = new Map; return m.parts = g.map((p, i) => { const n = seen.get(p.name) || 0; seen.set(p.name, n + 1); return { ...p, name: p.name + (n ? ` (${n + 1})` : ''), m, i, set: new Set(p.fns) }; });
  }
  function byBars(m, l) { // "---- klasör okuma ----" gibi başlıklar
    if (!m.files.some(f => f.bars?.length > 1)) return null; const g = new Map, first = { name: 'Baştaki işler', say: '' };
    for (const f of l) { const b = f.file.bars?.filter(b => b.l <= f.l1).pop() || first; if (!g.has(b)) g.set(b, []); g.get(b).push(f); }
    const out = [...g].map(([b, fns]) => { const [, n, s] = /^(?:\d+[).]\s*)?([^:]{3,46}?)\s*:\s+(\S.*)$/.exec(b.name) || [, b.name.replace(/^\d+[).]\s*/, ''), b.say || '']; return { name: cut(up(n), 44), say: s ? up(s) : '', fns }; });
    while (out.length > 16) { let k = 1; for (let i = 1; i < out.length; i++) if (out[i].fns.length < out[k].fns.length) k = i; out[k - 1].fns.push(...out[k].fns); out.splice(k, 1); } return out;
  }
  function byClass(m, l) { const g = new Map; for (const f of l) { if (!g.has(f.cls)) g.set(f.cls, []); g.get(f.cls).push(f); } const small = [...g].filter(([c, x]) => c && x.length < 2); if (g.size - small.length > 16) return null; return [...g].map(([c, fns]) => ({ name: c || 'Sınıf dışındakiler', say: c && m.types.find(t => t.name === c)?.doc || '', fns })); }
  function byCalls(m, l) { // en önemli işlerin çevresinde toplanan kümeler
    const on = new Set(l), max = Math.max(3, Math.min(10, Math.round(l.length / 15))), cap = Math.ceil(l.length / max * 1.8), near = f => [...f.out.keys(), ...f.in.keys()].map(Story.host).filter(x => on.has(x)), hubs = [];
    for (const f of [...l].sort((a, b) => Story.weighFn(b) - Story.weighFn(a))) { if (hubs.length === max) break; const by = [...f.in.keys()].map(Story.host).filter(x => on.has(x)); if (!(by.length === 1 && hubs.includes(by[0]))) hubs.push(f); }
    const at = new Map(hubs.map(h => [h, h])), n = new Map(hubs.map(h => [h, 1])), q = [...hubs]; for (let i = 0; i < q.length; i++) { const h = at.get(q[i]); for (const x of near(q[i])) if (!at.has(x) && n.get(h) < cap) { at.set(x, h); n.set(h, n.get(h) + 1); q.push(x); } }
    for (const f of l) if (!at.has(f)) { const h = hubs.filter(h => h.file === f.file).sort((a, b) => Math.abs(a.l1 - f.l1) - Math.abs(b.l1 - f.l1))[0] || hubs[0]; at.set(f, h); } return hubs.sort((a, b) => a.s - b.s).map(h => ({ name: (h.cls && (h.kind === 'ctor' || /^__\w+__$/.test(h.name)) ? h.cls : h.name) + ' ve çevresi', say: Read.headline(h), fns: l.filter(f => at.get(f) === h) })).filter(p => p.fns.length);
  }
  function ties(p) { // bölümün kullandıkları ve onu kullananlar: öteki bölümler ve dosyalar
    const inn = f => { while (f && !p.set.has(f)) f = f.parent; return !!f; }, home = f => f.file.mod === p.m ? at(p.m, f) : f.file.mod, go = new Map, come = new Map, put = (c, f, n) => { const h = !inn(f) && home(f); if (h) c.set(h, (c.get(h) || 0) + n); };
    for (const f of p.m.fns) if (inn(f)) { for (const [t, n] of f.out) put(go, t, n); for (const [t, n] of f.in) put(come, t, n); } const l = c => [...c].sort((a, b) => b[1] - a[1]).map(x => x[0]); return { go: l(go), come: l(come) };
  }
  const at = (m, f) => { const l = f && of(m); if (!l) return undefined; const h = Story.host(f); return l.find(p => p.set.has(h)); }; // fonksiyonun bölümü
  const say = p => p.say || Story.listed([...p.fns].sort((a, b) => Story.weighFn(b) - Story.weighFn(a)).map(f => f.name), 4), start = p => [...p.fns].sort((a, b) => Story.weighFn(b) - Story.weighFn(a))[0];
  return { of, at, say, start, ties };
})();