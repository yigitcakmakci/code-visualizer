/* Bir fonksiyonun adımlarını akış şemasına yerleştirir.
   Önce kutular üretilir ve ölçülür, sonra yukarıdan aşağı dizilir. */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* metindeki bilinen fonksiyon adlarını tıklanabilir yap; metne sığmayanları sona ekle */
function linked(text, calls, fns, max = 96) {
  const s = cut(text, max), hits = [], rest = []; let p = 0;
  for (const f of fns || []) { const i = s.indexOf('ƒ', p); if (i >= 0) { hits.push([i, i + 1, f, f.cb ? 'içini aç' : f.name]); p = i + 1; } else rest.push(f); }
  const seen = new Set;
  for (const c of calls || []) {
    if (!c.to || seen.has(c.to)) continue; seen.add(c.to);
    const m = new RegExp(`(^|[^\\p{L}\\p{N}_$])(${c.name.replace(/[$]/g, '\\$')})(?=\\s*[(<>])`, 'u').exec(s);
    if (m) { const a = m.index + m[1].length, b = a + c.name.length; if (!hits.some(h => a < h[1] && b > h[0])) { hits.push([a, b, c.to, c.name]); continue; } }
    rest.push(c.to);
  }
  hits.sort((a, b) => a[0] - b[0]); let o = '', q = 0;
  for (const [a, b, f, t] of hits) { o += esc(s.slice(q, a)) + `<a class="go" data-fn="${f.id}" role="button" tabindex="0">${esc(t)}</a>`; q = b; }
  o += esc(s.slice(q));
  for (const f of rest) o += ` <a class="go chip" data-fn="${f.id}" role="button" tabindex="0">${esc(f.name)}</a>`;
  return o;
}

