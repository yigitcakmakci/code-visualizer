/* Taşınan blokların okları: blokların çevresinden dolaşan yolu bulur.
   Izgara, blok kenarlarından geçen çizgilerden kurulur; en kısa, en az köşeli ve
   başka oklarla en az çakışan yol seçilir (A*). */
class Router {
  constructor(nodes, light) { // nodes: {x,y,w,h, in?:{x,y,w,h}} ; in: okun değeceği iç şekil (blok köşesine göre)
    const lanes = light ? [15, 28] : [15, 27, 39], offs = light ? [0, 16, -16] : [0, 15, -15, 30, -30];
    const px = [], py = [], lx = [], ly = []; this.nodes = nodes;
    for (const n of nodes) {
      const q = n.in || { x: 0, y: 0, w: n.w, h: n.h }, cx = n.x + q.x + q.w / 2, cy = n.y + q.y + q.h / 2, R = q.w / 2, dip = o => n.round ? R - Math.sqrt(Math.max(0, R * R - o * o)) : n.hex ? Math.abs(o) / (q.h / 2) * 20 : 0; n.ports = []; // dip: daire ve altıgen bloklarda ucu kenara kadar uzat
      for (const o of offs) {
        if (Math.abs(o) <= q.h / 2 - 9) { n.ports.push([n.x + n.w, cy + o, 0, n.x + q.x + q.w - dip(o), o], [n.x, cy + o, 2, n.x + q.x + dip(o), o]); py.push(cy + o); }
        if (Math.abs(o) * 1.5 <= q.w / 2 - 14) { const u = o * 1.5; if (!n.noDown) n.ports.push([cx + u, n.y + n.h, 1, n.y + q.y + q.h - dip(u), u]); if (!n.noUp) n.ports.push([cx + u, n.y, 3, n.y + q.y + dip(u), u]); px.push(cx + u); }
      }
      if (!py.length || !px.length) { px.push(cx); py.push(cy); }
      for (const l of lanes) { lx.push(n.x - l, n.x + n.w + l); ly.push(n.y - l, n.y + n.h + l); }
    }
    this.xs = Router.lines(px, lx); this.ys = Router.lines(py, ly); const W = this.W = this.xs.length, H = this.H = this.ys.length, N = W * H;
    this.off = new Uint8Array(N); this.oh = new Int32Array(N); this.ov = new Int32Array(N); this.g = new Float32Array(N * 4); this.from = new Int32Array(N * 4); this.stamp = new Int32Array(N * 4); this.shut = new Int32Array(N * 4); this.run = 0;
    for (const n of nodes) { const a = this.lo(this.xs, n.x - 7), b = this.lo(this.xs, n.x + n.w + 7), c = this.lo(this.ys, n.y - 7), d = this.lo(this.ys, n.y + n.h + 7); for (let j = c; j < d; j++) for (let i = a; i < b; i++) this.off[j * W + i] = 1; }
  }
  static lines(exact, loose) { // kapı çizgileri olduğu gibi kalır; şerit çizgileri birbirine çok yakınsa atılır
    const s = [...new Set(exact.map(v => Math.round(v * 2) / 2))].sort((a, b) => a - b), at = v => { let a = 0, b = s.length; while (a < b) { const m = a + b >> 1; if (s[m] < v) a = m + 1; else b = m; } return a; };
    for (const v of loose) { const r = Math.round(v * 2) / 2, i = at(r); if ((i < s.length && s[i] - r < 6) || (i && r - s[i - 1] < 6)) continue; s.splice(i, 0, r); } return s;
  }
  lo(s, v) { let a = 0, b = s.length; while (a < b) { const m = a + b >> 1; if (s[m] < v) a = m + 1; else b = m; } return a; }
  idx(s, v) { const i = this.lo(s, v - .3); return i < s.length ? i : s.length - 1; }

