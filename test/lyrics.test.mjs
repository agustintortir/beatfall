import test from 'node:test'; import assert from 'node:assert/strict';
import { clean, parseLrc, parseWords } from '../app/lyrics.mjs';

test('clean strips version suffixes from titles', () => {
  assert.equal(clean('Song - Remastered 2011'), 'Song'); assert.equal(clean('Song (feat. Someone) [Official Video]'), 'Song'); assert.equal(clean('Song'), 'Song');
});
test('parseLrc reads times, repeats and offset', () => {
  assert.deepEqual(parseLrc('[offset:500]\n[00:10.50][01:00.00]Hello\n[00:05.00] First \nnoise'), [{ t: 4.5, text: 'First' }, { t: 10, text: 'Hello' }, { t: 59.5, text: 'Hello' }]);
});
test('parseWords refuses unknown formats', () => { assert.equal(parseWords('nope'), null); assert.equal(parseWords(null), null); });
