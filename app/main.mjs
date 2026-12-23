import { app, BrowserWindow, ipcMain, protocol, dialog, screen, session, shell, clipboard, safeStorage } from 'electron';
import { Spotify, REDIRECT } from './spotify.mjs';
import { Lyrics } from './lyrics.mjs';
import { spawn } from 'node:child_process';
import { createReadStream, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { readdir, stat, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUTSIDE = ROOT.replace(/app\.asar(?=[\\/]|$)/, 'app.asar.unpacked');   // lo que ejecuta Windows no puede quedar empaquetado
const AUMID = 'io.github.agustintortir.beatfall';
const BASE = { w: 1040, h: 690 };           // ventana en unidades de diseño (bloque + margen para la sombra)
const AUDIO = { '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav', '.webm': 'audio/webm' };
const STATIC = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };

app.setAppUserModelId(AUMID);
if (process.env.BEATFALL_DATA) app.setPath('userData', process.env.BEATFALL_DATA);
if (!app.requestSingleInstanceLock()) app.exit(0);

protocol.registerSchemesAsPrivileged([{ scheme: 'beatfall', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);

/* ---------- estado persistente ---------- */
const stateFile = () => path.join(app.getPath('userData'), 'estado.json');
let state = {};
let saveTimer;
const loadState = () => { try { state = JSON.parse(readFileSync(stateFile(), 'utf8')); } catch { state = {}; } };
const flush = () => { clearTimeout(saveTimer); saveTimer = null; try { writeFileSync(stateFile(), JSON.stringify(state)); } catch {} };
const save = patch => { Object.assign(state, patch); if (!saveTimer) saveTimer = setTimeout(flush, 800); };

/* ---------- biblioteca ---------- */
const files = new Map();                    // id -> ruta. Solo se sirve lo que está acá.
const covers = new Map();                   // id -> {data,type} (pocas, en orden de uso)
let mm;
const idOf = p => createHash('sha1').update(p.toLowerCase()).digest('hex').slice(0, 16);
const register = p => { const id = idOf(p); files.set(id, p); return { id, name: path.basename(p, path.extname(p)) }; };
const isAudio = p => path.extname(p).toLowerCase() in AUDIO;

async function walk(dir, out, depth = 0) {
  let list;
  try { list = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  for (const e of list) if (e.isFile() && isAudio(e.name)) out.push(path.join(dir, e.name));
  if (depth < 12) for (const e of list) if (e.isDirectory() && !e.name.startsWith('.')) await walk(path.join(dir, e.name), out, depth + 1);
  return out;
}
async function expand(paths) {
  const out = [];
  for (const p of paths) {
    if (typeof p !== 'string' || !p) continue;
    try { const s = await stat(p); if (s.isDirectory()) await walk(p, out); else if (isAudio(p)) out.push(p); } catch {}
  }
  return out.map(register);
}
async function folderCover(file) {
  try {
    const names = await readdir(path.dirname(file));
    const hit = names.find(n => /^(cover|folder|front|album|tapa)\.(jpe?g|png|webp)$/i.test(n));
    if (hit) return { data: await readFile(path.join(path.dirname(file), hit)), type: /png$/i.test(hit) ? 'image/png' : /webp$/i.test(hit) ? 'image/webp' : 'image/jpeg' };
  } catch {}
  return null;
}
async function readMeta(id, wantCover) {
  const file = files.get(id);
  if (!file) return null;
  mm ??= await import('./vendor/music-metadata.mjs');
  const out = { id, title: path.basename(file, path.extname(file)), artist: '', album: path.basename(path.dirname(file)), duration: 0, cover: false };
  try {
    const m = await mm.parseFile(file, { skipCovers: !wantCover, duration: true });
    out.title = m.common.title?.trim() || out.title;
    out.artist = (m.common.artist || m.common.albumartist || '').trim();
    out.album = m.common.album?.trim() || out.album;
    out.duration = m.format.duration || 0;
    if (wantCover) {
      const pic = mm.selectCover(m.common.picture);
      const c = pic ? { data: pic.data, type: pic.format } : await folderCover(file);
      if (c) { covers.delete(id); covers.set(id, c); if (covers.size > 6) covers.delete(covers.keys().next().value); out.cover = true; }
    }
  } catch { /* sin etiquetas: alcanza con el nombre del archivo */ }
  return out;
}

/* ---------- protocolo beatfall:// ---------- */
async function serveMedia(id, req) {
  const file = files.get(id);
  if (!file) return new Response(null, { status: 404 });
  let size;
  try { size = (await stat(file)).size; } catch { return new Response(null, { status: 404 }); }
  const headers = { 'content-type': AUDIO[path.extname(file).toLowerCase()], 'accept-ranges': 'bytes', 'access-control-allow-origin': '*' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  let a = 0, b = size - 1, status = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(+m[2], size - 1); } else a = Math.max(0, size - +m[2]);
    if (a > b) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    status = 206; headers['content-range'] = `bytes ${a}-${b}/${size}`;
  }
  headers['content-length'] = String(b - a + 1);
  if (!size) return new Response(null, { status, headers });
  const s = createReadStream(file, { start: a, end: b, highWaterMark: 256 * 1024 });
  s.on('error', () => {});
  return new Response(Readable.toWeb(s), { status, headers });
}
async function serve(req) {
  const u = new URL(req.url);
  if (u.host === 'app') {
    const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'src/index.html';
    const f = path.resolve(ROOT, rel);
    const ok = ['src', 'assets'].some(d => f.startsWith(path.join(ROOT, d) + path.sep));
    if (!ok || !existsSync(f)) return new Response(null, { status: 404 });
    return new Response(await readFile(f), { headers: { 'content-type': STATIC[path.extname(f)] || 'application/octet-stream' } });
  }
  const id = u.pathname.slice(1);
  if (u.host === 'media') return serveMedia(id, req);
  if (u.host === 'cover') {
    const c = covers.get(id);
    return c ? new Response(c.data, { headers: { 'content-type': c.type, 'access-control-allow-origin': '*' } }) : new Response(null, { status: 404 });
  }
  return new Response(null, { status: 404 });
}

/* ---------- lo que suena en Windows (Spotify, navegador, etc.) ---------- */
let smtc = null;
function smtcStart() {
  if (smtc) return;
  const script = path.join(OUTSIDE, 'media-session.ps1');
  const p = smtc = spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script, '-Own', [AUMID, path.basename(process.execPath), process.env.BEATFALL_IGNORE || ''].join('|')], { windowsHide: true });
  let buf = '';
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', d => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (line) try { win?.webContents.send('smtc', JSON.parse(line)); } catch {}
    }
  });
  p.stderr.on('data', d => { if (process.env.BEATFALL_DEBUG) console.error('[smtc]', String(d)); });
  p.stdin.on('error', () => {});
  p.on('error', () => { if (smtc === p) smtc = null; });
  p.on('exit', () => { if (smtc === p) smtc = null; });
}
const smtcStop = () => { const p = smtc; smtc = null; try { p?.stdin.end(); } catch {} };

