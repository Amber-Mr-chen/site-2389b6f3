// Fictional examples only. Run against the preview Worker, never family records.
import { chromium } from 'playwright';
const origin = process.env.SHIPSITE_URL;
if (!origin) throw new Error('SHIPSITE_URL must name the preview Worker');
const browser = await chromium.launch();
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    for (const [slug, name] of [['margaret-ellis', 'Margaret Anne Ellis'], ['peter-lawton', 'Peter James Lawton'], ['barney', 'Barney']]) {
      const target = `${origin}/m/${slug}/`;
      async function check(entry) {
        const heading = await page.locator('h1').innerText();
        if (heading !== name || !(await page.locator('body').innerText()).includes('Fictional')) throw new Error(`${entry}: wrong example ${slug}`);
        console.log(JSON.stringify({ width, slug, entry, name: heading, ok: true }));
      }
      const response = await page.goto(target);
      if (response.status() !== 200) throw new Error(`${target}: ${response.status()}`);
      await check('direct');
      await page.goto(`${origin}/examples/`);
      await page.locator(`a[href="/m/${slug}/"]`).first().click();
      await check('internal link');
      await page.goto(`${origin}/funeral-qr-code/`);
      const tool = page.locator('[data-tool="funeral-qr"]');
      await tool.locator('input[type="url"]').fill(target);
      await tool.locator('button[data-tool-primary]').click();
      await tool.locator('[data-tool-output]').waitFor();
      // Follow the exact encoded destination displayed beside the generated QR.
      const link = tool.locator(`a[href="${target}"]`);
      if (await link.count() !== 1) throw new Error('QR destination not exposed');
      await page.goto(await link.getAttribute('href'));
      await check('QR destination');
    }
    await page.close();
  }
} finally { await browser.close(); }
