/* Kutuları katmanlara dizer ve okları metro hattı gibi çizer:
   her kutudan tek hat çıkar, kendi şeridinde ilerler, hedeflere dallanır. */
function layoutGraph(nodes, edges, viewW, down) { // nodes:[{w,h,key,pw?,cy?}] edges:[{a,b}] -> {w,h,gridY,nets}; down: yukarıdan aşağı; pw/cy: oklar kutuya değil içindeki yuvarlağa değsin
  const GY = 24, LANE = 15, on = new Set; for (const e of edges) { on.add(e.a); on.add(e.b); e.rev = false; }
  const N = nodes.filter(n => on.has(n)), loose = nodes.filter(n => !on.has(n));
  if (down) for (const n of N) [n.w, n.h] = [n.h, n.w];
  for (const n of N) { n.o = []; n.i = []; n.st = 0; n.r = 0; }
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

  // hatlar: aynı kutudan çıkan bütün oklar tek hattır; ters yönlü oklar kendi hattında gider
  const nets = new Map; edges.forEach((e, i) => { const k = e.rev ? 'r' + i : S(e); if (!nets.has(k)) nets.set(k, { src: S(e), a: e.a, edges: [], chain: [], lane: [] }); const t = nets.get(k); t.edges.push(e); e.net = t; });
  const up = new Map, dn = new Map, link = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
  for (const t of nets.values()) {
    const c0 = t.src.c, c1 = Math.max(...t.edges.map(e => D(e).c)); t.chain[c0] = t.src;
    for (let c = c0 + 1; c < c1; c++) { const d = { dummy: 1, h: 8, w: 0, c, key: '~' }; cols[c].push(d); t.chain[c] = d; link(dn, t.chain[c - 1], d); link(up, d, t.chain[c - 1]); }
    for (const e of t.edges) { const p = t.chain[D(e).c - 1]; link(dn, p, D(e)); link(up, D(e), p); }
  }

  // sıralama: kesişmeyi azalt
  const pos = c => c.forEach((n, i) => n.p = i); cols.forEach(pos);
  const sweep = (c, m) => { for (const n of c) { const l = m.get(n); n.bc = l ? l.reduce((s, x) => s + (x.p + .5) / cols[x.c].length, 0) / l.length : (n.p + .5) / c.length; } c.sort((a, b) => a.bc - b.bc); pos(c); };
  for (let k = 0; k < 10; k++) { for (let i = 1; i < cols.length; i++) sweep(cols[i], up); for (let i = cols.length - 2; i >= 0; i--) sweep(cols[i], dn); }

  // dikey konumlar
  const cy = n => !down && n.pw ? n.cy : n.h / 2, mid = n => n.y + cy(n), sep = n => n.h + (n.dummy ? 14 : GY);
  for (const c of cols) { let y = 0; for (const n of c) { n.y = y; y += sep(n); } c.forEach(n => n.y -= y / 2); }
  const relax = (c, m) => {
    const want = c.map(n => { const l = m.get(n); return l ? l.reduce((s, x) => s + mid(x), 0) / l.length - cy(n) : n.y; }); let y = -1e9; const got = c.map((n, i) => { const v = Math.max(want[i], y); y = v + sep(n); return v; });
    const d = got.reduce((s, v, i) => s + v - want[i], 0) / (c.length || 1); c.forEach((n, i) => n.y = got[i] - d);
  };
  for (let k = 0; k < 6; k++) { for (let i = 1; i < cols.length; i++) relax(cols[i], up); for (let i = cols.length - 2; i >= 0; i--) relax(cols[i], dn); }
  const all = cols.flat().sort((a, b) => a.y - b.y); let low = all.length ? all[0].y : 0, cutY = 0; // boş şeritleri daralt
  for (const n of all) { const y = n.y - cutY; if (y - low > GY * 2) cutY += y - low - GY * 1.6; n.y -= cutY; low = Math.max(low, n.y + n.h); }
  let top = Infinity, bot = 0; for (const n of all) top = Math.min(top, n.y); if (top === Infinity) top = 0; for (const n of all) { n.y -= top; bot = Math.max(bot, n.y + n.h); }

  // kutulara değme noktaları ve şeritler
  const avg = l => l.reduce((s, v) => s + v, 0) / (l.length || 1), room = n => !down && n.pw ? n.pw * .7 : n.h - 24;
  const ports = (n, l, set) => { const g = Math.min(20, room(n) / Math.max(1, l.length - 1)); l.forEach((x, i) => set(x, mid(n) + (i - (l.length - 1) / 2) * g)); };
  const outs = new Map, ins = new Map; for (const t of nets.values()) link(outs, t.src, t); for (const e of edges) link(ins, D(e), e);
  for (const [n, l] of outs) { l.sort((a, b) => avg(a.edges.map(e => mid(D(e)))) - avg(b.edges.map(e => mid(D(e))))); ports(n, l, (t, y) => t.sy = y); }
  const fromY = e => { const p = e.net.chain[D(e).c - 1]; return p.dummy ? mid(p) : e.net.sy; };
  for (const [n, l] of ins) { l.sort((a, b) => fromY(a) - fromY(b)); ports(n, l, (e, y) => e.ty = y); }
  const gaps = cols.slice(0, -1).map((_, c) => [...nets.values()].filter(t => t.chain[c]).map(t => ({ t, y: () => t.chain[c].dummy ? mid(t.chain[c]) : t.sy, to: () => [...t.edges.filter(e => D(e).c === c + 1).map(e => e.ty), ...(t.chain[c + 1] ? [mid(t.chain[c + 1])] : [])] })));
  const cost = (i, j) => { const a = Math.min(j.sy, ...j.ts), b = Math.max(j.sy, ...j.ts), p = Math.min(i.sy, ...i.ts), q = Math.max(i.sy, ...i.ts); return i.ts.filter(y => y > a - 1 && y < b + 1).length + (j.sy > p - 1 && j.sy < q + 1 ? 1 : 0); }; // i solda, j sağdayken kesişme
  for (let k = 0; k < 3; k++) {
    gaps.forEach((g, c) => { g.forEach(s => { s.sy = s.y(); s.ts = s.to(); }); g.sort((a, b) => a.sy - b.sy); for (let r = 0, ch = true; ch && r < g.length + 2; r++) { ch = false; for (let i = 0; i + 1 < g.length; i++) if (cost(g[i], g[i + 1]) > cost(g[i + 1], g[i])) { [g[i], g[i + 1]] = [g[i + 1], g[i]]; ch = true; } } g.forEach((s, i) => s.t.lane[c] = i); });
    for (const [n, l] of ins) { // yukarıdan gelenlerde sağ şerit üstte, aşağıdan gelenlerde sol şerit üstte: birbirlerini kesmesinler
      const c = n.c - 1, my = mid(n), above = l.filter(e => fromY(e) <= my).sort((a, b) => b.net.lane[c] - a.net.lane[c]), below = l.filter(e => fromY(e) > my).sort((a, b) => a.net.lane[c] - b.net.lane[c]); ports(n, [...above, ...below], (e, y) => e.ty = y);
    }
  }

  // iki ayrı hat aynı çizgide üst üste binmesin: gelen ucu biraz kaydır
  gaps.forEach((g, c) => {
    const stubs = g.map(s => ({ y: s.y(), l: s.t.lane[c], t: s.t })), hit = (t, y) => stubs.some(q => q.t !== t && q.l > t.lane[c] && Math.abs(q.y - y) < 7), move = (t, y, ok) => { if (hit(t, y)) for (const d of [8, -8, 14, -14, 20, -20, 28, -28]) if (!hit(t, y + d) && ok(y + d)) return d; return 0; };
    for (const { t } of g) {
      for (const e of t.edges) if (D(e).c === c + 1) { const n = D(e), l = ins.get(n); e.ty += move(t, e.ty, y => Math.abs(y - mid(n)) <= room(n) / 2 + 2 && l.every(o => o === e || Math.abs(o.ty - y) > 8)); }
      const d = t.chain[c + 1]; if (d) d.y += move(t, mid(d), y => cols[c + 1].every(n => n === d || y < n.y - 6 || y > n.y + n.h + 6));
    }
  });

  let x = 0; const laneX = [];
  cols.forEach((c, i) => { const w = Math.max(0, ...c.map(n => n.w)); c.forEach(n => n.x = x + (!down && n.pw ? (w - n.w) / 2 : 0)); x += w; if (i < cols.length - 1) { laneX[i] = x + 26; x += 26 + Math.max(0, gaps[i].length - 1) * LANE + 46; } });
  const half = (n, y) => { if (down || !n.pw) return n.w / 2; const r = n.pw / 2; return Math.sqrt(Math.max(0, r * r - (y - mid(n)) ** 2)); };
  for (const e of edges) {
    const t = e.net, a = S(e), b = D(e), p = [[a.x + a.w / 2 + half(a, t.sy), t.sy]]; let y = t.sy;
    for (let c = a.c; c < b.c; c++) { const lx = laneX[c] + t.lane[c] * LANE, ny = c + 1 === b.c ? e.ty : mid(t.chain[c + 1]); if (Math.abs(ny - y) > .5) p.push([lx, y], [lx, ny]); y = ny; }
    p.push([b.x + b.w / 2 - half(b, y), y]); e.pts = e.rev ? p.reverse() : p;
  }
  if (down) {
    for (const n of N) { [n.w, n.h] = [n.h, n.w]; [n.x, n.y] = [n.y, n.x]; }
    for (const e of edges) e.pts = e.pts.map(([a, b]) => [b, a]);
    [x, bot] = [bot, x];
  }

  // bağı olmayanlar altta ızgara
  let w = Math.max(0, x), h = bot, gridY = 0;
  if (loose.length) { const cw = Math.max(...loose.map(n => n.w)) + 24, k = Math.max(1, Math.min(loose.length, Math.floor((Math.max(w, Math.min(viewW, 1300)) + 24) / cw))); let y = N.length ? bot + 86 : 0; gridY = N.length ? bot + 50 : -1; for (let i = 0; i < loose.length; i += k) { const row = loose.slice(i, i + k); row.forEach((n, j) => { n.x = j * cw; n.y = y; }); y += Math.max(...row.map(n => n.h)) + 24; } h = y - 24; w = Math.max(w, k * cw - 24); }
  return { w, h, gridY, nets: [...nets.values()] };
}

