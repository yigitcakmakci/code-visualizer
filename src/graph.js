/* Kutuları soldan sağa katmanlara dizer: kullanan solda, kullanılan sağda. */
function layoutGraph(nodes, edges, viewW, down) { // nodes:[{w,h,key}] edges:[{a,b}] -> {w,h,gridY}; down: yukarıdan aşağı
  const GY = 20, on = new Set; for (const e of edges) { on.add(e.a); on.add(e.b); }
  const N = nodes.filter(n => on.has(n)), loose = nodes.filter(n => !on.has(n));
  if (down) for (const n of N) [n.w, n.h] = [n.h, n.w];
  for (const n of N) { n.o = []; n.i = []; n.st = 0; n.r = 0; }
  for (const e of edges) e.rev = false;
  for (const e of edges) { e.a.o.push(e); e.b.i.push(e); }

  // döngüsel bağları ters çevir
  const visit = root => { const st = [[root, 0]]; root.st = 1; while (st.length) { const f = st[st.length - 1], e = f[0].o[f[1]++]; if (!e) { f[0].st = 2; st.pop(); continue; } if (e.b.st === 1) e.rev = true; else if (!e.b.st) { e.b.st = 1; st.push([e.b, 0]); } } };
  [...N].sort((a, b) => a.i.length - b.i.length || b.o.length - a.o.length).forEach(n => { if (!n.st) visit(n); });
  const S = e => e.rev ? e.b : e.a, D = e => e.rev ? e.a : e.b;
  for (let c = 0, ch = true; ch && c < N.length + 2; c++) { ch = false; for (const e of edges) if (D(e).r < S(e).r + 1) { D(e).r = S(e).r + 1; ch = true; } }
  for (const n of N) { const outs = edges.filter(e => S(e) === n); if (outs.length && !edges.some(e => D(e) === n)) n.r = Math.min(...outs.map(e => D(e).r)) - 1; }

  // kalabalık katmanları birden çok sütuna böl
  const maxCol = Math.max(5, Math.min(9, Math.ceil(Math.sqrt(N.length) * 1.3))), cols = [], ranks = [...new Set(N.map(n => n.r))].sort((a, b) => a - b);
  for (const r of ranks) { const l = N.filter(n => n.r === r).sort((a, b) => a.key < b.key ? -1 : 1), k = Math.ceil(l.length / maxCol), sz = Math.ceil(l.length / k); for (let i = 0; i < k; i++) cols.push(l.slice(i * sz, (i + 1) * sz)); }
  cols.forEach((c, i) => c.forEach(n => n.c = i));

  // uzun bağlar için ara duraklar
  for (const e of edges) { const a = S(e), b = D(e); e.path = [a]; if (edges.length < 900) for (let c = a.c + 1; c < b.c; c++) { const d = { dummy: 1, h: 6, w: 0, c, key: '~' }; cols[c].push(d); e.path.push(d); } e.path.push(b); }
  const up = new Map, dn = new Map, link = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
  for (const e of edges) for (let i = 0; i + 1 < e.path.length; i++) { link(dn, e.path[i], e.path[i + 1]); link(up, e.path[i + 1], e.path[i]); }
  const pos = c => c.forEach((n, i) => n.p = i); cols.forEach(pos);
  const sweep = (c, m) => { for (const n of c) { const l = m.get(n); n.bc = l ? l.reduce((s, x) => s + (x.p + .5) / cols[x.c].length, 0) / l.length : (n.p + .5) / c.length; } c.sort((a, b) => a.bc - b.bc); pos(c); };
  for (let k = 0; k < 8; k++) { for (let i = 1; i < cols.length; i++) sweep(cols[i], up); for (let i = cols.length - 2; i >= 0; i--) sweep(cols[i], dn); }

  // dikey konumlar
  for (const c of cols) { let y = 0; for (const n of c) { n.y = y; y += n.h + (n.dummy ? 10 : GY); } c.forEach(n => n.y -= y / 2); }
  const relax = (c, m) => {
    const want = c.map(n => { const l = m.get(n); return l ? l.reduce((s, x) => s + x.y + x.h / 2, 0) / l.length - n.h / 2 : n.y; }); let y = -1e9; const got = c.map((n, i) => { const v = Math.max(want[i], y); y = v + n.h + (n.dummy ? 10 : GY); return v; });
    const d = got.reduce((s, v, i) => s + v - want[i], 0) / (c.length || 1); c.forEach((n, i) => n.y = got[i] - d);
  };
  for (let k = 0; k < 6; k++) { for (let i = 1; i < cols.length; i++) relax(cols[i], up); for (let i = cols.length - 2; i >= 0; i--) relax(cols[i], dn); }

  // bütün sütunlarda boş kalan şeritleri daralt
  const all = cols.flat().sort((a, b) => a.y - b.y); let low = all.length ? all[0].y : 0, cutY = 0;
  for (const n of all) { const y = n.y - cutY; if (y - low > GY * 2) cutY += y - low - GY * 1.6; n.y -= cutY; low = Math.max(low, n.y + n.h); }

  let x = 0, top = Infinity, bot = 0; cols.forEach((c, i) => { const w = Math.max(0, ...c.map(n => n.w)), cross = edges.filter(e => e.path[0].c <= i && e.path[e.path.length - 1].c > i).length; c.forEach(n => { n.x = x; n.cw = w; top = Math.min(top, n.y); }); x += w + (i < cols.length - 1 ? 78 + Math.min(80, cross * 4) : 0); });
  if (top === Infinity) top = 0; for (const c of cols) for (const n of c) { n.y -= top; bot = Math.max(bot, n.y + n.h); }

  // bağların kutulara değdiği noktaları yay
  const mid = n => n.y + n.h / 2, spread = (l, n, other, set) => { l.sort((a, b) => mid(other(a)) - mid(other(b))); const g = Math.min(10, (n.h - 18) / Math.max(1, l.length)); l.forEach((e, i) => set(e, mid(n) + (i - (l.length - 1) / 2) * g)); };
  for (const n of N) { spread(edges.filter(e => S(e) === n), n, e => e.path[1], (e, y) => e.y1 = y); spread(edges.filter(e => D(e) === n), n, e => e.path[e.path.length - 2], (e, y) => e.y2 = y); }
  for (const e of edges) {
    const pts = [], P = e.path; pts.push([P[0].x + P[0].w, e.y1]);
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], xa = a.x + (a.dummy ? a.cw : a.w), ya = i ? mid(a) : e.y1, yb = i + 2 === P.length ? e.y2 : mid(b), xr = a.x + a.cw; if (i) pts.push([xa, ya]); pts.push([xr + 18, ya], [b.x - 24, yb], [b.x, yb]); }
    e.pts = e.rev ? pts.reverse() : pts;
  }
  if (down) {
    for (const n of N) { [n.w, n.h] = [n.h, n.w]; [n.x, n.y] = [n.y, n.x]; }
    for (const e of edges) e.pts = e.pts.map(([a, b]) => [b, a]);
    [x, bot] = [bot, x];
  }

  // bağı olmayanlar altta ızgara
  let w = Math.max(0, x), h = bot, gridY = 0;
  if (loose.length) { const cw = Math.max(...loose.map(n => n.w)) + 20, k = Math.max(1, Math.min(loose.length, Math.floor((Math.max(w, Math.min(viewW, 1300)) + 20) / cw))); let y = N.length ? bot + 78 : 0; gridY = N.length ? bot + 50 : -1; for (let i = 0; i < loose.length; i += k) { const row = loose.slice(i, i + k); row.forEach((n, j) => { n.x = j * cw; n.y = y; }); y += Math.max(...row.map(n => n.h)) + 20; } h = y - 20; w = Math.max(w, k * cw - 20); }
  return { w, h, gridY };
}

/* köşeleri yuvarlatılmış hat */
function roundPath(p, r = 10) {
  p = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > .5); if (p.length < 2) return '';
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[i - 1], p[i], p[i + 1]], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, l1 / 2, l2 / 2); d += `L${b[0] + (a[0] - b[0]) / l1 * k} ${b[1] + (a[1] - b[1]) / l1 * k}Q${b[0]} ${b[1]} ${b[0] + (c[0] - b[0]) / l2 * k} ${b[1] + (c[1] - b[1]) / l2 * k}`; }
  const z = p[p.length - 1]; return d + `L${z[0]} ${z[1]}`;
}
function arrowHead(p, s = 7) { const b = p[p.length - 1]; let i = p.length - 2; while (i > 0 && Math.hypot(b[0] - p[i][0], b[1] - p[i][1]) < 1) i--; const a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; return `M${b[0]} ${b[1]}L${b[0] - u * s * 1.5 - v * s} ${b[1] - v * s * 1.5 + u * s}L${b[0] - u * s * 1.5 + v * s} ${b[1] - v * s * 1.5 - u * s}Z`; }
