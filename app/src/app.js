import { Water, BLOCK } from './water.js';
import { Type, LIST, COL, TABS, FTABS, clock } from './type.js';
import { BassHits } from './bass.js';
import { Panel, PANEL } from './panel.js';
import { LyricsView } from './lyrics.js';
import { Spectrum } from './spectrum.js';
import { palette, bedFrom, inventCover, lerpPal, toLinear } from './palette.js';

const $ = id => document.getElementById(id), api = window.beatfall, audio = $('audio');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => performance.now() / 1000;
const water = new Water($('glass')), type = new Type();
const MSG = { empty: 'Soltá música acá', emptyNote: 'Archivos o carpetas enteras.' };

/* ================= estado ================= */
const S = { mode: 'files', q: [], i: -1, vol: .7, folder: 'Música', scroll: 0, playing: false, sys: null, sysOn: false, note: '', want: 0, rain: .4, pin: false, ftab: 'queue', enter: 0, drop: 0, sheen: -9, beatN: 0, soon: false };
const spec = new Spectrum(), lyr = new LyricsView(api, { font: (g, px, w) => type.font(g, px, w), changed: () => paint() });
const lyrOpen = () => (S.mode === 'sys' ? side.tab === 'lyrics' && !side.add : S.ftab === 'lyrics');
const meta = new Map(), asking = new Set();
const cur = () => S.q[S.i];
const side = new Panel(api, { sys: () => S.sys, paint: () => paint(), clock, cover: async b => { const k = sceneKey; while (water.mix < 1) await new Promise(r => setTimeout(r, 120)); if (k === sceneKey && S.mode === 'sys') water.recover(square(b, b.width, b.height)); } });
const label = id => meta.get(id) || S.names?.get(id) || { title: '' };
S.names = new Map();
const keep = list => list.map(t => { S.names.set(t.id, { title: t.name }); return t.id; });