/* ---------- audio del sistema (WASAPI loopback) ---------- */
let ear = null;
function earStart(tries = 0) {
  if (ear) return;
  const p = ear = spawn(path.join(OUTSIDE, 'bin', 'BeatfallListener.exe'), [], { windowsHide: true });
  let rest = Buffer.alloc(0); const t0 = Date.now();
  p.stdout.on('data', d => {                 // bloques [frecuencia][cantidad][float32...]
    let b = rest.length ? Buffer.concat([rest, d]) : d;
    while (b.length >= 8) {
      const end = 8 + b.readUInt32LE(4) * 4; if (b.length < end) break;
      if (ear === p) win?.webContents.send('pcm', b.readUInt32LE(0), new Uint8Array(b.subarray(8, end)));
      b = b.subarray(end);
    }
    rest = Buffer.from(b);
  });
  p.stderr.on('data', d => { if (process.env.BEATFALL_DEBUG) console.error('[listener]', String(d)); });
  p.stdin.on('error', () => {});
  const end = () => {                        // cambió la salida de audio o se cortó: reintentar mientras siga el modo
    if (ear !== p) return; ear = null; if (Date.now() - t0 > 5000) tries = 0;
    if (tries > 6) win?.webContents.send('pcm', 0, null); else setTimeout(() => { if (wantEar && !ear) earStart(tries + 1); }, 300 + tries * 400);
  };
  p.on('error', end); p.on('exit', end);
}
let wantEar = false;
const earStop = () => { wantEar = false; const p = ear; ear = null; try { p?.stdin.end(); } catch {} };

/* ---------- ventana ---------- */
let win, grab = null, pendingOpen = [];
const argFiles = argv => argv.slice(1).filter(a => !a.startsWith('-') && isAudio(a));