/* hat biçimi: r köşe yarıçapı; cut verilirse köşe metrodaki gibi 45 derece kesilir */
function roundPath(p, r = 10, cut = false) {
  p = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > .5); if (p.length < 2) return '';
  const f = v => Math.round(v * 10) / 10; let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, l1 / 2, l2 / 2), q1 = `${f(b[0] + (a[0] - b[0]) / l1 * k)} ${f(b[1] + (a[1] - b[1]) / l1 * k)}`, q2 = `${f(b[0] + (c[0] - b[0]) / l2 * k)} ${f(b[1] + (c[1] - b[1]) / l2 * k)}`;
    d += cut ? `L${q1}L${q2}` : `L${q1}Q${f(b[0])} ${f(b[1])} ${q2}`;
  }
  const z = p[p.length - 1]; return d + `L${f(z[0])} ${f(z[1])}`;
}
function arrowHead(p, s = 7) { const b = p[p.length - 1]; let i = p.length - 2; while (i > 0 && Math.hypot(b[0] - p[i][0], b[1] - p[i][1]) < 1) i--; const a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; return `M${b[0]} ${b[1]}L${b[0] - u * s * 1.5 - v * s} ${b[1] - v * s * 1.5 + u * s}L${b[0] - u * s * 1.5 + v * s} ${b[1] - v * s * 1.5 - u * s}Z`; }
/* hattın ucunu ok başının altında kalacak kadar kısalt */
function trimEnd(p, k) { const b = p[p.length - 1], a = p[p.length - 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(k, l * .6) / l; return [...p.slice(0, -1), [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t]]; }
const pathLen = p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
