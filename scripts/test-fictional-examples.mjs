// Local-only regression: never connect this test to D1 or external services.
import assert from 'node:assert/strict';
import { handleMemorialRoute } from '../backend/page-m.mjs';
const names = { 'margaret-ellis': 'Margaret Anne Ellis', 'peter-lawton': 'Peter James Lawton', barney: 'Barney' };
let databaseTouches = 0;
const env = { DB: new Proxy({}, { get() { databaseTouches++; throw new Error('Fictional example touched D1'); } }) };
for (const [slug, name] of Object.entries(names)) {
  for (const method of ['GET', 'HEAD']) {
    const response = await handleMemorialRoute(new Request(`http://localhost/m/${slug}/`, { method }), env);
    assert.equal(response.status, 200);
    const body = await response.text();
    if (method === 'GET') {
      assert.ok(body.includes(name));
      assert.ok(body.includes('Fictional memorial example'));
      assert.ok(!body.includes('<img'), 'Examples must use initials, not unverified portraits');
    } else assert.equal(body, '');
  }
  const redirect = await handleMemorialRoute(new Request(`http://localhost/m/${slug}?entry=qr`), env);
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get('location'), `http://localhost/m/${slug}/?entry=qr`);
  console.log(`${slug}: GET name + fictional label + initials; HEAD empty; slash redirect preserves query`);
}
assert.equal(databaseTouches, 0);
console.log('PASS: fictional examples did not access D1');