  claim(e, owner) { // yerinde kalan okların tuttuğu kapılar
    for (const [n, q] of [[e.a, e.pts[0]], [e.b, e.pts[e.pts.length - 1]]]) for (const p of n.ports) if (Math.hypot((p[2] & 1 ? p[0] : p[3]) - q[0], (p[2] & 1 ? p[3] : p[1]) - q[1]) < 12) (n.taken ??= new Map).set(p[2] + '|' + p[4], owner);
  }
  mark(pts, owner) { // çizilmiş bir oku ızgaraya işle
    for (let k = 1; k < pts.length; k++) {
      const [a, b] = [pts[k - 1], pts[k]], flat = Math.abs(a[1] - b[1]) < Math.abs(a[0] - b[0]), o = flat ? 1 : 0, S = flat ? this.xs : this.ys, C = flat ? this.ys : this.xs;
      const i0 = this.lo(S, Math.min(a[1 - o], b[1 - o]) - 1), i1 = this.lo(S, Math.max(a[1 - o], b[1 - o]) + 1), j0 = this.lo(C, a[o] - 5.5), j1 = this.lo(C, a[o] + 5.5), m = flat ? this.oh : this.ov;
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const c = flat ? j * this.W + i : i * this.W + j; if (!m[c]) m[c] = owner; else if (m[c] !== owner) m[c] = -1; }
    }
  }

  find(a, b, owner) { // a: çıkış bloğu, b: varış bloğu -> noktalar
    const { xs, ys, W, H, off, oh, ov, g, from, stamp, shut } = this, run = ++this.run, BEND = 46, CROSS = 26, heap = [], DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
    const push = (f, s) => { let i = heap.length; heap.push([f, s]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
    const used = (n, p) => { const l = n.taken?.get(p[2] + '|' + p[4]); return !l || l === owner ? 0 : 70; };
    const cell = p => { const d = p[2]; let i = this.idx(xs, p[0]), j = this.idx(ys, p[1]); if (d === 0) i = this.lo(xs, p[0] + 8); if (d === 2) i = this.lo(xs, p[0] - 7) - 1; if (d === 1) j = this.lo(ys, p[1] + 8); if (d === 3) j = this.lo(ys, p[1] - 7) - 1; return i < 0 || j < 0 || i >= W || j >= H || off[j * W + i] ? -1 : j * W + i; };
    const gx0 = b.x - 16, gx1 = b.x + b.w + 16, gy0 = b.y - 16, gy1 = b.y + b.h + 16, est = c => { const x = xs[c % W], y = ys[c / W | 0]; return .8 * (Math.max(gx0 - x, 0, x - gx1) + Math.max(gy0 - y, 0, y - gy1)); };
    const goals = new Map; for (const p of b.ports) { const c = cell(p); if (c < 0) continue; const w = used(b, p) + Math.abs(p[4]) * .35; const o = goals.get(c); if (!o) goals.set(c, [[p, w]]); else o.push([p, w]); }
    const open = new Map; for (const p of a.ports) { const c = cell(p); if (c < 0) continue; const s = c * 4 + p[2], w = used(a, p) + Math.abs(p[4]) * .35; if (stamp[s] === run && g[s] <= w) continue; stamp[s] = run; g[s] = w; from[s] = -1; open.set(s, p); push(w + est(c), s); }
    let end = null, endV = Infinity, endP = null, n = 0;
    while (heap.length) {
      const [f, s] = pop(); if (f >= endV) break; if (shut[s] === run) continue; shut[s] = run; if (++n > 60000) break;
      const c = s >> 2, d = s & 3, i = c % W, j = c / W | 0, G = g[s];
      const go = goals.get(c); if (go) for (const [p, w] of go) { const need = (p[2] + 2) & 3, v = G + w + (d === need ? 0 : ((d + 2) & 3) === need ? 400 : BEND); if (v < endV) { endV = v; end = s; endP = p; } }
      for (let k = 0; k < 4; k++) {
        if (k === ((d + 2) & 3)) continue; const i2 = i + DX[k], j2 = j + DY[k]; if (i2 < 0 || j2 < 0 || i2 >= W || j2 >= H) continue; const c2 = j2 * W + i2; if (off[c2]) continue;
        const flat = !(k & 1), len = flat ? Math.abs(xs[i2] - xs[i]) : Math.abs(ys[j2] - ys[j]), mine = flat ? oh : ov, other = flat ? ov : oh, along = mine[c2] && mine[c] && mine[c2] !== owner, same = mine[c2] === owner && mine[c] === owner;
        const v = G + len * (along ? 7 : same ? .8 : 1) + (k === d ? 0 : BEND) + (other[c2] && other[c2] !== owner ? CROSS : 0) + (along ? 24 : 0), s2 = c2 * 4 + k; if (stamp[s2] === run && g[s2] <= v) continue; stamp[s2] = run; g[s2] = v; from[s2] = s; push(v + est(c2), s2);
      }
    }
    if (end == null) return null;
    const pts = []; let s = end, st = end; while (s >= 0) { const c = s >> 2; pts.push([xs[c % W], ys[c / W | 0]]); st = s; s = from[s]; } pts.reverse(); const p = open.get(st);
    const lip = q => q[2] & 1 ? [q[0], q[3]] : [q[3], q[1]]; pts.unshift(lip(p)); pts.push(lip(endP));
    (a.taken ??= new Map).set(p[2] + '|' + p[4], owner); (b.taken ??= new Map).set(endP[2] + '|' + endP[4], owner);
    const out = [pts[0]]; for (let k = 1; k < pts.length - 1; k++) { const o = out[out.length - 1], q = pts[k], r = pts[k + 1]; if (!(Math.abs(o[0] - q[0]) < .6 && Math.abs(q[0] - r[0]) < .6 || Math.abs(o[1] - q[1]) < .6 && Math.abs(q[1] - r[1]) < .6)) out.push(q); } out.push(pts[pts.length - 1]); return out;
  }
}

/* uçtaki birkaç piksellik basamakları düzelt: ok ucu bloğun kenarında azıcık kayar, çizgi dümdüz iner */
function straighten(e, edges) {
  let p = e.pts; const ok = (n, q, o) => { const b = n.in || { x: 0, y: 0, w: n.w, h: n.h }, lo = o ? n.y + b.y : n.x + b.x, len = o ? b.h : b.w; return q[o] > lo + 9 && q[o] < lo + len - 9 && !edges.some(x => x !== e && x.pts && (x.a === n && Math.abs(x.pts[0][o] - q[o]) < 9 && x.a !== e.a || x.b === n && Math.abs(x.pts[x.pts.length - 1][o] - q[o]) < 9)); };
  for (let k = 1; k + 2 < p.length + 0; k++) {
    const [a, b, c, d] = [p[k - 1], p[k], p[k + 1], p[k + 2]], o = Math.abs(b[0] - c[0]) < .6 ? 1 : 0; if (Math.abs(b[o] - c[o]) > 9 || Math.abs(a[o] - b[o]) > .6 || Math.abs(c[o] - d[o]) > .6) continue;
    const to = (q, v) => { const r = [...q]; r[o] = v; return r; }; if (k + 2 === p.length - 1 && ok(e.b, to(d, b[o]), o)) { p = [...p.slice(0, k), to(d, b[o])]; break; } if (k === 1 && ok(e.a, to(a, c[o]), o)) { p = [to(a, c[o]), ...p.slice(k + 2)]; k = 0; }
  } e.pts = p;
}

/* çok kalabalık ekranlarda yol aramadan çizilen basit köşeli ok */
function elbow(a, b) {
  const box = n => { const q = n.in || { x: 0, y: 0, w: n.w, h: n.h }; return { l: n.x + q.x, r: n.x + q.x + q.w, t: n.y + q.y, b: n.y + q.y + q.h, x: n.x + q.x + q.w / 2, y: n.y + q.y + q.h / 2 }; }, A = box(a), B = box(b);
  if (B.l > A.r + 24 || B.r < A.l - 24) { const right = B.l > A.r, s = right ? A.r : A.l, e = right ? B.l : B.r, m = (s + e) / 2; return [[s, A.y], [m, A.y], [m, B.y], [e, B.y]]; }
  const down = B.y > A.y, s = down ? A.b : A.t, e = down ? B.t : B.b, m = (s + e) / 2; return [[A.x, s], [A.x, m], [B.x, m], [B.x, e]];
}
/* yol, uçlarındaki bloklardan başka bir bloğun içinden geçiyor mu? */
const hitsBox = (pts, n, pad = 3) => { for (let k = 1; k < pts.length; k++) { const [a, b] = [pts[k - 1], pts[k]]; if (Math.max(a[0], b[0]) > n.x - pad && Math.min(a[0], b[0]) < n.x + n.w + pad && Math.max(a[1], b[1]) > n.y - pad && Math.min(a[1], b[1]) < n.y + n.h + pad) return true; } return false; };