/* ================= audio ================= */
let ctx, gain, node, elSrc, an, wave, level = 0;
async function initAudio() {
  ctx = new AudioContext({ latencyHint: 'interactive' });
  await ctx.audioWorklet.addModule('bass-worklet.js');
  node = new AudioWorkletNode(ctx, 'bass-hits', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
  node.port.onmessage = ({ data }) => {
    if (S.mode !== 'files') return; if (data.level !== undefined) { level = data.level; return; }
    // En vivo el análisis va un pelo adelante del parlante; se compensa la latencia de salida.
    const wait = clamp((ctx.outputLatency || 0) * 1000 - 14, 0, 220);
    wait > 4 ? setTimeout(rain, wait, data.hit) : rain(data.hit);
  };
  node.connect(ctx.destination);                                // sale en silencio: solo mantiene vivo el análisis
  gain = ctx.createGain(); gain.connect(ctx.destination); setVol(S.vol, true);
  elSrc = ctx.createMediaElementSource(audio); elSrc.connect(node); elSrc.connect(gain);
  an = ctx.createAnalyser(); an.fftSize = 2048; wave = new Float32Array(2048); elSrc.connect(an);
}
function setVol(v, quiet) {
  S.vol = clamp(v, 0, 1); if (gain) gain.gain.setTargetAtTime(S.vol ** 2, ctx.currentTime, .02);
  $('vol').setAttribute('aria-valuenow', Math.round(S.vol * 100));
  if (!quiet) { S.volShown = now() + 1.1; api.save({ volume: S.vol }); }
}

/* La canaleta derecha: volumen en Archivos, intensidad de la lluvia en Sistema. */
function setRain(v) { S.rain = clamp(v, 0, 1); S.volShown = now() + 1.1; $('vol').setAttribute('aria-valuenow', Math.round(S.rain * 100)); api.save({ rain: S.rain }); paint(); }
const setSide = v => (S.mode === 'sys' ? setRain(v) : setVol(v)), sideVal = () => (S.mode === 'sys' ? S.rain : S.vol);
function setPin(on, quiet) { S.pin = on; $('w-pin').setAttribute('aria-pressed', on); if (quiet) { paint(); return; } api.win('pin', on); $('say').textContent = on ? 'Fijado arriba de todo.' : 'Ya no está fijado.'; water.splash(833, 53, .4, .3, false); if (S.mode === 'sys') side.say($('say').textContent, 1800); paint(); }
function setFtab(t) { if (S.ftab === t) return; S.ftab = t; S.enter = now(); hot = null; sysButtons(); paint(); }

/* Cada golpe es una gota: fuerza → tamaño y profundidad. Lo fuerte que se ve lo decide S.rain. */
let spots = []; const stat = { hits: 0, log: [] };
function rain(f) {
  stat.hits++; stat.log.push([now(), f]); if (stat.log.length > 400) stat.log.shift();
  beat = Math.max(beat, f * .85); const t = now(), k = S.rain;
  if (document.hidden || k < .015 || t - S.drop < .15) return; S.drop = t;   // los golpes muy seguidos laten, pero no llueven
  let best, bd = -1;                                             // lejos de las últimas, para que no se amontonen
  for (let k = 0; k < 7; k++) { const p = [50 + Math.random() * 860, 40 + Math.random() * 520], d = Math.min(...spots.map(s => Math.hypot(s[0] - p[0], s[1] - p[1])), 400) - (p[0] > 400 && p[1] > 80 && p[1] < 490 ? 130 : 0); if (d > bd) { bd = d; best = p; } }
  spots.push(best); if (spots.length > 5) spots.shift();
  water.drip(best[0], best[1], (.35 + .75 * f) * (.7 + .5 * k), (.23 + .30 * f) * k ** 1.25);
}
let beat = 0;

/* ================= escena (tapa, colores, textos) ================= */
const DEF = { deep: [.20, -.01, -.03], mid: [.42, -.03, -.06], acc: [.76, -.05, -.08], lite: [.93, -.01, -.02] };
const pal = structuredClone(DEF); let goal = structuredClone(DEF), blank;
const square = (src, w, h) => { const n = 640, c = new OffscreenCanvas(n, n), g = c.getContext('2d'), k = Math.max(n / w, n / h); g.imageSmoothingQuality = 'high'; g.drawImage(src, (n - w * k) / 2, (n - h * k) / 2, w * k, h * k); return c; };
function view() {
  const v = { mode: S.mode, title: '', artist: '', note: '', rows: [], foot: '', tab: S.ftab === 'lyrics' ? 'flyrics' : 'queue', line: spr.tabx ? [spr.tabx.x, spr.tabw.x] : null, pin: clamp(spr.pin?.x ?? 0, 0, 1), slot: sideVal() > .015 }, t = now();
  const rise = (k, from) => 1 - (1 - clamp((t - from - k * .032) / .36, 0, 1)) ** 3;
  if (S.mode === 'sys') {
    const m = S.sys;
    if (S.note) { v.title = 'Sin sonido'; v.note = S.note; }
    else if (m?.title) { v.title = m.title; v.artist = m.artist; v.note = side.tip || (S.soon && side.next[0] ? `Sigue: ${side.next[0].title} – ${side.next[0].artist}` : m.album) || (side.spotify ? '' : appName(m.app)); if (side.spotify) v.song = { ready: !!side.song, liked: !!side.song?.liked, adding: !!side.add }; }
    else { v.title = 'Escuchando'; v.note = side.tip || 'Poné algo en Spotify.'; }
    Object.assign(v, { tab: side.tab, add: !!side.add, out: side.add ? 'Volver' : side.on && side.tab === 'past' ? 'Desconectar' : '', renew: !side.add && side.tab === 'next' && typeof m?.shuffle === 'boolean' ? (side.mixing ? 'mix' : 'on') : '', list: [], modes: m?.title ? { shuffle: m.shuffle ?? null, repeat: m.repeat ?? null } : null });
    const all = side.rows(), H = PANEL.n * PANEL.row, sl = side.add || side.tab !== 'next' ? 0 : (1 - rise(0, side.slide)) * PANEL.row; if (side.tab === 'lyrics' && !side.add) return v; if (!all.length) v.empty = side.empty(); side.scroll = clamp(side.scroll, 0, Math.max(0, all.length - PANEL.n));
    for (let k = Math.max(0, Math.floor(side.scroll)); k < Math.min(all.length, Math.floor(side.scroll) + PANEL.n + 1); k++) {
      const e = rise(k - Math.floor(side.scroll), side.enter), y = PANEL.y + (k - side.scroll) * PANEL.row + sl, a = e * clamp(Math.min((y - PANEL.y + PANEL.row) / PANEL.row, (PANEL.y + H - y) / PANEL.row), 0, 1); v.list.push({ ...all[k], y, alpha: a, dx: (1 - e) * 16, pic: side.pic(all[k].img) });
    }
    return v;
  }
  const id = cur();
  v.foot = `${S.folder}  ·  ${S.q.length ? `${S.q.length} ${S.q.length === 1 ? 'tema' : 'temas'}` : 'elegir carpeta'}`;
  if (!id) { v.title = S.q.length ? S.folder : MSG.empty; v.note = S.note || (S.q.length ? '' : MSG.emptyNote); }
  else { const m = label(id); v.title = m.title; v.artist = [m.artist, m.album].filter(Boolean).join('  ·  '); if (S.note) { v.artist = S.note; } }
  if (S.ftab === 'lyrics') { v.foot = ''; return v; }
  const base = S.i + 1, first = Math.floor(S.scroll);
  for (let k = first - 1; k <= first + LIST.n + 1; k++) {
    const at = base + k; if (k < 0 || at >= S.q.length) continue;
    const rid = S.q[at]; if (drag?.kind === 'row' && drag.moved && at === drag.at) continue;
    let slot = k; if (drag?.kind === 'row' && drag.moved) { if (at > drag.at) slot--; if (drag.to !== null && slot + base >= drag.to) slot++; }
    const y = LIST.y + (slot - S.scroll) * LIST.row, m = label(rid), edge = Math.min((y - LIST.y + LIST.row) / LIST.row, (LIST.y + LIST.n * LIST.row - y) / LIST.row);
    v.rows.push({ title: m.artist ? `${m.title}  –  ${m.artist}` : m.title, dur: m.duration, y: y + (1 - rise(k - first, S.enter)) * 10, alpha: clamp(edge, 0, 1) * rise(k - first, S.enter) }); need(rid);
  }
  if (drag?.kind === 'row' && drag.moved) { const m = label(drag.id); v.rows.push({ title: m.title, dur: m.duration, y: drag.y - 16, alpha: drag.to === null ? .35 : 1, lift: true }); }
  return v;
}
const appName = a => (/spotify/i.test(a) ? 'Spotify' : /chrome/i.test(a) ? 'Chrome' : /msedge|edge/i.test(a) ? 'Edge' : /firefox|308046B0AF4A39CB/i.test(a) ? 'Firefox' : (a || '').replace(/\.exe$/i, '').split(/[.!_\\]/).filter(Boolean).pop() || '');
let dirty = true; var paint = () => { dirty = true; };
let sceneKey = '';
/* Cambia la escena con una transición. source = bitmap de tapa o null. */
function scene(key, source, w, h, tile = true) {
  if (key === sceneKey) { paint(); return; } sceneKey = key;
  const sq = source ? square(source, w, h) : (blank ??= inventCover('agua'));
  goal = palette(sq); if (!source) goal = structuredClone(DEF);
  water.turn(sq, bedFrom(sq, goal), type.draw(view()), tile && !!source); dirty = false; if (source) S.sheen = now();
}
async function need(id) {
  if (meta.has(id) || asking.has(id) || asking.size > 6) return;
  asking.add(id); const m = await api.meta(id, false); asking.delete(id); if (m) { meta.set(id, m); paint(); } else meta.set(id, label(id));
}
async function bitmapOf(id, m) {
  if (m?.cover) try { return await createImageBitmap(await (await fetch(`beatfall://cover/${id}`)).blob()); } catch {}
  return inventCover(`${m?.artist}|${m?.album || m?.title}`);
}

/* ================= reproducción ================= */
let ticket = 0, skips = 0;
async function load(i, { play = true, at = 0 } = {}) {
  if (i < 0 || i >= S.q.length) return;
  const t = ++ticket, id = S.q[S.i = i]; S.scroll = 0; S.note = ''; S.want = play;
  audio.src = `beatfall://media/${id}`; if (at) audio.currentTime = at;
  node?.port.postMessage('reset');
  if (play) { ctx?.resume(); audio.play().catch(() => {}); }
  const m = await api.meta(id, true); if (t !== ticket) return; if (m) meta.set(id, m);
  const b = await bitmapOf(id, m); if (t !== ticket || S.mode !== 'files') return;
  scene(id, b, b.width, b.height); $('say').textContent = `${m?.title || ''} ${m?.artist || ''}`; api.save({ last: id });
  if ('mediaSession' in navigator) { const c = new OffscreenCanvas(300, 300); c.getContext('2d').drawImage(b, 0, 0, 300, 300); const url = URL.createObjectURL(await c.convertToBlob()); if (t === ticket) { if (S.art) URL.revokeObjectURL(S.art); S.art = url; navigator.mediaSession.metadata = new MediaMetadata({ title: m?.title || '', artist: m?.artist || '', album: m?.album || '', artwork: [{ src: url, sizes: '300x300', type: 'image/png' }] }); } }
}
function toggle() {
  if (S.mode === 'sys') { api.smtc('play'); if (S.sys) { const p = pos(); S.sys.playing = !S.sys.playing; S.sys.pos = p; S.sys.at = Date.now(); S.sys.hold = now() + 1; } return; }
  if (!cur()) { S.q.length ? load(0) : pick(); return; }
  ctx?.resume(); S.want = audio.paused; audio.paused ? audio.play().catch(() => {}) : audio.pause();
}
function next() { if (S.mode === 'sys') return api.smtc('next'); if (S.i + 1 < S.q.length) load(S.i + 1); }
function prev() { if (S.mode === 'sys') return api.smtc('prev'); if (audio.currentTime > 3 || S.i <= 0) audio.currentTime = 0; else load(S.i - 1); }
const dur = () => (S.mode === 'sys' ? S.sys?.dur || 0 : Number.isFinite(audio.duration) ? audio.duration : meta.get(cur())?.duration || 0);
const pos = () => { if (S.mode === 'files') return audio.currentTime; const m = S.sys; return m?.dur ? clamp(m.pos + (m.playing ? (Date.now() - m.at) / 1000 : 0), 0, m.dur) : 0; };
function seek(f) { const d = dur(); if (!d) return; f = clamp(f, 0, 1); if (S.mode === 'sys') { api.smtc('seek', f * d); S.sys.pos = f * d; S.sys.at = Date.now(); } else audio.currentTime = Math.min(f * d, d - .05); node?.port.postMessage('reset'); }
audio.onplay = audio.onpause = () => { S.playing = !audio.paused; $('play').textContent = S.playing ? 'Pausar' : 'Reproducir'; };
audio.onplaying = () => { skips = 0; };
audio.onended = () => { if (S.i + 1 < S.q.length) load(S.i + 1); };
audio.onerror = () => { if (!audio.src || !cur()) return; const ok = skips++ < 4 && S.i + 1 < S.q.length; if (ok && S.want) load(S.i + 1); else { S.note = 'No se pudo abrir este archivo.'; paint(); } };
if ('mediaSession' in navigator) { const h = { play: toggle, pause: toggle, nexttrack: next, previoustrack: prev, seekto: e => { audio.currentTime = e.seekTime; } }; for (const k in h) navigator.mediaSession.setActionHandler(k, h[k]); }

async function pick() { const r = await api.pick(); if (!r) return; S.folder = r.folderName; const c = cur(); S.q = keep(r.tracks); S.i = -1; S.scroll = 0; if (!r.tracks.length) { S.note = 'No encontré música en esa carpeta.'; if (c) { audio.pause(); audio.removeAttribute('src'); scene('empty', null); } paint(); } else if (S.mode === 'files') load(0, { play: true }); }
function enqueue(tracks) {
  if (!tracks?.length) { S.note = 'Ese formato no se puede reproducir.'; paint(); setTimeout(() => { S.note = ''; paint(); }, 3200); return; }
  if (S.mode === 'sys') setMode('files');
  const ids = keep(tracks), idle = !cur() || audio.paused, c = cur();
  S.q = S.q.filter((id, k) => k <= S.i || !ids.includes(id)); S.i = c ? S.q.indexOf(c) : -1;
  S.q.splice(S.i + 1, 0, ...ids); S.scroll = 0; idle ? load(S.i + 1) : paint();
  ids.slice(0, 9).forEach((_, k) => setTimeout(() => water.splash(480 + Math.random() * 380, LIST.y + 16 + k * 24, .7, .8), 70 * k));
}

/* ================= modo sistema ================= */
async function setMode(m) {
  if (m === S.mode) return; S.mode = m; S.note = ''; api.save({ mode: m }); level = 0;
  S.enter = side.enter = now(); hot = null; sysButtons(); $('vol').setAttribute('aria-label', m === 'sys' ? 'Intensidad de la lluvia' : 'Volumen'); $('vol').title = m === 'sys' ? 'Intensidad de la lluvia' : 'Volumen'; $('vol').setAttribute('aria-valuenow', Math.round(sideVal() * 100));
  $('list').setAttribute('aria-label', m === 'sys' ? 'Temas' : 'Cola'); $('list').style.setProperty('--y', m === 'sys' ? PANEL.y : 244); $('list').style.setProperty('--h', m === 'sys' ? PANEL.n * PANEL.row : 234);
  if (m === 'sys') {
    audio.pause(); S.sys = null; sceneKey = ''; scene('sys', null); api.smtc('start');
    listen();
  } else {
    api.smtc('stop'); hush(); node.port.postMessage('reset'); sceneKey = '';
    if (cur()) { const id = cur(), t = ++ticket, mt = await api.meta(id, true), b = await bitmapOf(id, mt); if (t === ticket && S.mode === 'files') scene(id, b, b.width, b.height); } else scene('empty', null);
  }
}
// La captura vive en un proceso aparte (native/loopback.cs); acá llegan bloques mono y pasan por el mismo detector.
let ear = null;
const listen = () => { ear = null; };
const hush = () => { S.sysOn = false; ear = null; };
api.onPcm((rate, d) => {
  if (S.mode !== 'sys') return;
  if (!rate) { S.sysOn = false; S.note = 'No pude escuchar la salida de audio de Windows.'; paint(); return; }
  if (ear?.sr !== rate) ear = new BassHits(rate);
  const pcm = new Float32Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)); S.sysOn = true; spec.push(pcm); ear.process(pcm, (_t, f) => rain(f)); level = ear.level;
});
api.onSmtc(async d => {
  if (S.mode !== 'sys') return;
  if (d.none) { side.track(S.sys, null); S.sys = null; scene('sys', null); return; }
  if (d.thumb !== undefined) {
    if (!S.sys || d.key !== `${S.sys.title}|${S.sys.artist}`) return;
    let b = null;
    if (d.thumb) try { b = await createImageBitmap(await (await fetch('data:application/octet-stream;base64,' + d.thumb)).blob()); } catch {}
    if (b && /spotify/i.test(S.sys.app) && b.width === 300 && b.height === 300) b = await trimSpotify(b);
    S.sys.art = !!b; if (b) S.sys.mini = mini(b); b ??= inventCover(`${S.sys.artist}|${S.sys.album || S.sys.title}`);
    if (S.mode === 'sys' && d.key === `${S.sys?.title}|${S.sys?.artist}`) scene(`sys|${d.key}|${d.thumb.length}`, b, b.width, b.height);
    return;
  }
  const old = S.sys, hold = old?.hold > now(), hm = old?.holdM > now(), same = old?.title === d.title && old?.artist === d.artist;
  S.sys = { ...d, raw: d.shuffle, playing: hold ? old.playing : d.playing, hold: old?.hold, holdM: old?.holdM, art: old?.art, mini: same ? old.mini : '', born: same ? old.born : now() }; if (hold && old.playing !== d.playing) { S.sys.pos = old.pos; S.sys.at = old.at; } if (hm || side.mixing) { S.sys.shuffle = old.shuffle; S.sys.repeat = old.repeat; }
  side.track(old, S.sys); if (old?.shuffle !== S.sys.shuffle || old?.repeat !== S.sys.repeat) paint();
  if (old?.title !== d.title || old?.artist !== d.artist) paint();
});
const mini = b => { const c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'), k = Math.max(72 / b.width, 72 / b.height); g.imageSmoothingQuality = 'high'; g.drawImage(b, (72 - b.width * k) / 2, (72 - b.height * k) / 2, b.width * k, b.height * k); return c.toDataURL('image/jpeg', .82); };
function shuffle() { const m = S.sys; if (side.mixing || typeof m?.shuffle !== 'boolean') return; m.shuffle = !m.shuffle; m.holdM = now() + 1.5; api.smtc('shuffle', m.shuffle); side.say(m.shuffle ? 'Aleatorio activado.' : 'Aleatorio desactivado.', 1600); side.later(); }
function repeat() { const m = S.sys, o = { None: 'List', List: 'Track', Track: 'None' }; if (!o[m?.repeat]) return; m.repeat = o[m.repeat]; m.holdM = now() + 1.5; api.smtc('repeat', m.repeat); side.say({ None: 'Repetir desactivado.', List: 'Repetir todo.', Track: 'Repetir este tema.' }[m.repeat], 1600); side.later(); }
/* La capa invisible acompaña a lo dibujado: qué botones hay y dónde. */
function sysButtons() {
  const L = lyrOpen(); $('folder').hidden = S.mode === 'sys' || L; $('f-queue').hidden = $('f-lyr').hidden = S.mode === 'sys'; $('f-queue').setAttribute('aria-pressed', !L); $('f-lyr').setAttribute('aria-pressed', L);
  const on = S.mode === 'sys', m = S.sys, set = (id, v, label, pressed) => { const el = $(id); el.hidden = !(on && v); if (label && el.textContent !== label) el.textContent = label; if (pressed !== undefined) el.setAttribute('aria-pressed', pressed); };
  set('shuffle', typeof m?.shuffle === 'boolean', '', !!m?.shuffle); set('repeat', !!m?.repeat, { List: 'Repetir: todo', Track: 'Repetir: este tema' }[m?.repeat] || 'Repetir: no', !!m?.repeat && m.repeat !== 'None');
  const song = !!m?.title && side.spotify; set('like', song, '', !!side.song?.liked); set('plus', song); set('t-next', !side.add, '', side.tab === 'next'); set('t-past', !side.add, '', side.tab === 'past'); set('t-lyr', !side.add, '', side.tab === 'lyrics'); set('t-new', !side.add && side.tab === 'next' && typeof m?.shuffle === 'boolean'); set('t-out', side.add || side.on && side.tab === 'past', side.add ? 'Volver' : 'Desconectar');
  for (const id of ['like', 'plus']) $(id).style.setProperty('--y', type.iconY - 16);
  if (hot?.el?.hidden) hot = null;
}
setInterval(() => { if (S.mode === 'sys' && !document.hidden && S.sys?.playing) { if (side.tab === 'next' || ++S.beatN % 3 === 0) side.poll(); if (side.tab === 'past') paint(); } }, 20e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.mode === 'sys') side.later(); });
// Spotify le entrega a Windows la tapa (234 px) dentro de un marco de 300 con su logo abajo.
async function trimSpotify(b) {
  const c = new OffscreenCanvas(300, 300), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0);
  const d = g.getImageData(4, 0, 22, 300).data; let v = 0; for (let i = 0; i < d.length; i += 4) v += Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) + Math.abs(d[i + 3] - d[3]);
  return v / (d.length / 4) < 3 ? createImageBitmap(b, 33, 0, 234, 234) : b;
}

