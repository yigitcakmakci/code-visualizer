/* Görünümler, sesler, ışık geçişi ve keşif ilerlemesi. */
const LOOKS = { // group: seçicideki başlık, r: hat köşesi, cut: 45 derece köşe, head: ok başı; gerisi seslerin tınısı
  film: { group: 'Atmosfer', name: 'Film', r: 7, head: 5, wave: 'sine', notes: [98, 147, 196, 294], hold: .6, vol: .09 },
  kontrol: { group: 'Atmosfer', name: 'Kontrol', r: 9, cut: true, head: 5, wave: 'triangle', notes: [330, 440, 494, 660], hold: .05, vol: .05, soft: 1800 },
  luks: { group: 'Atmosfer', name: 'Lüks', r: 30, head: 4.5, wave: 'sine', notes: [220, 330, 440, 554], hold: .35, vol: .05 },
  aksam: { group: 'Samimi', name: 'Akşam', r: 22, head: 6, wave: 'triangle', notes: [147, 196, 247, 294], hold: .4, vol: .07, soft: 900 },
  kagit: { group: 'Samimi', name: 'Kâğıt', r: 12, head: 6, wave: 'triangle', notes: [196, 262, 294, 392], hold: .12, vol: .06, soft: 1100 },
  pastel: { group: 'Samimi', name: 'Pastel', r: 26, head: 6, wave: 'sine', notes: [262, 330, 392, 523], hold: .25, vol: .06 }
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

function sweep(host) { // bir dosya bitince sahnenin üstünden geçen ışık
  if (calm()) return; const d = document.createElement('i'); d.className = 'sweep'; host.append(d);
  d.animate([{ transform: 'translateX(-70%)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'translateX(170%)', opacity: 0 }], { duration: 1900, easing: 'cubic-bezier(.4,0,.3,1)' }); setTimeout(() => d.remove(), 1850);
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
