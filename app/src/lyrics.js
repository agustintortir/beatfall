// La letra: pide, sigue el tiempo y se dibuja en su propio lienzo, que el shader graba en el vidrio.
export const LYR = { x: 410, y: 240, w: 480, h: 246 };
const PAD = 20, W = 430, ROW = 27, GAP = 13, ANCHOR = 74, LEAD = .12, REST = 14;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), white = a => `rgba(255,255,255,${a.toFixed(3)})`;
const SAY = { search: 'Buscando la letra…', none: 'No encontré la letra de este tema.', instrumental: 'Es instrumental: solo queda mirar el agua.', error: 'No pude buscar la letra. Vuelvo a intentar en un rato.', idle: 'Poné un tema para ver su letra.' };

export class LyricsView {
  /* api: puente; font(g,px,peso): la tipografía de la app; changed(): cambió el estado */
  constructor(api, { font, changed }) { Object.assign(this, { api, font, changed, kind: 'idle', key: '', lines: [], active: -1, off: 0, hold: 0, show: 0, hover: -1, y0: 0 }); this.c = document.createElement('canvas'); this.g = this.c.getContext('2d'); }
  size(s) { this.s = s; this.c.width = Math.round(LYR.w * s); this.c.height = Math.round(LYR.h * s); this.dirty = true; }