/* ================= entrada ================= */
let s = 1, ptr = null, drag = null, through = false, hot = null; const spr = {};
const at = e => ({ x: e.clientX / s - BLOCK.ox, y: e.clientY / s - BLOCK.oy });
const inside = p => p.x > 0 && p.y > 0 && p.x < BLOCK.w && p.y < BLOCK.h;
const rowAt = p => { if (lyrOpen()) return lyr.hit(p.y); if (S.mode === 'sys') { const k = Math.floor((p.y - PANEL.y) / PANEL.row + side.scroll); return p.y >= PANEL.y && p.y < PANEL.y + PANEL.n * PANEL.row && side.rows()[k]?.go ? k : -1; } const k = Math.floor((p.y - LIST.y) / LIST.row + S.scroll), i = S.i + 1 + k; return k >= 0 && p.y >= LIST.y && p.y < LIST.y + LIST.n * LIST.row && i < S.q.length ? i : -1; };
const maxScroll = () => Math.max(0, S.q.length - S.i - 1 - LIST.n);
const box = el => ['--x', '--y', '--w', '--h'].map(k => parseFloat(el.style.getPropertyValue(k)));

addEventListener('pointermove', e => {
  const p = at(e), t = now(), inn = inside(p);
  if (!drag && inn === through) { through = !inn; api.win('through', through); }
  if (ptr && inn && t - ptr.t < .12 && drag?.kind !== 'win') water.wake(ptr.x, ptr.y, p.x, p.y, t - ptr.t);
  ptr = { ...p, t };
  if (drag) move(e, p); else hover(e.target, p);
});
document.documentElement.addEventListener('pointerleave', () => { ptr = null; if (!drag) hot = null; });
function hover(el, p) {
  hot = null; lyr.hover = -1; if (!el?.id || !inside(p)) return;
  if (el.id === 'list' && lyrOpen()) { lyr.hover = rowAt(p); $('list').style.cursor = lyr.hover < 0 ? 'default' : 'pointer'; lyr.dirty = true; return; }
  if (el.id === 'list') { const i = rowAt(p); $('list').style.cursor = i < 0 ? 'default' : 'pointer'; if (i >= 0) hot = S.mode === 'sys' ? { kind: 'row', r: [COL.x - 8, PANEL.y + (i - side.scroll) * PANEL.row, COL.r - COL.x + 16, PANEL.row] } : { kind: 'row', r: [COL.x - 12, LIST.y + (i - S.i - 1 - S.scroll) * LIST.row, COL.r - COL.x + 24, LIST.row] }; }
  else if (['seek', 'vol', 'play', 'prev', 'next'].includes(el.id)) hot = { kind: el.id, p };
  else if (el.closest('#hit') && el.id !== 'hit') hot = { kind: 'btn', r: box(el), el };
}
addEventListener('pointerdown', e => {
  if (e.button !== 0) return; const p = at(e), id = e.target.id; if (!inside(p)) return;
  ctx?.resume(); document.documentElement.setPointerCapture(e.pointerId);
  if (id === 'seek') { if (dur()) { drag = { kind: 'seek' }; move(e, p); } }
  else if (id === 'vol') { drag = { kind: 'vol' }; move(e, p); }
  else if (id === 'list') { const i = rowAt(p); drag = i < 0 ? { kind: 'win' } : lyrOpen() ? { kind: 'lyr', at: i, y: p.y } : S.mode === 'sys' ? { kind: 'pick', at: i, y: p.y, row: side.rows()[i] } : { kind: 'row', at: i, id: S.q[i], y0: p.y, y: p.y, to: i, moved: false }; if (i < 0) grab(e); else $('list').focus({ preventScroll: true }); }
  else if (e.target.closest('#hit') && id !== 'hit') drag = { kind: 'btn', el: e.target };
  else { drag = { kind: 'win' }; grab(e); water.splash(p.x, p.y, .8, .55, false); }
});
function grab(e) { drag.sx = e.screenX; drag.sy = e.screenY; drag.vx = drag.vy = 0; drag.t = now(); api.win('grab'); }
function move(e, p) {
  if (drag.kind === 'win') {
    // La ventana es el recipiente: al acelerarla, el agua se queda atrás y golpea la pared.
    const t = now(), dt = Math.max(t - drag.t, .004), vx = (e.screenX - drag.sx) / s / dt, vy = (e.screenY - drag.sy) / s / dt, k = 1 - Math.exp(-dt / .03);
    const nx = drag.vx + (vx - drag.vx) * k, ny = drag.vy + (vy - drag.vy) * k; water.slosh(nx - drag.vx, ny - drag.vy);
    Object.assign(drag, { sx: e.screenX, sy: e.screenY, vx: nx, vy: ny, t }); api.win('move');
  } else if (drag.kind === 'seek') { drag.f = clamp((p.x - 64) / 804, 0, 1); hot = { kind: 'seek', p }; }
  else if (drag.kind === 'vol') { setSide((470 - p.y) / 256); hot = { kind: 'vol', p }; }
  else if (drag.kind === 'row') {
    if (!drag.moved && Math.abs(p.y - drag.y0) > 5) drag.moved = true;
    if (drag.moved) { drag.y = p.y; hot = null; const out = p.x < COL.x - 60 || p.x > 900 || !inside(p); drag.to = out ? null : clamp(Math.round((p.y - 16 - LIST.y) / LIST.row + S.scroll) + S.i + 1, S.i + 1, S.q.length - 1); paint(); }
  }
}
function release(e) {
  const d = drag; drag = null; if (!d) return; const p = at(e);
  if (d.kind === 'win') { water.slosh(-d.vx, -d.vy); api.win('drop'); }
  else if (d.kind === 'seek') { seek(d.f); water.splash(64 + 804 * d.f, 526, .5, .5, false); }
  else if (d.kind === 'btn') { const el = document.elementFromPoint(e.clientX, e.clientY); if (el === d.el) act(el.id); }
  else if (d.kind === 'lyr') { const l = lyr.lines[d.at], T = dur(); if (l && T && Math.abs(p.y - d.y) < 12) { seek((l.t + .02) / T); lyr.off = lyr.hold = 0; water.splash(clamp(p.x, 440, 860), p.y, .4, .3, false); } }
  else if (d.kind === 'pick') { if (rowAt(p) === d.at && Math.abs(p.y - d.y) < 12) { water.splash(clamp(p.x, 440, 860), p.y, .5, .5, false); d.row.go(); } }
  else if (d.kind === 'row') {
    if (!d.moved) { if (rowAt(p) === d.at) load(d.at); }
    else { S.q.splice(d.at, 1); if (d.to !== null) S.q.splice(d.to, 0, d.id); else water.splash(clamp(p.x, 30, 930), clamp(p.y, 30, 570), .9, .9); S.scroll = clamp(S.scroll, 0, maxScroll()); paint(); }
  }
  hover(document.elementFromPoint(e.clientX, e.clientY), p);
}
addEventListener('pointerup', release); addEventListener('pointercancel', release);
const act = id => ({ play: () => { press('play'); toggle(); }, next: () => { press('next'); next(); }, prev: () => { press('prev'); prev(); }, 'm-files': () => setMode('files'), 'm-sys': () => setMode('sys'), folder: pick, shuffle, repeat, like: () => { if (!side.song?.liked && side.song) water.splash(824, type.iconY, .8, .8, false); side.like(); }, plus: () => side.openAdd(), 't-next': () => side.show('next'), 't-past': () => side.show('past'), 't-lyr': () => side.show('lyrics'), 'f-queue': () => setFtab('queue'), 'f-lyr': () => setFtab('lyrics'), 'w-pin': () => setPin(!S.pin), 't-new': () => { if (S.sys?.shuffle && !side.mixing) for (let i = 0; i < 5; i++) setTimeout(() => water.splash(470 + Math.random() * 370, PANEL.y + 20 + i * 48, .6, .6), i * 80); side.renew(); }, 't-out': () => (side.add ? side.openAdd() : side.leave()), 'w-min': () => api.win('min'), 'w-close': () => api.win('close') })[id]?.();
function press(k) { const c = { play: [206, 430, 1.1], prev: [136, 430, .5], next: [276, 430, .5] }[k]; water.splash(c[0], c[1], c[2], .75, false); if (spr[k]) spr[k].v -= k === 'play' ? 190 : 130; }

