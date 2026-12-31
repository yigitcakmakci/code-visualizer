/* Ekran: klasör okuma, gezinme, harita, akış ve yan panel. */
{
  const $ = s => document.querySelector(s), stage = $('#stage'), world = $('#world'), boxes = $('#boxes'), wires = $('#wires'), panel = $('#panel');
  const S = { P: null, view: null, plain: true, open: new Set, handle: null, z: 1, x: 0, y: 0, w: 0, h: 0, sample: false };
  const FLAT = 24; // bu sayıya kadar dosyalar tek haritada, fazlası klasör klasör
  try { S.plain = localStorage.getItem('cv-plain') !== '0'; } catch { }
  const num = n => n.toLocaleString('tr-TR');
  const fnTitle = f => (f.cls && f.kind !== 'top' && f.name !== f.cls ? f.cls + '.' : '') + f.name;
  const about = f => f.doc || hintFor(f);

  /* ---------- klasör okuma ---------- */
  const decode = buf => {
    const b = new Uint8Array(buf); if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1254').decode(b); }
  };
  const wanted = p => Object.hasOwn(EXT, extOf(p)) && !SKIP_FILE.test(p) && !p.split('/').slice(0, -1).some(d => SKIP_DIR.test(d));
  const tick = () => new Promise(r => setTimeout(r));
  const busy = (t, p) => { $('#busy').hidden = !t; if (t) { $('#busy p').textContent = t; $('#busy i').style.width = (p || 0) * 100 + '%'; } };

  async function load(name, list, opt = {}) { // list: [{path, size, text()}]
    const skipped = { big: 0, bad: 0, over: 0 }; let L = list.filter(f => wanted(f.path)); const big = L.filter(f => f.size > MAX_FILE); skipped.big = big.length; L = L.filter(f => f.size <= MAX_FILE);
    if (L.length > MAX_FILES) { skipped.over = L.length - MAX_FILES; L.length = MAX_FILES; }
    if (!L.length) { busy(''); message('Bu klasörde okuyabildiğim kod yok', `JavaScript, TypeScript, C#, Java, C ve C++ dosyalarını okuyorum. ${list.length ? `Klasördeki ${num(list.length)} dosyanın hiçbiri bunlardan değil` : 'Klasör boş görünüyor'}${big.length ? `; ${big.length} dosya da çok büyük olduğu için atlandı` : ''}.`); return false; }
    const files = []; let t = performance.now();
    for (let i = 0; i < L.length; i++) {
      try { let src = (await L[i].text()).replace(/\r\n?/g, '\n'); const e = extOf(L[i].path); if (e === 'vue' || e === 'svelte') src = onlyScript(src); files.push(parse(L[i].path, src, EXT[e])); } catch (err) { skipped.bad++; console.warn('Okunamadı:', L[i].path, err); }
      if (performance.now() - t > 60) { busy(`${num(i + 1)} / ${num(L.length)} dosya okunuyor`, i / L.length); await tick(); t = performance.now(); }
    }
    if (!files.some(f => /^(cpp|cc|cxx|hpp|hh|hxx|ino)$/.test(extOf(f.path)))) files.forEach(f => { if (f.lang === 'cpp') f.lang = 'c'; });
    if (!opt.sample) { busy('Bağlantılar kuruluyor', 1); await tick(); }
    S.P = { name, skipped, ...link(files) }; S.sample = !!opt.sample; S.open.clear(); lexCache.length = 0; busy('');
    const keep = opt.keep; let v = { t: 'map', scope: '' };
    if (keep?.t === 'map') v = keep; if (keep?.t === 'mod') { const m = S.P.mods.find(m => m.path === keep.m.path); if (m) v = { t: 'mod', m }; }
    if (keep?.t === 'fn') { const f = S.P.files.find(f => f.path === keep.f.file.path)?.fns.find(f => f.name === keep.f.name && f.cls === keep.f.cls); if (f) v = { t: 'fn', f }; }
    go(v); return true;
  }
  const message = (h, p) => { S.note = true; panel.innerHTML = `<h2>${esc(h)}</h2><p class="lead">${esc(p)}</p>`; panel.scrollTop = 0; };
  const fromFiles = fs => fs.map(f => { const p = (f.webkitRelativePath || f.name).replace(/\\/g, '/'); return { path: p.includes('/') ? p.slice(p.indexOf('/') + 1) : p, size: f.size, text: async () => decode(await f.arrayBuffer()), root: p.split('/')[0] }; });

  async function walk(h, pre, out) { for await (const e of h.values()) { if (e.kind === 'directory') { if (!SKIP_DIR.test(e.name)) await walk(e, pre + e.name + '/', out); } else if (wanted(pre + e.name)) { const f = await e.getFile(); out.push({ path: pre + e.name, size: f.size, text: async () => decode(await f.arrayBuffer()) }); if (out.length % 50 === 0) busy(`${num(out.length)} dosya bulundu`, 0); } } return out; }
  async function fromHandle(h, keep) { busy('Klasöre bakılıyor', 0); try { S.handle = h; const ok = await load(h.name, await walk(h, '', []), { keep }); $('#reload').hidden = !ok; } catch (e) { busy(''); message('Klasör okunamadı', 'Klasör taşınmış ya da okuma izni verilmemiş olabilir. "Klasör aç" ile yeniden dene.'); console.warn(e); } }
  async function pick() { if (window.showDirectoryPicker) { let h; try { h = await showDirectoryPicker({ id: 'kod' }); } catch (e) { if (e.name === 'AbortError') return; } if (h) return fromHandle(h); } $('#dir').click(); }
  $('#open').onclick = pick;
  $('#reload').onclick = () => S.handle && fromHandle(S.handle, S.view);
  $('#dir').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; S.handle = null; $('#reload').hidden = true; busy('Klasöre bakılıyor', 0); await tick(); const l = fromFiles(fs); load(l[0].root, l); };
  let over = 0;
  addEventListener('dragenter', e => { e.preventDefault(); over++; $('#drop').hidden = false; }); addEventListener('dragleave', () => { if (--over <= 0) { over = 0; $('#drop').hidden = true; } }); addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', async e => {
    e.preventDefault(); over = 0; $('#drop').hidden = true; const it = [...e.dataTransfer.items].filter(i => i.kind === 'file'); if (!it.length) return;
    const en = it.map(i => i.webkitGetAsEntry?.()), hs = await Promise.all(it.map(i => i.getAsFileSystemHandle?.().catch(() => null)));
    if (it.length === 1 && hs[0]?.kind === 'directory') return fromHandle(hs[0]);
    busy('Dosyalara bakılıyor', 0); S.handle = null; $('#reload').hidden = true; const out = [];
    const rec = async (x, pre) => { if (!x) return; if (x.isDirectory) { if (SKIP_DIR.test(x.name)) return; const r = x.createReader(); for (;;) { const b = await new Promise((y, n) => r.readEntries(y, n)); if (!b.length) break; for (const c of b) await rec(c, pre + x.name + '/'); } } else { const f = await new Promise((y, n) => x.file(y, n)); out.push({ path: pre + x.name, size: f.size, text: async () => decode(await f.arrayBuffer()) }); } };
    for (const x of en) await rec(x, ''); const one = en.length === 1 && en[0]?.isDirectory; if (one) out.forEach(f => f.path = f.path.slice(f.path.indexOf('/') + 1)); load(one ? en[0].name : 'Bırakılan dosyalar', out);
  });

  /* ---------- gezinme ---------- */
  function go(v) { S.view = v; S.note = false; crumbs(); draw(); }
  const parentView = v => v.t === 'fn' ? (v.f.parent ? { t: 'fn', f: v.f.parent } : { t: 'mod', m: v.f.file.mod }) : v.t === 'mod' ? { t: 'map', scope: scopeOf(v.m) } : v.scope ? { t: 'map', scope: v.scope.includes('/') ? up(v.scope) : '' } : null;
  const up = s => { let d = dirOf(s); while (d && items(d).length < 2) d = dirOf(d); return d; };
  const within = (m, s) => !s || m.dir === s || m.dir.startsWith(s + '/');
  function scopeOf(m) { let s = ''; for (;;) { const l = S.P.mods.filter(x => within(x, s)); if (l.length <= FLAT) return s; const it = items(s).find(i => i.dir && within(m, i.dir)); if (!it) return s; s = it.dir; } }
  function items(scope) { // klasör düzeyinde kutular
    const g = new Map, out = [], pre = scope ? scope + '/' : ''; for (const m of S.P.mods) { if (!within(m, scope)) continue; const r = m.dir === scope ? '' : m.dir.slice(pre.length); if (!r) { out.push({ m }); continue; } const k = pre + r.split('/')[0]; if (!g.has(k)) g.set(k, []); g.get(k).push(m); }
    for (let [d, l] of g) { for (;;) { if (l.some(m => m.dir === d)) break; const n = new Set(l.map(m => m.dir.slice(d.length + 1).split('/')[0])); if (n.size > 1) break; d += '/' + [...n][0]; } out.push(l.length === 1 ? { m: l[0] } : { dir: d, l }); }
    return out;
  }
  function crumbs() {
    const c = [], v = S.view; let scope = v.t === 'map' ? v.scope : scopeOf(v.t === 'mod' ? v.m : v.f.file.mod); c.push([S.P.name, { t: 'map', scope: '' }]);
    if (scope) { const ps = []; for (let s = scope; s; s = up(s)) ps.unshift(s); let last = ''; for (const s of ps) { c.push([s.slice(last ? last.length + 1 : 0), { t: 'map', scope: s }]); last = s; } }
    if (v.t === 'mod') c.push([v.m.name, v]); if (v.t === 'fn') { c.push([v.f.file.mod.name, { t: 'mod', m: v.f.file.mod }]); const ch = []; for (let f = v.f; f; f = f.parent) ch.unshift(f); for (const f of ch) c.push([f.name, { t: 'fn', f }]); }
    const el = $('#crumbs'); el.replaceChildren(...c.flatMap(([t, w], i) => { const b = document.createElement('button'); b.textContent = t; b.title = t; b.onclick = () => go(w); if (!i) return [b]; const s = document.createElement('i'); s.textContent = '›'; return [s, b]; }));
  }
  $('#home').onclick = () => go({ t: 'map', scope: '' });

  /* ---------- çizim ---------- */
  const mkEl = (cls, html, tag = 'div') => { const d = document.createElement(tag); d.className = cls; d.innerHTML = html; boxes.append(d); return d; };
  const put = (el, x, y, w, h) => { el.style.transform = `translate(${x}px,${y}px)`; if (w) { el.style.width = w + 'px'; el.style.height = h + 'px'; } };
  function draw() {
    boxes.replaceChildren(); wires.replaceChildren(); stage.classList.remove('hov'); const v = S.view; $('#mode').hidden = v.t !== 'fn'; for (const b of $('#mode').children) b.classList.toggle('on', (b.dataset.plain === '1') === S.plain);
    if (v.t === 'map') drawMap(v.scope); else if (v.t === 'mod') drawMod(v.m); else drawFn(v.f);
  }
  const title = (h, p) => { $('#title h1').textContent = h; $('#title p').textContent = p; };

  function graph(nodes, edges, looseTitle) { // nodes: {el, go, key}
    for (const n of nodes) { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; }
    const aw = stage.clientWidth - 48, ah = stage.clientHeight - 150, size = g => Math.min(1.1, aw / g.w, ah / g.h), side = layoutGraph(nodes, edges, aw), down = layoutGraph(nodes, edges, aw, true), tall = size(down) > size(side) * 1.15 || size(side) < .72 && aw / down.w > aw / side.w * 1.15, g = tall ? down : layoutGraph(nodes, edges, aw); S.tall = tall; let svg = '';
    edges.forEach((e, i) => { const d = roundPath(e.pts, 12); svg += `<g data-e="${i}" style="--c:${e.a.c$}"><path class="e" d="${d}"/><path class="eh" d="${arrowHead(e.pts)}"/><path class="hit" d="${d}"><title>${esc(e.title || '')}</title></path></g>`; }); wires.innerHTML = svg;
    for (const n of nodes) put(n.el, n.x, n.y); if (g.gridY >= 0 && g.gridY && looseTitle) { const t = mkEl('sep', esc(looseTitle)); put(t, 0, g.gridY - 8); }
    const gs = [...wires.children];
    nodes.forEach(n => { const el = n.el; if (n.go) { el.tabIndex = 0; el.setAttribute('role', 'button'); el._go = n.go; } const on = () => { const near = edges.filter(e => e.a === n || e.b === n); if (!near.length) return; stage.classList.add('hov'); el.classList.add('hot'); near.forEach(e => { e.a.el.classList.add('hot'); e.b.el.classList.add('hot'); gs[edges.indexOf(e)].classList.add('hot'); }); }, off = () => { stage.classList.remove('hov'); document.querySelectorAll('.hot').forEach(x => x.classList.remove('hot')); }; el.onpointerenter = on; el.onpointerleave = off; el.onfocus = on; el.onblur = off; });
    S.w = g.w; S.h = g.h; fit(true);
  }

  function drawMap(scope) {
    const P = S.P; let sc = scope, mods = P.mods.filter(m => within(m, sc)), its = mods.length <= FLAT ? mods.map(m => ({ m })) : items(sc); while (its.length === 1 && its[0].dir) { sc = its[0].dir; its = items(sc); }
    const dirs = [...new Set(its.map(i => i.dir || i.m.dir))].sort(), color = d => `var(--c${dirs.indexOf(d) % 8})`, where = new Map;
    const nodes = its.map(i => {
      if (i.dir) { const f = i.l.reduce((s, m) => s + m.show.length, 0), top = [...i.l].sort((a, b) => b.in.size - a.in.size).slice(0, 3).map(m => m.name).join(', '), c = color(i.dir), el = mkEl('n dir', `<b>${esc(i.dir.slice(sc ? sc.length + 1 : 0))}</b><small>${num(i.l.length)} dosya, ${num(f)} fonksiyon</small><p>${esc(top)}</p>`); el.style.setProperty('--c', c); const n = { el, c$: c, key: '0' + i.dir, go: () => go({ t: 'map', scope: i.dir }) }; i.l.forEach(m => where.set(m, n)); return n; }
      const m = i.m, c = color(m.dir), el = mkEl('n', `${m.main ? '<span class="st">Başlangıç</span>' : ''}<b>${esc(m.name)}</b><small>${dirs.length > 1 && m.dir !== sc ? esc(m.dir.slice(sc ? sc.length + 1 : 0)) + ' · ' : ''}${m.show.length ? num(m.show.length) + ' fonksiyon' : m.types.length ? num(m.types.length) + ' veri yapısı' : num(m.lines) + ' satır'}</small>${m.doc ? `<p>${esc(cut(m.doc, 110))}</p>` : ''}`); el.style.setProperty('--c', c); const n = { el, c$: c, key: m.dir + '/' + m.name, go: () => go({ t: 'mod', m }) }; where.set(m, n); return n;
    });
    const E = new Map; for (const m of mods) for (const [t, names] of m.out) { const a = where.get(m), b = where.get(t); if (!a || !b || a === b) continue; const k = nodes.indexOf(a) + '>' + nodes.indexOf(b); if (!E.has(k)) E.set(k, { a, b, names: new Set }); names.forEach(x => E.get(k).names.add(x)); }
    const edges = [...E.values()]; edges.forEach(e => { const l = [...e.names]; e.title = l.length ? 'Kullandıkları: ' + l.slice(0, 8).join(', ') + (l.length > 8 ? ` ve ${l.length - 8} tane daha` : '') : 'İçe aktarıyor'; });
    title(scope ? scope.split('/').pop() : P.name, edges.length ? 'Oklar bir dosyanın hangi dosyayı kullandığını gösterir. İçini görmek için kutuya tıkla.' : 'İçini görmek için bir kutuya tıkla.'); graph(nodes, edges, 'Başka dosyayla bağı görünmeyenler'); if (!S.note) mapPanel(scope, mods);
  }

  function drawMod(m) {
    const cls = [...new Set(m.show.map(f => f.cls))], color = c => c ? `var(--c${cls.filter(Boolean).indexOf(c) % 8})` : 'var(--c7)', multi = cls.filter(Boolean).length, map = new Map, main = c => multi ? color(c) : 'var(--c0)';
    const nodes = m.show.map(f => { const t = tally(f.body), s = [f.params.length ? f.params.length + ' girdi' : '', t.ifs ? t.ifs + ' karar' : '', t.loops ? t.loops + ' döngü' : ''].filter(Boolean).join(', ') || (f.l2 - f.l1 + 1) + ' satır', c = main(f.cls), el = mkEl('n', `${f === m.main ? '<span class="st">Başlangıç</span>' : ''}<b>${esc(f.kind === 'get' ? f.name + ' (oku)' : f.kind === 'set' ? f.name + ' (yaz)' : f.name)}</b><small>${multi && f.cls ? esc(f.cls) + ' · ' : ''}${s}</small>${about(f) ? `<p>${esc(cut(about(f), 110))}</p>` : ''}`); el.style.setProperty('--c', c); const n = { el, c$: c, key: f.cls + String(f.l1).padStart(6, '0'), go: () => go({ t: 'fn', f }) }; map.set(f, n); return n; });
    const up = f => { while (f && !map.has(f)) f = f.parent; return f; }, seen = new Set, edges = [];
    for (const f of m.fns) { const a = up(f); if (!a) continue; for (const t of f.out.keys()) { const b = up(t); if (!b || a === b) continue; const k = a.id + '>' + b.id; if (seen.has(k)) continue; seen.add(k); edges.push({ a: map.get(a), b: map.get(b), title: `${a.name}, ${b.name} fonksiyonunu çağırıyor` }); } }
    for (const t of m.types) { if (!t.fields.length || t.local) continue; const el = mkEl('n type', `<b>${esc(t.name)}</b><small>${{ enum: 'Seçenek listesi', interface: 'Veri biçimi', type: 'Veri biçimi' }[t.kw] || 'Tuttuğu bilgiler'}</small><p>${esc(t.fields.slice(0, 8).join(', ') + (t.fields.length > 8 ? ` ve ${t.fields.length - 8} tane daha` : ''))}</p>`); el.style.setProperty('--c', main(t.name)); if (!map.size || !cls.includes(t.name)) el.style.setProperty('--c', 'var(--c7)'); nodes.push({ el, c$: 'var(--c7)', key: '~' + t.name }); }
    title(m.name, m.show.length ? 'Kutular bu dosyadaki fonksiyonlar. Birine tıkla, adım adım ne yaptığını gör.' : nodes.length ? 'Bu dosyada çalışan kod yok, yalnız veri yapıları var.' : 'Bu dosyada gösterilecek fonksiyon ya da veri yapısı bulamadım; koda yandan bakabilirsin.'); graph(nodes, edges, m.types.length && nodes.some(n => n.key[0] !== '~' && !edges.some(e => e.a === n || e.b === n)) ? 'Tek başına duran parçalar' : m.types.length ? 'Veri yapıları' : 'Tek başına duran fonksiyonlar'); modPanel(m);
  }

  function drawFn(f) {
    const mk = (cls, html, lines) => { const d = mkEl('f ' + cls, html); if (lines) { d.dataset.a = lines[0]; d.dataset.b = lines[1]; } return d; };
    const spec = buildFlow(f, { plain: S.plain, open: S.open, box: mk, frame: c => mkEl('fr ' + c, '') }); const svg = [], heads = [], labels = [];
    const g = layoutFlow(spec, put, (p, c, label, arrow) => {
      svg.push(`<path class="w ${c}" d="${roundPath(p, 12)}"/>`); if (arrow) heads.push(`<path class="wh ${c}" d="${arrowHead(p)}"/>`);
      if (label) { const [a, b] = p, hz = Math.abs(a[1] - b[1]) < 1; labels.push(hz ? `<text class="wl ${c}" x="${a[0] + (b[0] > a[0] ? 8 : -8)}" y="${a[1] - 8}" text-anchor="${b[0] > a[0] ? 'start' : 'end'}">${label}</text>` : `<text class="wl ${c}" x="${a[0] + 9}" y="${Math.min((a[1] + b[1]) / 2 + 5, a[1] + 21)}">${label}</text>`); }
    });
    wires.innerHTML = svg.join('') + heads.join('') + labels.join(''); S.w = g.w; S.h = g.h; S.ax = g.ax; title(fnTitle(f), cut(about(f), 150) || 'Yukarıdan aşağı oku. Mavi, altı çizili adlar başka bir fonksiyona götürür.'); fit(true); fnPanel(f);
  }

  /* ---------- yakınlaştırma ve kaydırma ---------- */
  const apply = () => world.style.transform = `translate(${S.x}px,${S.y}px) scale(${S.z})`;
  function fit(first) {
    const W = stage.clientWidth, H = stage.clientHeight, top = $('#title').offsetHeight + 14, fn = S.view.t === 'fn', aw = W - 48, ah = H - top - 76;
    let z = Math.min(1.1, aw / S.w, ah / S.h); if (first) z = fn ? Math.min(1, Math.max(.62, aw / S.w)) : S.tall ? Math.max(z, Math.min(.9, aw / S.w)) : Math.max(.55, z); S.z = z || 1;
    S.x = S.w * S.z <= aw ? (W - S.w * S.z) / 2 : fn && first ? Math.min(24, W / 2 - S.ax * S.z) : 24; S.y = S.h * S.z <= ah && !fn ? top + (ah - S.h * S.z) / 2 : top; apply();
  }
  function zoom(k, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) { const z = Math.min(2.5, Math.max(.08, S.z * k)); S.x = cx - (cx - S.x) * z / S.z; S.y = cy - (cy - S.y) * z / S.z; S.z = z; apply(); }
  $('#zin').onclick = () => zoom(1.25); $('#zout').onclick = () => zoom(.8); $('#zfit').onclick = () => fit(false);
  stage.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(), u = e.deltaMode ? 30 : 1; if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * u * .0022), e.clientX - r.left, e.clientY - r.top); else { S.x -= (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * u; if (!e.shiftKey) S.y -= e.deltaY * u; apply(); } }, { passive: false });
  const pts = new Map; let moved = 0;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('#tools') || e.button) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; });
  addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const q = [e.clientX, e.clientY]; if (pts.size === 2) { const o = [...pts].find(([k]) => k !== e.pointerId)[1], r = stage.getBoundingClientRect(), d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(q[0] - o[0], q[1] - o[1]); zoom(d1 / (d0 || 1), (q[0] + o[0]) / 2 - r.left, (q[1] + o[1]) / 2 - r.top); moved = 9; } else { moved += Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]); if (moved > 5) { stage.classList.add('drag'); S.x += q[0] - p[0]; S.y += q[1] - p[1]; apply(); } } pts.set(e.pointerId, q); });
  const drop = e => { pts.delete(e.pointerId); if (!pts.size) stage.classList.remove('drag'); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  let W0 = 0; const sizeWatch = new ResizeObserver(() => { if (S.view && Math.abs(stage.clientWidth - W0) > 40) fit(true); W0 = stage.clientWidth; }); sizeWatch.observe(stage);

  /* ---------- tıklama ---------- */
  const fnById = id => { for (const f of S.P.files) for (const x of f.fns) if (x.id === +id) return x; };
  function act(e) {
    const a = e.target.closest('[data-fn]'); if (a) { go({ t: 'fn', f: fnById(a.dataset.fn) }); return true; }
    const o = e.target.closest('[data-open]'); if (o) { S.open.add(o.dataset.open); const { x, y, z } = S; draw(); Object.assign(S, { x, y, z }); apply(); return true; }
    const n = e.target.closest('.n'); if (n?._go) { n._go(); return true; }
    const f = e.target.closest('.f'); if (f?.dataset.a) { select(+f.dataset.a, +f.dataset.b, f); return true; }
  }
  stage.addEventListener('click', e => { const m = e.target.closest('#mode button'); if (m) { S.plain = m.dataset.plain === '1'; try { localStorage.setItem('cv-plain', S.plain ? '1' : '0'); } catch { } return draw(); } if (moved > 5) return; act(e); });
  function select(a, b, el) { document.querySelectorAll('.f.sel').forEach(x => x.classList.remove('sel')); el?.classList.add('sel'); let first; panel.querySelectorAll('.ln').forEach(l => { const on = +l.dataset.l >= a && +l.dataset.l <= b; l.classList.toggle('on', on); if (on && !first) first = l; }); if (first && el) { const r = first.getBoundingClientRect(), p = panel.getBoundingClientRect(); if (r.top < p.top + 20 || r.bottom > p.bottom - 60) panel.scrollTop += r.top - p.top - p.height / 3; } }
  panel.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { const m = S.P.mods.find(m => m.id === g.dataset.go); return m && go({ t: 'mod', m }); } if (e.target.closest('[data-pick]')) return pick(); const a = e.target.closest('[data-fn]'); if (a) return go({ t: 'fn', f: fnById(a.dataset.fn) });
    const l = e.target.closest('.ln'); if (l && S.view.t === 'fn') { const k = +l.dataset.l; let best; boxes.querySelectorAll('.f[data-a]').forEach(f => { const a = +f.dataset.a, b = +f.dataset.b; if (k >= a && k <= b && (!best || b - a < best.b - best.a)) best = { f, a, b }; }); if (best) { select(best.a, best.b, best.f); const r = best.f.getBoundingClientRect(), s = stage.getBoundingClientRect(); S.x += s.left + s.width / 2 - (r.left + r.width / 2); S.y += s.top + s.height / 2 - (r.top + r.height / 2); apply(); } }
  });
  addEventListener('keydown', e => {
    if (e.target.closest('input')) return; if (e.key === 'Enter' || e.key === ' ') { if (e.target.closest('#boxes') && !e.target.closest('button') && act(e)) e.preventDefault(); return; }
    if (e.key === 'Escape' || e.key === 'Backspace') { const p = S.view && parentView(S.view); if (p) { e.preventDefault(); go(p); } } if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === '/') { e.preventDefault(); $('#q').focus(); } if (e.key === '+') zoom(1.25); if (e.key === '-') zoom(.8); if (e.key === '0') fit(false);
    const d = { ArrowUp: [0, 60], ArrowDown: [0, -60], ArrowLeft: [60, 0], ArrowRight: [-60, 0] }[e.key]; if (d && e.target.closest('#stage')) { e.preventDefault(); S.x += d[0]; S.y += d[1]; apply(); }
  });

  /* ---------- yan panel ---------- */
  const facts = l => `<div class="facts">${l.map(([n, t]) => `<div><b>${typeof n === 'number' ? num(n) : esc(n)}</b><span>${esc(t)}</span></div>`).join('')}</div>`;
  const row = (attr, name, sub, extra = '') => `<button class="l" ${attr}><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${extra}</button>`;
  const fnRow = f => row(`data-fn="${f.id}"`, fnTitle(f), cut(about(f), 90));
  const block = (h, l, max = 12) => l.length ? `<h3>${esc(h)}</h3>${l.slice(0, max).join('')}${l.length > max ? `<p class="dim">ve ${num(l.length - max)} tane daha</p>` : ''}` : '';
  const show = html => { panel.innerHTML = html; panel.scrollTop = 0; };
  function mapPanel(scope, mods) {
    const P = S.P, langs = {}; mods.forEach(m => langs[LNAME[m.lang]] = (langs[LNAME[m.lang]] || 0) + m.files.length); const tot = mods.reduce((s, m) => s + m.files.length, 0), k = P.skipped, sk = [k.big && `${k.big} dosya çok büyük`, k.bad && `${k.bad} dosya okunamadı`, k.over && `${num(k.over)} dosya sınırın üstünde`].filter(Boolean);
    const deep = m => m.path.split('/').length; let starts = mods.filter(m => m.main).sort((a, b) => (a.main.kind === 'top') - (b.main.kind === 'top') || deep(a) - deep(b)); if (!starts.length) starts = mods.filter(m => !m.in.size && m.out.size).sort((a, b) => b.out.size - a.out.size); const used = mods.filter(m => m.in.size > 1).sort((a, b) => b.in.size - a.in.size).slice(0, 5), top = used[0]?.in.size || 1;
    const longest = mods.flatMap(m => m.show).filter(f => f.kind !== 'top').sort((a, b) => (b.l2 - b.l1) - (a.l2 - a.l1)).slice(0, 3);
    show(`${S.sample ? '<div class="sampleNote">Bu bir örnek proje. Kendi kodunu görmek için klasörü pencereye sürükle ya da <button data-pick>klasör seç</button>. Kodun bilgisayarından çıkmaz.</div>' : ''}<h2>${esc(scope || P.name)}</h2><p class="dim">${esc(Object.entries(langs).sort((a, b) => b[1] - a[1]).map(([l, n]) => Object.keys(langs).length > 1 ? `${l} %${Math.max(1, Math.round(n / tot * 100))}` : l).join(', '))}</p>${facts([[tot, 'dosya'], [mods.reduce((s, m) => s + m.show.length, 0), 'fonksiyon'], [mods.reduce((s, m) => s + m.lines, 0), 'satır']])}${block('Okumaya buradan başla', starts.map(m => m.main ? row(`data-fn="${m.main.id}"`, m.name, cut(m.doc, 110) || (m.main.kind === 'top' ? 'Program burada başlıyor' : `Program buradaki ${m.main.name} ile başlıyor`)) : row(`data-go="${m.id}"`, m.name, cut(m.doc, 110) || 'Kimse bunu çağırmıyor, o başkalarını çağırıyor')), 4)}${block('En çok kullanılan dosyalar', used.map(m => row(`data-go="${m.id}"`, m.name, `${m.in.size} dosya kullanıyor`, `<i class="bar" style="--c:var(--c0);width:${m.in.size / top * 100}%"></i>`)))}${block('En uzun fonksiyonlar', longest.map(f => row(`data-fn="${f.id}"`, fnTitle(f), `${num(f.l2 - f.l1 + 1)} satır, ${f.file.mod.name}`)))}${sk.length && !scope ? `<p class="dim" style="margin-top:20px">Haritada olmayanlar: ${esc(sk.join(', '))}.</p>` : ''}`);
  }
  function modPanel(m) {
    const rel = mp => [...mp].sort((a, b) => b[1].size - a[1].size).map(([o, s]) => row(`data-go="${o.id}"`, o.name, cut([...s].join(', '), 90)));
    show(`<h2>${esc(m.name)}</h2><p class="dim">${esc(m.files.map(f => f.path).join(', '))}</p>${m.doc ? `<p class="lead">${esc(cut(m.doc, 420))}</p>` : ''}${facts([[m.show.length, 'fonksiyon'], [m.types.length, 'veri yapısı'], [m.lines, 'satır']])}${block('Bunu kullananlar', rel(m.in))}${block('Bunun kullandıkları', rel(m.out))}${m.files.map((f, i) => `<h3>${m.files.length > 1 ? esc(baseOf(f.path)) : 'Kod'}</h3>${code(f, 1, Math.min(f.lines, 600))}${f.lines > 600 ? `<p class="dim">İlk 600 satır gösteriliyor. Tamamı için fonksiyonlara tek tek bak.</p>` : ''}`).join('')}`);
  }
  function fnPanel(f) {
    const t = tally(f.body), out = [...f.out.keys()], inn = [...f.in.keys()], kids = f.file.fns.filter(x => x.parent === f && !out.includes(x));
    show(`<h2>${esc(fnTitle(f))}</h2><p class="dim">${esc(f.file.path)}, satır ${f.l1}–${f.l2}</p>${about(f) ? `<p class="lead">${esc(cut(about(f), 420))}</p>` : ''}${facts([[t.ifs, 'karar noktası'], [t.loops, 'döngü'], [f.l2 - f.l1 + 1, 'satır']])}${f.params.length ? `<h3>Dışarıdan aldıkları</h3><p>${esc(f.params.join(', '))}</p>` : ''}<h3>Kod</h3>${code(f.file, f.l1, f.l2)}${block('Bunu çağıranlar', inn.map(fnRow))}${block('Bunun çağırdıkları', out.map(fnRow))}${block('İçindeki fonksiyonlar', kids.map(fnRow))}`);
  }
  function code(file, a, b) {
    const X = tokens(file), src = file.src, s = X.LS[a - 1] || 0, e = b < X.LS.length ? X.LS[b] - 1 : src.length, marks = [];
    for (const c of X.C) if (c.e > s && c.s < e) marks.push([c.s, c.e, 'c']); for (const t of X.T) { if (t.e <= s) continue; if (t.s >= e) break; const k = t.t === 'str' ? 's' : t.t === 'num' ? 'm' : t.t === 'id' && KW.has(t.v) ? 'k' : ''; if (k) marks.push([t.s, t.e, k]); }
    marks.sort((x, y) => x[0] - y[0]); let o = '', p = s; const add = (z, c) => { o += z.split('\n').map(l => l && c ? `<span class="${c}">${esc(l)}</span>` : esc(l)).join('\n'); };
    for (const [x, y, c] of marks) { if (y <= p) continue; const q = Math.max(x, p); add(src.slice(p, q)); add(src.slice(q, Math.min(y, e)), c); p = Math.min(y, e); } add(src.slice(p, e));
    return `<pre><div>${o.split('\n').map((l, i) => `<span class="ln" data-l="${a + i}"><i>${a + i}</i>${l || ' '}</span>`).join('')}</div></pre>`;
  }

  /* ---------- arama ---------- */
  const q = $('#q'), hits = $('#hits'); let sel = 0, found = [];
  const search = () => {
    const s = q.value.trim().toLocaleLowerCase('tr'), low = x => x.toLocaleLowerCase('tr'); if (!s || !S.P) { hits.hidden = true; return; }
    const r = []; const rank = n => { const l = low(n); return l === s ? 0 : l.startsWith(s) ? 1 : l.includes(s) ? 2 : 9; };
    for (const m of S.P.mods) { const k = rank(m.name); if (k < 9) r.push([k, m.name, m.dir || 'dosya', { t: 'mod', m }]); for (const t of m.types) { const z = rank(t.name); if (z < 9 && !t.anon) r.push([z + .2, t.name, 'veri yapısı, ' + m.name, { t: 'mod', m }]); } for (const f of m.fns) { if (f.cb || f.kind === 'top') continue; const z = rank(f.name); if (z < 9) r.push([z + .1, fnTitle(f), m.name, { t: 'fn', f }]); } }
    found = r.sort((a, b) => a[0] - b[0] || a[1].length - b[1].length).slice(0, 30); sel = 0; hits.innerHTML = found.length ? found.map((h, i) => `<button data-i="${i}" class="${i ? '' : 'on'}">${esc(h[1])}<small>${esc(h[2])}</small></button>`).join('') : '<p>Bu adla bir şey yok.</p>'; hits.hidden = false;
  };
  const choose = i => { if (!found[i]) return; hits.hidden = true; q.value = ''; q.blur(); go(found[i][3]); };
  q.oninput = search; q.onfocus = search; q.onkeydown = e => { if (e.key === 'Enter') choose(sel); if (e.key === 'Escape') { hits.hidden = true; q.blur(); } if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(found.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); [...hits.children].forEach((b, i) => { b.classList.toggle('on', i === sel); if (i === sel) b.scrollIntoView({ block: 'nearest' }); }); } };
  hits.onclick = e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.i); }; addEventListener('pointerdown', e => { if (!e.target.closest('#find')) hits.hidden = true; });

  globalThis.codeVisualizer = { S, load, go, fnById };
  load('Örnek: sipariş uygulaması', SAMPLE.map(([path, t]) => ({ path, size: t.length, text: async () => t })), { sample: true });
}
