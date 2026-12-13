import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { notify, submissionUrl } from './notify-indexnow.mjs';
const key = (await readFile(new URL('../public/indexnow-key.txt', import.meta.url), 'utf8')).trim();
const origin = 'https://example.test';
test('custom key filename is explicitly submitted', () => {
  const url = submissionUrl(origin, key);
  assert.equal(url.origin, 'https://api.indexnow.org');
  assert.equal(url.searchParams.get('url'), origin + '/');
  assert.equal(url.searchParams.get('key'), key);
  assert.equal(url.searchParams.get('keyLocation'), origin + '/indexnow-key.txt');
  for (const invalid of ['http://example.test', origin + '/preview/', origin + '?preview=1']) {
    assert.throws(() => submissionUrl(invalid, key));
  }
});
for (const status of [200, 202]) test(`HTTP ${status} is accepted, not claimed indexed`, async () => {
  const calls = [];
  const result = await notify(origin, async url => {
    calls.push(String(url));
    return calls.length === 1 ? new Response(key) : new Response(null, { status });
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0], origin + '/indexnow-key.txt');
  assert.equal(new URL(calls[1]).searchParams.get('keyLocation'), calls[0]);
  assert.equal(result.status, status);
  assert.equal(result.indexed, false);
  assert.equal(result.state, status === 202 ? 'accepted_pending_verification' : 'accepted');
});
for (const status of [403, 404, 429, 500]) test(`HTTP ${status} fails without retry`, async () => {
  let calls = 0;
  await assert.rejects(notify(origin, async () => ++calls === 1 ? new Response(key) : new Response(null, { status })), new RegExp(`HTTP ${status}; no automatic retry`));
  assert.equal(calls, 2);
});
for (const status of [200, 404]) test(`bad verification (${status}) prevents submission`, async () => {
  let calls = 0;
  await assert.rejects(notify(origin, async () => { calls++; return new Response('wrong-key', { status }); }), /verification failed/);
  assert.equal(calls, 1);
});