let wheelT;
addEventListener('wheel', e => {
  e.preventDefault(); if (e.ctrlKey) { api.win('scale', -e.deltaY); return; }
  if (e.target.id === 'vol') { setSide(sideVal() - Math.sign(e.deltaY) * .04); return; }
  if (e.target.id === 'list' && lyrOpen()) { lyr.scroll(e.deltaY * .55, now()); return; }
  if (S.mode === 'sys') { if (e.target.id === 'list') { side.scroll = clamp(side.scroll + Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY) / 100 * 1.5), 0, Math.max(0, side.rows().length - PANEL.n)); clearTimeout(wheelT); wheelT = setTimeout(() => { side.scroll = Math.round(side.scroll); paint(); }, 180); hover(e.target, at(e)); paint(); } return; }
  if (e.target.id === 'list') { S.scroll = clamp(S.scroll + Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY) / 100 * 1.5), 0, maxScroll()); clearTimeout(wheelT); wheelT = setTimeout(() => { S.scroll = Math.round(S.scroll); paint(); }, 180); hover(e.target, at(e)); paint(); }
  else if (S.mode === 'files') setVol(S.vol - Math.sign(e.deltaY) * .04);
}, { passive: false });
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), el = document.activeElement;
  if (e.ctrlKey && (k === '+' || k === '=' || k === '-')) { e.preventDefault(); api.win('scale', k === '-' ? -1 : 1); return; }
  if (e.ctrlKey && k === 'v' && S.mode === 'sys' && !side.on && !side.wait) { e.preventDefault(); side.show('next'); side.connect('paste'); return; }
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if ((k === ' ' || k === 'enter') && el?.tagName === 'BUTTON') { e.preventDefault(); if (!e.repeat) act(el.id); return; }
  if (S.mode === 'sys' && el?.id === 'list' && ['arrowdown', 'arrowup', 'enter'].includes(k)) {
    e.preventDefault(); const r = side.rows(); if (!r.length) return; if (k === 'enter') { r[side.sel]?.go?.(); return; }
    side.sel = clamp((side.sel ?? -1) + (k === 'arrowdown' ? 1 : -1), 0, r.length - 1); side.scroll = clamp(side.scroll, side.sel - PANEL.n + 1, side.sel); hot = { kind: 'row', r: [COL.x - 8, PANEL.y + (side.sel - side.scroll) * PANEL.row, COL.r - COL.x + 16, PANEL.row] }; $('say').textContent = `${r[side.sel].title} ${r[side.sel].sub || ''}`; paint(); return;
  }
  if (k === 'escape' && side.add) { side.openAdd(); return; }
  if (S.mode === 'sys' && !e.repeat && { a: 1, r: 1, l: 1 }[k]) { e.preventDefault(); ({ a: shuffle, r: repeat, l: () => side.like() })[k](); return; }
  const d = dur(), f = { ' ': () => { press('play'); toggle(); }, arrowright: () => d && seek((pos() + 5) / d), arrowleft: () => d && seek((pos() - 5) / d), arrowup: () => setSide(sideVal() + .05), arrowdown: () => setSide(sideVal() - .05), t: () => setPin(!S.pin), y: () => (S.mode === 'sys' ? side.show(side.tab === 'lyrics' ? 'next' : 'lyrics') : setFtab(S.ftab === 'lyrics' ? 'queue' : 'lyrics')), n: () => { press('next'); next(); }, p: () => { press('prev'); prev(); }, o: pick, s: () => setMode(S.mode === 'sys' ? 'files' : 'sys'), f: () => { showFps = !showFps; paint(); } }[k];
  if (f) { e.preventDefault(); f(); }
});
document.addEventListener('focusin', e => { if (e.target.matches(':focus-visible') && e.target.id !== 'list') hot = ['seek', 'vol', 'play', 'prev', 'next'].includes(e.target.id) ? { kind: e.target.id } : { kind: 'btn', r: box(e.target) }; });

