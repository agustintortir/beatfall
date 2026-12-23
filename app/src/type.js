// La tipografía se dibuja en un lienzo y el shader la graba en la cara del vidrio.
export const COL = { x: 430, r: 868 }, LIST = { y: 246, row: 33, n: 7 };
export const TABS = { next: ['Próximos', 430], past: ['Anteriores', 512], lyrics: ['Lyrics', 598] }, FTABS = { queue: ['Cola', 430], flyrics: ['Lyrics', 480] };
const FONT = 'Sans, "Segoe UI Variable Text", "Segoe UI", "Yu Gothic UI", "Malgun Gothic", "Microsoft YaHei UI", sans-serif';
export const clock = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(s % 60).padStart(2, '0'); };
const white = a => `rgba(255,255,255,${a})`;

export class Type {
  constructor() { this.ui = [document.createElement('canvas'), document.createElement('canvas')]; this.time = document.createElement('canvas'); this.cut = new Map(); }
  size(s) { this.s = s; for (const c of this.ui) { c.width = Math.round(960 * s); c.height = Math.round(600 * s); } this.time.width = Math.round(960 * s); this.time.height = Math.round(40 * s); this.cut.clear(); }
  font(g, px, w = 450) { g.font = `${w} ${px}px ${FONT}`; }
  fit(g, t, max) {
    const key = g.font + max + '|' + t; let v = this.cut.get(key); if (v) return v;
    v = t;
    if (g.measureText(t).width > max) { const ch = [...t]; let a = 0, b = ch.length; while (a < b) { const m = (a + b + 1) >> 1; if (g.measureText(ch.slice(0, m).join('').trimEnd() + '…').width <= max) a = m; else b = m - 1; } v = ch.slice(0, a).join('').trimEnd() + '…'; }
    if (this.cut.size > 800) this.cut.clear(); this.cut.set(key, v); return v;
  }
  lines(g, t, max) {
    if (g.measureText(t).width <= max) return [t];
    const w = t.split(' '); let a = '', i = 0; while (i < w.length && g.measureText((a + ' ' + w[i]).trim()).width <= max) a = (a + ' ' + w[i++]).trim();
    return a ? [a, this.fit(g, w.slice(i).join(' '), max)] : [this.fit(g, t, max)];
  }
  begin(c) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(this.s, 0, 0, this.s, 0, 0); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.letterSpacing = '0px'; g.wordSpacing = '1px'; return g; }

  /* Pestañas con una línea de luz que se desliza hasta la elegida. */
  tabs(g, set, on, y, line) { this.font(g, 13.5, 500); this.tabW = {}; for (const k in set) { const [t, x] = set[k]; g.fillStyle = white(k === on ? .95 : .48); g.fillText(t, x, y); this.tabW[k] = g.measureText(t).width; } if (line) { g.fillStyle = white(.85); g.beginPath(); g.roundRect(line[0], y + 6.5, line[1], 1.8, .9); g.fill(); } }
  /* Chinche: acostada = suelta, parada y llena = fijada. */
  pin(g, a) {
    g.save(); g.translate(833, 53); g.rotate((1 - a) * .72); g.lineWidth = 1.3; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = white(.62 + .35 * a); g.fillStyle = white(.95 * a);
    g.beginPath(); g.moveTo(-3.6, -6.6); g.lineTo(3.6, -6.6); g.moveTo(-2.3, -6.6); g.lineTo(-2.5, -2); g.quadraticCurveTo(-4.8, -.8, -4.8, 1.4); g.lineTo(4.8, 1.4); g.quadraticCurveTo(4.8, -.8, 2.5, -2); g.lineTo(2.3, -6.6); if (a > .01) g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, 1.4); g.lineTo(0, 6.8); g.stroke(); g.restore();
  }
  /* Bajo la canaleta derecha: gota (lluvia) o parlante (volumen). */
  slot(g, sys, on) {
    const x = 912, y = 492; g.lineWidth = 1.4; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = white(.62); g.fillStyle = white(.55); g.beginPath();
    if (sys) { g.moveTo(x, y - 7); g.bezierCurveTo(x + 1.6, y - 3.4, x + 4.9, y - .8, x + 4.9, y + 2.4); g.arc(x, y + 2.4, 4.9, 0, Math.PI); g.bezierCurveTo(x - 4.9, y - .8, x - 1.6, y - 3.4, x, y - 7); if (on) g.fill(); g.stroke(); }
    else { g.moveTo(x - 7, y - 2.2); g.lineTo(x - 4.2, y - 2.2); g.lineTo(x - .6, y - 5.2); g.lineTo(x - .6, y + 5.2); g.lineTo(x - 4.2, y + 2.2); g.lineTo(x - 7, y + 2.2); g.closePath(); g.stroke(); if (on) { g.beginPath(); g.arc(x + .6, y, 3.4, -.8, .8); g.moveTo(x + 5.1, y - 4.3); g.arc(x + .6, y, 6.2, -.76, .76); g.stroke(); } }
  }

  /* v: {mode,title,artist,note,rows:[{title,dur,y,alpha,lift}],foot,empty} */
  draw(v) {
    this.ui.reverse(); const g = this.begin(this.ui[0]);
    this.font(g, 13.5, 500);
    g.fillStyle = white(v.mode === 'files' ? .95 : .48); g.fillText('Archivos', COL.x, 58);
    g.fillStyle = white(v.mode === 'sys' ? .95 : .48); g.fillText('Sistema', COL.x + 76, 58);
    g.strokeStyle = white(.62); g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath();
    g.moveTo(861.5, 53); g.lineTo(872.5, 53); g.moveTo(900.5, 48.5); g.lineTo(909.5, 57.5); g.moveTo(909.5, 48.5); g.lineTo(900.5, 57.5); g.stroke();
    this.pin(g, v.pin); this.slot(g, v.mode === 'sys', v.slot);

    const W = COL.r - COL.x, sys = v.mode === 'sys', in_ = v.song ? W - 84 : W; let y = 118;
    g.fillStyle = white(.98); g.letterSpacing = '-0.7px'; this.font(g, 38, 500);
    let L = this.lines(g, v.title, W);
    if (L.length > 1) { this.font(g, 29, 500); g.letterSpacing = '-0.4px'; L = this.lines(g, v.title, W); y = 108; }
    for (const l of L) { g.fillText(l, COL.x - 1, y); y += 34; }
    g.letterSpacing = '0px'; this.font(g, 16, 450); g.fillStyle = white(.76);
    y += L.length > 1 ? -5 : -4; if (v.artist) g.fillText(this.fit(g, v.artist, in_), COL.x, y);
    this.iconY = y - 5; if (v.song) this.songIcons(g, v.song, this.iconY);
    if (v.note) { this.font(g, 14, 450); g.fillStyle = white(.62); let ny = v.artist ? y + 26 : y; for (const l of v.note.split('\n')) { g.fillText(this.fit(g, l, in_), COL.x, ny); ny += 22; } }
    if (sys) this.panel(g, v, W); else this.tabs(g, FTABS, v.tab, 228, v.line);

    for (const r of v.rows || []) {
      const a = r.alpha; if (a <= .01) continue;
      this.font(g, 15, 450); g.fillStyle = white((r.lift ? 1 : .80) * a); const by = r.y + 21.5;
      g.fillText(this.fit(g, r.title, W - 62), COL.x + (r.lift ? 6 : 0), by);
      if (r.dur) { this.font(g, 13.5, 450); g.fillStyle = white(.56 * a); this.cells(g, clock(r.dur), COL.r, by, -1); }
    }
    if (v.foot) { this.font(g, 13.5, 450); g.fillStyle = white(.60); g.fillText(this.fit(g, v.foot, 290), COL.x, 497); }
    return this.ui[0];
  }
  songIcons(g, s, y) {
    const h = 824, p = 858; g.lineWidth = 1.6; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(h, y + 7.6); g.bezierCurveTo(h - 11.5, y + .2, h - 9, y - 7.4, h - 4.4, y - 7.4); g.bezierCurveTo(h - 2.2, y - 7.4, h - .7, y - 6, h, y - 4.4); g.bezierCurveTo(h + .7, y - 6, h + 2.2, y - 7.4, h + 4.4, y - 7.4); g.bezierCurveTo(h + 9, y - 7.4, h + 11.5, y + .2, h, y + 7.6); g.closePath();
    if (s.liked) { g.fillStyle = white(.97); g.fill(); } g.strokeStyle = white(s.liked ? .97 : s.ready ? .8 : .42); g.stroke();
    g.strokeStyle = white(s.adding ? .97 : s.ready ? .8 : .42); g.beginPath(); g.moveTo(p - 6.5, y); g.lineTo(p + 6.5, y); g.moveTo(p, y - 6.5); g.lineTo(p, y + 6.5); g.stroke();
  }
  /* Aleatorio y repetir, a los lados de las gotas. */
  modes(g, m) {
    const on = (a, x) => { g.strokeStyle = g.fillStyle = white(a ? .97 : .46); if (a) { g.beginPath(); g.arc(x, 446, 1.8, 0, 7); g.fill(); } };
    g.lineWidth = 1.6; g.lineJoin = g.lineCap = 'round';
    if (m.shuffle !== null) {
      const x = 75, y = 430; on(m.shuffle, x); g.beginPath();
      g.moveTo(x - 9, y - 5); g.lineTo(x - 5.5, y - 5); g.bezierCurveTo(x - 1, y - 5, x, y + 5, x + 4.5, y + 5); g.lineTo(x + 9, y + 5); g.moveTo(x + 6.2, y + 2.2); g.lineTo(x + 9, y + 5); g.lineTo(x + 6.2, y + 7.8);
      g.moveTo(x - 9, y + 5); g.lineTo(x - 5.5, y + 5); g.bezierCurveTo(x - 3.6, y + 5, x - 2.6, y + 3.4, x - 1.9, y + 1.9); g.moveTo(x + 1.3, y - 2.6); g.bezierCurveTo(x + 2, y - 4, x + 3, y - 5, x + 4.5, y - 5); g.lineTo(x + 9, y - 5); g.moveTo(x + 6.2, y - 7.8); g.lineTo(x + 9, y - 5); g.lineTo(x + 6.2, y - 2.2); g.stroke();
    }
    if (m.repeat !== null) {
      const x = 338, y = 430, one = m.repeat === 'Track'; on(m.repeat !== 'None', x); g.beginPath();
      g.moveTo(x - 9, y - .5); g.lineTo(x - 9, y - 2); g.quadraticCurveTo(x - 9, y - 5, x - 6, y - 5); g.lineTo(x + 9, y - 5); g.moveTo(x + 6.2, y - 7.8); g.lineTo(x + 9, y - 5); g.lineTo(x + 6.2, y - 2.2);
      g.moveTo(x + 9, y + .5); g.lineTo(x + 9, y + 2); g.quadraticCurveTo(x + 9, y + 5, x + 6, y + 5); g.lineTo(x - 9, y + 5); g.moveTo(x - 6.2, y + 2.2); g.lineTo(x - 9, y + 5); g.lineTo(x - 6.2, y + 7.8); g.stroke();
      if (one) { this.font(g, 9, 700); g.textAlign = 'center'; g.fillText('1', x, y + 3.2); g.textAlign = 'left'; }
    }
  }
  panel(g, v, W) {
    if (v.modes) this.modes(g, v.modes);
    this.font(g, 13.5, 500); const y = 228;
    if (v.add) { g.fillStyle = white(.95); g.fillText('Agregar a', COL.x, y); }
    else this.tabs(g, TABS, v.tab, y, v.line);
    if (v.out) { g.textAlign = 'right'; g.fillStyle = white(v.add ? .62 : .32); g.fillText(v.out, COL.r, y); g.textAlign = 'left'; }
    if (v.renew) {                                              // flecha circular + «Renovar»
      const a = v.renew === 'mix' ? .42 : .8, x = COL.r - 66, cy = y - 4.6; g.textAlign = 'right'; g.fillStyle = white(a); g.fillText('Renovar', COL.r, y); g.textAlign = 'left';
      g.strokeStyle = white(a); g.lineWidth = 1.5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(x, cy, 5.6, .5, Math.PI * 2 - .62, false); g.stroke();
      g.beginPath(); g.moveTo(x + 5.4, cy - 7.4); g.lineTo(x + 5.0, cy - 3.0); g.lineTo(x + .7, cy - 3.2); g.stroke();
    }
    if (v.empty) { this.font(g, 14, 450); g.fillStyle = white(.62); g.fillText(this.fit(g, v.empty, W), COL.x, 272); }
    for (const r of v.list) {
      if (r.alpha <= .01) continue; g.globalAlpha = r.alpha; const lx = r.dx || 0; g.save(); g.translate(lx, 0); const top = r.y + 5; g.save(); g.beginPath(); g.roundRect(COL.x, top, 30, 30, 4);
      if (r.pic) { g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(r.pic, COL.x, top, 30, 30); } else if (!r.step) { g.fillStyle = white(.10); g.fill(); }
      g.restore(); if (r.step) { this.font(g, 19, 500); g.textAlign = 'center'; g.fillStyle = white(.8); g.fillText(r.step, COL.x + 13, r.y + 27); g.textAlign = 'left'; }
      let rw = 0; if (r.right) { this.font(g, 13, 450); rw = g.measureText(r.right).width + 16; g.textAlign = 'right'; g.fillStyle = white(.56); g.fillText(r.right, COL.r, r.y + 25); g.textAlign = 'left'; }
      this.font(g, 14.5, 500); g.fillStyle = white(.92); g.fillText(this.fit(g, r.title, W - 42 - rw), COL.x + 42, r.sub ? r.y + 18 : r.y + 25);
      if (r.sub) { this.font(g, 12.5, 450); g.fillStyle = white(.62); g.fillText(this.fit(g, r.sub, W - 42 - rw), COL.x + 42, r.y + 34); } g.restore(); g.globalAlpha = 1;
    }
  }
  cells(g, t, x, y, dir) {
    const cw = c => (/\d/.test(c) ? 8.4 : c === ':' ? 4.6 : 9.4), w = [...t].reduce((a, c) => a + cw(c), 0); let q = dir < 0 ? x - w : dir > 0 ? x : x - w / 2;
    g.textAlign = 'center'; for (const c of t) { g.fillText(c, q + cw(c) / 2, y); q += cw(c); } g.textAlign = 'left';
  }
  /* Tiempo: dígitos en celdas fijas para que no bailen. */
  drawTime(left, right, vol) {
    const g = this.begin(this.time); this.font(g, 13.5, 500);
    const put = (t, x, al, dir) => { g.fillStyle = white(al); this.cells(g, t, x, 19, dir); };
    if (left) put(left, 64, .84, 1); if (right) put(right, 868, .56, -1);
    if (vol) put(vol, 912, .9, 0);
    return this.time;
  }
}
