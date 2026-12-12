import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import jsQR from 'jsqr';
import worker from '../worker.mjs';

// No credentials, remote bindings, provider calls or real records.
const root = resolve('dist');
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const env = {
  SHIPSITE_ENVIRONMENT: 'preview',
  DB: new Proxy({}, { get() { throw Error('Unexpected D1 access'); } }),
  ASSETS: { async fetch(request) {
    const url = new URL(typeof request === 'string' ? request : request.url ?? request.href);
    let path = decodeURIComponent(url.pathname);
    if (path.endsWith('/')) path += 'index.html';
    let file = resolve(root, '.' + path);
    assert.ok(file.startsWith(root + '/'));
    try { return new Response(await readFile(file), { headers: { 'content-type': types[extname(file)] ?? 'application/octet-stream' } }); }
    catch { return new Response('Not found', { status: 404 }); }
  } },
};
const server = createServer(async (req, res) => {
  try {
    const url = `http://127.0.0.1:${server.address().port}${req.url}`;
    const response = req.url.startsWith('/api/')
      ? Response.json({ signed_in: false, preview_test: true }, { status: req.url.startsWith('/api/auth/me') ? 200 : 503 })
      : await worker.fetch(new Request(url, { method: req.method }), env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (err) { res.writeHead(500); res.end(String(err)); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });
await mkdir('.cache/example-evidence', { recursive: true });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    for (const [slug, name] of [['margaret-ellis','Margaret Anne Ellis'], ['peter-lawton','Peter James Lawton'], ['barney','Barney']]) {
      const response = await page.goto(`${base}/m/${slug}/`);
      assert.equal(response.status(), 200);
      assert.equal((await page.locator('h1').innerText()).trim(), name);
      assert.ok(await page.getByText('Fictional memorial example', { exact: false }).isVisible());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: `.cache/example-evidence/${slug}-${width}.png`, fullPage: true });
      await page.goto(`${base}/memorial-page-examples/`);
      const link = page.locator(`a[href='/m/${slug}/']`).first();
      await link.click();
      await page.waitForURL(`**/m/${slug}/`);
      assert.equal((await page.locator('h1').innerText()).trim(), name);
      // Generate a QR with the site's public QR tool, decode its pixels, visit its target.
      await page.goto(base + '/funeral-qr-code/');
    await page.locator('[data-tool-input="memorial-url"]').fill(base + `/m/${slug}/`);
    await page.locator('[data-tool="funeral-qr"] [data-tool-primary]').click();
    const image = page.locator('[data-tool-output] img');
    await image.waitFor();
    const pixels = await image.evaluate(async img => {
      await img.decode();
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
      return { data: Array.from(ctx.getImageData(0, 0, c.width, c.height).data), width: c.width, height: c.height };
    });
    const decoded = jsQR(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height);
    assert.equal(decoded?.data, base + `/m/${slug}/`);
    await page.goto(decoded.data);
    assert.match(await page.locator('h1').innerText(), new RegExp(name));
    await page.emulateMedia({ media: 'print' });
    await page.pdf({ path: `.cache/example-evidence/${slug}-${width}.pdf`, format: 'A4' });
    await page.emulateMedia({ media: 'screen' });
    console.log(JSON.stringify({ width, slug, direct: 200, internal: name, qrHref: decoded.data }));
    }
    await page.close();
  }
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
