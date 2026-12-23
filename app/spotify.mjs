// Cuenta de Spotify: OAuth con PKCE (sin clave secreta) y las pocas llamadas que usa Beatfall.
// Los tokens nunca salen de este proceso: a la ventana solo le llegan títulos, tapas y resultados.
import { createServer } from 'node:http';
import { randomBytes, createHash } from 'node:crypto';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';

const MOCK = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.BEATFALL_SPOTIFY_MOCK || '') ? process.env.BEATFALL_SPOTIFY_MOCK : null;   // solo para test/
const ACC = MOCK || 'https://accounts.spotify.com', API = (MOCK || 'https://api.spotify.com') + '/v1';
const PORT = 8912, SCOPES = 'user-read-playback-state user-modify-playback-state user-read-recently-played user-library-read user-library-modify playlist-read-private playlist-modify-public playlist-modify-private';
export const REDIRECT = `http://127.0.0.1:${PORT}/callback`;
const b64 = b => b.toString('base64url'), wait = ms => new Promise(r => setTimeout(r, ms));
class Fail extends Error { constructor(code, msg) { super(msg); this.code = code; } }

const pick = (imgs, px) => { const l = [...(imgs || [])].sort((a, b) => (a.width || 640) - (b.width || 640)); return (l.find(i => (i.width || 640) >= px) || l.at(-1))?.url || ''; };
const track = t => t && ({ uri: t.uri, title: t.name, artist: (t.artists || []).map(a => a.name).join(', ') || t.show?.name || '', album: t.album?.name || t.show?.name || '', dur: (t.duration_ms || 0) / 1000,
  img: pick(t.album?.images || t.images || t.show?.images, 64), big: pick(t.album?.images || t.images || t.show?.images, 600), song: t.type !== 'episode' && /^spotify:track:/.test(t.uri || '') });

export class Spotify {
  /* file: dónde guardar; lock/unlock: cifrado del sistema (o null si no hay); browse: abrir el navegador */
  constructor({ file, lock, unlock, browse }) {
    Object.assign(this, { file, lock, unlock, browse }); this.t = {}; this.block = 0;
    try { this.t = JSON.parse(unlock(readFileSync(file))); } catch {}
  }
  get on() { return !!this.t.refresh; }
  store() { try { if (this.lock) writeFileSync(this.file, this.lock(JSON.stringify(this.t))); } catch {} }
  logout() { const id = this.t.id; this.t = { id }; this.me = null; this.store(); if (!id) try { rmSync(this.file); } catch {} }