  /* Tema actual. Solo sale a buscar cuando la vista está abierta. */
  song(q, open) {
    const key = q?.title ? `${q.title}|${q.artist}` : ''; if (key !== this.key) { this.key = key; this.asked = ''; clearTimeout(this.retry); this.set(key ? 'search' : 'idle'); }
    const ask = `${key}|${Math.round((q?.dur || 0) / 3)}`;   // si Windows corrige la duración, se vuelve a elegir la versión
    if (open && key && !q.wait && this.asked !== ask) { this.asked = ask; this.find(q, key); }
  }
  async find(q, key) {
    const r = await this.api.lyrics({ title: q.title, artist: q.artist, dur: q.dur }); if (key !== this.key) return;
    if (!r || r.kind === 'error') { this.set('error'); this.retry = setTimeout(() => { if (this.key === key) this.asked = ''; }, 15e3); return; }
    if (r.at !== this.at_ || this.kind === 'search') { this.at_ = r.at; this.set(r.kind, r.lines); }
  }
  set(kind, lines = []) {
    this.kind = kind; this.off = 0; this.hold = 0; this.active = -1; this.hover = -1; this.dirty = true; const L = [];
    if (kind === 'sync') {
      const src = lines.map(l => ({ ...l })); if (src[0]?.t > 4) src.unshift({ t: 0, text: '' });
      src.forEach((l, i) => { const nx = src[i + 1]?.t ?? Infinity; if (l.text) { L.push({ ...l, end: Math.min(l.end ?? nx, nx) }); if (l.end && nx - l.end > 5 && nx < Infinity) L.push({ t: l.end + .3, end: nx, text: '', dots: true }); } else if (nx - l.t > 3.5 && nx < Infinity) L.push({ t: l.t, end: nx, text: '', dots: true }); });
    } else if (kind === 'plain') for (const l of lines) L.push({ text: l.text });
    this.lines = L; this.layout(); this.changed?.();
  }
  layout() {
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); this.font(g, this.kind === 'plain' ? 17 : 21, 600); g.letterSpacing = '-0.2px'; g.wordSpacing = '1px'; const sp = g.measureText(' ').width; let y = 0;
    for (const l of this.lines) {
      l.rows = []; let row = null; const parts = [];
      if (l.words) { for (const w of l.words) { const glue = parts.length && !/\s$/.test(parts.at(-1).raw) && !/^\s/.test(w.text); if (glue) { const p = parts.at(-1); p.raw += w.text; p.text += w.text.trim(); p.end = w.end; } else if (w.text.trim()) parts.push({ raw: w.text, text: w.text.trim(), t: w.t, end: w.end }); } }
      else for (const w of l.text.split(' ')) if (w) parts.push({ text: w });
      for (const [i, p] of parts.entries()) { p.w = g.measureText(p.text).width; p.t1 = p.end ?? parts[i + 1]?.t ?? l.end; if (!row || row.w + sp + p.w > W) { row = { parts: [], w: -sp }; l.rows.push(row); } p.x = row.w + sp; row.w = p.x + p.w; row.parts.push(p); }
      for (const r of l.rows) r.text = r.parts.map(p => p.text).join(' ');
      const h = this.kind === 'plain' ? 23 : ROW; l.top = y; l.h = l.dots ? 20 : Math.max(1, l.rows.length) * h; y += l.h + (this.kind === 'plain' ? 4 : GAP); l.y = undefined; l.v = 0; l.a = 0; l.k = 0;
    }
    this.total = y;
  }
  get synced() { return this.kind === 'sync'; }
  scroll(d, t) { if (!this.lines.length) return; this.off += d; this.hold = t + 3.5; this.dirty = true; }
  hit(y) { if (!this.synced) return -1; y -= LYR.y; return y < 4 || y > LYR.h - 4 ? -1 : this.lines.findIndex(l => l.y !== undefined && !l.dots && y >= l.y - 5 && y <= l.y + l.h + 5); }
  box(i) { const l = this.lines[i]; return [LYR.x + PAD - 10, LYR.y + l.y - 5, W + 18, l.h + 10]; }

  /* Un paso de animación. Devuelve el lienzo si hay que subirlo a la placa, o null si quedó igual. */
  frame(dt, t, { open, pos, dur, playing }) {
    const show = open ? 1 : 0; if (!open && this.show < .004) { if (this.show) { this.show = 0; for (const l of this.lines) l.y = undefined; } return null; }
    this.show += (show - this.show) * (1 - Math.exp(-dt / (open ? .14 : .07))); let move = this.dirty || this.size_ !== this.s; this.dirty = false; this.size_ = this.s;
    const L = this.lines, sync = this.synced;
    if (sync) { let a = -1; for (let i = 0; i < L.length && L[i].t <= pos + LEAD; i++) a = i; if (a !== this.active) { this.active = a; move = true; } }
    if (this.hold && t > this.hold) { this.off *= Math.exp(-dt / .18); if (Math.abs(this.off) < .3) { this.off = 0; this.hold = 0; } move = true; }
    const ai = Math.max(0, this.active), base = sync ? (L[ai]?.top ?? 0) - ANCHOR : Math.max(0, this.total - LYR.h + 2 * REST) * (dur ? clamp(pos / dur, 0, 1) : 0) - REST;
    const lo = -REST - base, hi = Math.max(lo, this.total - LYR.h + REST * 3 - base); if (this.off) this.off = clamp(this.off, sync ? lo - ANCHOR + REST : lo, hi);
    const free = this.hold > t;
    L.forEach((l, i) => {
      const to = l.top - base - this.off, d = i - ai, near = Math.abs(d) < 14;
      if (l.y === undefined) { l.y = to + (near && d >= 0 ? 26 + 9 * Math.min(d, 6) : 0); l.v = 0; }
      if (free || !sync || !near) { const k = 1 - Math.exp(-dt / .06), q = (to - l.y) * k; if (Math.abs(q) > .02) move = true; l.y += q; l.v = 0; }
      else { const st = 150 / (1 + .16 * clamp(d + 1, 0, 6)), da = 2 * Math.sqrt(st) * .92, n = Math.ceil(dt / .008); for (let j = 0; j < n; j++) { l.v += ((to - l.y) * st - l.v * da) * dt / n; l.y += l.v * dt / n; } if (Math.abs(l.v) > .4 || Math.abs(to - l.y) > .1) move = true; else { l.y = to; l.v = 0; } }
      const on = sync && i === this.active, a = !sync ? .84 : on ? 1 : free || i === this.hover ? .66 : d < 0 ? .26 : Math.max(.16, .50 - .07 * d), s = on ? 1 : 0, ka = 1 - Math.exp(-dt / .16);
      if (Math.abs(a - l.a) > .004 || Math.abs(s - l.k) > .004) move = true; l.a += (a - l.a) * ka; l.k += (s - l.k) * ka;
    });
    const act = sync ? L[this.active] : null; if (act && playing && (act.dots || act.words && pos < act.end + .4)) move = true;
    if (this.kind === 'search') move = true;
    if (!move) return null; this.draw(t, pos); return this.c;
  }
  draw(t, pos) {
    const g = this.g, s = this.s; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, this.c.width, this.c.height); g.setTransform(s, 0, 0, s, 0, 0); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.wordSpacing = '1px';
    if (SAY[this.kind]) { this.font(g, 14, 450); g.letterSpacing = '0px'; g.fillStyle = white(this.kind === 'search' ? .5 + .2 * Math.sin(t * 4) : .62); g.fillText(SAY[this.kind], PAD, 32); return; }
    const plain = this.kind === 'plain'; this.font(g, plain ? 17 : 21, 600); g.letterSpacing = '-0.2px';
    for (const [i, l] of this.lines.entries()) {
      if (l.y > LYR.h || l.y + l.h < -8 || l.a < .01) continue;
      if (l.dots) { if (l.k < .02) continue; const f = clamp((pos - l.t) / (l.end - l.t), 0, 1); for (let k = 0; k < 3; k++) { const q = clamp(f * 3 - k, 0, 1), r = 3.1 + 1.5 * q + .35 * Math.sin(t * 2.6 - k * .7); g.fillStyle = white(l.k * (.28 + .68 * q)); g.beginPath(); g.arc(PAD + 6 + k * 17, l.y + 9, r, 0, 7); g.fill(); } continue; }
      const z = plain ? 1 : .955 + .045 * l.k, h = plain ? 23 : ROW; g.save(); g.translate(PAD, l.y + l.h / 2); g.scale(z, z); g.translate(0, -l.h / 2);
      const sweep = l.words && i === this.active;
      l.rows.forEach((r, j) => {
        const by = j * h + (plain ? 17 : 21);
        if (sweep) {                                          // la luz avanza por la palabra que se está cantando
          let x = -20; for (const p of r.parts) { if (pos >= p.t1) x = p.x + p.w + 20; else { if (pos >= p.t) x = p.x + p.w * clamp((pos - p.t) / Math.max(.05, p.t1 - p.t), 0, 1); break; } }
          if (r.parts.at(-1).t1 <= pos) x = r.w + 40; const q = g.createLinearGradient(x - 16, 0, x + 16, 0); q.addColorStop(0, white(l.a)); q.addColorStop(1, white(Math.min(l.a, .44))); g.fillStyle = q;
        } else g.fillStyle = white(l.a);
        g.fillText(r.text, 0, by);
      });
      g.restore();
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, 0, this.c.height); m.addColorStop(.05, white(0)); m.addColorStop(.24, white(1)); m.addColorStop(.74, white(1)); m.addColorStop(1, white(0)); g.fillStyle = m; g.fillRect(0, 0, this.c.width, this.c.height); g.globalCompositeOperation = 'source-over';
  }
}
