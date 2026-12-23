/* Detector de golpes de bajo, causal y sin dependencias.
   Lo usa el AudioWorklet (en vivo) y test/bass.test.mjs (calibración), con el mismo código.
   1. Se filtra la banda del bombo y el bajo (HP 32 Hz, LP 130 Hz, 24 dB/oct).
   2. Cada ~5 ms se mide el nivel en dB y cuánto subió respecto de los ~70 ms anteriores.
   3. Un ataque cuenta si supera un umbral que se adapta a lo que viene sonando
      y si tiene cuerpo frente al pico reciente: así un tema calmo no llueve por ruido
      y uno movido no se satura. */
export const TUNING = { rise: 2.4, k: 2.2, cap: 1.5, body: 17, gap: .10, floor: -58, hold: 3 };

const biquad = (type, f, q, sr) => {
  const w = 2 * Math.PI * f / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q), n = 1 + a;
  const b = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -1 - c, (1 + c) / 2];
  return { b0: b[0] / n, b1: b[1] / n, b2: b[2] / n, a1: -2 * c / n, a2: (1 - a) / n, z1: 0, z2: 0 };
};
const run = (f, x) => { const y = f.b0 * x + f.z1; f.z1 = f.b1 * x - f.a1 * y + f.z2; f.z2 = f.b2 * x - f.a2 * y; return y; };

export class BassHits {
  constructor(sr, tuning = {}) {
    this.t = { ...TUNING, ...tuning }; this.sr = sr;
    this.f = [biquad('hp', 32, .707, sr), biquad('lp', 130, .5412, sr), biquad('lp', 130, 1.3066, sr)];
    this.hop = Math.round(sr * .005); this.rate = sr / this.hop;
    this.reset();
  }
  reset() {
    this.n = 0; this.acc = 0; this.total = 0; this.e = 0; this.hist = new Float32Array(16).fill(-90); this.hi = 0;
    this.peak = -40; this.avg = 1; this.wait = 0; this.pend = null; this.armed = true; this.level = 0; this.env = -90;
    for (const f of this.f) f.z1 = f.z2 = 0;
  }
  /* onHit(segundos desde el inicio, fuerza 0..1) */
  process(x, onHit) {
    for (let i = 0; i < x.length; i++) {
      let v = x[i]; for (const f of this.f) v = run(f, v);
      this.acc += v * v; this.total++;
      if (++this.n === this.hop) { this.tick(this.acc / this.hop, onHit); this.n = 0; this.acc = 0; }
    }
  }
  tick(e, onHit) {
    const T = this.t, r = this.rate;
    this.e += (e - this.e) * .42;                                     // ~10 ms: tapa el rizado de la onda
    const db = 10 * Math.log10(this.e + 1e-9);
    // referencia: el nivel medio entre 15 y 75 ms atrás
    let ref = 0; for (let k = 3; k < 15; k++) ref += this.hist[(this.hi - k + 32) & 15]; ref /= 12;
    this.hist[this.hi] = db; this.hi = (this.hi + 1) & 15;
    this.peak = Math.max(db, this.peak - 2.2 / r, -46);                // pico reciente: baja 2,2 dB por segundo
    const rise = Math.max(0, db - Math.max(ref, this.peak - 34));
    const thr = T.rise + Math.min(T.cap, T.k * this.avg);          // con techo: un tema denso no se vuelve sordo
    this.avg += (Math.min(rise, 14) - this.avg) / (r * 1.6);
    this.level = Math.max(0, Math.min(1, (db - this.peak + 24) / 24)) * (db > T.floor ? 1 : 0);
    if (this.wait > 0) this.wait--;
    if (this.pend) {                                                  // se espera unos ms para medir la fuerza real
      this.pend.db = Math.max(this.pend.db, db); this.pend.rise = Math.max(this.pend.rise, rise);
      if (--this.pend.n <= 0) {
        const p = this.pend; this.pend = null;
        if (p.db > this.peak - T.body && p.db > T.floor) {
          const s = .55 * Math.max(0, 1 - (this.peak - p.db) / T.body) + .45 * Math.min(1, p.rise / 18);
          this.wait = Math.round(T.gap * r); onHit(p.at, Math.max(.05, Math.min(1, s)));
        }
      }
    } else if (this.armed && !this.wait && rise > thr) { this.pend = { n: T.hold, db, rise, at: this.total / this.sr }; this.armed = false; }
    if (rise < thr * .55) this.armed = true;
  }
}