  async token(body) {
    const r = await fetch(`${ACC}/api/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: this.t.id, ...body }), signal: AbortSignal.timeout(12000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { if (j.error === 'invalid_grant' && body.grant_type === 'refresh_token') { this.logout(); throw new Fail('auth', 'Hay que volver a conectar la cuenta.'); } throw new Fail(j.error === 'invalid_client' ? 'client' : 'net', j.error === 'invalid_client' ? 'Spotify no reconoce ese Client ID.' : 'Spotify no respondió. Probá de nuevo.'); }
    Object.assign(this.t, { access: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000 }); if (j.refresh_token) this.t.refresh = j.refresh_token; this.store();
  }
  fresh() { return (this.busy ??= this.token({ grant_type: 'refresh_token', refresh_token: this.t.refresh }).finally(() => { this.busy = null; })); }

  login(id) {
    if (id) { if (id !== this.t.id) this.t = { id }; } if (!this.t.id) throw new Fail('client', 'Falta el Client ID.');
    this.cancel?.();
    const verifier = b64(randomBytes(64)), state = b64(randomBytes(18)), challenge = b64(createHash('sha256').update(verifier).digest());
    return new Promise((ok, no) => {
      let redirect = REDIRECT; const srv = createServer(async (q, res) => {
        const u = new URL(q.url, redirect); if (u.pathname !== '/callback') { res.writeHead(404).end(); return; }
        const say = t => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(`<!doctype html><meta charset=utf-8><title>Beatfall</title><body style="font:500 22px system-ui;background:#0c2433;color:#fff;display:grid;place-items:center;height:100vh;margin:0">${t}`); };
        if (u.searchParams.get('state') !== state) { say('Ese enlace no es de este intento. Volvé a Beatfall y probá de nuevo.'); return; }
        const code = u.searchParams.get('code');
        if (!code) { say('No se conectó. Podés cerrar esta página.'); end(new Fail('auth', 'No diste el permiso en Spotify.')); return; }
        try { await this.token({ grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier }); say('Listo. Ya podés volver a Beatfall.'); end(); } catch (e) { say('No se pudo conectar. Volvé a Beatfall para ver qué pasó.'); end(e); }
      });
      const end = e => { clearTimeout(tm); this.cancel = null; srv.close(); srv.closeIdleConnections?.(); e ? no(e) : ok(true); };
      const tm = setTimeout(() => end(new Fail('auth', 'Se venció la espera. Probá de nuevo.')), 5 * 60e3); this.cancel = () => end(new Fail('stop', ''));
      const go = () => { redirect = `http://127.0.0.1:${srv.address().port}/callback`; this.browse(`${ACC}/authorize?` + new URLSearchParams({ client_id: this.t.id, response_type: 'code', redirect_uri: redirect, code_challenge_method: 'S256', code_challenge: challenge, state, scope: SCOPES })); };
      let second = false; srv.on('error', e => { if (!second) { second = true; srv.listen(0, '127.0.0.1', go); } else end(e); });   // con PKCE Spotify acepta otro puerto en 127.0.0.1
      srv.listen(PORT, '127.0.0.1', go);
    });
  }

  async call(method, path, { query, body, retry = true } = {}) {
    if (!this.on) throw new Fail('auth', 'Falta conectar la cuenta.');
    if (Date.now() < this.block) throw new Fail('wait', 'Spotify pidió esperar un momento.');
    if (!this.t.access || Date.now() > this.t.exp) await this.fresh();
    let r; try { r = await fetch(API + path + (query ? '?' + new URLSearchParams(query) : ''), { method, headers: { authorization: `Bearer ${this.t.access}`, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(12000) }); } catch { throw new Fail('net', 'Sin conexión con Spotify.'); }
    if (r.status === 401 && retry) { await this.fresh(); return this.call(method, path, { query, body, retry: false }); }
    if (r.status === 429) { this.block = Date.now() + 1000 * Math.min(3600, +r.headers.get('retry-after') || 5); throw new Fail('wait', 'Spotify pidió esperar un momento.'); }
    if (r.status === 403) throw new Fail('deny', /not registered/i.test(await r.text().catch(() => '')) ? 'Esta cuenta no está autorizada en ese Client ID.' : 'Spotify no permitió esa acción.');
    if (r.status === 404) throw new Fail('idle', 'Spotify no está sonando en ningún lado.');
    if (!r.ok) throw new Fail('net', 'Spotify no respondió bien.');
    const t = await r.text(); try { return t ? JSON.parse(t) : null; } catch { return null; }
  }

  async now() {                              // lo que suena, si está guardado y lo que sigue
    const q = await this.call('GET', '/me/player/queue'), cur = track(q?.currently_playing);
    if (cur?.song) {                         // el «me gusta» se recuerda un minuto: así se puede mirar la cola seguido sin agotar el cupo
      const h = this.heart; if (h?.uri === cur.uri && Date.now() - h.at < 6e4) cur.liked = h.liked;
      else try { cur.liked = !!(await this.call('GET', '/me/library/contains', { query: { uris: cur.uri } }))?.[0]; this.heart = { uri: cur.uri, liked: cur.liked, at: Date.now() }; } catch { cur.liked = null; }
    }
    return { cur, next: (q?.queue || []).map(track).filter(Boolean) };
  }
  async past() { return ((await this.call('GET', '/me/player/recently-played', { query: { limit: 50 } }))?.items || []).map(i => ({ ...track(i.track), at: Date.parse(i.played_at) })); }
  async lists() {
    this.me ??= (await this.call('GET', '/me')).id; const out = [];
    for (let offset = 0; offset < 400; offset += 50) { const p = await this.call('GET', '/me/playlists', { query: { limit: 50, offset } }); out.push(...(p.items || []).filter(Boolean)); if (!p.next) break; }
    return out.filter(p => p.owner?.id === this.me || p.collaborative).map(p => ({ id: p.id, title: p.name, count: (p.items || p.tracks)?.total, img: pick(p.images, 64) }));
  }
  like({ uri, on }) { return this.call(on ? 'PUT' : 'DELETE', '/me/library', { query: { uris: uri } }).then(() => { this.heart = { uri, liked: !!on, at: Date.now() }; return true; }); }
  add({ id, uri }) { return this.call('POST', `/playlists/${encodeURIComponent(id)}/items`, { body: { uris: [uri] } }).then(() => true); }
  async jump({ uri, index }) {               // saltar a un tema de la cola: igual que Spotify, avanza hasta él
    const q = (await this.call('GET', '/me/player/queue'))?.queue || []; let k = q[index]?.uri === uri ? index : q.findIndex(t => t?.uri === uri);
    if (k < 0) throw new Fail('idle', 'Ese tema ya no está en la cola.');
    for (; k >= 0; k--) { await this.call('POST', '/me/player/next'); if (k) await wait(140); } return true;
  }
  async replay({ uri }) {                    // volver a uno anterior sin perder la cola
    await this.call('POST', '/me/player/queue', { query: { uri } }); await wait(350);
    const q = (await this.call('GET', '/me/player/queue'))?.queue || []; if (q[0]?.uri !== uri) return 'queued';   // había otros en espera: no los piso
    await this.call('POST', '/me/player/next'); return 'playing';
  }
  async image(url) {
    const u = new URL(url); if (!(u.protocol === 'https:' && /(^|\.)(scdn\.co|spotifycdn\.com)$/.test(u.hostname)) && !(MOCK && u.origin === MOCK)) return null;
    const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); return r.ok ? new Uint8Array(await r.arrayBuffer()) : null;
  }
}
