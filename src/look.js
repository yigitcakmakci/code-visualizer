/* Görünümler, sesler, kutlama ve keşif ilerlemesi. */
const LOOKS = { // r: hat köşesi, cut: 45 derece köşe, head: ok başı, orb: oklar yuvarlağa değer, old: ilk denemeler; gerisi seslerin tınısı
  siber: { name: 'Cyberpunk', r: 16, cut: true, head: 7, wave: 'sawtooth', notes: [147, 220, 294, 440], hold: .2, vol: .05, soft: 900 },
  samimi: { name: 'Samimi', r: 40, head: 11, wave: 'sine', notes: [523, 659, 784, 1047], hold: .13, vol: .08 },
  modern: { name: 'Modern', r: 14, head: 7, wave: 'triangle', notes: [440, 587, 659, 880], hold: .08, vol: .05 },
  metro: { old: true, name: 'Metro', r: 20, cut: true, head: 9, wave: 'triangle', notes: [523, 659, 784, 1047], hold: .22, vol: .07 },
  uzay: { old: true, orb: true, name: 'Uzay', r: 44, head: 6, wave: 'sine', notes: [392, 587, 880, 1175], hold: .5, vol: .07 },
  blok: { old: true, name: 'Bloklar', r: 0, head: 10, wave: 'square', notes: [330, 440, 554, 659], hold: .09, vol: .025 },
  kesif: { old: true, name: 'Keşif', r: 28, head: 10, wave: 'sine', notes: [440, 554, 659, 880], hold: .15, vol: .09 }
};
const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* kısa sesler: tarayıcı ancak ilk tıklamadan sonra ses çalmaya izin verir */
const SFX = { tap: [[1, 0, .4]], in: [[0, 0], [2, .07]], out: [[2, 0], [0, .07]], look: [[0, 0], [1, .08], [2, .16]], done: [[0, 0], [1, .09], [2, .18], [3, .27, 2]] };
let audio = null;
function sound(kind, look, on) {
  if (!on || !navigator.userActivation?.hasBeenActive) return;
  try {
    audio ??= new AudioContext; if (audio.state === 'suspended') audio.resume(); const L = LOOKS[look], t0 = audio.currentTime + .01;
    for (const [n, at, k = 1] of SFX[kind]) { const o = audio.createOscillator(), g = audio.createGain(), t = t0 + at, d = L.hold * k; o.type = L.wave; o.frequency.value = L.notes[n]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(L.vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d + .05); let end = g; if (L.soft) { end = audio.createBiquadFilter(); end.frequency.value = L.soft; g.connect(end); } o.connect(g); end.connect(audio.destination); o.start(t); o.stop(t + d + .08); }
  } catch (e) { console.warn('Ses çalınamadı', e); }
}

function confetti(host, x, y, n = 42) {
  if (calm()) return;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'), a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 230, dx = Math.cos(a) * v, dy = Math.sin(a) * v - 130, s = 7 + Math.random() * 9;
    d.className = 'bit'; d.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s * (i % 3 ? 1 : .5)}px;background:var(--c${i % 8});border-radius:${i % 2 ? '50%' : '2px'}`; host.append(d);
    d.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${dx * .8}px,${dy}px) rotate(${v}deg)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(${dx}px,${dy + 330}px) rotate(${v * 3}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.1,.8,.4,1)' }); setTimeout(() => d.remove(), 1850);
  }
}

/* keşif: açılan fonksiyonlar sayılır; fonksiyonu olmayan dosya açılınca sayılır */
class Explored {
  constructor(name, mods) {
    this.at = 'cv-seen:' + name; this.mods = mods; let l = []; try { l = JSON.parse(store.get(this.at, '[]')); } catch { } this.seen = new Set(Array.isArray(l) ? l : []);
    for (const m of mods) { const c = {}; m.units = m.show.map(f => { const k = `${f.file.path}|${f.cls || ''}.${f.name}`; c[k] = (c[k] || 0) + 1; return f.seenKey = c[k] > 1 ? k + '#' + c[k] : k; }); if (!m.units.length) m.units = [m.path + '|']; }
  }
  of(...mods) { let done = 0, all = 0; for (const m of mods) for (const u of m.units) { all++; if (this.seen.has(u)) done++; } return { done, all }; }
  has(f) { return this.seen.has(f.seenKey); }
  mark(v) { // görünümü işle; bununla tamamlanan dosyayı döndür
    if (v.t === 'map') return null; const m = v.t === 'mod' ? v.m : v.f.file.mod, u = v.t === 'mod' ? (m.show.length ? null : m.units[0]) : v.f.seenKey; if (!u || this.seen.has(u)) return null;
    this.seen.add(u); store.set(this.at, JSON.stringify([...this.seen])); const p = this.of(m); return p.done === p.all ? m : null;
  }
  next(from) { // şu anki dosyadan başlayıp bağları izleyerek ilk bakılmamış yeri bul
    const q = [...(from ? [from] : []), ...this.mods.filter(m => m.main), ...this.mods.filter(m => !m.in.size)], done = new Set; q.push(...this.mods);
    for (let i = 0; i < q.length; i++) { const m = q[i]; if (done.has(m)) continue; done.add(m); const k = m.units.findIndex(u => !this.seen.has(u)); if (k >= 0) return m.show.length ? { t: 'fn', f: m.show[k] } : { t: 'mod', m }; if (m.out.size) q.splice(i + 1, 0, ...m.out.keys()); }
    return null;
  }
  reset() { this.seen.clear(); store.set(this.at, '[]'); }
}
