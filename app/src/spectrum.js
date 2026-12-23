// Espectro en 24 bandas para el visualizador: FFT chica, con techo que se adapta al volumen del tema.
export const BANDS = 24; const N = 2048;
export class Spectrum {
  constructor() {
    this.ring = new Float32Array(N); this.at = 0; this.re = new Float32Array(N); this.im = new Float32Array(N); this.out = new Float32Array(BANDS); this.peak = -30; this.fresh = 0;
    this.win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)); this.rev = new Uint16Array(N); for (let i = 0; i < N; i++) this.rev[i] = (this.rev[i >> 1] >> 1) | (i & 1 ? N >> 1 : 0);
    this.cos = new Float32Array(N / 2); this.sin = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) { this.cos[i] = Math.cos(2 * Math.PI * i / N); this.sin[i] = -Math.sin(2 * Math.PI * i / N); }
  }
  push(x) { if (x.length > N) x = x.subarray(x.length - N); const a = Math.min(x.length, N - this.at); this.ring.set(x.subarray(0, a), this.at); if (a < x.length) this.ring.set(x.subarray(a), 0); this.at = (this.at + x.length) % N; this.fresh = 6; }
  /* Llamar una vez por cuadro. */
  read(sr, dt) {
    const { re, im, out } = this, live = this.fresh-- > 0; let top = -90; const db = this.db ??= new Float32Array(BANDS);
    if (live) {
      for (let i = 0; i < N; i++) { const j = this.rev[i]; re[j] = this.ring[(this.at + i) % N] * this.win[i]; im[j] = 0; }
      for (let n = 2; n <= N; n <<= 1) { const h = n >> 1, st = N / n; for (let i = 0; i < N; i += n) for (let k = 0; k < h; k++) { const c = this.cos[k * st], s = this.sin[k * st], a = i + k, b = a + h, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
      for (let b = 0; b < BANDS; b++) { const f = q => 45 * (13000 / 45) ** (q / BANDS) * N / sr, a = Math.max(1, Math.floor(f(b))), z = Math.min(N / 2 - 1, Math.max(a + 1, Math.ceil(f(b + 1)))); let e = 0; for (let i = a; i < z; i++) e = Math.max(e, re[i] * re[i] + im[i] * im[i]); db[b] = 10 * Math.log10(e / (N * N / 16) + 1e-10) + b * 1.25; top = Math.max(top, db[b]); }
    } else this.fresh = 0;
    this.peak = Math.max(top, this.peak - 5 * dt, -58);
    for (let b = 0; b < BANDS; b++) { const v = live && top > -72 ? Math.max(0, Math.min(1, (db[b] - this.peak + 34) / 34)) ** 1.5 : 0; out[b] += (v - out[b]) * (1 - Math.exp(-dt / (v > out[b] ? .035 : .16))); }
    return out;
  }
}
