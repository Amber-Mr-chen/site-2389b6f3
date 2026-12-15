import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { handleApi } from '../backend/api.mjs';
import { readFile } from 'node:fs/promises';

test('four concurrent retry submissions persist one candle with stable metadata', async () => {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('CREATE TABLE candles (id TEXT PRIMARY KEY, memorial_slug TEXT, person TEXT, message TEXT, created_at TEXT)');
  const DB = { prepare(sql) { let values = []; return { bind(...args) { values = args; return this; }, async run() { return sqlite.prepare(sql).run(...values); }, async first() { return sqlite.prepare(sql).get(...values) || null; } }; } };
  const body = { request_id: '12345678-1234-4123-8123-123456789abc', person: 'Fictional test visitor', message: 'For Alex Rowan', memorial_slug: 'community' };
  async function post(data) {
    const response = await handleApi(new Request('https://example.test/api/candles', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }), { DB }, {});
    return { status: response.status, data: await response.json() };
  }
  const results = await Promise.all(Array.from({ length: 4 }, () => post(body)));
  for (const result of results) { assert.equal(result.status, 201); assert.equal(result.data.id, results[0].data.id); assert.equal(result.data.lit_at, results[0].data.lit_at); }
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM candles').get().c, 1);
  assert.equal((await post({ ...body, message: 'Different dedication' })).status, 409);
  assert.equal((await post({ ...body, request_id: '22345678-1234-4123-8123-123456789abc' })).status, 201);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM candles').get().c, 2);
  sqlite.close();
});

test('client guards same-tick clicks and reuses session keys for the same dedication', async () => {
  const source = await readFile(new URL('../components/native/tools/CandleLighter.tsx', import.meta.url), 'utf8');
  assert.match(source, /if \(submitting.current\) return/);
  assert.match(source, /submitting.current = true/);
  assert.match(source, /sessionStorage.getItem\(`candle:\$\{signature\}`\)/);
  assert.match(source, /request_id: key/);
  assert.match(source, /submitting.current = false/);
});