let over = 0;
addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; over = now(); const p = at(e), t = now(); if (ptr && t - ptr.t < .2) water.wake(ptr.x, ptr.y, p.x, p.y, t - ptr.t); ptr = { ...p, t }; });
addEventListener('drop', async e => { e.preventDefault(); over = 0; const p = at(e), paths = [...e.dataTransfer.files].map(api.pathOf).filter(Boolean); water.splash(p.x, p.y, 1.6, 1.2); if (paths.length) enqueue(await api.add(paths)); });
api.onOpen(t => enqueue(t));

/* ================= dibujo ================= */
const spring = (k, to, dt, st = 420, da = 24) => { const q = spr[k] ??= { x: to, v: 0 }; const n = Math.ceil(dt / .008); for (let i = 0; i < n; i++) { q.v += ((to - q.x) * st - q.v * da) * dt / n; q.x += q.v * dt / n; } return q.x; };
const ease = (k, to, dt, tau) => { spr[k] ??= { x: to }; return (spr[k].x += (to - spr[k].x) * (1 - Math.exp(-dt / tau))); };
let last = 0, timeKey = '', showFps = false, hotR = [0, 0, 10, 10], slow = 0, skip = 0, lastSave = 0;
const perf = { t: [], fps: 0, worst: 0 };
function fitWindow() {
  s = innerWidth / 1040; const px = s * devicePixelRatio; document.documentElement.style.setProperty('--s', s);
  if (type.s !== px) { type.size(px); lyr.size(px); timeKey = ''; paint(); }
  water.resize(Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio), px);
}
function frame(ms) {
  requestAnimationFrame(frame); const t = ms / 1000; let dt = t - last; if (dt <= 0) return;
  // Agua quieta y nada sonando: se baja el ritmo para no gastar GPU.
  const active = S.playing || S.sysOn || drag || over || water.mix < 1 || dirty || water.time - water.lastTouch < 7;
  if (!active && ++skip % 5) return; last = t; if (dt > .25) dt = 1 / 60;
  if (active) { perf.t.push(dt); if (perf.t.length > 240) perf.t.shift(); }
  if (over && now() - over > .25) over = 0;

  const id = S.mode === 'files', d = dur(), has = id ? !!cur() : !!S.sys?.title, playing = id ? S.playing : !!S.sys?.playing;
  const drg = drag?.kind, f = drg === 'seek' ? drag.f : d ? clamp(pos() / d, 0, 1) : 0, h = hot?.kind;
  // Pestañas, chinche y entradas de lista: mientras algo se mueve, se redibuja la capa de texto.
  const tw = type.tabW, tk0 = id ? (S.ftab === 'lyrics' ? 'flyrics' : 'queue') : side.tab, tx = (id ? FTABS : TABS)[tk0]?.[1];
  if (tw?.[tk0]) { const a = spring('tabx', tx, dt, 380, 34), b = spring('tabw', tw[tk0], dt, 380, 34); if (Math.abs(a - tx) > .1 || Math.abs(b - tw[tk0]) > .1 || !S.lined) { S.lined = true; dirty = true; } }
  const pinA = spring('pin', S.pin ? 1 : 0, dt, 260, 20); if (Math.abs(pinA - (S.pin ? 1 : 0)) > .004) dirty = true;
  if (now() - Math.max(S.enter, side.enter, side.slide) < .8) dirty = true;
  const soon = !id && d > 40 && side.on && d - pos() < 12; if (soon !== S.soon) { S.soon = soon; dirty = true; }
  const src = id ? (cur() ? label(cur()) : null) : S.sys, open = lyrOpen(); lyr.song(src?.title ? { title: src.title, artist: src.artist, dur: d, wait: id ? !meta.has(cur()) : now() - S.sys.born < .7 } : null, open);
  const lc = lyr.frame(dt, now(), { open, pos: pos(), dur: d, playing }); if (lc) water.setLyrics(lc);
  if (id && S.playing && an) { an.getFloatTimeDomainData(wave); spec.push(wave); }
  if (dirty) { dirty = false; water.setUi(type.draw(view())); sysButtons(); }
  const hv = h === 'seek' && drg !== 'seek' && hot.p && d && ptr && now() - ptr.t < 1.4 ? clamp((hot.p.x - 64) / 804, 0, 1) * d : f * d;
  const left = has && d ? clock(hv) : '', right = has && d ? '−' + clock(Math.max(0, d - hv)) : '';
  const vs = drg === 'vol' || h === 'vol' || S.volShown > now() ? String(Math.round(sideVal() * 100)) : showFps ? String(Math.round(perf.fps)) : '';
  const tk = left + right + vs; if (tk !== timeKey) { timeKey = tk; water.setTime(type.drawTime(left, right, vs)); $('seek').setAttribute('aria-valuetext', left); }

  lerpPal(pal, goal, 1 - Math.exp(-dt / .75)); beat *= Math.exp(-dt / .16);
  const glow = ease('glow', Math.max(level * .55, beat * .8) * playing, dt, .13), sheen = clamp((now() - S.sheen - .55) / 1.25, 0, 1), look = ptr && !drag ? ptr : null; water.amb = ease('amb', playing ? .0105 : .004, dt, .9);
  let ha = 0; if (hot?.r) { ha = 1; const k = spr.hot?.x > .05 ? 1 - Math.exp(-dt / .055) : 1, r = hot.r, to = [r[0] + r[2] / 2, r[1] + r[3] / 2, r[2] / 2, r[3] / 2]; hotR = hotR.map((v, i) => v + (to[i] - v) * k); }
  const near = ['play', 'prev', 'next'].includes(h), can = id ? S.q.length > 0 : has;
  Object.assign(water.u, {
    cDeep: toLinear(pal.deep), cMid: toLinear(pal.mid), cAcc: toLinear(pal.acc), cLite: toLinear(pal.lite),
    uGlow: glow, uWave: ease('wave', playing && d ? 1.25 + 1.3 * glow : 0, dt, .35), uSheen: sheen < 1 ? sheen * sheen * (3 - 2 * sheen) : 0, uLyrA: clamp(lyr.show, 0, 1), uEq: spec.read((id ? ctx?.sampleRate : ear?.sr) || 48000, dt), uEqOn: ease('eq', has ? 1 : 0, dt, .4),
    uPar: [ease('parx', look ? (look.x / BLOCK.w - .5) * -.05 : 0, dt, .28), ease('pary', look ? (look.y / BLOCK.h - .5) * -.05 : 0, dt, .28)],
    uBass: ease('bass', Math.max(level * .6, beat), dt, .05), uPlay: spring('icon', playing ? 1 : 0, dt, 300, 26), uShine: 1,
    uCtl: [206, 430, spring('gap', near ? 66 : 70, dt), 16],
    uRad: [spring('play', h === 'play' ? 37 : 33, dt) + beat * 1.3 * playing, spring('prev', h === 'prev' ? 24 : can ? 20 : 15, dt), spring('next', h === 'next' ? 24 : can ? 20 : 15, dt)],
    uProg: f, uProgOn: ease('pon', has && d ? 1 : 0, dt, .25), uBarR: spring('bar', h === 'seek' || drg === 'seek' ? 5.4 : 3.4, dt), uVolR: spring('vr', h === 'vol' || drg === 'vol' ? 5.4 : 3.4, dt),
    uBeadR: [spring('b1', h === 'seek' || drg === 'seek' ? 12 : 8.5, dt), spring('b2', h === 'vol' || drg === 'vol' ? 12 : 8.5, dt), 0],
    uVol: spring('volv', sideVal(), dt, 500, 40), uVolOn: ease('von', 1, dt, .25), uHot: hotR, uHotA: ease('hot', ha, dt, .07), uDrag: ease('drop', over ? 1 : 0, dt, .12),
  });
  water.frame(dt);

  if (perf.t.length > 60 && t - (perf.at || 0) > .5) {
    perf.at = t; const a = [...perf.t].sort((x, y) => x - y); perf.fps = a.length / a.reduce((x, y) => x + y); perf.p99 = a[Math.floor(a.length * .99)] * 1000;
    if (perf.fps < 56 && !document.hidden) { if (++slow > 5 && water.quality > 0) { slow = 0; water.quality--; perf.t.length = 0; if (!water.quality) water.grid(256); } } else slow = 0;
  }
  if (id && S.playing && t - lastSave > 5) { lastSave = t; api.save({ time: audio.currentTime }); }
}