function buildFlow(fn, opt) { // opt: {plain, open:Set, box(cls, html, lines) -> element, frame(cls) -> element}
  const X = explainer(fn.file), box = opt.box;
  let nid = 0;
  const line = (tag, text, n) => opt.plain
    ? `<p><b>${esc(tag)}</b><span>${linked(text, n.calls, n.fns)}</span></p>`
    : `<p class="raw">${linked(X.raw(n.i, n.j), n.calls, [], 130)}</p>`;
  const leaf = (cls, html, n, end) => ({ t: 'leaf', el: box(cls, html, [n.l1, n.l2]), end: !!end });
  const note = n => n.doc ? `<h4>${esc(cut(n.doc, 110))}</h4>` : '';

  function steps(b) {
    const key = fn.id + ':' + nid++, open = opt.open.has(key), max = 5, show = open || b.length <= max + 1 ? b : b.slice(0, max);
    const html = note(b[0]) + show.map(n => {
      if (n.k === 'def') return `<p><b>tanımla</b><span>${n.fns.map(f => `<a class="go" data-fn="${f.id}" role="button" tabindex="0">${esc(f.name)}</a>`).join(', ')}</span></p>`;
      return opt.plain ? X.split(n).map(q => { const s = X.step(q); return line(s.tag, s.text, q); }).join('') : line('', '', n);
    }).join('') + (show.length < b.length ? `<button class="more" data-open="${key}">${b.length - max} adım daha</button>` : '');
    return { t: 'leaf', el: box('step', html, [b[0].l1, b[b.length - 1].l2]) };
  }
  function seq(list) {
    const c = []; let b = [];
    const flush = () => { if (b.length) c.push(steps(b)); b = []; };
    for (const n of list) {
      if (n.k === 'step' || n.k === 'def') { if (b.length && (n.doc || n.gap)) flush(); b.push(n); continue; }
      flush(); c.push(...[].concat(node(n)));
    }
    flush(); return { t: 'seq', c };
  }
  const hex = (text, n, d) => leaf('hex', `<div>${d ? note(n) : ''}<p>${linked(text, n.calls, n.fns, 120)}</p></div>`, { l1: n.l1, l2: n.hl || n.l1 });
  function node(n) {
    switch (n.k) {
      case 'if': {
        const ch = [n]; while (ch[ch.length - 1].els?.length === 1 && ch[ch.length - 1].els[0].k === 'if') ch.push(ch[ch.length - 1].els[0]);
        if (ch.length >= 3) {
          const last = ch[ch.length - 1].els;
          return { t: 'multi', head: hex('Hangisi doğru?', { ...n, calls: [], fns: [] }, true), rows: [...ch.map(c => ({ tag: leaf('tag', linked(cond(c), c.calls, c.fns, 90), { l1: c.l1, l2: c.l1 }), body: seq(c.then) })), ...(last?.length ? [{ tag: leaf('tag else', 'Hiçbiri değilse', { l1: last[0].l1, l2: last[0].l1 }), body: seq(last), def: true }] : [])] };
        }
        return { t: 'if', head: hex(cond(n) + (opt.plain ? ' ?' : ''), n, true), a: seq(n.then), b: n.els?.length ? seq(n.els) : null, small: weight(n.then) <= 4 };
      }
      case 'loop': return { t: 'frame', cls: 'loop', back: true, el: opt.frame('loop'), head: leaf('fhead loop', `${note(n)}<p>${linked(opt.plain ? X.loop(n) : X.raw(n.i, n.j), n.calls, n.fns, 130)}</p>`, { l1: n.l1, l2: n.l1 }), body: seq(n.body) };
      case 'group': return { t: 'frame', cls: 'group', el: opt.frame('group'), head: leaf('fhead group', `${note(n)}<p><b>${esc(n.tag)}</b> ${linked(X.range(n.a, n.b, false, n.fns), n.calls, n.fns)}</p>`, { l1: n.l1, l2: n.l1 }), body: seq(n.body) };
      case 'switch': return { t: 'multi', head: hex(opt.plain ? X.pick(n) : X.range(n.a, n.b, true) || 'Hangisi doğru?', n, true), rows: n.cases.map(c => ({ tag: leaf('tag' + (c.labels.includes(null) ? ' else' : ''), esc(cut(c.labels.map(l => X.label(n, l)).join(' veya '), 90)), { l1: c.l1, l2: c.l1 }), body: seq(c.body), def: c.labels.includes(null) })) };
      case 'try': {
        const out = [{ t: 'try', el: opt.frame('try'), head: leaf('fhead try', `${note(n)}<p>Dene</p>`, { l1: n.l1, l2: n.l1 }), body: seq(n.body), catches: n.catches.map(c => ({ t: 'frame', cls: 'catch', el: opt.frame('catch'), head: leaf('fhead catch', `<p>Hata olursa${c.b > c.a ? ` <b>${esc(cut(X.caught(c), 40))}</b>` : ''}</p>`, { l1: c.l1, l2: c.l1 }), body: seq(c.body) })) }];
        if (n.fin) out.push({ t: 'frame', cls: 'group', el: opt.frame('group'), head: leaf('fhead group', '<p>Hata olsa da olmasa da</p>', { l1: n.finL, l2: n.finL }), body: seq(n.fin) });
        return out;
      }
      case 'return': case 'throw': { const r = X.ret(n); return leaf(n.k === 'throw' ? 'end bad' : 'end', note(n) + (opt.plain || n.a >= n.j ? `<p><b>${r.tag}</b><span>${linked(r.text, n.calls, n.fns)}</span></p>` : line('', '', n)), n, true); }
      case 'break': return leaf('end soft', `<p>${n.sw ? 'Buradan çık' : 'Döngüden çık'}</p>`, n, true);
      case 'continue': return leaf('end soft', '<p>Sıradakine geç</p>', n, true);
      case 'goto': return leaf('end soft', `<p>Şuraya atla: ${esc(X.raw(n.i + 1, n.j))}</p>`, n, true);
    }
    return [];
  }
  const cond = n => opt.plain ? X.cond(n) : X.raw(n.a, n.b);
  const weight = l => l.reduce((s, n) => s + 1 + (n.then ? weight(n.then) + (n.els ? weight(n.els) : 0) + 1 : 0) + (n.body ? weight(n.body) + 2 : 0) + (n.cases ? 5 : 0), 0);

  const start = { t: 'leaf', el: box('start', `<p>${esc(fn.name)}</p>${fn.params.length ? `<small>${esc(cut(fn.params.join(', '), 70))}</small>` : ''}`, [fn.l1, fn.l1]) };
  if (!fn.body.length && fn.out.size) return { t: 'seq', c: [start, { t: 'leaf', el: box('step', [...fn.out.keys()].slice(0, 8).map(f => `<p><b>çalıştır</b><span><a class="go" data-fn="${f.id}" role="button" tabindex="0">${esc(f.kind === 'top' ? f.file.mod.name : f.name)}</a></span></p>`).join(''), [fn.l1, fn.l1]) }], root: true, fin: { t: 'leaf', el: box('fin', '<p>Bitti</p>', null) } }; // sayfadaki öğe: tek işi başkasını çalıştırmak
  const body = seq(fn.body); return { t: 'seq', c: [start, ...body.c], root: true, fin: { t: 'leaf', el: box('fin', '<p>Bitti</p>', null) } };
}

