// Colores del disco, en OKLab para que los promedios y las transiciones no se ensucien.
const l2 = c => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
export function toLab(r, g, b) {
  r = l2(r); g = l2(g); b = l2(b);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
export function toLinear([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => Math.max(0, Math.min(1, v)));
}
const chroma = c => Math.hypot(c[1], c[2]);
const tone = (c, L, cMax, cMin = 0) => { const k = chroma(c), t = Math.max(cMin * Math.min(1, k / .02), Math.min(cMax, k)); return k < 1e-4 ? [L, 0, 0] : [L, c[1] * t / k, c[2] * t / k]; };

export function palette(source) {
  const n = 48, cv = new OffscreenCanvas(n, n), g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(source, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data, px = [];
  for (let i = 0; i < d.length; i += 4) px.push(toLab(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255));
  // k-means con semillas repartidas por luminosidad
  const by = [...px].sort((a, b) => a[0] - b[0]); let K = [.06, .24, .42, .6, .78, .95].map(q => [...by[Math.floor(q * (by.length - 1))]]), w = [];
  for (let it = 0; it < 12; it++) {
    const s = K.map(() => [0, 0, 0, 0]);
    for (const p of px) { let bi = 0, bd = 1e9; K.forEach((c, i) => { const e = (p[0] - c[0]) ** 2 + 2.5 * ((p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2); if (e < bd) { bd = e; bi = i; } }); const t = s[bi]; t[0] += p[0]; t[1] += p[1]; t[2] += p[2]; t[3]++; }
    K = K.map((c, i) => (s[i][3] ? [s[i][0] / s[i][3], s[i][1] / s[i][3], s[i][2] / s[i][3]] : c)); w = s.map(t => t[3] / px.length);
  }
  const best = f => K.reduce((a, c, i) => (f(c, w[i]) > f(a.c, a.w) ? { c, w: w[i] } : a), { c: K[0], w: w[0] }).c;
  const main = best((c, q) => q * (.35 + chroma(c) * 6)), acc = best((c, q) => chroma(c) * Math.min(1, q * 14) * (.4 + c[0]));
  return { deep: tone(main, .20, .07), mid: tone(main, .44, .13), acc: tone(acc, .74, .19, .05), lite: tone(acc, .93, .045) };
}

/* Fondo de la pileta: la tapa muy desenfocada, llevada a un rango donde el texto siempre se lee. */
export function bedFrom(source, pal) {
  const W = 320, Hh = 200, c = new OffscreenCanvas(W, Hh), g = c.getContext('2d', { willReadFrequently: true });
  g.filter = 'blur(26px) saturate(1.25)'; g.drawImage(source, -50, -120, W + 100, W + 100); g.filter = 'none';
  const im = g.getImageData(0, 0, W, Hh), d = im.data, enc = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
  for (let y = 0, i = 0; y < Hh; y++) for (let x = 0; x < W; x++, i += 4) {
    const p = toLab(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255), side = Math.min(1, Math.max(0, (x / W - .30) / .30));
    const L = (.235 + .30 * p[0]) * (1 - .13 * side), ch = [p[1] * .85 + pal.mid[1] * .2, p[2] * .85 + pal.mid[2] * .2], lim = Math.min(1, .088 / (chroma([0, ...ch]) + 1e-5)), q = toLinear([L, ch[0] * lim, ch[1] * lim]);
    d[i] = enc(q[0]); d[i + 1] = enc(q[1]); d[i + 2] = enc(q[2]);
  }
  g.putImageData(im, 0, 0); return c;
}

/* Sin tapa: una propia, estable para cada disco. */
export function inventCover(seed) {
  let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ (h >>> 13)) >>> 0) / 4294967296;
  const n = 480, c = new OffscreenCanvas(n, n), g = c.getContext('2d'), hue = rnd() * 6.283, css = (L, C, a) => { const q = toLinear([L, Math.cos(a) * C, Math.sin(a) * C]).map(v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))); return `rgb(${q})`; };
  const bg = g.createLinearGradient(0, 0, n * rnd(), n); bg.addColorStop(0, css(.34, .10, hue)); bg.addColorStop(1, css(.62, .13, hue + .9)); g.fillStyle = bg; g.fillRect(0, 0, n, n);
  const cx = n * (.25 + .5 * rnd()), cy = n * (.25 + .5 * rnd()); g.lineWidth = 9 + rnd() * 9;
  for (let r = n * 1.2, i = 0; r > 6; r -= g.lineWidth * 1.9, i++) { g.strokeStyle = css(.42 + .46 * (1 - r / (n * 1.2)), .13, hue + 2.4 * (r / n)); g.beginPath(); g.ellipse(cx, cy, r, r * .82, .5, 0, 6.2832); g.stroke(); }
  return c;
}
export const lerpPal = (a, b, k) => { for (const n in b) for (let i = 0; i < 3; i++) a[n][i] += (b[n][i] - a[n][i]) * k; };
