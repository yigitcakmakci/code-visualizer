/* Tahta: klasörü okur, blokları çizer, taşır, not aldırır, okları canlı günceller.
   Blokların yüzü ve yan bölmeler page.js'te; rehberli okumanın durakları read.js'te; ana yol, bölgeler ve silik komşular story.js'te. */
{
  const $ = s => document.querySelector(s), D = PAGE, stage = $('#stage'), world = $('#world'), blocks = $('#blocks'), wires = $('#wires'), notes = $('#notes'), detail = $('#detail'), readBox = $('#read');
  const mem = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, num = n => n.toLocaleString('tr-TR'), narrow = () => innerWidth < 760;
  const S = { P: null, view: null, nodes: [], edges: [], x: 0, y: 0, z: 1, w: 0, h: 0, sel: null, filter: '', undo: [], open: new Set, plain: true, B: null, handle: null };
  const FLAT = 24, BIG = 70, SEED = 'Örnek: sipariş uygulaması', zoneBox = document.createElement('div'), tags = document.createElement('div'); zoneBox.id = 'zones'; tags.id = 'tags'; world.prepend(zoneBox); wires.after(tags); S.zones = []; S.wide = new Set; S.from = null; S.read = null; S.mat = null; // read: açık okuma; mat: sağda özeti duran malzemeler
  const fresh = () => ({ pos: {}, notes: {}, heads: {}, sym: {} });

  /* ---------- kullanıcının tahtası: yerler, notlar, elle seçilen semboller ---------- */
  const shelf = () => 'cv-board-2:' + S.P.name, save = () => mem.set(shelf(), JSON.stringify(S.B));
  const remember = () => { S.undo.push(JSON.stringify(S.B)); if (S.undo.length > 80) S.undo.shift(); marks(); };
  const marks = () => document.querySelectorAll('[data-do=undo]').forEach(b => b.disabled = !S.undo.length);
  function undo() { const l = S.undo.pop(); if (!l) return; const { read } = S.B; S.B = JSON.parse(l); S.B.read = read; save(); marks(); redraw(); } // okunan yer geri alınmaz
  const viewKey = v => v.t === 'map' ? 'map:' + v.scope : v.t === 'mod' ? 'mod:' + v.m.path + (v.part ? '#' + v.part.name : '') : 'fn:' + fnKey(v.f);
  const fnKey = f => f.key ??= `${f.file.path}#${f.cls}.${f.name}#${f.file.fns.filter(x => x.name === f.name && x.cls === f.cls).indexOf(f)}`;

  /* ---------- klasör okuma ---------- */
  const decode = buf => { const b = new Uint8Array(buf); if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1254').decode(b); } };
  const wanted = p => Object.hasOwn(EXT, extOf(p)) && !SKIP_FILE.test(p) && !p.split('/').slice(0, -1).some(d => SKIP_DIR.test(d));
  const foreign = p => !Object.hasOwn(EXT, extOf(p)) && !p.split('/').some(d => SKIP_DIR.test(d)); // okunmayan türler; üretilmiş klasörler ve gizli dosyalar sayılmaz
  const tick = () => new Promise(r => setTimeout(r)), busy = (t, p = 0) => { $('#busy').hidden = !t; $('#busy p').textContent = t; $('#busy i').style.width = p * 100 + '%'; };
  async function load(name, list, { handle = null, keep, sample = false } = {}) { // list: [{path, size, text()}]; keep: yenilemeden önce bakılan yer
    const old = keep && S.read?.stack, code = list.filter(f => wanted(f.path)), fits = code.filter(f => f.size <= MAX_FILE), L = fits.slice(0, MAX_FILES), skipped = { big: code.length - fits.length, over: fits.length - L.length, bad: 0, kinds: new Map };
    const mats = list.filter(f => foreign(f.path) && f.text && matKind(f.path)).map(f => ({ path: f.path, kind: matKind(f.path), file: f })), read = async l => { for (const m of l) if (m.src == null && !m.big) { try { const t = m.file.size > MAX_FILE ? null : await m.file.text(); if (t == null) m.big = true; else m.src = t.replace(/\r\n?/g, '\n'); } catch { m.big = true; } } };
    await read(mats.filter(m => m.kind === 'html' || m.kind === 'make' || /(^|\/)package\.json$/.test(m.path)).slice(0, 600)); const pages = mats.filter(m => m.kind === 'html' && m.src);
    if (!L.length && !pages.length) { busy(''); return tell('Bu klasörde okuyabildiğim kod yok. JavaScript, TypeScript, Python, Go, PHP, C#, Java, C ve C++ okuyorum.'); }
    const files = []; let t = performance.now();
    for (let i = 0; i < L.length; i++) { try { let src = (await L[i].text()).replace(/\r\n?/g, '\n'); const e = extOf(L[i].path); if (e === 'vue' || e === 'svelte') src = onlyScript(src); files.push(parse(L[i].path, src, EXT[e])); } catch (err) { skipped.bad++; console.warn('Okunamadı:', L[i].path, err); } if (performance.now() - t > 60) { busy(`${num(i + 1)} / ${num(L.length)} dosya okunuyor`, i / L.length); await tick(); t = performance.now(); } }
    if (!files.some(f => /^(cpp|cc|cxx|hpp|hh|hxx|ino)$/.test(extOf(f.path)))) files.forEach(f => { if (f.lang === 'cpp') f.lang = 'c'; });
    files.push(...pagesOf(files, pages)); if (!files.length) { busy(''); return tell('Bu klasördeki sayfalar kod çalıştırmıyor, gösterecek bir iş bulamadım.'); }
    const about = About.readmeOf(list.filter(f => f.text && f.size < 5e5)); if (about) try { about.src = (await about.text() || '').replace(/\r\n?/g, '\n'); } catch { about.src = ''; }
    S.P = { name, skipped, sample, ...link(files) }; for (let i = 0; i < 4; i++) { const need = tieMats(S.P, mats); if (!need.length) break; await read(need); } const on = new Set([...S.P.mats, ...mats.filter(m => m.block)].map(m => m.path));
    S.P.about = About.of(S.P, about, mats); for (const f of list) if (foreign(f.path) && !on.has(f.path) && f !== about) { const e = extOf(f.path), k = e ? '.' + e : 'uzantısız'; skipped.kinds.set(k, (skipped.kinds.get(k) || 0) + 1); } S.read = S.mat = null; showRead(); S.handle = handle; $('[data-do=reload]').hidden = !handle; S.undo = []; S.open.clear(); lexCache.length = 0; busy(''); let b = null; try { b = JSON.parse(mem.get(shelf(), 'null')); } catch { } S.B = { ...fresh(), ...b }; if (S.B.v !== 3) { S.B.pos = {}; S.B.v = 3; } S.seed = !b && sample; S.view = null; marks(); go(again(keep)); if (old) DO.resume();
  }
  function again(v) { // aynı yer yeni okunan kodda da varsa oraya, yoksa en yakın üstüne dön
    const m = v && v.t !== 'map' && S.P.mods.find(m => m.path === (v.m || v.f.file.mod).path), f = m && v.t === 'fn' && m.fns.find(f => f.name === v.f.name && f.cls === v.f.cls); if (f) return { t: 'fn', f }; if (m) return { t: 'mod', m, part: v.part && Parts.of(m)?.find(p => p.name === v.part.name) };
    return v?.t === 'map' && S.P.mods.some(m => within(m, v.scope)) ? { t: 'map', scope: v.scope } : { t: 'map', scope: '' };
  }
  const tell = t => { const e = $('#tell'); e.textContent = t; e.hidden = false; clearTimeout(tell.t); tell.t = setTimeout(() => e.hidden = true, 6000); };
  const fromFiles = fs => fs.map(f => { const p = (f.webkitRelativePath || f.name).replace(/\\/g, '/'); return { path: p.includes('/') ? p.slice(p.indexOf('/') + 1) : p, size: f.size, text: async () => decode(await f.arrayBuffer()), root: p.split('/')[0] }; });
  async function walk(h, pre, out) { for await (const e of h.values()) { if (e.kind === 'directory') { if (!SKIP_DIR.test(e.name)) await walk(e, pre + e.name + '/', out); } else if (wanted(pre + e.name)) { const f = await e.getFile(); out.push({ path: pre + e.name, size: f.size, text: async () => decode(await f.arrayBuffer()) }); if (out.length % 50 === 0) busy(`${num(out.length)} dosya bulundu`); } else if (foreign(pre + e.name)) out.push({ path: pre + e.name, size: 0, text: matKind(e.name) || About.isReadme(pre + e.name) ? async () => { const f = await e.getFile(); return f.size > MAX_FILE ? null : decode(await f.arrayBuffer()); } : null }); } return out; }
  async function fromHandle(h, keep) { busy('Klasöre bakılıyor'); try { await load(h.name, await walk(h, '', []), { handle: h, keep }); } catch (e) { busy(''); tell('Klasör okunamadı. "Klasör aç" ile yeniden dene.'); console.warn(e); } }
  async function pick() { if (window.showDirectoryPicker) { let h; try { h = await showDirectoryPicker({ id: 'kod' }); } catch (e) { if (e.name === 'AbortError') return; } if (h) return fromHandle(h); } $('#dir').click(); }
  $('#dir').onchange = e => { const l = fromFiles([...e.target.files]); e.target.value = ''; if (l.length) load(l[0].root, l); };
  let inside = 0; const veil = on => { if (!on) inside = 0; $('#drop').hidden = !on; }; addEventListener('dragenter', e => { e.preventDefault(); inside++; if (e.dataTransfer?.types.includes('Files')) veil(true); }); addEventListener('dragleave', () => { if (--inside <= 0) veil(false); }); addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', async e => { // klasör ya da tek tek dosyalar
    e.preventDefault(); veil(false); const it = [...e.dataTransfer.items].filter(i => i.kind === 'file'); if (!it.length) return; const en = it.map(i => i.webkitGetAsEntry?.()), fs = it.map(i => i.getAsFile()), hs = await Promise.all(it.map(i => i.getAsFileSystemHandle?.().catch(() => null))); if (it.length === 1 && hs[0]?.kind === 'directory') return fromHandle(hs[0]);
    busy('Dosyalara bakılıyor'); const out = [], rec = async (x, pre) => { if (!x) return; if (x.isDirectory) { if (SKIP_DIR.test(x.name)) return; const r = x.createReader(); for (;;) { const b = await new Promise((y, n) => r.readEntries(y, n)); if (!b.length) break; for (const c of b) await rec(c, pre + x.name + '/'); } } else { const f = await new Promise((y, n) => x.file(y, n)); out.push({ path: pre + x.name, size: f.size, text: async () => decode(await f.arrayBuffer()) }); } };
    try { for (const [i, x] of en.entries()) if (x) await rec(x, ''); else if (fs[i]) out.push(...fromFiles([fs[i]])); } catch (e) { busy(''); console.warn(e); return tell('Bırakılanlar okunamadı. "Klasör aç" ile dene.'); } const one = en.length === 1 && en[0]?.isDirectory; if (one) out.forEach(f => f.path = f.path.slice(f.path.indexOf('/') + 1)); load(one ? en[0].name : 'Bırakılan dosyalar', out);
  });

  /* ---------- gezinme ---------- */
  const within = (m, s) => !s || m.dir === s || m.dir.startsWith(s + '/');
  function items(scope) { const g = new Map, out = [], pre = scope ? scope + '/' : ''; for (const m of S.P.mods) { if (!within(m, scope)) continue; const r = m.dir === scope ? '' : m.dir.slice(pre.length); if (!r) { out.push({ m }); continue; } const k = pre + r.split('/')[0]; if (!g.has(k)) g.set(k, []); g.get(k).push(m); } for (let [d, l] of g) { for (;;) { if (l.some(m => m.dir === d)) break; const n = new Set(l.map(m => m.dir.slice(d.length + 1).split('/')[0])); if (n.size > 1) break; d += '/' + [...n][0]; } out.push(l.length === 1 ? { m: l[0] } : { dir: d, l }); } return out; }
  function scopeOf(m) { let s = ''; for (;;) { if (S.P.mods.filter(x => within(x, s)).length <= FLAT) return s; const it = items(s).find(i => i.dir && within(m, i.dir)); if (!it) return s; s = it.dir; } }
  const up = s => { let d = dirOf(s); while (d && items(d).length < 2) d = dirOf(d); return d; };
  const parentView = v => v.t === 'fn' ? (v.f.parent ? { t: 'fn', f: v.f.parent } : { t: 'mod', m: v.f.file.mod, part: Parts.at(v.f.file.mod, v.f) }) : v.part ? { t: 'mod', m: v.m } : v.t === 'mod' ? { t: 'map', scope: scopeOf(v.m) } : v.scope ? { t: 'map', scope: v.scope.includes('/') ? up(v.scope) : '' } : null;
  function go(v, then, from) { // from: gelinen dosya ve oradaki fonksiyonlar; yeni görünümde işaretli kalır
    const old = S.view; let back = false; if (old) for (let p = parentView(old); p; p = parentView(p)) if (viewKey(p) === viewKey(v)) { back = true; break; }
    S.view = v; S.from = from || null; S.wide.clear(); S.sel = S.edge = S.mat = null; S.filter = ''; closePick(); draw(); fit(true); crumbs(); if (then) { const n = S.nodes.find(then); if (n) { select(n); if (from) frameOn([n, ...near(n)], [n, ...S.nodes.filter(x => x.came)], [n]); else center(n); } } else if (back) { const n = S.nodes.find(n => old.part ? n.p === old.part || n.m && n.m === old.m : n.m && old.m === n.m || n.f && old.f === n.f); if (n) select(n); }
    const k = back ? 1.06 : .94; if (old && !calm()) world.animate([{ opacity: 0, scale: k, translate: `${stage.clientWidth * (1 - k) / 2}px ${stage.clientHeight * (1 - k) / 2}px` }, { opacity: 1, scale: 1, translate: '0 0' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }
  function crumbs() {
    const v = S.view, c = [[S.P.name, { t: 'map', scope: '' }, '']]; const scope = v.t === 'map' ? v.scope : scopeOf(v.t === 'mod' ? v.m : v.f.file.mod); if (scope) { const ps = []; for (let s = scope; s; s = up(s)) ps.unshift(s); let last = ''; for (const s of ps) { c.push([s.slice(last ? last.length + 1 : 0), { t: 'map', scope: s }]); last = s; } }
    const part = v.t === 'fn' ? Parts.at(v.f.file.mod, v.f) : v.part, m = v.t === 'fn' ? v.f.file.mod : v.m; if (m) c.push([m.name, { t: 'mod', m }]); if (part) c.push([part.name, { t: 'mod', m, part }]); if (v.t === 'fn') { const ch = []; for (let f = v.f; f; f = f.parent) ch.unshift(f); for (const f of ch) c.push([f.name, { t: 'fn', f }]); }
    $('#crumbs').replaceChildren(...c.flatMap(([t, w], i) => { const b = document.createElement('button'); b.textContent = b.title = t; b.onclick = () => go(w); if (!i) return [b]; const s = document.createElement('i'); s.textContent = '/'; return [s, b]; }));
    document.body.dataset.level = v.t; D.onView(S, api);
  }

  /* ---------- blokların bilgisi ---------- */
  const mostly = l => { const c = new Map; for (const f of l) { const s = symOfFn(f), k = s.kind; c.set(k, (c.get(k) || 0) + (s.sure && k !== 'tool' ? Story.weighFn(f) : .01)); } return [...c].sort((a, b) => b[1] - a[1])[0][0]; }; // bölümün sembolü: içindeki işlerin çoğu ne yapıyorsa
  const kindOf = n => S.B.sym[n.key] || (n.fl ? mostly(n.fl) : n.m ? symOfMod(n.m).kind : n.f ? symOfFn(n.f).kind : n.ty ? 'data' : 'folder');
  const nameOf = x => x.show ? x.name : Read.nameFn(x);
  const modKey = m => 'f:' + m.path, countOf = m => m.show.length ? num(m.show.length) + ' fonksiyon' : m.types.length ? num(m.types.length) + ' veri yapısı' : num(m.lines) + ' satır';
  const stats = f => { const t = tally(f.body); return [f.params.length && f.params.length + ' girdi', t.ifs && t.ifs + ' karar', t.loops && t.loops + ' döngü'].filter(Boolean).join(', ') || f.l2 - f.l1 + 1 + ' satır'; };
  const refKind = x => S.B.sym[x.show ? modKey(x) : fnKey(x)] || (x.show ? symOfMod(x) : symOfFn(x)).kind;
  function gather(v) { // görünümdeki bloklar ve oklar
    const nodes = [], edges = [];
    if (v.t === 'map') {
      let sc = v.scope; const mods = S.P.mods.filter(m => within(m, sc)); let its = mods.length <= FLAT ? mods.map(m => ({ m })) : items(sc); while (its.length === 1 && its[0].dir) { sc = its[0].dir; its = items(sc); } const where = new Map, E = new Map;
      for (const i of its) { const n = i.dir ? { key: 'd:' + i.dir, sort: '0' + i.dir, name: i.dir.slice(sc ? sc.length + 1 : 0), dir: i.dir, l: i.l, sub: num(i.l.length) + ' dosya', what: '', rows: [...i.l].sort((a, b) => b.in.size - a.in.size), to: { t: 'map', scope: i.dir } } : { key: modKey(i.m), sort: i.m.dir + '/' + i.m.name, name: i.m.name, m: i.m, sub: countOf(i.m), what: i.m.doc, rows: i.m.show, tags: i.m.tags, to: { t: 'mod', m: i.m } }; nodes.push(n); (i.l || [i.m]).forEach(m => where.set(m, n)); }
      for (const m of mods) for (const [t, names] of m.out) { const a = where.get(m), b = where.get(t); if (!a || !b || a === b) continue; const k = nodes.indexOf(a) + '>' + nodes.indexOf(b); if (!E.has(k)) E.set(k, { a, b, names: new Set }); names.forEach(x => E.get(k).names.add(x)); } edges.push(...E.values());
    } else {
      const m = v.m, map = new Map, parts = !v.part && Parts.of(m); if (parts) for (const p of parts) { const n = { key: `p:${m.path}#${p.name}`, sort: String(p.i).padStart(4, '0'), name: p.name, p, fl: p.fns, sub: num(p.fns.length) + ' fonksiyon', what: Parts.say(p), rows: p.fns, to: { t: 'mod', m, part: p } }; nodes.push(n); p.fns.forEach(f => map.set(f, n)); }
      for (const f of parts ? m.show.filter(f => f.kind === 'top') : v.part ? v.part.fns : m.show) { const n = { key: 'n:' + fnKey(f), sort: f.cls + String(f.l1).padStart(6, '0'), name: f.kind === 'get' ? f.name + ' (oku)' : f.kind === 'set' ? f.name + ' (yaz)' : nameOf(f), f, sub: stats(f), what: f.doc || hintFor(f), rows: [...f.out.keys()].filter(x => !x.cb), to: { t: 'fn', f } }; nodes.push(n); map.set(f, n); }
      const upTo = f => { while (f && !map.has(f)) f = f.parent; return map.get(f); }, seen = new Map; for (const f of m.fns) { const a = upTo(f); if (a) for (const [t, c] of f.out) { const b = upTo(t); if (!b || a === b) continue; const k = nodes.indexOf(a) + '>' + nodes.indexOf(b); let e = seen.get(k); if (!e) { seen.set(k, e = { a, b, names: new Set }); if (parts) e.fns = new Map; edges.push(e); } if (parts) { const h = Story.host(t); e.fns.set(h, (e.fns.get(h) || 0) + c); e.names.add(h.name); } } }
      if (!parts) for (const t of m.types) if (!v.part || v.part.i === 0 || v.part.fns.some(f => f.cls === t.name)) if (t.fields.length && !t.local) nodes.push({ key: 't:' + m.path + '#' + t.name, sort: '~' + t.name, name: t.name, ty: t, sub: t.fields.length + ' bilgi', what: t.doc || cut(t.fields.join(', '), 90), rows: [] });
    }
    for (const n of nodes) n.kind = kindOf(n); return { nodes, edges, ...Story.enrich(v, S, nodes, edges, { fnKey, modKey, nameOf, kindOf, countOf }) };
  }

  /* ---------- çizim ---------- */
  function mkBlock(n) {
    const el = n.el = document.createElement('div'); el.className = 'blk' + (n.ghost ? ' ghost' : ''); el.tabIndex = 0; el.dataset.fam = SYM[n.kind][0]; el.dataset.kind = n.kind; if (n.level) el.dataset.lv = n.level; if (n.sure === false) el.dataset.unsure = n.kind === 'tool' ? 'none' : 'guess';
    if (n.ghost) el.title = n.fold ? 'Aç: içindekileri tek tek göster' : 'Dosyasına geç'; if (n.came) el.classList.add('came'); el.setAttribute('role', 'button'); el.setAttribute('aria-label', n.ghost ? `${n.name}, ${n.sub}${n.came ? ', geldiğin yer' : ''}. ${el.title}` : `${n.name}, ${SYM[n.kind][1]}`); el.innerHTML = head(n) + D.block(n, api) + `<div class="mini" aria-hidden="true" style="--l:${Math.max(5, ...n.name.split(/[\s/]+/).map(w => w.length))}"><span>${wrapName(n.ghost ? cut(n.name, 17) : n.name)}</span></div>`; el._n = n; blocks.append(el);
  }
  const wireHtml = (e, i) => { e.i = i; e.base = (e.main ? 'main' : 'minor') + (e.ghost ? ' far' : ''); return `<g data-e="${i}" class="${e.base}"><path class="e"/><path class="run"/><path class="eh"/><path class="hit"/></g>`; };
  function draw() {
    blocks.replaceChildren(); wires.replaceChildren(); notes.replaceChildren(); zoneBox.replaceChildren(); tags.replaceChildren(); guides(); S.nodes = []; S.edges = []; S.zones = []; stage.classList.remove('hov'); const v = S.view, flow = v.t === 'fn'; stage.classList.toggle('flow', flow);
    S.steps = null; if (flow) { S.big = false; stage.classList.remove('big'); drawFlow(v.f); } else {
      const { nodes, edges, zones } = gather(v); Object.assign(S, { nodes, edges, zones, big: nodes.length > BIG || edges.length > 110 }); stage.classList.toggle('big', S.big); nodes.forEach(mkBlock);
      if (S.seed && v.t === 'map') { const n = nodes.find(n => n.name === 'order.ts'); if (n) { S.B.heads[n.key] = 'Örnek not: asıl iş burada dönüyor'; putHead(n); } }
      nodes.forEach(measure); arrange(); wires.innerHTML = edges.map(wireHtml).join(''); edges.forEach(e => e.g = wires.children[e.i]); reroute(); legend(); mkZones();
    }
    if (S.seed && v.t === 'map') { S.B.notes[viewKey(v)] = [{ id: 1, ...freeSpot(208, 64), t: 'Örnek not: boş bir yere çift tıkla, sen de yaz.' }]; S.seed = false; }
    (S.B.notes[viewKey(v)] || []).forEach(o => { putNote(o); if (!flow && !S.same) { const w = o.el.offsetWidth, h = o.el.offsetHeight; if (S.nodes.some(n => o.x < n.x + n.w && o.x + w > n.x && o.y < n.y + n.h && o.y + h > n.y)) { Object.assign(o, freeSpot(w, h)); o.el.style.translate = `${o.x}px ${o.y}px`; } } }); showDetail(); markRead();
  }

  /* klasör bölgeleri: çerçeve içindeki bloklara göre kendini ayarlar, adından tutup topluca taşınır */
  function mkZones() { zoneBox.replaceChildren(...S.zones.map(z => { const d = z.el = document.createElement('div'); d.className = 'zone' + (z.plain ? ' plain' : ''); d.dataset.side = z.plain ? z.key : ''; const b = document.createElement('b'); b.textContent = z.name; if (!z.plain) b.title = 'Sürükle: bütün bölge taşınır'; else if ([...S.wide].some(k => k.startsWith(`g${z.key}:`))) b.insertAdjacentHTML('beforeend', `<button data-do="fold" data-side="${z.key}">Topla</button>`); d.append(b); d._z = z; return d; })); fitZones(); }
  function fitZones() { const floor = Math.max(...[...S.nodes, ...(S.steps || [])].filter(n => !n.ghost).map(n => n.y + n.h)); for (const z of S.zones) { Object.assign(z, Story.frame(z, n => n, floor)); if (z.el) { z.el.classList.toggle('low', z.low); z.el.style.translate = `${z.x}px ${z.y}px`; z.el.style.width = z.w + 'px'; z.el.style.height = z.h + 'px'; } } }
  const measure = n => { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; };
  const put = n => n.el.style.translate = `${n.x}px ${n.y}px`;
  function arrange() { // önce otomatik düzen, sonra kullanıcının taşıdıkları; S.same: her blok bıraktığı yerde
    const { nodes } = S, at = S.B.pos[viewKey(S.view)], win = innerWidth + 'x' + innerHeight; if (!document.body.classList.contains('reading') || S.room?.win !== win) S.room = { win, aw: Math.max(320, stage.clientWidth - 64), ah: Math.max(300, stage.clientHeight - 88) }; const { aw, ah } = S.room; /* okuma açılınca yer daralır ama harita başka türlü dizilmez */ Object.assign(S, Story.place(S, aw, ah));
    for (const n of nodes) { n.x = Math.round(n.x); n.y = Math.round(n.y); } const auto = nodes.map(n => [n.x, n.y]), ok = !!at && Story.recall(S, at, aw, ah); S.same = ok && nodes.every(n => at[n.key]?.[0] === n.x && at[n.key][1] === n.y);
    nodes.forEach((n, i) => { n.moved = Math.abs(auto[i][0] - n.x) + Math.abs(auto[i][1] - n.y) > 1; put(n); }); bounds(); if (at && !ok && S.view.t === 'map' && S.told !== S.P) { S.told = S.P; tell('Proje değişmiş, bloklar yeniden dizildi.'); }
  }
  function bounds() { let r = 0, b = 0; for (const n of S.nodes) { r = Math.max(r, n.x + n.w); b = Math.max(b, n.y + n.h); } S.w = r; S.h = b; }

  function freeSpot(w, h) { // bloklara ve oklara değmeyen ilk boşluk
    for (let y = 0; y + h <= S.h; y += 16) for (let x = 0; x + w <= S.w; x += 24) { const r = { x, y, w, h }; if (![...S.nodes, ...S.zones].some(n => x < n.x + n.w + 26 && x + w > n.x - 26 && y < n.y + n.h + 26 && y + h > n.y - 26) && !S.edges.some(e => e.main !== false && hitsBox(e.pts, r, 18))) return { x, y }; } return { x: 0, y: S.h + 34 };
  }

  /* oklar: yeri değişmeyen bloklarda otomatik düzenin yolları kalır, gerisi yeniden aranır */
  const paintWire = e => { const p = e.pts; if (!p) return; const d = roundPath(trimEnd(p, D.head * 1.2), D.r), [a, r, h, hit] = e.g.children; a.setAttribute('d', d); r.setAttribute('d', d); h.setAttribute('d', arrowHead(p, D.head)); hit.setAttribute('d', d); };
  function reroute(list, light) {
    const all = S.edges, mine = list || all.filter(e => !e.pts || e.a.moved || e.b.moved || S.nodes.some(n => n.moved && n !== e.a && n !== e.b && hitsBox(e.pts, n)));
    if (mine.length) {
      if (S.big) { mine.forEach(e => e.pts = elbow(e.a, e.b)); const best = !light && S.nodes.length < 160 ? mine.filter(e => e.main).slice(0, 140) : []; if (best.length) { const R = new Router(S.nodes, true); for (const e of all) if (e.main && !best.includes(e)) R.mark(e.pts, S.nodes.indexOf(e.a) + 1); for (const e of best) { const o = S.nodes.indexOf(e.a) + 1; e.pts = R.find(e.a, e.b, o) || e.pts; R.mark(e.pts, o); } } } else { // kalabalıkta yalnız ana yol aranır
        const R = new Router(S.nodes, light), set = new Set(mine), far = e => Math.hypot(e.a.x - e.b.x, e.a.y - e.b.y), id = n => S.nodes.indexOf(n) + 1; S.nodes.forEach(n => n.taken = null); for (const e of all) if (!set.has(e) && e.pts) { R.mark(e.pts, id(e.a)); R.claim(e, id(e.a)); }
        const rank = e => e.main === false ? 2 : e.ghost ? 1 : 0; for (const e of [...mine].sort((a, b) => rank(a) - rank(b) || far(a) - far(b))) { e.pts = R.find(e.a, e.b, id(e.a)) || elbow(e.a, e.b); R.mark(e.pts, id(e.a)); }
      }
    }
    if (!S.big) (list || all).forEach(e => straighten(e, all)); (list || all).forEach(paintWire);
  }

  /* ---------- vurgulama: üstüne gelinen ya da seçilen bloğun yolları ---------- */
  function glow(n) {
    if (!n && S.edge) return glowEdge(S.edge); if (!n && !S.filter && S.read?.stack) return glowRead(); stage.classList.toggle('hov', !!n || !!S.filter); blocks.querySelectorAll('.f.hot').forEach(x => x.classList.remove('hot')); for (const x of S.nodes) x.el.classList.toggle('hot', n ? x === n : !!S.filter && x.kind === S.filter && !x.ghost); if (!S.edges.length) return;
    for (const e of S.edges) { const o = e.a === n, i = e.b === n; e.g.setAttribute('class', e.base + (n && (o || i) ? ` hot ${o ? 'out' : 'in'}` : '')); if (n && (o || i)) { e.a.el.classList.add('hot'); e.b.el.classList.add('hot'); } }
    const mine = n ? S.edges.filter(e => e.a === n || e.b === n) : []; mine.forEach(e => wires.append(e.g)); label(mine, n);
  }
  function glowEdge(e) { stage.classList.add('hov'); for (const x of S.nodes) x.el.classList.toggle('hot', x === e.a || x === e.b); blocks.querySelectorAll('.f.hot').forEach(x => x.classList.remove('hot')); e.a.el.classList.add('hot'); e.b.el.classList.add('hot'); for (const o of S.edges) o.g.setAttribute('class', o.base + (o === e ? ' hot out' : '')); wires.append(e.g); label([e], null, true); }
  function label(list, n, must, say) { // parlayan okların üstünde ne taşındığı
    tags.replaceChildren(); const put = [], hit = (r, q, g = 3) => r.x < q.x + q.w + g && r.x + r.w > q.x - g && r.y < q.y + q.h + g && r.y + r.h > q.y - g, walls = S.view.t === 'fn' ? [...S.nodes, ...(S.steps || [])] : S.nodes, hot = walls.filter(x => x.el.classList.contains('hot'));
    for (const e of list.slice(0, 16)) {
      if (!e.pts) continue; const d = document.createElement('div'); d.className = 'cargo ' + (e.b === n ? 'come' : 'go'); d.textContent = say?.get(e) || (e.cargo ??= Story.cargo(e)); tags.append(d); const w = d.offsetWidth, h = d.offsetHeight, segs = []; for (let k = 1; k < e.pts.length; k++) segs.push([e.pts[k - 1], e.pts[k]]); if (e.b !== n) segs.reverse(); const at = [];
      for (const [p, q] of segs) { const flat = Math.abs(p[1] - q[1]) < 1, len = Math.hypot(p[0] - q[0], p[1] - q[1]); if (len < (flat ? Math.min(w, 60) : h + 6)) continue; for (const t of [.5, .3, .7]) at.push({ x: p[0] + (q[0] - p[0]) * t - w / 2, y: p[1] + (q[1] - p[1]) * t - h / 2, w, h }); }
      const spot = at.find(r => !walls.some(x => hit(r, x)) && !put.some(x => hit(r, x))) || at.find(r => !hot.some(x => hit(r, x)) && !put.some(x => hit(r, x))) || must && (at[0] || { x: e.pts[0][0], y: e.pts[0][1] - h - 6, w, h }); if (!spot) { d.remove(); continue; } put.push(spot); d.style.translate = `${spot.x}px ${spot.y}px`;
    }
  }
  let over = null; blocks.addEventListener('pointerover', e => { const n = e.target.closest('.blk')?._n || e.target.closest('.f')?._n; if (n === over || hold) return; over = n; glow(over || S.sel); }); blocks.addEventListener('pointerleave', () => { over = null; if (!hold) glow(S.sel); });
  { const on = e => S.edges[e.target.closest?.('g[data-e]')?.dataset.e]; wires.addEventListener('pointerover', e => { const x = on(e); if (x && !hold) glowEdge(x); }); wires.addEventListener('pointerout', e => { if (on(e) && !hold) glow(S.sel); }); }
  function selectEdge(e) { S.mat = null; if (S.sel?.el) S.sel.el.classList.remove('sel'); S.sel = null; S.edge = e; glowEdge(e); showDetail(); D.onSelect(S, api); strayed(); }
  blocks.addEventListener('focusin', e => { const n = e.target.closest('.blk')?._n; if (n && e.target === n.el && n.el.matches(':focus-visible')) glow(n); });
  function select(n) { S.edge = S.mat = null; if (S.sel?.el) S.sel.el.classList.remove('sel'); S.sel = n || null; if (n) n.el.classList.add('sel'); glow(S.sel); showDetail(); D.onSelect(S, api); strayed(); if (n) uncover(n); }
  function uncover(n) { // açılan ayrıntı seçilen bloğu ve bağlı olduklarını örtüyorsa tahtayı kaydır
    const s = stage.getBoundingClientRect(), d = detail.getBoundingClientRect(); if (!d.width || d.left >= s.right - 1 || d.top >= s.bottom - 1) return; const side = d.width < s.width * .7, near = S.edges.flatMap(e => e.a === n ? [e.b] : e.b === n ? [e.a] : []), P = q => [S.x + q.x * S.z, S.y + q.y * S.z, S.x + (q.x + q.w) * S.z, S.y + (q.y + q.h) * S.z], me = P(n);
    const all = [n, ...near].map(P), o = side ? 0 : 1, wall = (side ? d.left - s.left : d.top - s.top) - 24, room = me[o] - (side ? 30 : 90), over = Math.max(...all.map(r => r[o + 2])) - wall, need = me[o + 2] - wall, by = Math.max(need, Math.min(over, room)); if (by <= 0) return; if (side) S.x -= by; else S.y -= by; world.classList.add('fly'); apply(); setTimeout(() => world.classList.remove('fly'), 380);
  }

  /* ---------- semboller listesi ---------- */
  function legend() {
    const el = $('#legend'), c = {}; S.nodes.forEach(n => n.ghost || (c[n.kind] = (c[n.kind] || 0) + 1)); const ks = Object.keys(SYM).filter(k => c[k]);
    el.innerHTML = ks.map(k => `<button data-sym="${k}" data-fam="${SYM[k][0]}" title="${SYM[k][2]}" aria-pressed="${S.filter === k}">${icon(k)}<span>${SYM[k][1]}</span><b>${c[k]}</b></button>`).join('');
  }
  $('#legend').addEventListener('click', e => { const b = e.target.closest('[data-sym]'); if (!b) return; S.filter = S.filter === b.dataset.sym ? '' : b.dataset.sym; select(null); legend(); });

  /* sembolü elle değiştirme */
  const closePick = () => { $('#pick').hidden = true; };
  function openPick(n, r) {
    const p = $('#pick'), why = n.m ? symOfMod(n.m).why : n.f ? symOfFn(n.f).why : 'yapısından'; p.innerHTML = `<p>${S.B.sym[n.key] ? 'Bu sembolü sen seçtin.' : `${n.sure === false ? 'Emin olamadım, tahminim bu' : 'Kendiliğinden seçildi'}: ${esc(why)}.`} Uymuyorsa değiştir.</p><div>${Object.keys(SYM).map(k => `<button data-k="${k}" data-fam="${SYM[k][0]}" title="${SYM[k][2]}" class="${k === n.kind ? 'on' : ''}">${icon(k)}<span>${SYM[k][1]}</span></button>`).join('')}</div>${S.B.sym[n.key] ? '<button data-k="" class="auto">Otomatiğe dön</button>' : ''}`;
    p.hidden = false; const w = p.offsetWidth, h = p.offsetHeight; p.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left)) + 'px'; p.style.top = Math.max(12, Math.min(innerHeight - h - 12, r.bottom + 8)) + 'px';
    p.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; remember(); if (b.dataset.k) S.B.sym[n.key] = b.dataset.k; else delete S.B.sym[n.key]; save(); closePick(); const key = n.key; redraw(); select(S.nodes.find(x => x.key === key)); };
  }

  /* ---------- notlar ---------- */
  const grow = t => { t.style.height = '0'; t.style.height = t.scrollHeight + 'px'; };
  const head = n => n.ghost ? '' : S.B.heads[n.key] != null ? `<div class="head"><textarea rows="1" spellcheck="false" aria-label="${esc(n.name)} notu" placeholder="Not yaz">${esc(S.B.heads[n.key])}</textarea><button data-do="unhead" aria-label="Notu sil">×</button></div>` : `<button class="addhead" data-do="head">Not ekle</button>`;
  function putHead(n) { n.el.querySelector('.head, .addhead')?.remove(); n.el.insertAdjacentHTML('afterbegin', head(n)); const t = n.el.querySelector('.head textarea'); if (t) grow(t); return t; }
  function resized(n) { // blok büyüyünce alttakileri biraz aşağı it
    const h0 = n.h; measure(n); if (n.h > h0) for (const o of [...S.nodes].sort((a, b) => a.y - b.y)) if (o !== n && o.y >= n.y + h0 - 4) { const over = S.nodes.filter(q => q !== o && q.y < o.y && q.x < o.x + o.w && q.x + q.w > o.x).reduce((m, q) => Math.max(m, q.y + q.h + 16 - o.y), 0); if (over > 0) { o.y += Math.ceil(over); o.moved = true; put(o); } }
    n.moved = true; keep(); save(); reroute(); fitZones();
  }
  const keep = n => { if (n) n.moved = true; S.B.pos[viewKey(S.view)] = Object.fromEntries(S.nodes.map(o => [o.key, [o.x, o.y, o.w, o.h]])); }; // ilk değişiklikte bütün yerler sabitlenir
  function headNote(n) { if (S.B.heads[n.key] == null) { remember(); S.B.heads[n.key] = ''; } const t = putHead(n); resized(n); t.focus(); }
  function unhead(n) { if (S.B.heads[n.key] == null) return; if (S.B.heads[n.key]) remember(); delete S.B.heads[n.key]; save(); putHead(n); resized(n); }
  blocks.addEventListener('input', e => { const n = e.target.closest('.blk')?._n; if (!n || !e.target.matches('textarea')) return; S.B.heads[n.key] = e.target.value; const h = n.el.offsetHeight; grow(e.target); save(); if (n.el.offsetHeight !== h) resized(n); });
  blocks.addEventListener('focusout', e => { const n = e.target.closest('.blk')?._n; if (!n || !e.target.matches('textarea')) return; const was = e.target._was; if (e.target.value.trim()) { if (was && was[0] && was[0] !== e.target.value) { S.undo.push(was[1]); marks(); } return; } if (was && !was[0]) { S.undo.pop(); marks(); } else if (was) S.undo.push(was[1]); delete S.B.heads[n.key]; save(); putHead(n); resized(n); });
  for (const box of [blocks, notes]) box.addEventListener('focusin', e => { if (e.target.matches('textarea')) e.target._was = [e.target.value, JSON.stringify(S.B)]; }); // geri almak için yazmadan önceki hâl
  const noteList = () => S.B.notes[viewKey(S.view)] ??= [];
  function putNote(o) {
    const el = document.createElement('div'); el.className = 'note'; el.innerHTML = `<textarea rows="1" spellcheck="false" aria-label="Not" placeholder="Not yaz">${esc(o.t)}</textarea><button data-do="unnote" aria-label="Notu sil">×</button>`; el._o = o; o.el = el; Object.defineProperty(o, 'el', { enumerable: false }); notes.append(el); el.style.translate = `${o.x}px ${o.y}px`; grow(el.firstChild); return el;
  }
  function addNote(x, y) { remember(); if (S.view.t !== 'fn') keep(); const o = { id: Date.now(), x: Math.round(x), y: Math.round(y), t: '' }; noteList().push(o); const el = putNote(o); el.classList.add('new'); edit(el); D.onNotes(S, api); }
  const edit = el => { el.classList.add('edit'); const t = el.querySelector('textarea'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); };
  const dropNote = (o, quiet) => { if (!quiet) remember(); S.B.notes[viewKey(S.view)] = noteList().filter(x => x !== o); o.el.remove(); save(); D.onNotes(S, api); };
  notes.addEventListener('input', e => { const o = e.target.closest('.note')._o; o.t = e.target.value; grow(e.target); save(); });
  notes.addEventListener('focusout', e => { const el = e.target.closest('.note'); if (!el || !e.target.matches('textarea')) return; el.classList.remove('edit'); const was = e.target._was; if (!el._o.t.trim()) { if (was[0]) S.undo.push(was[1]); else S.undo.pop(); dropNote(el._o, true); } else if (was[0] && was[0] !== el._o.t) S.undo.push(was[1]); marks(); D.onNotes(S, api); });

  /* ---------- fare ve dokunma: taşıma, kaydırma, yakınlaştırma ---------- */
  let hold = null, frame = 0; const pts = new Map, toWorld = (x, y) => { const r = stage.getBoundingClientRect(); return [(x - r.left - S.x) / S.z, (y - r.top - S.y) / S.z]; };
  const guides = (x, y) => { $('#gx').hidden = x == null; $('#gy').hidden = y == null; if (x != null) $('#gx').style.left = x + 'px'; if (y != null) $('#gy').style.top = y + 'px'; };
  stage.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('.ui')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) { hold = null; return; }
    if (e.target.closest('button, a, textarea:focus, .more, .d')) return; const n = e.target.closest('.blk')?._n, note = e.target.closest('.note'), z = !n && !note && e.target.closest('.zone:not(.plain) > b')?.parentNode._z, w = S.edges[!n && !note && e.target.closest('g[data-e]')?.dataset.e]; if (document.activeElement?.matches('textarea') && !e.target.closest('textarea')) document.activeElement.blur();
    hold = { n, o: note?._o, x: e.clientX, y: e.clientY, ox: n ? n.x : note ? note._o.x : S.x, oy: n ? n.y : note ? note._o.y : S.y, id: e.pointerId, moved: false, w, z, was: z && new Map([...z.nodes.map(q => [q, [q.x, q.y]]), ...S.edges.filter(x => x.pts && z.nodes.includes(x.a) && z.nodes.includes(x.b)).map(x => [x, x.pts])]) }; if (note || n || z) e.preventDefault(); if (n) n.el.focus({ preventScroll: true });
  });
  addEventListener('pointermove', e => {
    const was = pts.get(e.pointerId); if (!was) return; const now = [e.clientX, e.clientY]; pts.set(e.pointerId, now);
    if (pts.size === 2) { const o = [...pts].find(([k]) => k !== e.pointerId)[1], r = stage.getBoundingClientRect(); zoom(Math.hypot(now[0] - o[0], now[1] - o[1]) / (Math.hypot(was[0] - o[0], was[1] - o[1]) || 1), (now[0] + o[0]) / 2 - r.left, (now[1] + o[1]) / 2 - r.top); return; }
    if (!hold || hold.id !== e.pointerId) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; if (!hold.moved) { if (Math.abs(dx) + Math.abs(dy) < 5) return; hold.moved = true; if (hold.n && S.view.t === 'fn') { hold.n = null; hold.ox = S.x; hold.oy = S.y; } if (hold.n || hold.o || hold.z) { remember(); closePick(); tags.replaceChildren(); } stage.classList.add(hold.n || hold.o || hold.z ? 'moving' : 'pan'); (hold.n || hold.o)?.el.classList.add('lift'); if (hold.n) { hold.links = S.edges.filter(x => x.a === hold.n || x.b === hold.n); hold.slow = S.nodes.length ** 2 * (hold.links.length + 2) > 12000; glow(hold.n); } }
    hold.dx = dx; hold.dy = dy; hold.free = e.altKey; frame ||= requestAnimationFrame(step);
  });
  function step() {
    frame = 0; if (!hold?.moved) return; const { n, o, z, was } = hold; if (z) { const dx = Math.round(hold.dx / S.z), dy = Math.round(hold.dy / S.z); for (const q of z.nodes) { const p = was.get(q); q.x = p[0] + dx; q.y = p[1] + dy; put(q); } for (const e of S.edges) { const p = was.get(e); if (p) e.pts = p.map(([a, b]) => [a + dx, b + dy]); else if (z.nodes.includes(e.a) || z.nodes.includes(e.b)) e.pts = elbow(e.a, e.b); else continue; paintWire(e); } return fitZones(); } if (!n && !o) { S.x = hold.ox + hold.dx; S.y = hold.oy + hold.dy; return apply(); }
    let x = hold.ox + hold.dx / S.z, y = hold.oy + hold.dy / S.z; if (o) { o.x = Math.round(x); o.y = Math.round(y); o.el.style.translate = `${o.x}px ${o.y}px`; return; }
    let gx = null, gy = null; if (!hold.free) { const t = 7 / S.z, mid = q => [q.x + q.w / 2, q.y + q.h / 2], [mx, my] = mid({ ...n, x, y }); let bx = t, by = t, ax = 0, ay = 0; for (const q of S.nodes) { if (q === n) continue; const [cx, cy] = mid(q); for (const [d, g] of [[cx - mx, cx], [q.x - x, q.x], [q.x + q.w - x - n.w, q.x + q.w]]) if (Math.abs(d) < bx) { bx = Math.abs(d); ax = d; gx = g; } for (const [d, g] of [[cy - my, cy], [q.y - y, q.y]]) if (Math.abs(d) < by) { by = Math.abs(d); ay = d; gy = g; } } x += ax; y += ay; }
    n.x = Math.round(x); n.y = Math.round(y); put(n); guides(gx, gy); fitZones(); const t0 = performance.now(); if (hold.links.length) { if (hold.slow || S.big) { hold.links.forEach(e => { e.pts = elbow(e.a, e.b); paintWire(e); }); } else { reroute(hold.links, true); hold.ms = performance.now() - t0; if (hold.ms > 30) hold.late = (hold.late || 0) + 1; if (hold.late > 2) hold.slow = true; } } S.dragMs = Math.max(S.dragMs || 0, performance.now() - t0);
  }
  const drop = e => {
    pts.delete(e.pointerId); if (!hold || hold.id !== e.pointerId) return; const h = hold; hold = null; stage.classList.remove('moving', 'pan'); guides(); if (e.type === 'pointercancel' && !h.moved) return;
    if (!h.moved) { if (performance.now() - jumped < 350) return; if (h.n?.ghost) jump(h.n); else if (h.n) select(h.n); else if (h.o) edit(h.o.el); else if (h.w) selectEdge(h.w); else if (S.sel || S.edge || S.filter) { S.filter = ''; select(null); legend(); } return; } moved = performance.now();
    if (frame) { cancelAnimationFrame(frame); frame = 0; hold = h; step(); hold = null; guides(); } (h.n || h.o)?.el.classList.remove('lift'); if (h.o) return save(); if (h.z) { Story.slide(h.z, S); h.z.nodes.forEach(n => { n.moved = true; put(n); }); keep(); save(); reroute(); fitZones(); return glow(over || S.sel); } if (!h.n) return;
    makeRoom(h.n); keep(h.n); save(); settle(h.n); fitZones(); glow(over || S.sel);
  }; let moved = 0; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  function settle(n) { const list = S.edges.filter(e => e.a === n || e.b === n || hitsBox(e.pts, n)); if (list.length) reroute(list); }
  function makeRoom(n) { if (Story.dodge(n, S.nodes.filter(q => q !== n))) { n.el.classList.add('glide'); put(n); setTimeout(() => n.el.classList.remove('glide'), 260); } } // başka bloğun üstüne bırakılırsa en yakın boş yere otursun
  const TINY = .6, farOff = () => { const on = S.z < TINY && S.view?.t !== 'fn'; stage.classList.toggle('tiny', on); for (const n of S.nodes) if (n.el && n.el._far !== on) { n.el._far = on; if (!n.ghost) n.el.title = on && n.say?.text || ''; } }; // uzaktan yalnız adlar okunur, cümle üstüne gelince görünür
  const apply = () => { farOff(); world.style.transform = `translate(${S.x}px,${S.y}px) scale(${S.z})`; for (const [k, v] of [['--x', S.x + 'px'], ['--y', S.y + 'px'], ['--z', S.z]]) stage.style.setProperty(k, v); $('#zoom').textContent = '%' + Math.round(S.z * 100); };
  function zoom(k, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) { const z = Math.min(2.4, Math.max(.1, S.z * k)); S.x = cx - (cx - S.x) * z / S.z; S.y = cy - (cy - S.y) * z / S.z; S.z = z; apply(); }
  function fit(first) {
    const p = D.pad(), W = stage.clientWidth, H = stage.clientHeight, aw = W - p.l - p.r, ah = H - p.t - p.b, flow = S.view.t === 'fn'; let x0 = 0, y0 = 0, x1 = S.w, y1 = S.h; if (!flow) { x0 = y0 = Infinity; x1 = y1 = -Infinity; for (const n of [...S.nodes, ...S.zones, ...noteList().map(o => ({ x: o.x, y: o.y, w: o.el?.offsetWidth || 200, h: o.el?.offsetHeight || 60 }))]) { x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x + n.w); y1 = Math.max(y1, n.y + n.h); } if (x0 === Infinity) x0 = y0 = x1 = y1 = 0; }
    let z = Math.min(1.15, aw / (x1 - x0 || 1), ah / (y1 - y0 || 1)); if (first) z = Math.max(z, flow ? Math.min(1, Math.max(.7, aw / (S.w || 1))) : narrow() ? .6 : .29); S.z = Math.max(.1, z); const w = (x1 - x0) * S.z, h = (y1 - y0) * S.z; S.x = p.l - x0 * S.z + (w <= aw ? (aw - w) / 2 : flow ? Math.min(0, aw / 2 - S.ax * S.z) : 0); S.y = p.t - y0 * S.z + (h <= ah && !flow ? (ah - h) / 2 : 0);
    if (first && !flow && (w > aw + 1 || h > ah + 1)) { const f0 = S.view.t === 'map' && Read.entry(S.P), n = f0 && nodeOf(f0) || S.nodes.reduce((a, b) => (b.weigh || 0) > (a.weigh || 0) ? b : a, S.nodes[0]); S.z = Math.max(S.z, .7); S.x = p.l + aw * .32 - (n.x + n.w / 2) * S.z; S.y = p.t + ah * .42 - (n.y + n.h / 2) * S.z; } // sığmayan ekran boş köşeden değil, başlangıç bloğundan açılsın
    apply();
  }
  const near = n => S.edges.flatMap(e => e.a === n ? [e.b] : e.b === n ? [e.a] : []);
  function frameOn(...lists) { // rahat okunacak boyda sığan ilk kümeyi göster; hiçbiri sığmazsa sonuncunun ortasını
    const p = D.pad(), aw = stage.clientWidth - p.l - p.r, ah = stage.clientHeight - p.t - p.b, box = l => { const x = Math.min(...l.map(q => q.x)), y = Math.min(...l.map(q => q.y)); return { x, y, w: Math.max(...l.map(q => q.x + q.w)) - x, h: Math.max(...l.map(q => q.y + q.h)) - y }; }; let b, z; for (const [i, l] of lists.entries()) { b = box(l); z = Math.min(i && i === lists.length - 1 ? .8 : 1.1, aw / b.w, ah / b.h); if (z >= .6) break; } z = Math.max(.6, z);
    S.z = z; S.x = p.l + aw / 2 - (b.x + b.w / 2) * z; S.y = p.t + ah / 2 - (b.y + b.h / 2) * z; world.classList.add('fly'); apply(); setTimeout(() => world.classList.remove('fly'), 520);
  }
  /* silik bloklar: toplu olan yerinde açılır, tek olan kendi dosyasına götürür ve gelinen yer orada silik kalır */
  let jumped = -1e9;
  function jump(g) { jumped = performance.now(); if (g.fold) return unfold(g.ghost, () => S.wide.add(g.key)); visit(g.m || g.f.file.mod, g.f && Story.host(g.f), S.view.t === 'fn' ? [S.view.f] : near(g).map(n => n.f).filter(Boolean)); }
  function visit(m, f, fns = [S.sel?.f || S.view.f].filter(Boolean)) { const v = S.view; if (f && !m.show.includes(f) && v.f?.file.mod === m) f = Story.host(v.f); go({ t: 'mod', m, part: Parts.at(m, f) }, n => !n.ghost && !!f && n.f === f, v.t === 'map' ? null : { mod: v.t === 'fn' ? v.f.file.mod : v.m, fns: new Set(fns.map(Story.host)) }); }
  function unfold(side, change) { // aç ya da topla: ana bloklar ekranda kıpırdamasın, yeni bloklar dışarıda kalırsa görünene kadar kay
    const had = new Set(S.nodes.map(n => n.key)), y0 = S.steps?.[0]?.y; change(); redraw(); if (S.steps?.[0]) { S.y -= (S.steps[0].y - y0) * S.z; apply(); }
    const now = S.nodes.filter(n => n.ghost === side && !had.has(n.key)); if (!now.length) return; const p = D.pad(), W = stage.clientWidth - p.r, H = stage.clientHeight - p.b; if (now.some(n => S.x + n.x * S.z < p.l - 20 || S.y + n.y * S.z < p.t - 20 || S.x + (n.x + n.w) * S.z > W + 20 || S.y + (n.y + n.h) * S.z > H + 20)) frameOn([...now, ...now.flatMap(near)], now);
  }
  /* ---------- rehberli okuma: durakları read.js hazırlar, burada haritada gezilir ---------- */
  /* S.read = { stack: [{f, route, i}], tab, seen }: en alttaki ana yol, üstündekiler girilen yan yollar */
  const last = l => l[l.length - 1], stopNow = () => { const t = S.read?.stack && last(S.read.stack); return t && t.route[t.i]; }, nextNow = () => { const t = last(S.read.stack); return t.route[t.i + 1]; };
  const nodeOf = f => { const h = Story.host(f), m = f.file.mod; return S.nodes.find(n => !n.ghost && (n.fl ? n.fl.includes(h) : n.f ? n.f === h || n.f === f : n.m ? n.m === m : n.l?.includes(m))); };
  const byKey = k => { const p = k.slice(0, k.indexOf('#')), f = S.P.files.find(f => f.path === p); return f?.fns.find(x => fnKey(x) === k); };
  const lay = (stack, f) => { const ban = new Set(stack.flatMap(t => t.route.map(s => s.f))); ban.delete(f); stack.push({ f, route: !stack.length && f === Read.entry(S.P) ? Read.path(S.P) : Read.route(f, ban), i: 0 }); return stack; };
  function savedRead() { // en son kalınan yer; kod değiştiyse bulunabildiği kadarıyla
    const o = S.B.read; if (!o?.stack?.length) return null; const stack = []; for (const [k, at] of o.stack) { const f = byKey(k); if (!f) break; lay(stack, f); const t = last(stack); t.i = Math.max(0, t.route.findIndex(s => fnKey(s.f) === at)); } return stack.length && (stack.length > 1 || stack[0].i) ? stack : null;
  }
  const seenKeys = () => new Set(S.B.read?.seen || []), mainStack = () => { const f = Read.entry(S.P); return f ? lay([], f) : null; };
  function openRead(stack, fresh) { if (!stack) return tell('Bu projede okunacak bir fonksiyon bulamadım.'); const was = !!S.read?.stack; S.read = { stack, at: was ? S.read.at : fresh === 'map' ? 'map' : S.view.t, tab: S.read?.tab || S.B.read?.tab || 'sum', seen: fresh ? new Set : seenKeys(), wide: false }; S.sel?.el?.classList.remove('sel'); S.sel = S.edge = S.mat = null; S.filter = ''; showStop(!was); }
  function showRead() { // bölümü aç ya da kapat; haritanın boyu değişir
    const on = !!S.read; document.body.classList.toggle('reading', on); readBox.hidden = !on; readBox.innerHTML = on ? Read.panel(S, api) : ''; W0 = stage.clientWidth;
  }
  function showStop(first) { // durağı anlat, haritayı oraya getir
    const s = stopNow(); S.read.seen.add(fnKey(s.f)); S.read.wide = false; S.B.read = { tab: S.read.tab, stack: S.read.stack.map(t => [fnKey(t.f), fnKey(t.route[t.i].f)]), seen: [...S.read.seen].slice(-4000) }; save();
    showRead(); if (first) fit(true); if (!seek()) { showDetail(); markRead(); D.onView(S, api); } frameRead(first);
  }
  function seek() { // durak bu görünümde yoksa, sıradakiyle birlikte görüneceği yere geç
    const s = stopNow(), v = S.view, m = s.f.file.mod, x = nextNow(), to = x && x.f.file.mod !== m ? x.f : null, at = S.read.at, n = v.t === 'map' && nodeOf(s.f), move = v => { go(v, () => false); return true; }; // hangi düzeyde okunuyorsa orada kalır: harita, dosya ya da adımlar
    if (at === 'fn') return (v.t !== 'fn' || v.f !== s.f) && move({ t: 'fn', f: s.f }); if (at === 'mod') { const part = Parts.at(m, s.f); return (v.t !== 'mod' || v.m !== m || v.part && v.part !== part) && move({ t: 'mod', m, part: v.t === 'mod' && !v.part && v.m !== m ? undefined : part }); }
    if (n && (to ? nodeOf(to) && nodeOf(to) !== n : n.m)) return false; let sc = ''; const has = (i, m) => i.m ? i.m === m : i.l.includes(m); for (;;) { if (S.P.mods.filter(q => within(q, sc)).length <= FLAT) break; const its = items(sc), i = its.find(i => has(i, m)); if (!i?.dir || to && !has(i, to.file.mod)) break; sc = i.dir; } return (v.t !== 'map' || v.scope !== sc) && move({ t: 'map', scope: sc });
  }
  function frameRead(force) { // ikisi de görünüyorsa harita kıpırdamaz
    if (S.view.t === 'fn') return; const s = stopNow(), a = nodeOf(s.f), x = nextNow(), b = x && nodeOf(x.f); if (!a) return; const l = b ? [a, b] : [a], W = stage.clientWidth, H = stage.clientHeight; if (!force && S.z >= .5 && l.every(n => S.x + n.x * S.z > 4 && S.y + n.y * S.z > 4 && S.x + (n.x + n.w) * S.z < W - 4 && S.y + (n.y + n.h) * S.z < H - 14)) return; frameOn(S.nodes, l, [a]);
  }
  function markRead() { // haritada: şimdiki durak, okunmayanlar
    const s = stopNow(); if (!s) return; const cur = nodeOf(s.f), done = new Set, doneF = new Set; for (const k of S.read.seen) { const p = k.slice(0, k.indexOf('#')); done.add(p); doneF.add(k); } blocks.querySelectorAll('.nowfn').forEach(x => x.remove()); const read = n => n.f ? doneF.has(fnKey(n.f)) : (n.l || (n.m ? [n.m] : [])).some(m => m.files.some(f => done.has(f.path)));
    for (const n of S.nodes) { n.el.classList.toggle('now', n === cur); n.el.classList.toggle('unread', !n.ghost && n !== cur && !read(n)); } if (cur) cur.el.insertAdjacentHTML('beforeend', `<p class="nowfn">${cur.f ? 'Şimdi burası' : esc(cut((cur.l ? s.f.file.mod.name + ', ' : '') + nameOf(s.f), 44))}</p>`); if (!S.sel && !S.edge) glow(null); strayed();
  }
  function glowRead() { // geldiği ok turuncu, gittikleri mavi
    stage.classList.remove('hov'); blocks.querySelectorAll('.hot').forEach(x => x.classList.remove('hot')); if (S.view.t === 'fn') { S.edges.forEach(e => e.g.setAttribute('class', e.base)); return tags.replaceChildren(); }
    const s = stopNow(), a = nodeOf(s.f), near = (f, side) => f && (nodeOf(f) || S.nodes.find(n => n.ghost === side && (n.f ? n.f === Story.host(f) : n.m === f.file.mod))), up = near(s.from, 'in'), to = new Map, say = new Map, on = []; for (const f of Read.goes(s.f, S.read.stack.flatMap(t => t.route.map(x => x.f)))) { const n = near(f, 'out'); if (n && n !== a) to.has(n) ? to.get(n).push(f) : to.set(n, [f]); }
    for (const e of S.edges) { const o = a && e.a === a && to.get(e.b), i = a && e.b === a && e.a === up; e.g.setAttribute('class', e.base + (o ? ' hot out' : i ? ' hot in' : '')); if (o || i) { on.push(e); const l = o || [s.f], w = l.map(Read.takes).find(Boolean) || Read.nameFn(l[0]); say.set(e, cut(w, 38)); wires.append(e.g); (o ? e.b : e.a).el.classList.add('hot'); } } label(on, a, false, say);
  }
  function strayed() { // okurken başka yere bakılıyorsa "Okumaya dön" görünür
    const b = readBox.querySelector('.backto'), s = stopNow(); if (!b || !s) return; const away = S.view.t === 'fn' ? S.view.f !== s.f : !nodeOf(s.f); if (!away) S.read.at = S.view.t; b.hidden = !(away || S.sel || S.edge || S.mat || S.filter);
  }
  function enterRead(f) { // bir işi okumaya başla: yol üstündeyse oraya git, değilse yan yol aç
    if (!f) return; let st = S.read?.stack || savedRead(); if (!st) return openRead(Read.entry(S.P) === f ? mainStack() : lay([], f), true); for (let k = st.length - 1; k >= 0; k--) { const i = st[k].route.findIndex(s => s.f === f); if (i >= 0) { st.length = k + 1; st[k].i = i; return openRead(st); } } openRead(lay(st, f));
  }
  function stepRead(d) { const st = S.read?.stack; if (!st) return; const t = last(st), i = t.i + d; if (i >= 0 && i < t.route.length) t.i = i; else if (st.length > 1) st.pop(); else return; S.sel?.el?.classList.remove('sel'); S.sel = S.edge = S.mat = null; showStop(); }
  function closeRead() { S.read = null; showRead(); S.edges.forEach(e => e.g?.setAttribute('class', e.base)); tags.replaceChildren(); blocks.querySelectorAll('.nowfn').forEach(x => x.remove()); S.nodes.forEach(n => n.el.classList.remove('now', 'unread', 'hot')); showDetail(); D.onView(S, api); fit(true); }
  readBox.addEventListener('click', e => {
    const more = e.target.closest('[data-fold], [data-rest]'); if (more) return Read.fold(more); const q = (s, k) => e.target.closest(s)?.dataset[k], tab = q('[data-tab]', 'tab'), to = q('[data-read]', 'read'), fn = q('[data-fn]', 'fn'), chart = q('[data-chart]', 'chart'), line = !fn && q('[data-line]', 'line'); if (tab) { S.read.tab = tab; S.B.read.tab = tab; save(); showRead(); strayed(); } else if (to || fn) { e.stopPropagation(); enterRead(byId(+(to || fn))); } else if (chart) go({ t: 'fn', f: byId(+chart) }); else if (line) { const [a, b] = line.split(',').map(Number); S.read.tab = 'code'; showRead(); strayed(); let one; readBox.querySelectorAll('.ln').forEach(l => { if (+l.dataset.l >= a && +l.dataset.l <= b) { l.classList.add('on'); one ??= l; } }); one?.scrollIntoView({ block: 'center' }); }
  });
  function center(n) { const p = D.pad(), W = stage.clientWidth - p.l - p.r, H = stage.clientHeight - p.t - p.b, x = S.x + n.x * S.z, y = S.y + n.y * S.z; if (x >= p.l - 8 && y >= p.t - 8 && x + n.w * S.z <= p.l + W + 8 && y + n.h * S.z <= p.t + H + 8) return; /* zaten görünüyorsa harita yerinde kalır */ S.x = p.l + W / 2 - (n.x + n.w / 2) * S.z; S.y = p.t + H / 2 - (n.y + n.h / 2) * S.z; world.classList.add('fly'); apply(); setTimeout(() => world.classList.remove('fly'), 380); }
  stage.addEventListener('wheel', e => { if (e.target.closest('.ui, .scrolls')) return; e.preventDefault(); const r = stage.getBoundingClientRect(), u = e.deltaMode ? 30 : 1; if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * u * .0022), e.clientX - r.left, e.clientY - r.top); else { S.x -= (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * u; if (!e.shiftKey) S.y -= e.deltaY * u; apply(); } }, { passive: false });
  stage.addEventListener('dblclick', e => { if (e.target.closest('.ui, button, textarea, .d') || performance.now() - Math.max(moved, jumped) < 350) return; const n = e.target.closest('.blk')?._n; if (n) { if (n.to) go(n.to); return; } if (e.target.closest('.note, .f')) return; const [x, y] = toWorld(e.clientX, e.clientY); addNote(x - 12, y - 12); });

  /* ---------- düğmeler ve tuşlar ---------- */
  const redraw = () => { const k = S.sel?.key, { x, y, z } = S; S.sel = null; draw(); Object.assign(S, { x, y, z }); apply(); const n = k && S.nodes.find(n => n.key === k); if (n) select(n); D.onView(S, api); };
  function tidy() { const k = viewKey(S.view); if (!S.B.pos[k]) return fit(false); remember(); delete S.B.pos[k]; save(); const was = new Map(S.nodes.map(n => [n.key, [n.x, n.y]])); redraw(); if (!calm()) for (const n of S.nodes) { const p = was.get(n.key); if (p) n.el.animate([{ translate: `${p[0]}px ${p[1]}px` }, { translate: `${n.x}px ${n.y}px` }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }); } if (!calm()) wires.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], 520); fit(false); }
  const DO = {
    open: pick, reload: () => S.handle && fromHandle(S.handle, S.view), undo, tidy, fit: () => fit(false), in: () => zoom(1.25), out: () => zoom(.8), back: () => { const p = parentView(S.view); if (p) go(p); }, close: () => select(null),
    note: () => { const p = D.pad(), r = stage.getBoundingClientRect(), [x, y] = toWorld(r.left + p.l + (stage.clientWidth - p.l - p.r) / 2, r.top + p.t + (stage.clientHeight - p.t - p.b) / 2); addNote(x - 100, y - 30); },
    read: () => { if (S.read) return closeRead(); const st = savedRead(); if (!st) return openRead(mainStack(), 'map'); S.read = { ask: `${nameOf(last(st).route[last(st).i].f)}, ${st.length > 1 ? 'yan yolda ' : ''}durak ${last(st).i + 1} / ${last(st).route.length}` }; showRead(); showDetail(); D.onView(S, api); fit(true); },
    resume: () => openRead(savedRead() || mainStack()), restart: () => openRead(mainStack(), 'map'), next: () => stepRead(1), prev: () => stepRead(-1), widen: () => { S.read.wide = true; showRead(); strayed(); },
    readback: () => { if (S.sel?.el) S.sel.el.classList.remove('sel'); S.sel = S.edge = S.mat = null; if (S.filter) { S.filter = ''; legend(); } showDetail(); if (!seek()) { markRead(); D.onSelect(S, api); } frameRead(); }, readhere: () => { const n = S.sel, m = n?.m || n?.l?.reduce((a, b) => Story.walk(S.P).M.get(b) < Story.walk(S.P).M.get(a) ? b : a) || S.view.m; enterRead(n?.f || (n?.p || S.view.part) && Parts.start(n?.p || S.view.part) || (S.view.t === 'fn' ? S.view.f : m && Read.startOf(m))); },
    all: () => { S.all = !S.all; stage.classList.toggle('all', S.all); D.onView(S, api); },
    head: (e, n) => headNote(n || S.sel), unhead: (e, n) => unhead(n), unnote: e => dropNote(e.target.closest('.note')._o), enter: () => S.sel?.to && go(S.sel.to), fold: e => { const s = e.target.dataset.side; unfold(s, () => S.wide.forEach(k => k.startsWith(`g${s}:`) && S.wide.delete(k))); }, sym: (e, n) => (n || S.sel) && openPick(n || S.sel, e.target.closest('[data-do]').getBoundingClientRect()),
    plain: () => { S.plain = !S.plain; document.querySelectorAll('[data-do=plain]').forEach(b => b.textContent = S.plain ? 'Kodu göster' : 'Sade göster'); redraw(); }
  };
  document.addEventListener('click', e => {
    if (performance.now() - moved < 60) return;
    const b = e.target.closest('[data-do]'); if (b) { DO[b.dataset.do]?.(e, b.closest('.blk')?._n); return; } if (!e.target.closest('#pick')) closePick();
    const st = e.target.closest('[data-stop]'); if (st) return enterRead(byId(+st.dataset.stop)); const mt = e.target.closest('[data-mat]'); if (mt) return showMats(mt.dataset.mat.split(',').map(i => S.P.mats[i])); if (e.target.closest('#read')) return; const r = e.target.closest('[data-ref]'); if (r) return reveal(r.dataset.ref, !!r.closest('#detail')); const pt = e.target.closest('[data-part]'); if (pt) { const [id, i] = pt.dataset.part.split(':'), m = S.P.mods.find(m => m.id === id); return go({ t: 'mod', m, part: Parts.of(m)[+i] }); } const f = e.target.closest('[data-fn]'); if (f) return go({ t: 'fn', f: byId(+f.dataset.fn) }); const o = e.target.closest('[data-open]'); if (o) { S.open.add(o.dataset.open); return redraw(); }
    const box = e.target.closest('.f[data-a]'); if (box) lines(+box.dataset.a, +box.dataset.b, box);
  });
  document.addEventListener('mousedown', e => { if (e.target.closest('[data-do=unhead], [data-do=unnote]')) e.preventDefault(); });
  const byId = id => { for (const f of S.P.files) for (const x of f.fns) if (x.id === id) return x; };
  function reveal(ref, linked) { const f = ref[0] === 'n' && byId(+ref.slice(1)), m = f ? f.file.mod : S.P.mods.find(m => m.id === ref), here = S.nodes.find(n => !n.ghost && (f ? n.f === f : n.m === m)); if (here) { select(here); center(here); return; } if (f) return m.show.includes(f) ? visit(m, f) : go({ t: 'fn', f }); if (linked && S.view.t !== 'map') return visit(m); go({ t: 'map', scope: scopeOf(m) }, n => n.m === m); }
  addEventListener('keydown', e => {
    if (e.target.matches('textarea, input')) { if (e.key === 'Escape') e.target.blur(); return; } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return undo(); } if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (S.read?.stack && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); return DO[e.key === 'ArrowRight' ? 'next' : 'prev'](); }
    if (e.key === 'Enter' && e.target.matches('a.go')) return e.target.click(); const n = e.target.closest?.('.blk')?._n; if (n && e.target === n.el) { if (n.ghost && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return jump(n); } if (e.key === 'Enter') { e.preventDefault(); return n.to && go(n.to); } if (e.key === ' ') { e.preventDefault(); return select(S.sel === n ? null : n); } const d = { ArrowUp: [0, -10], ArrowDown: [0, 10], ArrowLeft: [-10, 0], ArrowRight: [10, 0] }[e.key]; if (d && S.view.t !== 'fn') { e.preventDefault(); if (!e.repeat) remember(); n.x += d[0]; n.y += d[1]; put(n); keep(n); save(); fitZones(); return settle(n); } }
    if (e.key === 'Escape' || e.key === 'Backspace') { if (!$('#pick').hidden) return closePick(); if ((S.sel || S.edge || S.mat) && e.key === 'Escape') return select(null); return DO.back(); } if (e.key === '/') { e.preventDefault(); $('#q').focus(); } if (e.key.toLowerCase() === 'n') { e.preventDefault(); DO.note(); } if (e.key === '+') zoom(1.25); if (e.key === '-') zoom(.8); if (e.key === '0') fit(false);
  });

  /* ---------- ayrıntılar ---------- */
  const chip = x => x.set ? `<button class="chip" data-part="${x.m.id}:${x.i}" data-fam="${SYM[mostly(x.fns)][0]}">${icon(mostly(x.fns))}<span>${esc(x.name)}</span></button>` : `<button class="chip" data-ref="${x.show ? x.id : 'n' + x.id}" data-fam="${SYM[refKind(x)][0]}">${icon(refKind(x))}<span>${esc(nameOf(x))}</span></button>`;
  const group = (h, l, max = 14, w = '') => l.length ? `<section><h3${w}>${h}</h3><div class="chips">${l.slice(0, max).map(chip).join('')}${l.length > max ? `<i>ve ${num(l.length - max)} tane daha</i>` : ''}</div></section>` : '';
  function showMats(l) { S.edge = null; S.sel?.el?.classList.remove('sel'); S.sel = null; S.mat = l; glow(null); showDetail(); D.onSelect(S, api); strayed(); }
  function edgeInfo(e) { // seçilen okun anlatımı
    const l = Story.trade(e), side = n => { const x = n.m || n.f; return x && !n.flow ? chip(x) : ''; }, a = e.a.flow ? S.view.f.name : e.a.name, rows = l.slice(0, 10).map(x => `<button class="deal" data-ref="n${x.f.id}"><b>${esc(nameOf(x.f))}</b><span>${x.gets.length ? 'Giden: ' + esc(x.gets.join(', ')) : x.f.params.length ? 'Giden: ' + esc(cut(x.f.params.join(', '), 60)) : 'Bir şey göndermez, yalnız çalıştırır'}</span><span>${x.back ? 'Dönen: sonuç' : 'Geri bir şey dönmez'}</span></button>`).join('');
    return `<div class="d"><header><div><h2>${esc(a)} → ${esc(e.b.name)}</h2><p>${esc(a)}, ${esc(e.b.name)} içindeki işleri kullanıyor</p></div><button class="x" data-do="close" aria-label="Kapat">×</button></header><div class="chips ends">${side(e.a)}${side(e.b)}</div><section><h3>Bu oktan geçenler</h3>${rows || `<p class="dim">${e.names?.size ? 'Kullandığı bilgi biçimi: ' + esc([...e.names].join(', ')) : 'Dosyayı kullanıyor, ama hangi işi çağırdığını göremedim.'}</p>`}${l.length > 10 ? `<p class="dim">ve ${l.length - 10} iş daha</p>` : ''}</section></div>`;
  }
  function info(n) { // seçilen bloğun anlatımı
    const f = n.f, m = n.m, real = l => [...l].filter(x => !x.cb), tie = n.p && Parts.ties(n.p), uses = tie ? tie.go : m ? [...m.out.keys()] : f ? real(f.out.keys()) : [], by = tie ? tie.come : m ? [...m.in.keys()] : f ? real(f.in.keys()) : []; const k = SYM[n.kind];
    const say = n.what && !n.ty ? n.what : n.ty ? 'Tuttuğu bilgiler: ' + n.ty.fields.join(', ') : n.dir ? `İçinde ${n.sub} var.` : f && f.params.length ? `${f.params.join(', ')} alır.` : '';
    const tale = n.say?.guess ? n.say.text : '';
    return `<div class="d"><header><button class="sym" data-do="sym" data-fam="${k[0]}" title="Sembolü değiştir">${icon(n.kind)}</button><div><h2>${esc(n.name)}</h2><p>${k[1]}: ${k[2].toLocaleLowerCase('tr')}${n.sure === false ? n.kind === 'tool' ? ' <i class="hm">(ipucu yok)</i>' : ' <i class="hm">(emin değilim)</i>' : ''}</p></div><button class="x" data-do="close" aria-label="Kapat">×</button></header><div class="acts">${n.to ? `<button class="go1" data-do="enter">${f ? 'Adımlarını gör' : 'İçine gir'}</button>` : ''}${n.f || n.p || (m ? [m] : n.l || []).some(x => x.show.length) ? '<button data-do="readhere">Buradan oku</button>' : ''}<button data-do="head">${S.B.heads[n.key] != null ? 'Notu düzenle' : 'Not ekle'}</button></div><div class="cols"><section class="say"><h3>Ne yapar</h3>${tale ? `<p>${esc(tale)}</p><p class="dim">Kodda açıklama yok, bunu adından ve yapısından çıkardım.</p>` : say ? `<p>${esc(cut(say, 260))}</p>` : ''}<p class="dim">${esc(n.sub)}</p></section>${group(f ? 'Çağırdıkları' : 'Kullandıkları', uses, 14, ' data-w="go"')}${group(f ? 'Onu çağıranlar' : 'Onu kullananlar', by, 14, ' data-w="come"')}${D.matList(m ? m.mats : f && (f.file.mod.mats || []).filter(x => x.users.get(f.file.mod).fns.has(f)))}${n.fl ? group('İçindekiler', n.fl, 24) : m ? group('İçindekiler', m.show, 20) : n.dir ? group('İçindekiler', n.rows, 20) : ''}${f ? `<section class="src"><h3>Kod</h3>${code(f.file, f.l1, Math.min(f.l2, f.l1 + 79))}</section>` : ''}</div></div>`;
  }
  function showDetail() {
    const flow = S.view.t === 'fn', n = S.sel; document.body.classList.toggle('picked', !!n || !!S.edge || !!S.mat || flow && !S.read); if (S.mat) { detail.innerHTML = D.mats(S.mat, api); detail.scrollTop = 0; return; } if (S.edge) { detail.innerHTML = edgeInfo(S.edge); detail.scrollTop = 0; detail.hidden = false; return; }
    if (flow && !n) { const f = S.view.f, k = refKind(f); detail.innerHTML = `<div class="d"><header><span class="sym" data-fam="${SYM[k][0]}">${icon(k)}</span><div><h2>${esc(f.name)}</h2><p>${SYM[k][1]}: ${SYM[k][2].toLocaleLowerCase('tr')}</p></div></header><div class="acts"><button data-do="readhere">Buradan oku</button></div><div class="cols">${f.doc || hintFor(f) ? `<section class="say"><p>${esc(cut(f.doc || hintFor(f), 260))}</p></section>` : ''}<section class="src"><h3>Kod</h3>${code(f.file, f.l1, f.l2)}</section></div></div>`; detail.hidden = false; return; }
    if (n) { detail.innerHTML = info(n); detail.scrollTop = 0; } else detail.innerHTML = D.empty(S, api); detail.hidden = false;
  }
  function code(file, a, b) {
    const X = tokens(file), K = kwOf(LANG[file.lang]), src = file.full ?? file.src, s = X.LS[a - 1] || 0, e = b < X.LS.length ? X.LS[b] - 1 : src.length, m = []; for (const c of X.C) if (c.e > s && c.s < e) m.push([c.s, c.e, 'c']); for (const t of X.T) { if (t.e <= s) continue; if (t.s >= e) break; const k = t.t === 'str' ? 's' : t.t === 'num' ? 'm' : t.t === 'id' && K.has(src.slice(t.s, t.e)) ? 'k' : ''; if (k) m.push([t.s, t.e, k]); }
    m.sort((x, y) => x[0] - y[0]); let o = '', p = s; const add = (z, c) => { o += z.split('\n').map(l => l && c ? `<span class="${c}">${esc(l)}</span>` : esc(l)).join('\n'); }; for (const [x, y, c] of m) { if (y <= p) continue; const q = Math.max(x, p); add(src.slice(p, q)); add(src.slice(q, Math.min(y, e)), c); p = Math.min(y, e); } add(src.slice(p, e));
    return `<pre class="scrolls"><div>${o.split('\n').map((l, i) => `<span class="ln" data-l="${a + i}"><i>${a + i}</i>${l || ' '}</span>`).join('')}</div></pre>`;
  }
  function lines(a, b, box) { blocks.querySelectorAll('.f.sel').forEach(x => x.classList.remove('sel')); box.classList.add('sel'); let first; detail.querySelectorAll('.ln').forEach(l => { const on = +l.dataset.l >= a && +l.dataset.l <= b; l.classList.toggle('on', on); if (on) first ??= l; }); first?.scrollIntoView({ block: 'nearest' }); }

  /* ---------- bir fonksiyonun adımları ---------- */
  function drawFlow(f) {
    const mk = (cls, html, l) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; if (l) { d.dataset.a = l[0]; d.dataset.b = l[1]; } blocks.append(d); return d; }, W = [], Hd = [], T = [];
    const spec = buildFlow(f, { plain: S.plain, open: S.open, box: (c, h, l) => mk('f ' + c, h, l), frame: c => mk('fr ' + c, '') }), up = callersOf(f), dy = up.dy, G = [], g = layoutFlow(spec, (el, x, y, w, h) => { y += dy; el._at = [x, y]; el.style.translate = `${x}px ${y}px`; if (w) { el.style.width = w + 'px'; el.style.height = h + 'px'; } }, (p, c, label, arrow) => { if (dy) p = p.map(q => [q[0], q[1] + dy]); G.push(p); W.push(`<path class="w ${c}" d="${roundPath(arrow ? trimEnd(p, 7) : p, D.r)}"/>`); if (arrow) Hd.push(`<path class="wh ${c}" d="${arrowHead(p, 5.5)}"/>`); if (label) { const [a, b] = p, hz = Math.abs(a[1] - b[1]) < 1; T.push(hz ? `<text class="wl ${c}" x="${a[0] + (b[0] > a[0] ? 8 : -8)}" y="${a[1] - 8}" text-anchor="${b[0] > a[0] ? 'start' : 'end'}">${label}</text>` : `<text class="wl ${c}" x="${a[0] + 9}" y="${Math.min((a[1] + b[1]) / 2 + 5, a[1] + 21)}">${label}</text>`); } });
    wires.innerHTML = W.join('') + Hd.join('') + T.join(''); S.w = g.w; S.h = g.h + dy; S.ax = g.ax; flowNeighbours(f, up, G);
  }
  /* adım şemasının çevresi: üstte bu işi çağıranlar, altta adımların çağırdıkları */
  const homeOf = f => { while (f.cb && f.parent) f = f.parent; return f; }, insideOf = (x, f) => { for (; x; x = x.parent) if (x === f) return true; return false; };
  const ghostOf = (f, s) => { const n = { key: `g${s}:${fnKey(f)}`, name: nameOf(f), f, ghost: s, level: 1, sub: f.file === S.view.f.file ? 'aynı dosyada' : f.file.mod.name, sure: true, fs: [f] }; n.kind = kindOf(n); return n; };
  function around(l, s) { // komşular; çoksa dosya dosya toplanır
    const by = new Map, out = [], home = S.view.f.file.mod, many = l.length > 8; for (const f of l) { const m = f.file.mod; if (!by.has(m)) by.set(m, []); by.get(m).push(f); }
    for (const f of l) { const m = f.file.mod, fs = by.get(m), key = `g${s}:${modKey(m)}`; if (S.wide.has(key) || fs.length < (many ? 2 : m === home ? 9 : 4)) { out.push(ghostOf(f, s)); continue; } if (fs[0] !== f) continue; const n = { key, name: m.name, m, ghost: s, level: 1, fold: true, sub: fs.length + ' fonksiyon', sure: true, fs }; n.kind = kindOf(n); out.push(n); }
    if (out.length > 11 && !S.wide.has(`g${s}:more`)) { const cut = out.splice(10), fs = cut.flatMap(n => n.fs); out.push({ key: `g${s}:more`, name: `${fs.length} fonksiyon daha`, ghost: s, level: 1, kind: 'folder', fold: true, sub: cut.slice(0, 2).map(n => n.name).join(', '), sure: true, fs }); } return out;
  }
  function callersOf(f) {
    let l = [...new Set([...f.in.keys()].map(homeOf))].filter(x => x !== f && !insideOf(x, f)); if (!l.length && f.parent) l = [homeOf(f.parent)]; l.sort((a, b) => Story.weighFn(b) - Story.weighFn(a)); const ns = around(l, 'in'); ns.forEach(n => { mkBlock(n); measure(n); });
    const rows = []; ns.forEach((n, i) => (rows[i >> 2] ??= []).push(n)); let y = 40; for (const r of rows) { r.forEach(n => n.y = y); y += Math.max(...r.map(n => n.h)) + 26; } ns.rows = rows; ns.dy = ns.length ? y + 42 : 0; return ns;
  }
  function flowNeighbours(f, up, G) {
    const steps = S.steps = [...blocks.querySelectorAll('.f')].filter(el => el._at).map(el => ({ el, flow: true, x: el._at[0], y: el._at[1], w: el.offsetWidth, h: el.offsetHeight, hex: el.classList.contains('hex'), noDown: true, noUp: true })), start = steps.find(s => s.el.classList.contains('start')), to = new Map, edges = [];
    if (start) { start.noUp = false; for (const r of up.rows) { const w = r.reduce((t, n) => t + n.w + 24, -24); let x = Math.max(0, start.x + start.w / 2 - w / 2); for (const n of r) { n.x = Math.round(x); x += n.w + 24; put(n); } } }
    for (const s of steps) for (const a of s.el.querySelectorAll('a.go[data-fn]')) { const t = byId(+a.dataset.fn); if (!t || t.cb || insideOf(t, f)) continue; if (!to.has(t)) to.set(t, new Set); to.get(t).add(s); }
    const down = around([...to.keys()], 'out'); down.forEach(n => { n.from = [...new Set(n.fs.flatMap(t => [...to.get(t)]))].sort((a, b) => a.y - b.y); n.noDown = true; mkBlock(n); measure(n); }); down.sort((a, b) => a.from[0].y - b.from[0].y || a.from[0].x - b.from[0].x);
    const per = Math.max(4, Math.floor((S.w + 24) / 202)); let y = S.h + 92; for (let i = 0; i < down.length; i += per) { const r = down.slice(i, i + per), w = r.reduce((t, n) => t + n.w + 24, -24); let x = Math.max(0, S.w / 2 - w / 2); for (const n of r) { n.x = Math.round(x); n.y = Math.round(y); x += n.w + 24; put(n); } y += Math.max(...r.map(n => n.h)) + 40; }
    S.nodes = [...up, ...down]; for (const n of up) if (start) edges.push({ a: n, b: start, main: true, fns: new Map([[f, 1]]) }); for (const n of down) n.from.forEach((s, i) => { s.el._n = s; edges.push({ a: s, b: n, main: !i, fns: new Map(n.fs.filter(t => to.get(t).has(s)).map(t => [t, 1])) }); });
    S.edges = edges; edges.forEach(e => { e.ghost = true; e.names = new Set; }); const all = [...steps, ...S.nodes], R = all.length < 400 && edges.length ? new Router(all, true) : null, late = performance.now() + 600; if (R) G.forEach(p => R.mark(p, 9e5));
    for (const e of [...edges].sort((a, b) => b.main - a.main)) { const o = all.indexOf(e.a) + 1, p = R && performance.now() < late ? R.find(e.a, e.b, o) : null; e.pts = p || elbow(e.a, e.b); if (p) R.mark(p, o); else if (e.main && all.some(n => n !== e.a && n !== e.b && hitsBox(e.pts, n, -2))) e.main = false; } // çok uzun şemada yol aramanın süresi sınırlı; yolu bulunamayan ok kutuların üstünden geçmesin, üstüne gelince görünsün
    const n0 = wires.children.length; wires.insertAdjacentHTML('beforeend', edges.map(wireHtml).join('')); edges.forEach((e, i) => { e.g = wires.children[n0 + i]; straighten(e, edges); paintWire(e); }); S.w = Math.max(S.w, ...S.nodes.map(n => n.x + n.w)); S.h = Math.max(S.h, ...down.map(n => n.y + n.h + 36));
    S.zones = [['in', 'Buraya gelenler', up], ['out', 'Buradan gidenler', down]].filter(z => z[2].length).map(([key, name, nodes]) => ({ key, name, nodes, plain: true })); mkZones();
  }

  /* ---------- arama ---------- */
  const q = $('#q'), hits = $('#hits'); let found = [], at = 0;
  q.oninput = q.onfocus = () => { // adlarda ve ne yaptığını anlatan cümlelerde arar
    if (!q.value.trim() || !S.P) return hits.hidden = true; found = About.find(S.P, q.value); at = 0; hits.innerHTML = found.length ? found.map(({ x, where, say }, i) => `<button data-i="${i}" class="${i ? '' : 'on'}" data-fam="${x.users ? 'data' : SYM[refKind(x)][0]}">${icon(x.users ? MAT_ICON[x.kind] : refKind(x))}<span>${esc(x.name)}${say ? `<small class="sayit">${esc(cut(say, 84))}</small>` : ''}${where ? `<small>${esc(where)}</small>` : ''}</span></button>`).join('') : '<p>Bu sözle bir şey bulamadım. Daha kısa yaz ya da işi tek sözle ara: "kaydet", "sil" gibi.</p>'; hits.hidden = false; };
  const choose = i => { const x = found[i]?.x; if (!x) return; hits.hidden = true; q.value = ''; q.blur(); if (x.users) return showMats([x]); reveal(x.show ? x.id : 'n' + x.id); }; hits.onpointerdown = e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); choose(+b.dataset.i); } }; q.onblur = () => setTimeout(() => hits.hidden = true, 120);
  q.onkeydown = e => { if (e.key === 'Enter') choose(at); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = Math.max(0, Math.min(found.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1))); [...hits.children].forEach((b, i) => b.classList.toggle('on', i === at)); } };
  let W0 = stage.clientWidth; new ResizeObserver(() => { if (S.view && Math.abs(stage.clientWidth - W0) > 60) { W0 = stage.clientWidth; fit(true); if (S.read?.stack) frameRead(true); } }).observe(stage);

  const api = { S, go, load, select, selectEdge, showMats, nodeOf, nameOf, fnKey, code, chip, savedRead, refKind, noteList, num, enterRead, stepRead, DO };
  globalThis.board = api; load(SEED, SAMPLE.map(([path, t]) => ({ path, size: t.length, text: async () => t })), { sample: true });
}
