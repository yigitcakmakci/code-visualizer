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
}`,
  'py/uygulama.py': `#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Dükkânın giriş noktası.

Ayrıntılar burada anlatılır.
"""
import json, requests
import dukkan.kayit as kayit
from dukkan.sepet import Sepet, yeni_sepet
from dukkan import odeme, Kargo

LIMIT = 10
log = logging.getLogger(__name__)


def main():
    s = yeni_sepet('ali')
    s.ekle(3)
    odeme.ode(s)
    kayit.yaz(f"{s.toplam()} TL")
    Kargo().gonder()
    json.dumps({})
    requests.get('x')


if __name__ == "__main__":
    main()
`,
  'py/dukkan/__init__.py': `from .kargo import Kargo
from . import odeme`,
  'py/dukkan/kargo.py': `class Kargo:
    def gonder(self): return 1`,
  'py/dukkan/json.py': `def dumps(x): pass`,
  'py/dukkan/kayit.py': `def yaz(m): print(m)`,
  'py/dukkan/odeme.py': `class Odeyici:
    def baslat(self, n): pass

def ode(s):
    Odeyici().baslat(1)`,
  'py/dukkan/sepet.py': `from typing import (
    List,
  Optional,
)
from .odeme import Odeyici


class Temel:
    def say(self):
        return len(self.urunler)


@dataclass
class Sepet(Temel, metaclass=Meta):
    """Sepetteki ürünleri tutar.

    :param sahip: kimin sepeti
    """
    limit: int = 10

    def __init__(self, sahip, *urunler, **ayar):
        super().__init__()
        self.sahip = sahip
        self.urunler: List[str] = []
        self.odeyici = Odeyici()

    @property
    def dolu(self) -> bool:
        return self.say() >= self.limit

    @staticmethod
    def bos(): return Sepet("")

    # Sepete ürün koyar
    async def ekle(self, n, adet=1) -> Optional[str]:
        if n is None or self.dolu:
            raise ValueError("Sepet dolu") from None
        elif not n:
            return
        else:
            pass
        for i in range(adet):
            self.urunler.append(n)
        else:
            self.odeyici.baslat(n)
        with open("a.txt") as f:
            f.write("{ kapanmayan")
        try:
            await self.kaydet()
        except (KeyError, OSError) as e:
            raise
        else:
            temizle()
        finally:
            kapat()
        toplam = 1 + \\
            2
        sirali = sorted(self.urunler,
    key=lambda t: t.fiyat)
        return n

    def toplam(self):
        def ic(z):
            return z * 2
        return ic(self.say())


def sec(komut):
    match komut:
        case "git" | "yuru":
            git()
        case [x, y] if x > 0:
            return x
        case _:
            dur()
    match = 5
    if match: git(); dur()


def yeni_sepet(ad) -> Sepet:
    return Sepet(ad)`,
  'go/main.go': `package main

import (
	"fmt"
	"ornek.com/dukkan/sepet"
	kayit "ornek.com/dukkan/ic/log"
	"ornek.com/dukkan/sabit"
)

func main() {
	s, err := sepet.Yeni(3)
	if err != nil {
		os.Exit(1)
	}
	s.Ekle(1)
	kayit.Yaz("x")
	fmt.Println(sabit.Ad)
	yardim()
}`,
  'go/yardim.go': `package main

func yardim() {}`,
  'go/ic/log/log.go': `package log

func Yaz(m string) {}`,
  'go/sabit/sabit.go': `package sabit

const Ad = "x"`,
  'go/sepet/sepet.go': `// Package sepet alışveriş sepetini tutar.
package sepet

type Odeyici interface {
	Ode(n int) error
}

// Sepet ürünleri tutar.
type Sepet struct {
	Temel
	od         Odeyici \`json:"od"\`
	ad, soyad  string
}

func Yeni(n int) (*Sepet, error) {
	return &Sepet{}, nil
}

// Ekle sepete ürün koyar.
func (s *Sepet) Ekle(n int) (err error) {
	defer s.mu.Unlock()
	if err := s.od.Ode(n); err != nil {
		return err
	} else if n == 0 {
		return nil
	}
	for i := 0; i < n; i++ {
		s.say()
	}
	for _, t := range []struct{ a, b int }{{1, 2}, {3, 4}} {
		topla(t.a)
	}
	switch x := v.(type) {
	case int, string:
	case nil:
		panic("bilinmiyor")
	default:
		return nil
	}
	select {
	case m := <-ch:
		topla(m)
	case <-bitti:
	}
	go func() {
		topla(1)
	}()
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Write(nil)
	})
	kat := func(a int) int { return a * 2 }
	return kat(
		n,
	)
}`,
  'go/sepet/temel.go': `package sepet

type (
	Temel struct{}
	Kart  struct{}
)

func (t *Temel) say() {}
func (Kart) Ode(n int) error { return nil }

func topla[T int | float64](n ...T) T { return n[0] }`,
  'php/index.php': `<?php
require __DIR__ . '/src/yardim.php';
use Dukkan\\Sepet;
use Dukkan\\Odeme\\Kart as K;
use Baska\\Seyler;

$s = new Sepet(new K());
$s->ekle(1);
Sepet::yap()->bosalt();
Seyler::ekle();
?>
<ul>
<?php foreach ($urunler as $u): ?>
  <li><?= bicim($u->ad) ?></li>
<?php endforeach; ?>
<?php if ($bos): ?>
  <p>Sepetin boş</p>
<?php elseif ($dolu): ?>
  <p>Dolu</p>
<?php else: ?>
  <p>Az</p>
<?php endif ?>
</ul>`,
  'php/src/yardim.php': `<?php
/**
 * @api
 * Yazıyı temizler.
 * @uses trim
 * @param string $x
 */
function bicim(string $x): string { return trim($x); }`,
  'php/src/Temel.php': `<?php
namespace Dukkan;
abstract class Temel {
  abstract function ad();
  protected function say() {}
  public function ekle($n) {}
}`,
  'php/src/Odeme/Odeyici.php': `<?php
/**
 * Dükkân (https://ornek.com)
 * @license MIT
 */
namespace Dukkan\\Odeme;
interface Odeyici { public function ode($n); }`,
  'php/src/Odeme/Kart.php': `<?php
namespace Dukkan\\Odeme;
class Kart implements Odeyici { public function ode($n) { return true; } }`,
  'php/src/Sepet.php': `<?php
declare(strict_types=1);
namespace Dukkan;

use Dukkan\\Odeme\\{Odeyici, Kart as K};

# Sepetteki ürünleri tutar
#[Tablo(ad: 'sepet')]
final class Sepet extends Temel implements \\Countable
{
    use Kayitci, Olayli { yaz as protected; }

    public const AZAMI = 10;
    private array $urunler = [];
    protected static ?Sepet $tek = null;

    public function __construct(private Odeyici $od, int $n = 0) { parent::__construct($n); }

    public static function yap(): static { return new static(new K()); }

    public function bosalt() { $this->urunler = []; }

    public function ekle($n)
    {
        if (!isset($n)) {
            throw new \\InvalidArgumentException('Ürün yok');
        } elseif (empty($n->ad)) {
            return $this;
        } else {
            exit(1);
        }
        foreach ($this->urunler as $k => $u) { $toplam .= $u; }
        while ($row = $st->fetch()) { print $row['ad']; }
        try {
            $this->od->ode($n);
        } catch (Hata | \\RuntimeException $e) {
            $this->say("{ kapanmayan {$this->bosalt()}");
        }
        switch ($n) {
            case 1:
            case 2: $this->say(); break;
            default: parent::ekle($n);
        }
        $f = function ($u) use ($n) { return $u; };
        $ad = match (true) { $n > 1 => 'çok', default => 'tek' };
        $yazi = <<<HTML
        <p>} kapanmayan</p>
        HTML;
        usort($l, [$this, 'kiyasla']);
        return $f($n);
    }

    private function kiyasla($a, $b) { return $a <=> $b; }
}
enum Renk: string { case Kirmizi = 'k'; case Mavi = 'm'; }`
};
function runTests() {
  const out = []; let bad = 0; const ok = (n, c, got) => { if (!c) bad++; out.push([!!c, n, c ? '' : JSON.stringify(got)]); };
  const files = Object.entries(T_FILES).map(([p, s]) => parse(p, s, EXT[extOf(p)])), P = link(files), F = p => files.find(f => f.path === p);
  const names = p => F(p).fns.map(f => (f.cls ? f.cls + '.' : '') + f.name + (f.kind && f.kind !== 'top' ? ':' + f.kind : '')), has = (p, ...l) => { const n = names(p); for (const x of l) ok(`${p}: ${x} bulundu`, n.includes(x), n); };
  const fn = (p, n, c) => F(p).fns.find(f => f.name === n && (c == null || f.cls === c)) || { body: [], params: [], out: new Map }, calls = f => [...f.out.keys()].map(x => x.name), kinds = l => l.map(n => n.k);
  const wrap = { py: b => `def a():\n    ${b}`, go: b => `package x\nfunc a() {\n${b}\n}`, php: b => `<?php function a() { ${b} }` }; // yeni dillerde aynı deyimin yazılışı
  const ifs = { py: c => `if ${c}: b()`, go: c => `if ${c} { b() }`, php: c => `if (${c}) b();` }, fors = { py: h => h + ': b()', go: h => h + ' { b() }', php: h => h + ' { b(); }' };
  const cond = (src, lang, want) => { const f = { src: wrap[lang] ? wrap[lang](ifs[lang](src)) : lang === 'js' ? `function a(){ if (${src}) b() }` : `void a() { if (${src}) b(); }`, lang }; const p = parse('x', f.src, lang), n = p.fns[0].body[0], got = explainer(f).cond(n); ok(`koşul ${src}`, got === want, got); };
  const step = (src, lang, want) => { const f = { src: wrap[lang] ? wrap[lang](src + (lang === 'php' ? ';' : '')) : lang === 'js' ? `function a(){ ${src} }` : `void a() { ${src}; }`, lang }; const p = parse('x', f.src, lang), n = p.fns[0].body[0], s = explainer(f).step(n), got = s.tag + ' | ' + s.text; ok(`adım ${src}`, got === want, got); };
  const loop = (src, lang, want) => { const f = { src: wrap[lang] ? wrap[lang](fors[lang](src)) : `${lang === 'js' ? 'function' : 'void'} a() { ${src} { b(); } }`, lang }; const p = parse('x', f.src, lang), got = explainer(f).loop(p.fns[0].body[0]); ok(`döngü ${src}`, got === want, got); };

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

  const outs = p => [...F(p).mod.out.keys()].map(m => m.name).sort().join(), ty = (p, n) => F(p).types.find(t => t.name === n) || { fields: [], bases: [] }, same = (n, got, want) => ok(n, String(got) === want, got);
  const heads = (p, f, c) => explainer(F(p)).pick(fn(p, f, c).body.find(n => n.k === 'switch')), tags = (p, f, c) => { const n = fn(p, f, c).body.find(n => n.k === 'switch'), E = explainer(F(p)); return n.cases.map(c => c.labels.map(l => E.label(n, l)).join(' veya ')).join(' / '); };

  // Python
  has('py/uygulama.py', 'Dosya açılınca çalışan kod', 'main'); has('py/dukkan/sepet.py', 'Temel.say', 'Sepet.__init__:ctor', 'Sepet.dolu:get', 'Sepet.bos', 'Sepet.ekle', 'Sepet.toplam', 'Sepet.ic', 'sec', 'yeni_sepet'); same('Python fonksiyon sayısı', F('py/dukkan/sepet.py').fns.length, '9');
  const pe = fn('py/dukkan/sepet.py', 'ekle'); same('Python ekle yapısı', kinds(pe.body), 'if,loop,group,group,try,step,step,return'); same('Python if içi', kinds(pe.body[0].then) + '|' + kinds(pe.body[0].els) + '|' + kinds(pe.body[0].els[0].then), 'throw|if|return'); const pt = pe.body.find(n => n.k === 'try'); same('Python try', [pt?.catches.length, pt?.fin?.length, kinds(pt?.body || [])], '1,1,step,group'); same('Python girdiler', pe.params, 'n,adet'); ok('Python async', pe.async, pe.async); same('Python # açıklaması', pe.doc, 'Sepete ürün koyar');
  same('Python sınıfı', [ty('py/dukkan/sepet.py', 'Sepet').bases, ty('py/dukkan/sepet.py', 'Sepet').fields, ty('py/dukkan/sepet.py', 'Sepet').doc].join('|'), 'Temel|limit,sahip,urunler,odeyici|Sepetteki ürünleri tutar.'); same('Python dosya açıklaması', F('py/uygulama.py').doc, 'Dükkânın giriş noktası.'); same('Python match', kinds(fn('py/dukkan/sepet.py', 'sec').body), 'switch,step,if'); same('Python match seçenekleri', tags('py/dukkan/sepet.py', 'sec'), '"git" veya "yuru" / [x, y] (x > 0 ise) / Hiçbiri değilse');
  same('Python çağrılar', calls(fn('py/uygulama.py', 'main')), 'yeni_sepet,ekle,ode,yaz,toplam,gonder'); same('Python kalıtımdan çağrı', calls(fn('py/dukkan/sepet.py', 'dolu')), 'say'); same('Python alan üzerinden çağrı', calls(pe), 'baslat,dolu'); same('Python zincir çağrısı', calls(fn('py/dukkan/odeme.py', 'ode')), 'baslat'); same('Python dosya bağları', outs('py/uygulama.py'), 'kargo.py,kayit.py,odeme.py,sepet.py'); same('Python kendi json parçası projedeki sanılmıyor', F('py/dukkan/json.py').mod.in.size, '0'); same('Python başlangıç', F('py/uygulama.py').mod.main?.name, 'main');

  // Go
  has('go/main.go', 'main'); has('go/sepet/sepet.go', 'Yeni', 'Sepet.Ekle', 'arka planda çalışan iş', 'http.HandleFunc "/"', 'kat'); has('go/sepet/temel.go', 'Temel.say', 'Kart.Ode', 'topla'); same('Go fonksiyon sayısı', F('go/sepet/sepet.go').fns.length, '5');
  const ge = fn('go/sepet/sepet.go', 'Ekle'); same('Go Ekle yapısı', kinds(ge.body), 'step,step,if,loop,loop,switch,switch,def,step,def,return'); same('Go girdiler', ge.params, 'n'); same('Go açıklama', ge.doc, 'Ekle sepete ürün koyar.'); same('Go paket açıklaması', F('go/sepet/sepet.go').doc, 'alışveriş sepetini tutar.');
  same('Go türleri', F('go/sepet/sepet.go').types.map(t => `${t.name}:${t.bases}:${t.fields}`).join(' '), 'Odeyici::Ode Sepet:Temel:od,ad,soyad'); same('Go tür grubu', F('go/sepet/temel.go').types.map(t => t.name), 'Temel,Kart'); same('Go tür seçimi', explainer(F('go/sepet/sepet.go')).pick(ge.body[5]), 'v türü hangisi?'); same('Go select', explainer(F('go/sepet/sepet.go')).pick(ge.body[6]) + ' ' + ge.body[6].cases.map(c => explainer(F('go/sepet/sepet.go')).label(ge.body[6], c.labels[0])).join(' / '), 'Hangi kanaldan önce haber gelir? ch kanalından m gelince / bitti kanalından haber gelince');
  same('Go çağrılar', calls(fn('go/main.go', 'main')), 'Yeni,Ekle,Yaz,yardim'); ok('Go arayüz ve gömülü tür', ['Ode', 'say', 'topla'].every(x => calls(ge).includes(x)), calls(ge)); same('Go dosya bağları', outs('go/main.go'), 'log.go,sabit.go,sepet.go,yardim.go'); same('Go programı bitirme', fn('go/main.go', 'main').body[1].then[0]?.stop, 'true'); same('Go başlangıç', F('go/main.go').mod.main?.name, 'main');

  // PHP
  has('php/index.php', 'Dosya açılınca çalışan kod'); has('php/src/yardim.php', 'bicim'); has('php/src/Sepet.php', 'Sepet.__construct:ctor', 'Sepet.yap', 'Sepet.bosalt', 'Sepet.ekle', 'Sepet.f', 'Sepet.kiyasla'); same('PHP fonksiyon sayısı', F('php/src/Sepet.php').fns.length, '6'); same('PHP gövdesiz fonksiyon sayılmaz', F('php/src/Temel.php').fns.map(f => f.name), 'say,ekle');
  const he = fn('php/src/Sepet.php', 'ekle'); same('PHP ekle yapısı', kinds(he.body), 'if,loop,loop,try,switch,def,step,step,step,return'); same('PHP switch', tags('php/src/Sepet.php', 'ekle'), '1 veya 2 / Hiçbiri değilse'); same('PHP yakalanan hata', explainer(F('php/src/Sepet.php')).caught(he.body[3].catches[0]), 'Hata veya RuntimeException'); same('PHP açıklama', fn('php/src/yardim.php', 'bicim').doc, 'Yazıyı temizler.'); same('Lisans başlığı açıklama sayılmaz', F('php/src/Odeme/Odeyici.php').doc, ''); same('PHP girdiler', fn('php/src/Sepet.php', '__construct').params, 'od,n');
  same('PHP sınıfı', [ty('php/src/Sepet.php', 'Sepet').bases, ty('php/src/Sepet.php', 'Sepet').fields, ty('php/src/Sepet.php', 'Sepet').doc].join('|'), 'Temel,Countable,Kayitci,Olayli|AZAMI,urunler,tek,od|Sepetteki ürünleri tutar'); same('PHP enum', ty('php/src/Sepet.php', 'Renk').fields, 'Kirmizi,Mavi');
  const hp = F('php/index.php').fns[0]; same('PHP sayfa yapısı', kinds(hp.body), 'step,step,step,step,step,loop,if'); same('PHP elseif', kinds(hp.body.find(n => n.k === 'if').els), 'if'); same('PHP çağrılar', calls(hp), '__construct,ekle,yap,bosalt,bicim'); ok('PHP alan, üst sınıf ve verilen fonksiyon', ['ode', 'say', 'ekle', 'bosalt', 'kiyasla', 'f'].every(x => calls(he).includes(x)), calls(he)); same('PHP dosya bağları', outs('php/index.php') + ' ' + outs('php/src/Sepet.php'), 'Kart.php,Sepet.php,yardim.php Kart.php,Odeyici.php,Temel.php'); same('PHP başlangıç', F('php/index.php').mod.main === hp, 'true');
  ok('Diller birbirine bağlanmaz', P.mods.every(m => [...m.out.keys()].every(x => x.lang === m.lang || !NEW_LANG.has(m.lang) && !NEW_LANG.has(x.lang))), 0);

  // sade anlatım: yeni diller
  cond('not user', 'py', 'user yok'); cond('x is None and y is not None', 'py', 'x boş ve y dolu'); cond('len(items) == 0 or not ok', 'py', 'items boş veya ok değil'); cond('k not in yasak', 'py', 'yasak içinde k yok'); cond('a and k in liste', 'py', 'a ve liste içinde k var'); cond('isinstance(x, (int, str))', 'py', 'x türü int veya str'); cond('not (a and b)', 'py', '(a ve b) değil'); cond('self.adet >= 3 and True', 'py', 'adet ≥ 3 ve doğru'); cond('__name__ == "__main__"', 'py', 'Bu dosya doğrudan çalıştırıldı');
  cond('err != nil', 'go', 'hata var'); cond('err == nil && len(s) > 0', 'go', 'hata yok ve s dolu'); cond('!ok || ad == ""', 'go', 'ok değil veya ad boş'); cond('isset($x) && !empty($y)', 'php', 'x var ve y dolu'); cond('$a === null or is_null($b)', 'php', 'a boş veya b boş'); cond('!$this->hazir', 'php', 'hazir yok'); cond('count($l) == 0', 'php', 'l boş');
  step('a = b if c else d', 'py', 'seç | a ← c ise b, değilse d'); step('k = [x * 2 for x in xs if x > 1]', 'py', 'liste yap | k ← xs içindeki her x için x * 2 (x > 1 ise)'); step('s = Sepet("a")', 'py', 'oluştur | s ← Sepet("a")'); step('self.ad = ad', 'py', 'sakla | ad'); step('n = await self.al(f"{x}")', 'py', 'sonucu al | n ← al("{x}")'); step('print("a", b)', 'py', 'ekrana yaz | "a", b'); step('del x[0]', 'py', 'sil | x[0]'); step('assert x > 0, "olmaz"', 'py', 'kontrol et | x > 0'); step('ad: str = "x"', 'py', 'ayarla | ad = "x"'); step('ad = input("Adın?")', 'py', 'girdi al | ad ← input("Adın?")'); step('yield from alt()', 'py', 'sırayla ver | alt() içindekiler');
  step('x := &Sepet{ad: "a"}', 'go', 'oluştur | x ← Sepet{ad: "a"}'); step('v, err := oku(p)', 'go', 'sonucu al | v, err ← oku(p)'); step('var a, b int', 'go', 'hazırla | a, b'); step('go s.calis()', 'go', 'arka planda başlat | s.calis()'); step('defer f.Close()', 'go', 'çıkarken çalıştır | f.Close()'); step('ch <- 5', 'go', 'kanala gönder | ch ← 5'); step('v := <-ch', 'go', 'bekle ve al | v ← ch kanalı'); step('<-bitti', 'go', 'bekle | bitti kanalından haber'); step('fmt.Printf("%d", n)', 'go', 'ekrana yaz | "%d", n'); step('i++', 'go', 'bir artır | i');
  step('$x = new Sepet($a)', 'php', 'oluştur | x ← Sepet(a)'); step('$l[] = $u', 'php', 'ekle | l + u'); step('$s .= "a" . $b', 'php', 'ekle | s + "a" + b'); step('echo "a", $b, PHP_EOL', 'php', 'ekrana yaz | "a" b'); step('$x = $y ?? 3', 'php', 'seç | x ← y varsa o, yoksa 3'); step('$m = $a > 1 ? "çok" : "az"', 'php', 'seç | m ← a > 1 ise "çok", değilse "az"'); step('unset($l[0])', 'php', 'sil | l[0]'); step('$this->yaz($m)', 'php', 'çalıştır | yaz(m)');
  loop('for i in range(5)', 'py', 'i: 0 → 5 (hariç)'); loop('for i in range(1, n)', 'py', 'i: 1 → n (hariç)'); loop('for _ in range(3)', 'py', '3 kez tekrarla'); loop('for i, x in enumerate(xs)', 'py', 'xs içindeki her x için (sırası i)'); loop('for k, v in d.items()', 'py', 'd.items() içindeki her k, v için'); loop('while True', 'py', 'Durdurulana kadar tekrarla');
  loop('for i := 0; i < n; i++', 'go', 'i: 0 → n (hariç)'); loop('for _, x := range xs', 'go', 'xs içindeki her x için'); loop('for', 'go', 'Durdurulana kadar tekrarla'); loop('for n > 0', 'go', 'n > 0 oldukça tekrarla'); loop('for range 3', 'go', '3 kez tekrarla');
  loop('for ($i = 0; $i < 9; $i++)', 'php', 'i: 0 → 9 (hariç)'); loop('foreach ($xs as $x)', 'php', 'xs içindeki her x için'); loop('foreach ($xs as $k => $x)', 'php', 'xs içindeki her k, x için'); loop('while ($r = $st->fetch())', 'php', 'st.fetch() yeni r verdikçe tekrarla');

  // sade anlatım
  cond('!user', 'js', 'user yok'); cond('!isValid(x)', 'js', 'isValid(x) değil'); cond('a.length === 0 || b !== null', 'js', 'a boş veya b dolu'); cond('!(a && b)', 'js', '(a ve b) değil'); cond('list.length > 0 && x <= 3', 'js', 'list dolu ve x ≤ 3'); cond('typeof x === "string"', 'js', 'typeof x = "string"'); cond('p == nullptr', 'cpp', 'p boş'); cond('!v.empty()', 'cpp', 'v dolu'); cond('*p != 3 && !p->next', 'cpp', 'p ≠ 3 ve p.next yok'); cond('x is not null', 'cs', 'x dolu'); cond('items.Count == 0', 'cs', 'items boş'); cond('this.ready === false', 'js', 'ready değil'); cond('a > 0', 'js', 'a > 0');
  step('const a = 5', 'js', 'ayarla | a = 5'); step('const r = await api.get(url)', 'js', 'sonucu al | r ← api.get(url)'); step('int x = a + b', 'cpp', 'ayarla | x = a + b'); step('std::vector<int> v = make()', 'cpp', 'sonucu al | v ← make()'); step('this->pos.x += 2', 'cpp', 'ekle | pos.x + 2'); step('i++', 'js', 'bir artır | i'); step('Player p = new Player(3)', 'cs', 'oluştur | p ← Player(3)'); step('std::cout << "a" << b << std::endl', 'cpp', 'ekrana yaz | "a" b'); step('console.log("x", y)', 'js', 'ekrana yaz | "x", y'); step('user.save()', 'js', 'çalıştır | user.save()'); step('int n', 'cpp', 'hazırla | n'); step('let z = a > 1 ? "çok" : "az"', 'js', 'seç | z ← a > 1 ise "çok", değilse "az"');
  loop('for (let i = 0; i < n; i++)', 'js', 'i: 0 → n (hariç)'); loop('for (const x of xs)', 'js', 'xs içindeki her x için'); loop('for (int i = 1; i <= 10; ++i)', 'cpp', 'i: 1 → 10 (dahil)'); loop('for (const auto& e : list)', 'cpp', 'list içindeki her e için'); loop('foreach (var kv in map)', 'cs', 'map içindeki her kv için'); loop('while (true)', 'js', 'Durdurulana kadar tekrarla'); loop('for (;;)', 'cpp', 'Durdurulana kadar tekrarla'); loop('while (!done)', 'js', 'done değil oldukça tekrarla');
  projectTests(ok, same); return { total: out.length, bad, out };
}