function layoutFlow(spec, put, wire) { // put(el,x,y,w?,h?), wire(points, class, label, arrow)
  const G = 30, P = 20;
  const none = () => ({ w: 24, h: 0, ax: 12, end: false, empty: true, draw() { } });
  function lay(s) {
    if (s.t === 'leaf') { const w = s.el.offsetWidth, h = s.el.offsetHeight; return { w, h, ax: w / 2, end: s.end, leaf: true, draw(x, y) { put(s.el, x, y); } }; }
    if (s.t === 'seq') {
      const b = s.c.map(lay); if (s.root) { const f = lay(s.fin); if (!b[b.length - 1].end) b.push(f); else s.fin.el.remove(); }
      if (!b.length) return none(); if (b.length === 1) return b[0];
      let L = 0, R = 0, h = -G; for (const q of b) { L = Math.max(L, q.ax); R = Math.max(R, q.w - q.ax); h += q.h + G; }
      return { w: L + R, h, ax: L, end: b[b.length - 1].end, draw(x, y) { let c = y; b.forEach((q, i) => { q.draw(x + L - q.ax, c); c += q.h; if (i < b.length - 1) { if (!q.end) wire([[x + L, c], [x + L, c + G]], '', '', true); c += G; } }); } };
    }
    if (s.t === 'if') {
      const H = lay(s.head), a = lay(s.a); let b = s.b && lay(s.b); if (b?.empty) b = null;
      if (!b && a.end && s.small) { // erken çıkış: yana ayrıl, ana hat düz insin
        const gx = 62;
        if (a.leaf) { const h = Math.max(H.h, a.h), hy = (h - H.h) / 2, ay = (h - a.h) / 2; return { w: H.w + gx + a.w, h: h + 16, ax: H.ax, end: false, draw(x, y) { if (hy > 0) wire([[x + H.ax, y], [x + H.ax, y + hy]], ''); H.draw(x, y + hy); a.draw(x + H.w + gx, y + ay); wire([[x + H.w, y + h / 2], [x + H.w + gx, y + h / 2]], 'yes', 'Evet', true); wire([[x + H.ax, y + hy + H.h], [x + H.ax, y + h + 16]], 'no', 'Hayır'); } }; }
        const top = H.h / 2 + 34, ax2 = H.w + 34 + a.ax, h = Math.max(H.h, top + a.h); return { w: H.w + 34 + a.w, h: h + 16, ax: H.ax, end: false, draw(x, y) { H.draw(x, y); a.draw(x + H.w + 34, y + top); wire([[x + H.w, y + H.h / 2], [x + ax2, y + H.h / 2], [x + ax2, y + top]], 'yes', 'Evet', true); wire([[x + H.ax, y + H.h], [x + H.ax, y + h + 16]], 'no', 'Hayır'); } };
      }
      if (!b) { // gövde altta, "Hayır" hattı sağdan dolaşır
        const L = Math.max(H.ax, a.ax), R = Math.max(H.w - H.ax, a.w - a.ax) + 28, y1 = H.h + G + 4, h = y1 + a.h + 20;
        return { w: L + R, h, ax: L, end: false, draw(x, y) { const X = x + L, B = y + h; H.draw(X - H.ax, y); a.draw(X - a.ax, y + y1); wire([[X, y + H.h], [X, y + y1]], 'yes', 'Evet', !a.empty); if (!a.end) wire([[X, y + y1 + a.h], [X, B]], ''); wire([[X + H.w - H.ax, y + H.h / 2], [X + R - 4, y + H.h / 2], [X + R - 4, B], [X, B]], 'no', 'Hayır'); } };
      }
      const c1 = a.ax, x2 = Math.max(a.w + 44, c1 + H.w + 84 - b.ax), c2 = x2 + b.ax, mid = (c1 + c2) / 2, y1 = H.h + 24, bot = y1 + Math.max(a.h, b.h), end = a.end && b.end, h = bot + (end ? 0 : 20);
      return { w: x2 + b.w, h, ax: mid, end, draw(x, y) {
        H.draw(x + mid - H.ax, y); a.draw(x, y + y1); b.draw(x + x2, y + y1); const hy = y + H.h / 2;
        wire([[x + mid - H.ax, hy], [x + c1, hy], [x + c1, y + y1]], 'yes', 'Evet', !a.empty); wire([[x + mid + H.w - H.ax, hy], [x + c2, hy], [x + c2, y + y1]], 'no', 'Hayır', true);
        if (!a.end) wire([[x + c1, y + y1 + a.h], [x + c1, y + h], [x + mid, y + h]], ''); if (!b.end) wire([[x + c2, y + y1 + b.h], [x + c2, y + h], [x + mid, y + h]], '');
      } };
    }
    if (s.t === 'frame' || s.t === 'try') {
      const H = lay(s.head), a = lay(s.body), pl = s.back ? 34 : P, L = Math.max(H.ax, a.ax) + pl, R = Math.max(H.w - H.ax, a.w - a.ax) + P, fw = L + R, y0 = 14, y1 = y0 + H.h + (a.empty ? 0 : G), fh = y1 + a.h + (s.back && !a.end ? 26 : 18);
      const me = { w: fw, h: fh, ax: L, end: a.end && !s.back, draw(x, y) {
        put(s.el, x, y, fw, fh); H.draw(x + L - H.ax, y + y0); a.draw(x + L - a.ax, y + y1); if (a.empty) return; wire([[x + L, y + y0 + H.h], [x + L, y + y1]], s.cls || 'try', '', true);
        if (s.back && !a.end) wire([[x + L, y + y1 + a.h], [x + L, y + fh - 12], [x + 15, y + fh - 12], [x + 15, y + y0 + H.h / 2], [x + L - H.ax, y + y0 + H.h / 2]], 'loop', '', true);
      } };
      if (s.t === 'frame' || !s.catches.length) return me;
      const cs = s.catches.map(lay), gx = 56, cw = Math.max(...cs.map(c => c.w)), ch = cs.reduce((t, c) => t + c.h + 18, -18), rejoin = cs.some(c => !c.end), h = Math.max(fh, ch) + (rejoin ? 20 : 0), end = me.end && !rejoin;
      return { w: fw + gx + cw + (rejoin ? 26 : 0), h, ax: L, end, draw(x, y) {
        me.draw(x, y); let c = y; cs.forEach((q, i) => {
          q.draw(x + fw + gx, c); const my = c + 32; if (i) wire([[x + fw + 26, y + 32], [x + fw + 26, my], [x + fw + gx, my]], 'bad', '', true); else wire([[x + fw, my], [x + fw + gx, my]], 'bad', 'hata', true);
          if (!q.end) { const bx = x + fw + gx + q.ax, r = x + fw + gx + cw + 14; if (i === cs.length - 1) wire([[bx, c + q.h], [bx, y + h], [x + L, y + h]], ''); else wire([[x + fw + gx + q.w, my], [r, my], [r, y + h], [x + L, y + h]], ''); } c += q.h + 18;
        }); if (!me.end && h > fh) wire([[x + L, y + fh], [x + L, y + h]], '');
      } };
    }
    if (s.t === 'multi') { // seçenekler ana hattın sağına satır satır dizilir
      const H = lay(s.head), tx = 30, gx = 40, rows = s.rows.map(r => ({ tag: lay(r.tag), b: lay(r.body), def: r.def })); let y = H.h + 22, R = H.w - H.ax;
      const tw = Math.max(0, ...rows.map(r => r.tag.w)), bx = tx + tw + gx;
      for (const r of rows) { r.y = y; if (r.b.empty) { r.h = r.tag.h; r.ty = 0; } else if (r.b.leaf) { r.h = Math.max(r.tag.h, r.b.h); r.ty = (r.h - r.tag.h) / 2; r.by = (r.h - r.b.h) / 2; } else { r.ty = 0; r.by = r.tag.h / 2 + 26; r.h = r.by + r.b.h + (r.b.end ? 0 : 14); } y += r.h + 20; R = Math.max(R, bx + (r.b.empty ? 0 : r.b.w)); }
      const def = rows.some(r => r.def), open = rows.some(r => !r.b.end), h = y + 2, L = H.ax, w = L + R + (open ? 30 : 0), end = def && !open;
      return { w, h, ax: L, end, draw(x, y0) {
        const X = x + L, E = X + R + 18, B = y0 + h; H.draw(x, y0); const lastMid = rows.length ? y0 + rows[rows.length - 1].y + rows[rows.length - 1].ty + rows[rows.length - 1].tag.h / 2 : B; wire([[X, y0 + H.h], [X, def ? lastMid : B]], '');
        for (const r of rows) {
          const my = y0 + r.y + r.ty + r.tag.h / 2; r.tag.draw(X + tx, y0 + r.y + r.ty); wire([[X, my], [X + tx, my]], '', '', true); const te = X + tx + r.tag.w;
          if (r.b.empty) { wire([[te, my], [E, my], [E, B]], ''); continue; }
          if (r.b.leaf) { r.b.draw(X + bx, y0 + r.y + r.by); wire([[te, my], [X + bx, my]], '', '', true); if (!r.b.end) wire([[X + bx + r.b.w, my], [E, my], [E, B]], ''); }
          else { const cx = X + bx + r.b.ax; r.b.draw(X + bx, y0 + r.y + r.by); wire([[te, my], [cx, my], [cx, y0 + r.y + r.by]], '', '', true); if (!r.b.end) { const q = y0 + r.y + r.h; wire([[cx, q - 14], [cx, q], [E, q], [E, B]], ''); } }
        }
        if (open) wire([[E, B - 12], [E, B], [X, B]], '');
      } };
    }
    return none();
  }
  const b = lay(spec); b.draw(0, 0); return b;
}
