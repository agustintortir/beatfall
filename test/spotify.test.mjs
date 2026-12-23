import test from 'node:test'; import assert from 'node:assert/strict'; import { createServer } from 'node:http'; import { createHash } from 'node:crypto'; import { mkdtempSync, existsSync, readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path';

let asked, sent, status = 200;                // a pretend Spotify
const srv = createServer((q, r) => {
  if (q.url === '/api/token') { let b = ''; q.on('data', d => { b += d; }).on('end', () => { sent = new URLSearchParams(b); r.end(JSON.stringify({ access_token: 'access', refresh_token: 'refresh-secret', expires_in: 3600 })); }); return; }
  r.statusCode = status; r.end(status === 403 ? 'User not registered in the Developer Dashboard' : JSON.stringify({ items: [] }));
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); process.env.BEATFALL_SPOTIFY_MOCK = `http://127.0.0.1:${srv.address().port}`;
const { Spotify } = await import('../app/spotify.mjs'); test.after(() => srv.close());
const file = path.join(mkdtempSync(path.join(tmpdir(), 'beatfall-')), 'spotify.bin'), lock = t => Buffer.from(t).map(b => b ^ 90), unlock = b => Buffer.from(b.map(x => x ^ 90)).toString();
const make = (browse, o = {}) => new Spotify({ file, lock, unlock, browse, ...o }), ID = 'a'.repeat(32);

test('login uses PKCE, rejects a foreign state and stores the token encrypted', async () => {
  const s = make(async u => {
    asked = new URL(u).searchParams; const back = asked.get('redirect_uri');
    assert.match(back, /^http:\/\/127\.0\.0\.1:\d+\/callback$/);
    await (await fetch(`${back}?code=evil&state=wrong`)).text(); assert.equal(sent, undefined, 'a wrong state must not reach the token step');
    await (await fetch(`${back}?code=good&state=${asked.get('state')}`)).text();
  });
  assert.equal(await s.login(ID), true); assert.equal(sent.get('code'), 'good'); assert.equal(sent.has('client_secret'), false);
  assert.equal(createHash('sha256').update(sent.get('code_verifier')).digest('base64url'), asked.get('code_challenge'));
  assert.ok(!readFileSync(file).toString().includes('refresh-secret')); assert.equal(make().on, true);
});
test('an account that is not on the allow list gets a clear message', async () => { status = 403; await assert.rejects(make().past(), /no está autorizada/); status = 200; });
test('cover downloads are limited to Spotify hosts', async () => { assert.equal(await make().image('https://example.com/x.jpg'), null); assert.equal(await make().image('https://scdn.co.example.com/x.jpg'), null); });
test('without system encryption nothing is written to disk', () => {
  const f = file + '2', s = make(null, { file: f, lock: null }); s.t = { id: ID, refresh: 'x' }; s.store(); assert.equal(existsSync(f), false);
});
