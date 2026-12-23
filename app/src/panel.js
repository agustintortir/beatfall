// Lado derecho en modo Sistema: lo que sigue, lo que ya sonó, me gusta y playlists.
export const PANEL = { y: 246, row: 40, n: 6 };
const flat = s => (s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') || (s || '').trim();
const same = (a, b) => flat(a) === flat(b);
const LAG = [1200, 1800, 2600, 4000, 6500, 10000];   // la cola de Spotify tarda en enterarse del cambio de tema
export const ago = t => { const m = Math.floor((Date.now() - t) / 60e3); return m < 1 ? 'recién' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : m < 2880 ? 'ayer' : `hace ${Math.floor(m / 1440)} días`; };

export class Panel {
  /* sys(): sesión actual de Windows; paint(): redibujar; cover(bitmap): tapa grande */
  constructor(api, { sys, paint, cover, clock }) {
    Object.assign(this, { api, sys, paint, cover, clock, on: false, id: false, tab: 'past', add: false, scroll: 0, next: [], past: [], hist: [], lists: null, cur: null, tip: '', wait: false, err: '', heard: 0, enter: 0, slide: 0 });
    this.pics = new Map(); this.busy = 0; this.queue = [];
  }
  async start(tab) {
    this.hist = await this.api.history() || []; const s = (await this.api.spot('status')).ok || {};
    this.on = !!s.on; this.id = !!s.id; this.tab = ['next', 'past', 'lyrics'].includes(tab) ? tab : this.on ? 'next' : 'past'; this.paint();
  }
  say(t, ms = 3200) { this.tip = t; this.paint(); clearTimeout(this.tipT); this.tipT = setTimeout(() => { this.tip = ''; this.paint(); }, ms); }
  get spotify() { return /spotify/i.test(this.sys()?.app || ''); }
  /* El tema de la cuenta solo vale si es el mismo que muestra Windows. */
  get song() { const m = this.sys(); return this.on && this.spotify && this.cur?.song && same(this.cur.title, m.title) ? this.cur : null; }

  async ask(cmd, arg, quiet) {
    const r = await this.api.spot(cmd, arg); if (!r) return undefined;
    if (r.error !== undefined && r.code !== 'stop') { if (r.on === false && this.on) { this.on = false; this.cur = null; this.next = []; this.past = []; this.lists = null; this.add = false; } if (!quiet) this.say(r.error, 4500); }
    return r.error !== undefined ? undefined : r.ok; 
  }

  /* ---------- datos ---------- */
  /* n: intento (con -1 no reintenta) */
  async refresh(n = 0) {
    if (!this.on) return; const k = ++this.turn || (this.turn = 1), r = await this.api.spot('now'); if (k !== this.turn) return;
    const m = this.sys(), live = !!m?.title && this.spotify, again = ms => { if (n < 0) return; this.due = Date.now() + ms; clearTimeout(this.again); this.again = setTimeout(() => this.refresh(n + 1), ms); };
    if (!r || r.error !== undefined) {
      if (r?.on === false) { await this.ask('now'); return; }
      this.err = this.next.length ? '' : r?.code === 'wait' ? 'Spotify pidió una pausa. Vuelvo a intentar solo.' : r?.error || ''; this.paint();
      if (r?.code === 'wait' && n >= 0) { const ms = Math.min(r.wait || 5000, 12e4) + 400; this.due = Date.now() + ms; clearTimeout(this.again); this.again = setTimeout(() => this.refresh(0), ms); } else if (live && n < LAG.length) again(LAG[n] * 1.5);
      return;
    }
    this.err = ''; let { cur, next } = r.ok;
    if (next.length > 2 && next.every(t => t.uri === next[0].uri)) next = [];           // sin nada en la cola, Spotify repite el mismo tema muchas veces
    if (!next.length && live && !m.playing) { if (same(cur?.title, m.title)) this.cur = cur; this.recall(m); this.paint(); return; }   // en pausa Spotify deja de informar la cola: vale la última conocida
    const late = live && !same(cur?.title, m.title);
    if (late && n >= 0 && n < LAG.length) {                                             // todavía contesta por el tema anterior: rescatar lo que sirva y volver a preguntar
      const at = next.findIndex(t => same(t.title, m.title)); if (at >= 0) this.setNext(next.slice(at + 1)); else if (!this.next.length) this.setNext(next);
      again(LAG[n]); this.paint(); return;
    }
    this.cur = cur;
    if (!next.length && live && m.repeat !== 'Track' && n >= 0 && n < 3) { again(LAG[n]); if (this.next.length) { this.paint(); return; } }   // a veces llega vacía por un instante
    this.setNext(next); if (live && !late) this.keep(m); this.paint(); if (late) return;
    if (this.cur?.big && this.big !== this.cur.big) { const url = this.big = this.cur.big, b = await this.fetchPic(url); if (b && this.cur?.big === url && this.song) this.cover(b); }
  }
  setNext(l) {
    const a = this.next, key = x => x.map(t => t.uri).join(); if (key(a) === key(l)) { this.next = l; return; }
    const t = performance.now() / 1000; if (a.length > 1 && a[1].uri === l[0]?.uri) this.slide = t; else if (!a.length || a[0].uri !== l[0]?.uri) this.enter = t; this.next = l;
  }
  /* La última cola queda guardada: al abrir Beatfall con Spotify en pausa ya se ve lo que sigue. */
  keep(m) { try { if (this.next.length) localStorage.setItem('cola', JSON.stringify({ title: m.title, artist: m.artist, next: this.next })); } catch {} }
  recall(m) { if (this.next.length) return; try { const c = JSON.parse(localStorage.getItem('cola')); if (c && same(c.title, m.title) && c.artist === m.artist) this.setNext(c.next); } catch {} }
  async refreshPast() { if (!this.on) return; const p = await this.ask('past', null, true); if (p) { this.past = p; this.paint(); } }
  /* Llega un cambio de la sesión de Windows: anota lo escuchado y pide lo nuevo. */
  track(old, m) {
    const t = Date.now(); if (old?.playing && this.seen) this.heard += t - this.seen; this.seen = t;
    const back = !!m?.playing && !this.was; this.was = !!m?.playing;      // al volver de una pausa hay que pedir la cola de nuevo
    if (old && old.title === m?.title && old.artist === m?.artist) { if (m.shuffle !== old.shuffle || m.repeat !== old.repeat || back) this.later(); return; }
    if (old?.title && this.heard > 8000) {
      const uri = this.cur && same(this.cur.title, old.title) ? this.cur.uri : '';
      this.api.history({ title: old.title, artist: old.artist, album: old.album, dur: old.dur, uri, art: old.mini || '' }).then(h => { if (h) { this.hist = h; this.paint(); } });
    }
    this.heard = 0; this.big = ''; this.scroll = 0; this.add = false;
    const at = m?.title ? this.next.findIndex(x => same(x.title, m.title)) : -1; if (at >= 0) this.setNext(this.next.slice(at + 1));   // la lista avanza en el acto; Spotify confirma después
    this.later();
  }
  /* Consulta periódica: no pisa un reintento en curso. */
  poll() { if (!(this.due > Date.now() - 1500)) this.refresh(0); }
  later() { this.due = Date.now() + 700; clearTimeout(this.again); this.again = setTimeout(() => { this.refresh(); if (this.tab === 'past') this.refreshPast(); }, 700); }
  /* Con cuenta manda el historial de Spotify (incluye el celular); lo más nuevo puede tardar en aparecer ahí. */
  heardList() {
    if (!this.on || !this.past.length) return this.hist; const top = this.past[0], out = [];
    for (const h of this.hist) { if (h.at <= top.at + 5000 || out.length > 9) break; if (!this.past.slice(0, 3).some(p => same(p.title, h.title) && Math.abs(p.at - h.at) < 9e5)) out.push(h); } return [...out, ...this.past];
  }

  /* ---------- filas ---------- */
  rows() {
    if (this.tab === 'lyrics' && !this.add) return [];
    if (this.add) return (this.lists || []).map(l => ({ title: l.title, sub: l.count === undefined ? '' : l.count === 1 ? '1 tema' : `${l.count} temas`, img: l.img, go: () => this.addTo(l) }));
    if (this.tab === 'past') return this.heardList().map(t => ({ title: t.title, sub: t.artist, img: t.art || t.img, right: ago(t.at), go: () => this.replay(t) }));
    if (this.on) return this.next.map((t, i) => ({ title: t.title, sub: t.artist, img: t.img, right: this.clock(t.dur), go: () => this.jump(t, i) }));
    if (this.wait) return [{ title: 'Esperando tu permiso', sub: 'Aceptá en la página de Spotify que se abrió.', step: '…' }, { title: 'Cancelar', sub: 'Volver a empezar.', step: '×', go: () => { this.wait = false; this.api.spot('cancel'); this.paint(); } }];
    const steps = [{ title: 'Crear tu acceso en Spotify', sub: 'Opcional, con Premium. Se copia la Redirect URI.', step: '1', go: async () => { await this.ask('copy'); await this.ask('dashboard'); this.say('Redirect URI copiada: pegala en esa página.', 9000); } }, { title: 'Pegar el Client ID', sub: 'Copialo de esa página y tocá acá.', step: '2', go: () => this.connect('paste') }];
    return this.id ? [{ title: 'Conectar con Spotify', sub: 'Se abre el navegador para que des el permiso.', step: '→', go: () => this.connect('login') }, ...steps] : steps;
  }
  empty() {
    if (this.add) return this.lists ? 'No tenés playlists propias.' : 'Buscando tus playlists…';
    if (this.tab === 'past') return 'Acá van a quedar los temas que escuches.';
    return this.err || (this.on && this.spotify && this.sys()?.title && !this.sys().playing ? 'Spotify está en pausa. Dale play y aparece la cola.' : this.sys()?.repeat === 'Track' && this.cur ? 'Se está repitiendo este tema.' : this.cur ? 'No hay más temas en la cola.' : this.on && this.sys()?.title && this.spotify ? 'Pidiéndole la cola a Spotify…' : 'Poné algo en Spotify para ver lo que sigue.');
  }

  /* ---------- acciones ---------- */
  async connect(how) {
    this.wait = true; this.paint(); const ok = await this.ask(how); this.wait = false;
    if (ok) { this.on = this.id = true; this.tab = 'next'; this.say('Cuenta conectada.'); this.refresh(); this.refreshPast(); } else { this.id = !!(await this.api.spot('status')).ok?.id; this.paint(); }
  }
  need() { if (this.on) return false; this.show('next'); this.say('Primero conectá tu cuenta.'); return true; }
  show(tab) { if (tab !== this.tab || this.add) this.enter = performance.now() / 1000; this.tab = tab; this.add = false; this.scroll = 0; this.paint(); this.api.save({ tab }); if (tab === 'past') this.refreshPast(); else if (tab === 'next') this.refresh(); }
  async like() {
    if (this.need()) return; const t = this.song; if (!t || t.liked === null || t.sending) return;
    t.liked = !t.liked; t.sending = true; this.paint(); const ok = await this.ask('like', { uri: t.uri, on: t.liked }); t.sending = false;
    if (ok) this.say(t.liked ? 'Agregado a Tus me gusta.' : 'Quitado de Tus me gusta.'); else { t.liked = !t.liked; this.paint(); }
  }
  async openAdd() {
    if (this.need()) return; if (this.add) { this.add = false; this.scroll = 0; this.paint(); return; }
    const t = this.song; if (!t) { this.say('Este tema no se puede agregar.'); return; }
    this.add = t; this.scroll = 0; this.enter = performance.now() / 1000; this.paint(); const l = await this.ask('lists'); if (l) this.lists = l; else this.lists ??= []; this.paint();
  }
  async addTo(l) {
    const t = this.add; this.add = false; this.scroll = 0; this.paint(); if (!t) return;
    if (await this.ask('add', { id: l.id, uri: t.uri })) this.say(`Agregado a ${l.title}.`);
  }
  async jump(t, index) { if (this.moving) return; this.moving = true; await this.ask('jump', { uri: t.uri, index }); this.moving = false; this.later(); }
  async replay(t) {
    if (this.need()) return; if (this.moving) return; if (!t.uri) { this.say('Ese tema no guardó su enlace de Spotify.'); return; }
    this.moving = true; const r = await this.ask('replay', { uri: t.uri }); this.moving = false; if (r === 'queued') this.say('Quedó en la cola.'); this.later();
  }
  /* Renovar lo que sigue: al apagar y prender el aleatorio, Spotify sortea otro orden sin cortar el tema. */
  async renew() {
    const m = this.sys(); if (this.mixing || typeof m?.shuffle !== 'boolean') return;
    if (!m.shuffle) { this.say('Prendé el aleatorio para renovar los próximos.'); return; }
    const key = l => l.map(t => t.uri).join(), old = key(this.next), wait = ms => new Promise(r => setTimeout(r, ms));
    const raw = async v => { for (let i = 0; i < 40; i++) { if (this.sys()?.raw === v) return true; await wait(60); } return false; };
    this.mixing = true; this.say('Renovando los próximos…', 9000);
    try {
      this.api.smtc('shuffle', false); const off = await raw(false);
      this.api.smtc('shuffle', true); let on = await raw(true); if (!on) { this.api.smtc('shuffle', true); on = await raw(true); }
      if (!off || !on) { this.say(on ? 'Spotify no renovó la lista. Probá de nuevo.' : 'No pude volver a prender el aleatorio.', 4500); return; }
      if (!this.on) { this.say('Próximos temas renovados.'); return; }
      for (let i = 0; i < 5; i++) { await wait(i ? 900 : 500); await this.refresh(-1); if (key(this.next) !== old) { this.scroll = 0; this.say('Próximos temas renovados.'); return; } }
      this.say(this.err || 'Spotify dejó los mismos temas.');
    } finally { this.mixing = false; this.paint(); }
  }
  async leave() {
    if (!(Date.now() < this.sure)) { this.sure = Date.now() + 3500; this.say('Tocá otra vez para desconectar la cuenta.', 3500); return; }
    this.sure = 0; await this.ask('logout'); this.on = false; this.cur = this.lists = null; this.next = []; this.past = []; this.say('Cuenta desconectada.');
  }

  /* ---------- tapas chiquitas ---------- */
  async fetchPic(src) {
    try {
      if (src.startsWith('data:')) return await createImageBitmap(await (await fetch(src)).blob());
      const r = await this.api.spot('image', src); return r?.ok ? await createImageBitmap(new Blob([r.ok])) : null;
    } catch { return null; }
  }
  pic(src) {
    if (!src) return null; const got = this.pics.get(src); if (got !== undefined) return got;
    this.pics.set(src, null); this.queue.push(src); this.pump(); return null;
  }
  async pump() {
    while (this.busy < 4 && this.queue.length) {
      const src = this.queue.shift(); this.busy++;
      this.fetchPic(src).then(b => { this.busy--; if (this.pics.size > 240) for (const [k, v] of this.pics) { if (this.pics.size <= 160) break; if (k !== src) { v?.close(); this.pics.delete(k); } } this.pics.set(src, b); this.paint(); this.pump(); });
    }
  }
}
