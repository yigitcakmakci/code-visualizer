/* Rehberli okuma: projeyi çalıştığı sırayla, durak durak anlatır.
   Burada duraklar ve anlatımları hazırlanır; haritada gezdirmek board.js'in işidir. */
const Read = (() => {
  const size = f => f.e - f.s, nameFn = f => f.kind === 'top' ? f.page ? 'Sayfa açılınca' : 'Dosya açılınca' : f.name, isTest = f => inTests(f.file.path), shown = f => (f.file.mod.seen ??= new Set(f.file.mod.show)).has(f);

  /* ---------- sıra ---------- */
  /* f'nin çalıştırdıkları, çalışma sırasıyla. hesapla(oku()) önce oku'yu çalıştırır; f'nin içindeki adsız parçaların çağırdıkları da f'nin sayılır */
  function kids(f) {
    if (f.kids) return f.kids; const got = new Map, open = new Set([f]), test = isTest(f);
    const thin = x => !(shown(x) && !(size(x) < 30 && x.body.length < 2 && [...x.out.keys()].some(y => !y.cb))); // kendi başına durak olmayacak kadar küçük ya da iç parça
    const add = (x, at) => { if (x === f || !test && isTest(x) || x.hooked && f.kind === 'top') return; if (x.cb && thin(x) || x.kind === 'act' && x.ev === 'load') /* düğmeye bağlı iş, dosya açılınca değil düğmeye basınca çalışır */ { if (!open.has(x)) { open.add(x); raw(x, at); } } else if (!(got.get(x) <= at)) got.set(x, at); };
    const raw = (x, base) => { const same = x.file === f.file, here = new Set; x.calls.forEach((c, i) => { if (c.to) { here.add(c.to); add(c.to, same ? c.at ?? base + i / 1e4 : base); } }); let i = 0; for (const y of x.out.keys()) if (!here.has(y)) add(y, y.parent === x ? y.s : x.page && x.kind === 'top' ? -1e3 + i++ : 1e9 + i++); };
    raw(f, 0); if (f.kind === 'top') { for (const x of f.file.fns) if (x.cb && !x.parent) add(x, x.s); if (f.page) f.file.acts.forEach((x, i) => add(x, 2e9 + i)); }
    return f.kids = [...got].sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  function reach(f) { if (f.reach) return f.reach; const s = new Set([f]), q = [f]; for (let i = 0; i < q.length && s.size < 300; i++) for (const k of kids(q[i])) if (!s.has(k)) { s.add(k); q.push(k); } return f.reach = s.size; }
  const own = f => f.kind === 'act' ? 2 + Math.max(0, ...kids(f).map(k => k.kind === 'act' ? 0 : Story.weighFn(k))) : Story.weighFn(f);
  const FEW = 20; // bu kadar işi olan küçük projede kısa işler de ana yola girer; yalnız tek satırlık yardımcılar yan yolda kalır
  const pull = (f, files, acts, all) => (f.kind === 'act' && acts ? -4 : 0) + own(f) + Math.min(6, Math.log2(reach(f))) + (f.doc ? 1 : 0) + (files.has(f.file.mod) ? 0 : 2.5) - (size(f) < (all <= 9 ? 12 : all <= FEW ? 18 : 40) && !kids(f).length ? 4 : 0);
  /* f'den başlayan yol: önemli olanlar ana yola girer, kalanlar durakta "yan yol" olarak durur. Her iş bir kez geçer, bu yüzden birbirini çağıranlarda takılmaz. */
  function route(f, ban = new Set, max = 16) { // [{f, from}]
    const all = new Set([f]), q = [f]; for (let i = 0; i < q.length && all.size < 400; i++) for (const k of kids(q[i])) if (!all.has(k) && !ban.has(k)) { all.add(k); q.push(k); }
    const cap = Math.min(max, all.size <= 9 ? 9 : Math.round(5 + 1.7 * Math.log2(all.size))), on = new Set([f]), files = new Set([f.file.mod]), wait = new Set; let acts = 0; const open = x => { for (const k of kids(x)) if (!on.has(k) && !ban.has(k) && !(k.kind === 'top' && !kids(k).length)) wait.add(k); }; open(f);
    while (on.size < cap && wait.size) { let best = null, v = -1e9; for (const k of wait) { const p = pull(k, files, acts, all.size); if (p > v) { v = p; best = k; } } if (v < (on.size < 4 || all.size <= FEW ? 0 : 2.5)) break; wait.delete(best); on.add(best); if (best.kind === 'act') acts++; files.add(best.file.mod); open(best); }
    const out = [], done = new Set, st = [[f, null]]; while (st.length) { const [x, from] = st.pop(); if (done.has(x)) continue; done.add(x); out.push({ f: x, from }); const l = kids(x); for (let i = l.length - 1; i >= 0; i--) if (on.has(l[i]) && !done.has(l[i])) st.push([l[i], x]); } return out;
  }
  /* kimsenin çağırmadığı işler: programın başladığı yerler */
  const roots = m => [...new Set([m.main, ...m.show].filter(Boolean))].filter(f => f === m.main || ![...f.in.keys()].some(x => x !== f && !isTest(x)) && !(f.cb && m.show[0]?.kind === 'top'));
  const best = l => l.reduce((a, b) => !a || reach(b) > reach(a) ? b : a, null), foreign = f => /(^|\/)(_?vendor|node_modules|third[_-]?party|bower_components|site-packages)\//i.test(f.file.path);
  function startOf(m) { return m.main || best(roots(m).filter(f => f.kind !== 'top' || kids(f).length)) || best(m.show.filter(f => f.kind !== 'top')) || m.show[0] || null; }
  function entry(P) { // projenin başladığı iş
    if (P.entry !== undefined) return P.entry; const ms = [...Story.walk(P).M].sort((a, b) => a[1] - b[1]).map(x => x[0]), l = ms.filter(m => m.main && !inTests(m.path)).map(m => m.main), mine = x => { const o = x.filter(f => !foreign(f)); return o.length ? o : x; };
    const score = f => { const p = f.file.path; return Math.log2(reach(f)) + (/^(main|index|app|__main__|program|server|cli|run|start)\.\w+$/i.test(baseOf(p)) ? 1.5 : /main/i.test(baseOf(p)) ? .75 : 0) - p.split('/').length / 2 - (/bonus|example|demo|sample|script|tool|bench/i.test(p) ? 2 : 0); }; // çok işe ulaşan, adı ve yeri "asıl program" gibi duran öne geçer
    const live = mine(l.filter(f => kids(f).length)); if (live.length) return P.entry = live.reduce((a, b) => score(b) > score(a) + .01 ? b : a);
    const r = ms.filter(m => !inTests(m.path)).slice(0, 400).flatMap(roots); return P.entry = best(mine(r)) || l[0] || ms.map(startOf).find(Boolean) || null;
  }
  function path(P) { // ana yol. Başlangıç işin azına ulaşıyorsa (site, oyun, kütüphane) kendiliğinden çalışan öteki başlangıçlarla sürer
    if (P.path) return P.path; const e = entry(P); if (!e) return []; const r = route(e), all = P.mods.reduce((s, m) => s + (inTests(m.path) ? 0 : m.show.length), 0);
    const few = reach(e) * 2 < all, self = f => f.file.mod.main !== f && (wake(f) || !f.kind && hintFor(f)); if (r.length < 8) { const l = others(P).filter(f => !foreign(f) && (few || self(f))).slice(0, 8), at = f => l.findIndex(x => x.file === f.file); for (const f of [...l].sort((a, b) => at(a) - at(b) || a.s - b.s)) if (r.length < 12) r.push(...route(f, new Set(r.map(s => s.f)), 12 - r.length)); } return P.path = r;
  }
  function others(P) { // ana yoldan hiç ulaşılmayan başlangıçlar
    if (P.others) return P.others; const seen = new Set, spread = f => { const q = [f]; while (q.length) { const x = q.pop(); if (seen.has(x)) continue; seen.add(x); q.push(...kids(x)); } }, e = entry(P), out = []; if (e) spread(e);
    const l = [...Story.walk(P).M.keys()].filter(m => !inTests(m.path)).flatMap(roots).filter(f => !seen.has(f) && f.kind !== 'act' && (kids(f).length || size(f) >= 40) && !(f.kind === 'top' && kids(f).every(k => seen.has(k)))); for (const f of l.sort((a, b) => reach(b) - reach(a))) if (!seen.has(f)) { out.push(f); spread(f); } return P.others = out;
  }

  /* ---------- anlatım ---------- */
  function wake(f) { // kimse çağırmıyorsa ne zaman çalıştığı: @app.route("/sepet"), [HttpPost], @bot.command
    const L = linesOf(f.file); let i = f.l1 - 1, d = ''; while (/^\s*[@[]/.test(L[i - 1] || '')) i--; while (/^\s*[@[]/.test(L[i] || '') && d.length < 600) d += L[i++] + '\n'; if (!d) return '';
    const u = /[@[][\w.]*?(?:route|get|post|put|delete|patch|websocket|mapping)\w*\s*\(\s*(?:(?:value|path)\s*=\s*)?["']([^"']*)["']/i.exec(d); if (u) return `Siteye "${cut(u[1], 40)}" isteği gelince`; if (/[@[](Http(Get|Post|Put|Delete|Patch)|(Get|Post|Put|Delete|Patch|Request)Mapping)/.test(d)) return 'Siteye istek gelince'; return /@[\w.]*(command|event|task|listen|schedul|cron|subscribe|receiver|callback|handler|\bon\w*)/i.test(d) ? 'Beklediği olay ya da komut gelince' : '';
  }
  const plainName = p => /^[\w$]+/.exec(p.replace(/^[.*&]+/, ''))?.[0] || p, ends = (f, n) => f.kind === 'act' ? 'Kullanıcı bunu yapınca' : f.kind === 'top' ? f.page ? 'Tarayıcı sayfayı açınca' : 'Program açılınca' : f.file.mod.main === f ? 'Program açılınca' : n ? '' : wake(f) || (hintFor(f) ? 'Kendiliğinden çalışır' : 'Bu projede onu çağıran bir yer bulamadım');
  function takes(f) { const g = Story.goods(f.params); return g.length ? g.slice(0, 3).join(', ') + (g.length > 3 ? '…' : '') : f.params.length ? cut(f.params.map(plainName).join(', '), 60) : ''; }
  function tail(l) { // işin sonunda geri verilen; baştaki erken çıkışlar sonuç sayılmaz
    const n = l[l.length - 1]; if (!n) return null; if (n.k === 'return') return n.a < n.j ? n : null; if (n.k === 'switch') return n.cases.map(c => tail(c.body)).find(Boolean) || null; return n.k === 'if' ? tail(n.then) || tail(n.els || []) || l.length > 1 && tail(l.slice(0, -1)) || null : n.k === 'try' ? tail(n.body) || tail(n.catches[0]?.body || []) : n.k === 'loop' || n.k === 'group' ? tail(n.body) : null;
  }
  function gives(f) { // geri verdiği: "return total" -> toplam
    if (f.gives !== undefined) return f.gives; const n = tail(f.body); if (!n) return f.gives = ''; const r = explainer(f.file).ret(n); let t = r.text.trim(); while (/^\([^()]*\)$/.test(t)) t = t.slice(1, -1).trim(); if (r.tag === 'ekrana çiz') return f.gives = 'ekranda görünecek parça';
    const word = s => { s = s.trim(); if (/^(doğru|yanlış|true|false|True|False)$/.test(s)) return 'evet ya da hayır'; if (/^-?[\d.]+$/.test(s)) return /^-?[01]$/.test(s) && /^(is|has|can|check|valid)([A-Z_]|$)|_(valid|ok)$/.test(f.name) ? 'evet ya da hayır' : 'sayı'; if (/^[bfr]?["'`]/.test(s)) return 'metin'; const id = /^[\w$]+(?:\.[\w$]+)*$/.exec(s); if (id) { const w = s.split('.').pop(); return Story.goods([w])[0] || (/^(out|ret|r|o|acc|tmp|output|rv|retval)$/i.test(w) ? 'sonuç' : /^(n|cnt|i)$/.test(w) ? 'sayı' : w); } const c = /^((?:new )?[\w$.]+)\(/.exec(s); if (c) { const w = c[1].split('.').pop().replace(/^new /, ''); return /^(is|has|can)[A-Z_]/.test(w) ? 'evet ya da hayır' : `${w} sonucu`; } if (s[0] === '[') return 'liste'; return ''; };
    if (t[0] === '{') { const k = [...t.matchAll(/(?:^\{|,)\s*([\w$]+)\s*(?=[:,}])/g)].map(m => m[1]); return f.gives = k.length ? `sonuç (${cut(k.join(', '), 40)})` : 'sonuç'; } if (/ (=|≠|<|>|≤|≥|ve|veya|===?|!==?|&&|\|\||not|in) /.test(t) && !/ (ise|değilse) | \? /.test(t)) return f.gives = 'evet ya da hayır';
    const w = /^[\w$.]+(, [\w$.]+)+$/.test(t) ? [...new Set(t.split(', ').map(word))].join(', ') : word(t); return f.gives = w || 'hesaplanan sonuç';
  }
  function headline(f) { return f.kind === 'act' ? f.press || f.name : f.doc ? Story.brief(Story.first(f.doc), 120) : f.kind === 'top' && f.page ? 'Sayfa açılır' : f.file.mod.main === f || f.kind === 'ctor' ? hintFor(f) : ''; }
  function does(f, ghost) { // ghost: başlıkta zaten söylenen
    const k = kids(f), o = [], t = tally(f.body), s = symOfFn(f); if (f.doc) { const rest = f.doc.slice(Story.first(f.doc).length).replace(/^[.\s;,:]+/, ''); if (rest.length > 8) o.push(cut(rest, 150)); } else { const h = hintFor(f); if (h && h !== ghost && f.kind !== 'act') o.push(h); else if (!h && s.sure && s.kind !== 'manage' && s.kind !== 'tool') o.push(SYM[s.kind][2]); }
    if (f.kind === 'act' && f.hook && !k.length && !f.out.size) o.push('Bir işe bağlı, ama hangisi olduğunu göremedim'); const n = k.map(nameFn); if (k.length === 1) o.push('Çalıştırdığı: ' + n[0]); else if (k.length) o.push(f.page && f.kind === 'top' ? `Dosyalarını yükler, sonra kullanıcıyı bekler. Yapılabilecekler: ${Story.listed(k.filter(x => x.kind === 'act').map(nameFn), 4) || 'yok'}` : 'Sırayla çalıştırır: ' + Story.listed(n, 4));
    const q = [t.ifs && `${t.ifs} yerde karar verir`, t.loops && `${t.loops} yerde tekrar eder`, t.tries && 'hata olursa ne yapacağını bilir'].filter(Boolean); if (q.length && o.length < 3) o.push(q.join(', ').replace(/^./, c => c.toLocaleUpperCase('tr'))); if (!o.length) o.push(size(f) < 40 ? 'Küçük bir yardımcı' : t.rets ? 'Bir sonuç hesaplayıp geri verir' : 'Kendi başına çalışan bir iş'); return o.map(x => x.replace(/[.\s]+$/, '')).join('. ') + '.';
  }
  const NOTE = { css: 'görünüm', html: 'kalıp', make: 'derleme', set: 'ayarlar', table: 'tablo', text: 'metin', json: 'bilgiler' };
  function uses(f, whole) { // işin okuduğu malzemeler; whole: bu dosyadaki ilk durak, dosyanın bütününe bağlı olanlar da burada söylenir
    const m = f.file.mod, h = Story.host(f), out = []; for (const x of m.mats || []) { const u = x.users.get(m), k = x.kind === 'json' || x.kind === 'set' ? aboutMat(x).rows.filter(r => r[2].includes(h) || r[2].includes(f)).map(r => r[0]) : [], mine = u.fns.has(h) || u.fns.has(f) || k.length; if (!mine && !(whole && !u.fns.size)) continue; out.push({ mat: x, note: k.length ? cut(k.join(', '), 44) : x.shell ? 'sayfa' : NOTE[x.kind] }); } return out;
  }

  /* adımların sade listesi: [{d: girinti, html, l: [ilk satır, son satır]}] */
  function steps(f, max = 70) {
    const X = explainer(f.file), out = [], add = (d, n, html) => out.push({ d, html: (n.doc ? `<em>${esc(cut(n.doc, 120))}</em>` : '') + html, l: [n.l1, n.l2 ?? n.l1] }), tag = (t, h) => `<b>${esc(t)}</b> ${h}`, txt = (s, n, k = 120) => linked(s, n.calls, n.fns, k);
    const stop = n => { if (n.k === 'break') return n.sw ? 'buradan çıkar' : 'döngüden çıkar'; if (n.k === 'continue') return 'sıradakine geçer'; if (n.k !== 'return' && n.k !== 'throw') return ''; const r = X.ret(n); return n.k === 'throw' ? `hata verir: ${txt(r.text, n)}` : n.a >= n.j ? 'burada biter' : r.tag === 'geri ver' ? `burada biter, sonuç: ${txt(r.text, n)}` : `${esc(r.tag)}: ${txt(r.text, n)}`; };
    const run = (l, d) => { for (const n of l) {
      if (out.length > max) return;
      if (n.k === 'step') { const s = X.step(n); add(d, n, tag(s.tag, txt(s.text, n))); }
      else if (n.k === 'def') add(d, n, tag('tanımla', n.fns.map(x => `<a class="go" data-fn="${x.id}" role="button" tabindex="0">${esc(x.name)}</a>`).join(', ')));
      else if (n.k === 'if') { let q = n, first = true; for (;;) { const c = `${first ? '' : 'Değilse, '}${txt(X.cond(q), q)} ise`, e = q.then.length === 1 && stop(q.then[0]); add(d, first ? q : { ...q, doc: '' }, `<i>${c}${e ? '</i> ' + e : ':</i>'}`); if (!e) run(q.then, d + 1); if (!q.els?.length) break; if (q.els.length === 1 && q.els[0].k === 'if') { q = q.els[0]; first = false; continue; } const z = q.els.length === 1 && stop(q.els[0]); add(d, { l1: q.els[0].l1, l2: q.els[q.els.length - 1].l2 }, `<i>Değilse${z ? '</i> ' + z : ':</i>'}`); if (!z) run(q.els, d + 1); break; } }
      else if (n.k === 'loop') { add(d, n, `<i>${txt(X.loop(n), n)}:</i>`); run(n.body, d + 1); }
      else if (n.k === 'group') { add(d, n, `<i>${esc(n.tag)} ${txt(X.range(n.a, n.b, false, n.fns), n)}:</i>`); run(n.body, d + 1); }
      else if (n.k === 'switch') { add(d, n, `<i>${txt(X.pick(n), n)}</i>`); for (const c of n.cases) { const e = c.body.length === 1 && stop(c.body[0]), t = c.labels.map(x => X.label(n, x)).join(' veya '); add(d + 1, { l1: c.l1, l2: c.l2 }, `<i>${esc(cut(t, 90))}${/değilse$/.test(t) ? '' : ' ise'}${e ? '</i> ' + e : ':</i>'}`); if (!e) run(c.body, d + 2); } }
      else if (n.k === 'try') { add(d, n, '<i>Dene:</i>'); run(n.body, d + 1); for (const c of n.catches) { add(d, { l1: c.l1, l2: c.l2 }, `<i>Hata olursa${c.b > c.a ? ` (${esc(cut(X.caught(c), 40))})` : ''}:</i>`); run(c.body, d + 1); } if (n.fin) { add(d, { l1: n.finL }, '<i>Hata olsa da olmasa da:</i>'); run(n.fin, d + 1); } }
      else if (n.k === 'goto') add(d, n, `Şuraya atlar: ${esc(X.raw(n.i + 1, n.j))}`); else { const s = stop(n); if (s) add(d, n, s.replace(/^\p{L}/u, c => c.toLocaleUpperCase('tr'))); }
    } }; run(f.body, 0); return { list: out.slice(0, max), more: out.length > max };
  }

  /* ---------- okuma bölümü ---------- */
  const link = (f, cls = '') => `<button class="fnl ${cls}" data-read="${f.id}"><b>${esc(nameFn(f))}</b><small>${esc(f.file.mod.name)}</small></button>`;
  const goes = (f, used) => kids(f).filter(k => used.includes(k)); // yolun üstünde duran gidilecek yerler; kalanlar yan yoldur
  function panel(S, api) {
    const R = S.read; if (R.ask) return `<header><p class="where"><b>${esc(S.P.name)}</b></p><button class="x" data-do="read" aria-label="Okumayı kapat">×</button></header><div class="ask"><h2>Kaldığın yer: ${esc(R.ask)}</h2><div class="acts"><button class="go1" data-do="resume">Kaldığın duraktan devam et</button><button data-do="restart">Baştan başla</button></div></div>`;
    const t = R.stack[R.stack.length - 1], s = t.route[t.i], f = s.f, side = R.stack.length > 1, up = side && R.stack[R.stack.length - 2], from = s.from || (up ? up.route[up.i].f : null), next = t.route[t.i + 1], used = R.stack.flatMap(x => x.route.map(y => y.f)), head = headline(f), last = !next;
    const go = !last ? ['next', `Devam: ${nameFn(next.f)}`] : side ? ['next', `Geri dön: ${nameFn(up.route[up.i].f)}`] : ['restart', 'Baştan oku'], tab = (k, w) => `<button data-tab="${k}" aria-pressed="${R.tab === k}">${w}</button>`;
    let body = '';
    if (R.tab === 'code') body = api.code(f.file, f.l1, Math.min(f.l2, f.l1 + 399));
    else if (R.tab === 'steps') { const l = steps(f); let i = 0; body = f.body.length ? `<ol class="steps">${l.list.map(x => `<li class="d${Math.min(x.d, 4)}" data-line="${x.l}">${x.d ? '' : `<span class="no">${++i}</span>`}<div>${x.html}</div></li>`).join('')}</ol><p class="dim">${l.more ? 'Gerisi çok uzun. ' : ''}<button class="lnk" data-chart="${f.id}">Adım şemasını aç</button></p>` : `<p class="dim">${f.out.size ? 'Tek adımı var: ' : 'İçinde adım yok.'}</p>${[...f.out.keys()].slice(0, 8).map(x => link(x)).join('')}`; }
    else {
      const calls = kids(f), main = goes(f, used), sides = calls.filter(k => !used.includes(k)), g = takes(f), b = gives(f), first = t.route.findIndex(x => x.f.file.mod === f.file.mod) === t.i, u = uses(f, first), n = [...f.in.keys()].filter(x => x !== from && !isTest(x)).length;
      const get = f.kind === 'act' ? esc(f.gets || 'Kullanıcının yaptığı') : g && f.file.mod.main === f ? `<b>Komut satırından yazılanlar</b> <span class="dim">(${esc(g)})</span>` : g ? `<b>${esc(g)}</b>` : f.file.mod.main === f || f.kind === 'top' ? '' : 'Bir şey almaz, yalnız çalıştırılır', whence = from && f.kind !== 'act' ? link(from, 'in') : `<span class="dim">${ends(f, n)}</span>`;
      const own = k => t.route.some(x => x.f === k && x.from === f), give = main.slice(0, 6).map(k => { const w = k.kind === 'act' ? 'kullanıcının yaptığı' : takes(k); return `<p>${w ? `<b>${esc(w)}</b>` : '<span class="dim">yalnız çalıştırır</span>'} ${link(k, own(k) || !R.seen.has(api.fnKey(k)) ? 'out' : 'out done')}</p>`; }).join('') + (main.length > 6 ? `<p class="dim">ve ${main.length - 6} yere daha</p>` : '') + (b ? `<p><b>${esc(b)}</b> ${from && f.kind !== 'act' ? '<span class="dim">geri döner:</span> ' + link(from, 'in') : '<span class="dim">geri verir</span>'}</p>` : !main.length ? '<p class="dim">Geri bir şey dönmez</p>' : '');
      const rest = last && !side ? others(S.P).filter(x => !used.includes(x)) : [], list = (h, l, k = 6) => `<section class="sides"><h3>${h}</h3>${l.slice(0, R.wide ? 60 : k).map(x => link(x, R.seen.has(api.fnKey(x)) ? 'done' : '')).join('')}${l.length > k && !R.wide ? `<button class="lnk" data-do="widen">${l.length - k} tane daha</button>` : ''}</section>`;
      body = `<div class="sumr"><dl><dt>Gelen</dt><dd><p>${get} ${whence}</p>${n > 0 && from ? `<p class="dim">${n} yerden daha çağrılıyor</p>` : ''}</dd><dt>Yaptığı</dt><dd>${esc(does(f, head))}</dd><dt>Giden</dt><dd class="outs">${give}</dd><dt>Kullandığı</dt><dd>${u.length ? u.map(x => `<button class="lnk" data-mat="${x.mat.id}">${esc(x.mat.name)}</button> <span class="dim">(${esc(x.note)})</span>`).join(', ') : '<span class="dim">Yok</span>'}</dd></dl>${sides.length ? list(`Buradan ${sides.length} yere daha gidiyor`, sides) : ''}${rest.length ? list('Bu yoldan ulaşılmayan başlangıçlar', rest) : ''}</div>`;
    }
    return `<header><p class="where"><b>${esc(f.file.mod.name)}</b> ${head ? esc(nameFn(f)) : ''}</p><button data-do="readback" class="backto" hidden>Okumaya dön</button><p class="prog">${side ? 'Yan yol, durak' : 'Durak'} ${t.i + 1} / ${t.route.length}</p><button class="x" data-do="read" aria-label="Okumayı kapat">×</button></header><div class="top"><h2>${esc(head || nameFn(f))}</h2><div class="seg" role="group" aria-label="Ne kadar ayrıntı">${tab('sum', 'Özet')}${tab('steps', 'Adımlar')}${tab('code', 'Kod')}</div></div><div class="body scrolls">${body}</div><footer><button data-do="prev"${t.i || side ? '' : ' disabled'}>Geri</button><button class="go1" data-do="${go[0]}">${esc(cut(go[1], 60))}</button></footer>`;
  }
  return { goes, kids, reach, route, path, entry, others, startOf, steps, takes, gives, does, headline, uses, ends, panel, nameFn };
})();