/* Fijar: por encima de todo, incluso de otras ventanas que también se fijan (barra, reproductores, superposiciones). */
let pinT;
function pin(on) {
  clearInterval(pinT); if (!win) return; win.setAlwaysOnTop(on, 'screen-saver'); if (!on) return; win.moveTop();
  pinT = setInterval(() => { if (!win || win.isMinimized() || !win.isVisible()) return; if (!win.isAlwaysOnTop()) win.setAlwaysOnTop(true, 'screen-saver'); win.moveTop(); }, 1000);
}
function boundsFor(scale, center) {
  const w = Math.round(BASE.w * scale), h = Math.round(BASE.h * scale);
  return { x: Math.round(center.x - w / 2), y: Math.round(center.y - h / 2), width: w, height: h };
}
function create() {
  const wa = screen.getPrimaryDisplay().workArea;
  const fit = Math.min(1.6, wa.width / BASE.w, wa.height / BASE.h);
  const scale = Math.max(.6, Math.min(fit, state.scale || 1));
  let c = state.center || { x: wa.x + wa.width / 2, y: wa.y + wa.height / 2 };
  const a = screen.getDisplayNearestPoint({ x: Math.round(c.x), y: Math.round(c.y) }).workArea;
  if (c.x < a.x || c.x > a.x + a.width || c.y < a.y || c.y > a.y + a.height) c = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
  win = new BrowserWindow({
    ...boundsFor(scale, c), title: 'Beatfall', frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false,
    resizable: false, maximizable: false, fullscreenable: false, show: false,
    webPreferences: { preload: path.join(ROOT, 'preload.cjs'), sandbox: true, contextIsolation: true, autoplayPolicy: 'no-user-gesture-required', backgroundThrottling: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  if (process.env.BEATFALL_MUTE) win.webContents.setAudioMuted(true);
  win.once('ready-to-show', () => { win.show(); if (state.pin) pin(true); });
  win.on('closed', () => { clearInterval(pinT); win = null; });
  win.loadURL('beatfall://app/src/index.html');
}

const on = (ch, fn) => ipcMain.on(ch, (e, ...a) => { if (win && e.sender === win.webContents) fn(...a); });
const handle = (ch, fn) => ipcMain.handle(ch, (e, ...a) => (win && e.sender === win.webContents ? fn(...a) : null));

handle('init', async () => {
  const folder = state.folder && existsSync(state.folder) ? state.folder : app.getPath('music');
  const opened = await expand(pendingOpen); pendingOpen = [];
  return { state, folderName: path.basename(folder), tracks: (await walk(folder, [])).map(register), opened };
});
handle('add', paths => expand(Array.isArray(paths) ? paths : []));
handle('meta', (id, cover) => readMeta(String(id), !!cover));
handle('pick', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Elegí tu carpeta de música', properties: ['openDirectory'], defaultPath: state.folder || app.getPath('music') });
  if (r.canceled) return null;
  save({ folder: r.filePaths[0] });
  return { folderName: path.basename(r.filePaths[0]), tracks: (await walk(r.filePaths[0], [])).map(register) };
});
on('save', p => { const o = {}; for (const k of ['volume', 'last', 'time', 'mode', 'tab', 'rain']) if (k in p) o[k] = p[k]; save(o); });
on('smtc', (cmd, val) => {
  if (cmd === 'start') { smtcStart(); wantEar = true; earStart(); } else if (cmd === 'stop') { smtcStop(); earStop(); }
  else if (['play', 'next', 'prev'].includes(cmd)) smtc?.stdin.write(cmd + '\n');
  else if (cmd === 'shuffle') smtc?.stdin.write(`shuffle ${val ? 1 : 0}\n`);
  else if (cmd === 'repeat' && ['None', 'List', 'Track'].includes(val)) smtc?.stdin.write(`repeat ${val}\n`);
  else if (cmd === 'seek' && Number.isFinite(val)) smtc?.stdin.write(`seek ${val.toFixed(2)}\n`);
});
/* ---------- cuenta de Spotify e historial ---------- */
let spot;
const MOCK = !!process.env.BEATFALL_SPOTIFY_MOCK, REALCLIP = !MOCK || !!process.env.BEATFALL_REAL_CLIP, fakeClip = 'a'.repeat(32);   // las pruebas nunca escriben en el portapapeles
const spotDo = {
  status: () => ({ on: spot.on, redirect: REDIRECT, id: !!spot.t.id }),
  dashboard: () => MOCK || shell.openExternal('https://developer.spotify.com/dashboard/create').then(() => true),
  copy: async () => { if (!MOCK) await clipboard.writeText(REDIRECT); return true; },
  paste: async () => { const t = String(REALCLIP ? await clipboard.readText() : fakeClip), id = t.match(/(?<![0-9a-z])[0-9a-f]{32}(?![0-9a-z])/i)?.[0]; if (!id) throw new Error('Lo copiado no es un Client ID (son 32 letras y números).'); return spot.login(id); },
  login: () => spot.login(), cancel: () => { spot.cancel?.(); return true; }, logout: () => { spot.logout(); return true; },
  now: () => spot.now(), past: () => spot.past(), lists: () => spot.lists(), like: a => spot.like(a), add: a => spot.add(a), jump: a => spot.jump(a), replay: a => spot.replay(a), image: u => spot.image(u),
};
handle('spot', async (cmd, arg) => {
  if (!Object.hasOwn(spotDo, cmd)) return { error: 'desconocido' };
  try { return { ok: await spotDo[cmd](arg) }; } catch (e) { return { error: e.message || 'No se pudo.', code: e.code, on: spot.on, wait: Math.max(0, spot.block - Date.now()) }; }
});
let words;
handle('lyrics', async q => {
  if (typeof q?.title !== 'string' || !q.title.trim()) return { kind: 'none' };
  words ??= new Lyrics(path.join(app.getPath('userData'), 'letras.json'));
  try { return await words.get({ title: q.title.slice(0, 300), artist: String(q.artist || '').slice(0, 300), dur: +q.dur || 0 }); } catch { return { kind: 'error' }; }
});
const histFile = () => path.join(app.getPath('userData'), 'historial.json');
let hist = null; const readHist = () => { if (!hist) try { hist = JSON.parse(readFileSync(histFile(), 'utf8')); } catch { hist = []; } return hist; };
handle('history', item => {
  const h = readHist();
  if (item && typeof item.title === 'string') { h.unshift({ title: item.title, artist: String(item.artist || ''), album: String(item.album || ''), dur: +item.dur || 0, uri: /^spotify:track:\w+$/.test(item.uri) ? item.uri : '', at: Date.now(), art: String(item.art || '').slice(0, 20000) }); h.length = Math.min(h.length, 100); try { writeFileSync(histFile(), JSON.stringify(h)); } catch {} }
  return h;
});
on('win', (cmd, val) => {
  if (cmd === 'close') win.close();
  else if (cmd === 'min') win.minimize();
  else if (cmd === 'pin') { save({ pin: !!val }); pin(!!val); }
  else if (cmd === 'through') win.setIgnoreMouseEvents(!!val, { forward: true });
  else if (cmd === 'grab') { const c = screen.getCursorScreenPoint(), b = win.getBounds(); grab = { dx: c.x - b.x, dy: c.y - b.y, w: b.width, h: b.height }; }
  else if (cmd === 'move' && grab) { const c = screen.getCursorScreenPoint(); win.setBounds({ x: c.x - grab.dx, y: c.y - grab.dy, width: grab.w, height: grab.h }); }
  else if (cmd === 'drop') { grab = null; const b = win.getBounds(); save({ center: { x: b.x + b.width / 2, y: b.y + b.height / 2 } }); }
  else if (cmd === 'scale') {
    const b = win.getBounds(), wa = screen.getDisplayMatching(b).workArea;
    const s = Math.max(.6, Math.min(1.8, wa.width / BASE.w, wa.height / BASE.h, b.width / BASE.w * (val > 0 ? 1.08 : 1 / 1.08)));
    win.setBounds(boundsFor(s, { x: b.x + b.width / 2, y: b.y + b.height / 2 })); save({ scale: s });
  }
});

app.on('second-instance', async (_e, argv) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  const t = await expand(argFiles(argv));
  if (t.length) win.webContents.send('open', t);
});
app.whenReady().then(() => {
  loadState();
  const enc = safeStorage.isEncryptionAvailable();
  spot = new Spotify({ file: path.join(app.getPath('userData'), 'spotify.bin'), lock: enc ? t => safeStorage.encryptString(t) : null, unlock: b => safeStorage.decryptString(b), browse: u => (MOCK ? fetch(u).catch(() => {}) : shell.openExternal(u)) });
  pendingOpen = argFiles(process.argv);
  protocol.handle('beatfall', serve);
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  create();
});
app.on('before-quit', () => { flush(); smtcStop(); earStop(); });
app.on('window-all-closed', () => app.quit());