/* ================= arranque ================= */
(async () => {
  await Promise.all([document.fonts.load('500 20px Sans', 'Aá'), document.fonts.load('450 20px Sans', 'ő')]).catch(() => {});
  fitWindow(); addEventListener('resize', fitWindow);
  const boot = await api.init(); S.vol = boot.state.volume ?? .7; S.folder = boot.folderName; S.rain = boot.state.rain ?? .4; setPin(!!boot.state.pin, true); S.q = keep(boot.tracks);
  await initAudio(); setVol(S.vol, true);
  sceneKey = ''; scene('empty', null); water.mix = 1; requestAnimationFrame(t => { last = t / 1000; requestAnimationFrame(frame); });
  await side.start(boot.state.tab);
  if (boot.opened.length) enqueue(boot.opened);
  else if ((boot.state.mode ?? 'sys') === 'sys') setMode('sys');
  else { const k = S.q.indexOf(boot.state.last); if (k >= 0) load(k, { play: false, at: boot.state.time || 0 }); else if (S.q.length) load(0, { play: false }); }
  // Ganchos para las pruebas automáticas (test/app.mjs)
  window.__beatfall = { S, side, lyr, spec, setRain, setPin, setFtab, water, stat, perf, audio, load, setMode, enqueue, setVol, seek, rain, api, get ctx() { return ctx; }, get level() { return level; }, get pal() { return pal; } };
})();
