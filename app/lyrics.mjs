// Letras sincronizadas desde LRCLIB (base abierta, sin cuenta ni clave). Solo se envían título, artista y duración del tema.
// Lo encontrado se guarda en disco: la segunda vez aparece al instante y sin conexión.
import { readFileSync, writeFileSync } from 'node:fs';

const API = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.BEATFALL_LYRICS_MOCK || '') ? process.env.BEATFALL_LYRICS_MOCK : 'https://lrclib.net';
const MAX = 250, RETRY = 2 * 864e5;           // si no estaba, se vuelve a buscar a los dos días
const norm = s => (s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/* «Tema - Remastered 2011», «Tema (feat. X)», «Tema [Official Video]» → «Tema» */
export const clean = t => (t || '').replace(/\s*[([][^)\]]*\b(feat|ft|with|con|remaster\w*|official|oficial|video|audio|lyrics?|letra|visuali[sz]er|hd|4k|mono|stereo|deluxe|bonus|version|versi[oó]n|edit|mix)\b[^)\]]*[)\]]/gi, '')
  .replace(/\s+-\s+(\d{4}\s+)?(remaster\w*|mono|stereo|single|radio|album|bonus|deluxe|original|feat|from|en vivo|live)\b.*$/i, '').trim() || (t || '').trim();
const first = a => (a || '').split(/\s*(?:,|;|&|\bfeat\.?|\bft\.?|\bx\b)\s*/i)[0].replace(/(VEVO|\s+-\s+Topic)$/i, '').trim();

export function parseLrc(text) {
  const out = [], off = +(/\[offset:\s*([+-]?\d+)\]/i.exec(text)?.[1] || 0) / 1000;
  for (const row of (text || '').split(/\r?\n/)) {
    const tags = [...row.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)]; if (!tags.length) continue;
    const body = row.replace(/\[[^\]]*\]/g, '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    for (const m of tags) out.push({ t: Math.max(0, +m[1] * 60 + parseFloat(m[2].replace(':', '.')) - off), text: body });
  }
  return out.sort((a, b) => a.t - b.t);
}
/* Formato con tiempos por palabra: un YAML chico y fijo. Ante cualquier cosa rara devuelve null y se usa el LRC. */
export function parseWords(src) {
  if (typeof src !== 'string') return null;
  const val = s => { s = s.trim(); if (s[0] === "'") return s.endsWith("'") && s.length > 1 ? s.slice(1, -1).replace(/''/g, "'") : null; if (s[0] === '"') { try { return JSON.parse(s); } catch { return null; } } return /^[|>]/.test(s) ? null : s; };
  const out = []; let line = null, word = null, on = false;
  for (const row of src.split(/\r?\n/)) {
    if (/^\S/.test(row) && !row.startsWith('- ')) { on = row.startsWith('lines:'); continue; } if (!on) continue;
    let m;
    if ((m = /^- text: ?(.*)$/.exec(row))) { const v = val(m[1]); if (v === null) return null; line = { t: NaN, text: v.trim(), words: [] }; word = null; out.push(line); }
    else if ((m = /^\s+- text: ?(.*)$/.exec(row)) && line) { const v = val(m[1]); if (v === null) return null; word = { t: NaN, text: v }; line.words.push(word); }
    else if ((m = /^(\s+)(start_ms|end_ms): (\d+)/.exec(row)) && line) { const o = m[1].length > 2 && word ? word : line; o[m[2] === 'start_ms' ? 't' : 'end'] = +m[3] / 1000; }
  }
  if (!out.length || out.some(l => !Number.isFinite(l.t))) return null;
  for (const l of out) if (l.words.length < 2 || l.words.some(w => !Number.isFinite(w.t)) || norm(l.words.map(w => w.text).join('')).replace(/ /g, '') !== norm(l.text).replace(/ /g, '')) delete l.words;
  return out;
}

export class Lyrics {
  constructor(file) { this.file = file; this.busy = new Map(); try { this.db = new Map(JSON.parse(readFileSync(file, 'utf8'))); } catch { this.db = new Map(); } }
  store() { while (this.db.size > MAX) this.db.delete(this.db.keys().next().value); try { writeFileSync(this.file, JSON.stringify([...this.db])); } catch {} }
  async ask(q) {
    const r = await fetch(`${API}/api/search?${new URLSearchParams(q)}`, { headers: { 'user-agent': 'lyrics-client/1.0' }, signal: AbortSignal.timeout(12000) });
    if (r.status === 404) return []; if (!r.ok) throw new Error('net'); const j = await r.json(); return Array.isArray(j) ? j : [];
  }
  get(q) {
    const key = `${norm(q.title)}|${norm(first(q.artist))}|${Math.round((q.dur || 0) / 3)}`, hit = this.db.get(key);
    if (hit && (hit.kind !== 'none' || Date.now() - hit.at < RETRY)) return hit;
    if (this.busy.has(key)) return this.busy.get(key);
    const p = this.find(q).then(v => { this.db.set(key, v); this.store(); return v; }).finally(() => this.busy.delete(key)); this.busy.set(key, p); return p;
  }
  async find({ title, artist, dur }) {
    let t = clean(title), a = first(artist), best = null; const tries = [{ track_name: t, artist_name: a }, { q: `${t} ${a}` }];
    const yt = /^(.+?)\s+[-–—]\s+(.+)$/.exec(t); if (yt) tries.push({ track_name: yt[2], artist_name: yt[1] });   // videos: «Artista - Tema»
    for (const q of tries) {
      const T = norm(q.track_name || t), A = norm(q.artist_name || a), list = await this.ask(q);
      for (const x of list) {
        const xt = norm(clean(x.trackName)), xa = norm(x.artistName); if (!xt || !(xt === T || xt.startsWith(T) || T.startsWith(xt)) || A && !(xa.includes(A) || A.includes(xa)) || !A && dur && Math.abs(x.duration - dur) > 4) continue;
        const off = dur ? Math.abs(x.duration - dur) : 0, timed = !!x.syncedLyrics && off <= 4;   // otra duración = otra versión: los tiempos no servirían
        const s = (timed ? 100 : x.instrumental && off <= 4 ? 40 : x.plainLyrics || x.syncedLyrics ? 20 : -100) + (timed && x.hasWordSync ? 12 : 0) + (xt === T ? 8 : 0) - Math.min(off, 9) * 2;
        if (s > 0 && (!best || s > best.s)) best = { s, x, timed };
      }
      if (best?.timed) break;
    }
    const at = Date.now(); if (!best) return { kind: 'none', at }; const { x, timed } = best;
    if (timed) { const lines = x.hasWordSync && parseWords(x.lyricsfile) || parseLrc(x.syncedLyrics); if (lines.some(l => l.text)) return { kind: 'sync', lines, at }; }
    if (x.instrumental) return { kind: 'instrumental', at };
    const plain = x.plainLyrics || parseLrc(x.syncedLyrics).map(l => l.text).join('\n'); if (!plain?.trim()) return { kind: 'none', at };
    return { kind: 'plain', lines: plain.trim().split(/\r?\n/).map(l => ({ text: l.trim() })), at };
  }
}
