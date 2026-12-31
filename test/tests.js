/* Okuyucu testleri. test/index.html dosyasını tarayıcıda açınca çalışır. */
const T_FILES = {
  'game/Player.cs': `using System;
using UnityEngine;
namespace Game.Core {
  /// <summary>Oyuncunun canını ve hareketini yönetir</summary>
  [RequireComponent(typeof(Rigidbody))]
  public class Player : MonoBehaviour, IHittable {
    [SerializeField] private float speed = 5f;
    public int Health { get; private set; } = 100;
    public bool IsDead => Health <= 0;
    private readonly Inventory inventory = new Inventory();
    public event Action<int> OnHit;
    private int _gold;
    public int Gold { get { return _gold; } set { if (value < 0) throw new ArgumentException("eksi olamaz"); _gold = value; } }
    public Player(int hp) : base() { Health = hp; }
    void Update() {
      float x = Input.GetAxis("Horizontal");
      if (Input.GetKeyDown(KeyCode.Space) && !IsDead) Jump();
      else if (x != 0) { Move(x); }
      for (int i = 0; i < inventory.Count; i++) inventory.Use(i);
      foreach (var (key, val) in map) { Debug.Log($"{key}: {(val > 0 ? "var" : "yok")}"); }
    }
    private void Jump() => rb.AddForce(Vector3.up * speed);
    public async Task<List<Dictionary<string, int>>> LoadAsync<T>(string path = @"C:\\tmp\\", int n = 3) where T : class, new() {
      using (var f = File.OpenRead(path)) { await f.ReadAsync(buf); }
      using var g = Open(path);
      var r = n switch { 1 => "bir", _ => "çok" };
      items.ForEach(it => { it.Reset(); });
      button.Click += (s, e) => { Jump(); };
      int Local(int a) { return a * 2; }
      lock (sync) { Local(2); }
      switch (state) { case State.Idle: case State.Run: Jump(); break; case State.Dead when n > 2: return null; default: Move(1); break; }
      try { Move(1); } catch (IOException ex) when (ex.HResult == 3) { throw; } finally { Close(); }
      return null;
    }
    public void Move(float x) { do { x--; } while (x > 0); }
    public (int a, int b) Pair() { return (1, 2); }
  }
}`,
  'game/Inventory.cs': `namespace Game.Core;
public class Inventory { public int Count { get; set; } public void Use(int i) { } }
public enum State { Idle, Run = 3, Dead }
public record Point(int X, int Y);`,
  'app/Main.java': `package com.shop;
import com.shop.Order;
/** Uygulamanın girişi */
public class Main {
  private static final Map<String, List<Integer>> cache = new HashMap<>();
  @Override
  public String toString() { return "Main"; }
  public static void main(String[] args) throws IOException, SQLException {
    Order o = new Order("x");
    for (String a : args) { if (a.isEmpty()) continue; o.add(a); }
    Runnable r = () -> { o.print(); };
    names.forEach(n -> { System.out.println(n); });
    button.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { o.add("tık"); } });
    int days = switch (month) { case 2 -> 28; default -> 30; };
    try (var in = open()) { in.read(); } catch (IOException | RuntimeException e) { throw new IllegalStateException("okunamadı", e); }
    synchronized (this) { run(); }
    outer: while (true) { break outer; }
  }
  static <T extends Comparable<T>> T max(List<? extends T> l) { return l.get(0); }
}`,
  'app/Order.java': `package com.shop;
public class Order {
  enum Kind { A, B(2); private int n; Kind() {} Kind(int n) { this.n = n; } }
  interface Printer { void print(); default void twice() { print(); print(); } }
  private String id;
  public Order(String id) { this.id = id; }
  public void add(String a) { id += a; }
  public void print() { System.out.println(id); }
}`,
  'native/engine.h': `#ifndef ENGINE_H
#define ENGINE_H
#include <vector>
#ifdef __cplusplus
extern "C" {
#endif
int c_api(void);
#ifdef __cplusplus
}
#endif
struct Vec { float x, y; };
template <typename T, int N = 4>
class ENGINE_API Pool final : public Base<T>, private Lock {
public:
  explicit Pool(int size) : size_(size), data_{nullptr} { init(); }
  virtual ~Pool() { delete[] data_; }
  T* get(int i) const noexcept { return i < size_ ? &data_[i] : nullptr; }
  Pool& operator=(const Pool& o) = delete;
  bool operator==(const Pool& o) const { return size_ == o.size_; }
  void operator()(int a) { get(a); }
private:
  void init();
  int size_;
};
class Engine { public: Engine(); void tick(double dt); static Engine* instance(); Vec pos; private: int frame = 0; };
#endif`,
  'native/engine.cpp': `#include "engine.h"
#include "util/log.h"
using namespace std;
static const char* RAW = R"x(kapanmayan { parantez )" )x";
Engine::Engine() : frame{0} { log_line("başladı"); }
/* Bir kare ilerletir */
void Engine::tick(double dt) {
#if 0
  if (broken) {
#endif
#ifdef DEBUG
  if (dt > 1) {
#else
  if (dt > 2) {
#endif
    frame++;
  }
  int million = 1'000'000;
  auto cb = [this, &dt](int n) -> int { frame += n; return n; };
  std::sort(v.begin(), v.end(), [](const auto& a, const auto& b) { return a < b; });
  for (const auto& e : entities) { if (!e) continue; e->update(dt); }
  for (size_t i = v.size(); i > 0; --i) cb(i);
  std::cout << "kare: " << frame << std::endl;
  Vec* p = new Vec(); delete p;
  auto q = std::make_unique<Vec>();
}
Engine* Engine::instance() { static Engine e; return &e; }
std::vector<std::pair<int, std::string>> table(const std::map<int, int>& m = {}) { return {}; }
int main(int argc, char** argv) { Engine* e = Engine::instance(); e->tick(0.1); return 0; }
TEST(Engine, Starts) { Engine e; e.tick(1); }`,
  'native/util/log.h': `void log_line(const char* s);`,
  'native/util/log.c': `#include "log.h"
#include <stdio.h>
typedef struct node { int v; struct node *next; } node_t;
static void (*hook)(int) = 0;
struct node *make(struct node *n, int (*cmp)(int, int)) {
  if (n == NULL) goto fail;
  while (n->next != NULL) n = n->next;
  switch (n->v) { case 1: printf("bir\\n"); break; case '{': puts("x"); default: break; }
  free(n);
fail:
  return NULL;
}
void log_line(const char *s) { if (s && *s) printf("%s\\n", s); }`,
  'web/App.tsx': `import React, { useState, useEffect, type FC } from 'react';
import * as api from './api';
import List, { Item as Row } from '@/web/List';
type Props = { title: string; onDone?: (id: number) => void };
export const App: FC<Props> = ({ title, onDone }) => {
  const [items, setItems] = useState<Row[]>([]);
  useEffect(() => { api.load().then(setItems) }, []);
  const save = async (x: Row): Promise<void> => {
    await api.store(x)
    onDone?.(x.id)
  }
  const handle = useCallback((e: Event) => { save(items[0]) }, [items])
  if (!items.length) return <p className="x">Bu {title}'ın <b>içi</b> boş, don't worry</p>
  return (
    <div onClick={handle}>
      {items.map(i => <List key={i.id} row={i} onPick={() => { save(i) }} />)}
      <a href="https://x.y">git</a>
    </div>
  )
}
export default App`,
  'web/api.js': `const db = require('./db')
const RE = /[/{}"']+/g, half = a / 2 / b
export function load() { return fetch(\`/x?\${encodeURIComponent(\`a\${b}\`)}\`).then(r => r.json()) }
export const store = async x => db.put(x)
app.get('/orders', async (req, res) => { const r = await load(); res.json(r) })
class Repo extends Base {
  #n = 0
  static cache = new Map()
  handler = (e) => { this.find(e) }
  constructor() { super(); this.#n = 1 }
  get size() { return this.#n }
  async *walk() { yield 1 }
  find(id) { return this.rows.filter(r => { return r.id === id }) }
}
module.exports = { start() { new Repo().find(1) }, stop: function () { } }
!function () { boot() }()`,
  'web/db.js': `exports.put = function (x) { return x }`,
  'web/set.js': `module.exports = class Set { constructor() { this.a = 1 } }`,
  'web/uses.js': `const db = require('./db')
function one() { return new Set([db.put(1)]) }`,
  'web/tools.js': `// Yalnız <script> bölümünü bırakır
const one = p => p + 1;
const two = p => one(p);
const table = make({ one: 1, two });
function run() { const { one } = pick(); return two(3) }`,
  'web/shadow.js': `const seen = new Map, helper = a => a + 1;
function shade(run, { store: st, load }) {
  const first = 1, inner = k => { return k };
  first.boot(); first.solo(); load(); run(); st(); inner(helper(first)); return [1].map(store => store(2))
}`,
  'web/quote.js': `function solo() { return \`
import x from './db'
const y = require('./api')\` }
function user() { return shade(1, {}) }`,
  'web/act.js': `const DO = { all() { return 1 } };
function wait(l) { return Promise.all(l) }`,
  'web/noimport.js': `function two() { return new Set() }`,
  'web/List.tsx': `export interface Item { id: number; name: string }
export default function List({ row, onPick }: { row: Item; onPick(): void }): JSX.Element {
  function pick<T>(a: T): a is T { return true }
  for (let i = 0, n = 3; i <= n; i++) { if (i == 2) break }
  const label = row.name ? row.name : 'adsız'
  let k = 0
  k += 2
  k++
  return <li>{label}</li>
}`
};
function runTests() {
  const out = []; let bad = 0; const ok = (n, c, got) => { if (!c) bad++; out.push([!!c, n, c ? '' : JSON.stringify(got)]); };
  const files = Object.entries(T_FILES).map(([p, s]) => parse(p, s, EXT[extOf(p)])), P = link(files), F = p => files.find(f => f.path === p);
  const names = p => F(p).fns.map(f => (f.cls ? f.cls + '.' : '') + f.name + (f.kind && f.kind !== 'top' ? ':' + f.kind : '')), has = (p, ...l) => { const n = names(p); for (const x of l) ok(`${p}: ${x} bulundu`, n.includes(x), n); };
  const fn = (p, n, c) => F(p).fns.find(f => f.name === n && (c == null || f.cls === c)) || { body: [], params: [], out: new Map }, calls = f => [...f.out.keys()].map(x => x.name), kinds = l => l.map(n => n.k);
  const cond = (src, lang, want) => { const f = { src: lang === 'js' ? `function a(){ if (${src}) b() }` : `void a() { if (${src}) b(); }`, lang }; const p = parse('x', f.src, lang), n = p.fns[0].body[0], got = explainer(f).cond(n); ok(`koşul ${src}`, got === want, got); };
  const step = (src, lang, want) => { const f = { src: lang === 'js' ? `function a(){ ${src} }` : `void a() { ${src}; }`, lang }; const p = parse('x', f.src, lang), n = p.fns[0].body[0], s = explainer(f).step(n), got = s.tag + ' | ' + s.text; ok(`adım ${src}`, got === want, got); };
  const loop = (src, lang, want) => { const f = { src: `${lang === 'js' ? 'function' : 'void'} a() { ${src} { b(); } }`, lang }; const p = parse('x', f.src, lang), got = explainer(f).loop(p.fns[0].body[0]); ok(`döngü ${src}`, got === want, got); };

  // C#
  has('game/Player.cs', 'Player.IsDead:prop', 'Player.Gold:get', 'Player.Gold:set', 'Player.Player:ctor', 'Player.Update', 'Player.Jump', 'Player.LoadAsync', 'Player.Local', 'Player.Move', 'Player.Pair', 'Player.button.Click olunca');
  ok('C# fonksiyon sayısı', F('game/Player.cs').fns.length === 11, names('game/Player.cs')); ok('C# açıklama', F('game/Player.cs').types[0].doc === 'Oyuncunun canını ve hareketini yönetir', F('game/Player.cs').types[0].doc);
  const up = fn('game/Player.cs', 'Update'), la = fn('game/Player.cs', 'LoadAsync'); ok('C# Update yapısı', kinds(up.body).join() === 'step,if,loop,loop', kinds(up.body)); ok('C# Update çağrıları', ['Jump', 'Move', 'Use'].every(x => calls(up).includes(x)), calls(up));
  ok('C# LoadAsync yapısı', kinds(la.body).join() === 'group,step,step,loop,step,def,group,switch,try,return', kinds(la.body)); ok('C# girdiler', la.params.join() === 'path,n', la.params); const sw = la.body.find(n => n.k === 'switch'); ok('C# switch', sw && sw.cases.length === 3 && sw.cases[0].labels.length === 2, sw?.cases.map(c => c.labels)); const tr = la.body.find(n => n.k === 'try'); ok('C# try', tr?.catches.length === 1 && tr.fin?.length === 1, tr);
  ok('C# enum ve record', F('game/Inventory.cs').types.map(t => t.name + ':' + t.fields).join(' ') === 'Inventory:Count State:Idle,Run,Dead Point:X,Y', F('game/Inventory.cs').types.map(t => t.name + ':' + t.fields)); ok('C# dosya bağı', F('game/Player.cs').mod.out.has(F('game/Inventory.cs').mod), 0);
  // Java
  has('app/Main.java', 'Main.toString', 'Main.main', 'Main.max', 'View (adsız).onClick'); const jm = fn('app/Main.java', 'main'); ok('Java main yapısı', kinds(jm.body).join() === 'step,loop,step,loop,step,step,try,group,loop' || kinds(jm.body).join() === 'step,loop,def,loop,step,step,try,group,loop', kinds(jm.body)); ok('Java çağrıları', ['Order', 'add'].every(x => calls(jm).includes(x)), calls(jm));
  has('app/Order.java', 'Order.Order:ctor', 'Order.add', 'Order.print', 'Kind.Kind:ctor', 'Printer.twice'); ok('Java enum', F('app/Order.java').types.find(t => t.name === 'Kind')?.fields.join() === 'A,B,n', F('app/Order.java').types.find(t => t.name === 'Kind')?.fields);
  // C ve C++
  has('native/engine.h', 'Pool.Pool:ctor', 'Pool.~Pool:dtor', 'Pool.get', 'Pool.operator==', 'Pool.operator()'); ok('C++ başlık fonksiyon sayısı', F('native/engine.h').fns.length === 5, names('native/engine.h')); ok('C++ türler', F('native/engine.h').types.map(t => t.name).join() === 'Vec,Pool,Engine', F('native/engine.h').types.map(t => t.name));
  has('native/engine.cpp', 'Engine.Engine:ctor', 'Engine.tick', 'Engine.instance', 'table', 'main', 'TEST(Engine, Starts)', 'cb'); ok('C++ .h ve .cpp birleşti', F('native/engine.h').mod === F('native/engine.cpp').mod, 0); const tk = fn('native/engine.cpp', 'tick'); ok('C++ tick yapısı', kinds(tk.body).join() === 'if,step,def,step,loop,loop,step,step,step,step', kinds(tk.body)); ok('C++ main çağrıları', ['instance', 'tick'].every(x => calls(fn('native/engine.cpp', 'main')).includes(x)), calls(fn('native/engine.cpp', 'main'))); ok('C++ açıklama', tk.doc === 'Bir kare ilerletir', tk.doc); ok('C++ log çağrısı', calls(fn('native/engine.cpp', 'Engine')).includes('log_line'), calls(fn('native/engine.cpp', 'Engine')));
  has('native/util/log.c', 'make', 'log_line'); ok('C fonksiyon sayısı', F('native/util/log.c').fns.length === 2, names('native/util/log.c')); ok('C typedef', F('native/util/log.c').types.map(t => t.name).join() === 'node_t', F('native/util/log.c').types.map(t => t.name)); ok('C make yapısı', kinds(fn('native/util/log.c', 'make').body).join() === 'if,loop,switch,step,return', kinds(fn('native/util/log.c', 'make').body)); ok('C girdiler', fn('native/util/log.c', 'make').params[0] === 'n', fn('native/util/log.c', 'make').params);
  // TypeScript ve JavaScript
  has('web/App.tsx', 'App', 'useEffect', 'save', 'handle'); const ap = fn('web/App.tsx', 'App'); ok('TSX App yapısı', kinds(ap.body).join() === 'step,step,def,def,if,return', kinds(ap.body)); ok('TSX App girdileri', ap.params.join() === 'title, onDone', ap.params); ok('TSX çağrılar', ['List', 'handle'].every(x => calls(ap).includes(x)), calls(ap)); ok('TSX isim alanı çağrısı', calls(fn('web/App.tsx', 'save')).includes('store') && calls(fn('web/App.tsx', 'useEffect')).includes('load'), calls(fn('web/App.tsx', 'save')));
  has('web/api.js', 'load', 'store', "app.get '/orders'", 'Repo.handler', 'Repo.constructor:ctor', 'Repo.size:get', 'Repo.walk', 'Repo.find', 'start', 'stop'); ok('JS çağrılar', calls(fn('web/api.js', "app.get '/orders'")).includes('load') && calls(fn('web/api.js', 'store')).includes('put'), [calls(fn('web/api.js', 'store'))]); ok('JS sınıf çağrısı', calls(fn('web/api.js', 'start')).includes('find'), calls(fn('web/api.js', 'start'))); ok('JS alanlar', F('web/api.js').types[0].fields.join() === '#n,cache', F('web/api.js').types[0].fields);
  const li = fn('web/List.tsx', 'List'); ok('TS List yapısı', kinds(li?.body || []).join() === 'def,loop,step,step,step,step,return', kinds(li?.body || [])); ok('TS arayüz', F('web/List.tsx').types[0].fields.join() === 'id,name', F('web/List.tsx').types[0].fields);
  ok('JS dosya bağları', [...F('web/App.tsx').mod.out.keys()].map(m => m.name).sort().join() === 'List.tsx,api.js', [...F('web/App.tsx').mod.out.keys()].map(m => m.name));

  ok('JS hazır Set, projedeki Set sanılmıyor', F('web/set.js').mod.in.size === 0, [...F('web/set.js').mod.in.keys()].map(m => m.name)); ok('JS Promise.all, projedeki all sanılmıyor', !!fn('web/act.js', 'all').name && !calls(fn('web/act.js', 'wait')).length, [names('web/act.js'), calls(fn('web/act.js', 'wait'))]);

  const tp = F('web/tools.js').fns.find(f => f.kind === 'top'); ok('JS tanımlamak çağırmak değildir', calls(tp).join() === 'two', calls(tp)); ok('JS run yalnız two çağırır', calls(fn('web/tools.js', 'run')).join() === 'two', calls(fn('web/tools.js', 'run'))); ok('Açıklamadaki <script> silinmez', F('web/tools.js').doc === 'Yalnız <script> bölümünü bırakır' || fn('web/tools.js', 'one').doc === 'Yalnız <script> bölümünü bırakır', [F('web/tools.js').doc, fn('web/tools.js', 'one').doc]);
  has('web/shadow.js', 'helper', 'inner', 'shade'); ok('JS yerel adlar başka dosyaya bağlanmaz', calls(fn('web/shadow.js', 'shade')).sort().join() === 'helper,inner' && !F('web/shadow.js').mod.out.size, [calls(fn('web/shadow.js', 'shade')), F('web/shadow.js').mod.out.size]);
  ok('JS yazı içindeki import sayılmaz', F('web/quote.js').imports.length === 0 && calls(fn('web/quote.js', 'user')).join() === 'shade', [F('web/quote.js').imports, calls(fn('web/quote.js', 'user'))]);

  // sade anlatım
  cond('!user', 'js', 'user yok'); cond('!isValid(x)', 'js', 'isValid(x) değil'); cond('a.length === 0 || b !== null', 'js', 'a boş veya b dolu'); cond('!(a && b)', 'js', '(a ve b) değil'); cond('list.length > 0 && x <= 3', 'js', 'list dolu ve x ≤ 3'); cond('typeof x === "string"', 'js', 'typeof x = "string"'); cond('p == nullptr', 'cpp', 'p boş'); cond('!v.empty()', 'cpp', 'v dolu'); cond('*p != 3 && !p->next', 'cpp', 'p ≠ 3 ve p.next yok'); cond('x is not null', 'cs', 'x dolu'); cond('items.Count == 0', 'cs', 'items boş'); cond('this.ready === false', 'js', 'ready değil'); cond('a > 0', 'js', 'a > 0');
  step('const a = 5', 'js', 'ayarla | a = 5'); step('const r = await api.get(url)', 'js', 'sonucu al | r ← api.get(url)'); step('int x = a + b', 'cpp', 'ayarla | x = a + b'); step('std::vector<int> v = make()', 'cpp', 'sonucu al | v ← make()'); step('this->pos.x += 2', 'cpp', 'ekle | pos.x + 2'); step('i++', 'js', 'bir artır | i'); step('Player p = new Player(3)', 'cs', 'oluştur | p ← Player(3)'); step('std::cout << "a" << b << std::endl', 'cpp', 'ekrana yaz | "a" b'); step('console.log("x", y)', 'js', 'ekrana yaz | "x", y'); step('user.save()', 'js', 'çalıştır | user.save()'); step('int n', 'cpp', 'hazırla | n'); step('let z = a > 1 ? "çok" : "az"', 'js', 'seç | z ← a > 1 ise "çok", değilse "az"');
  loop('for (let i = 0; i < n; i++)', 'js', 'i: 0 → n (hariç)'); loop('for (const x of xs)', 'js', 'xs içindeki her x için'); loop('for (int i = 1; i <= 10; ++i)', 'cpp', 'i: 1 → 10 (dahil)'); loop('for (const auto& e : list)', 'cpp', 'list içindeki her e için'); loop('foreach (var kv in map)', 'cs', 'map içindeki her kv için'); loop('while (true)', 'js', 'Durdurulana kadar tekrarla'); loop('for (;;)', 'cpp', 'Durdurulana kadar tekrarla'); loop('while (!done)', 'js', 'done değil oldukça tekrarla');
  return { total: out.length, bad, out };
}
