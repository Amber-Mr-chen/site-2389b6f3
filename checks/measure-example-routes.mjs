import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import sharp from 'sharp';
import jsQR from 'jsqr';

// Only fictional, site-owned pages. No creation, sign-in, or family data.
const base = new URL(process.env.SHIPSITE_URL).origin;
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
try {
  for (const width of [1440,390]) {
    const page = await browser.newPage({ viewport:{width,height:width===390?844:900} });
    for (const [slug,name] of [['margaret-ellis','Margaret Ellis'],['peter-lawton','Peter James Lawton'],['barney','Barney']]) {
      const path = `/m/${slug}/`, target = base+path;
      const check = async () => {
        assert.equal(await page.locator('h1').innerText(), name+' Memorial');
        assert.ok(await page.getByText('Fictional example memorial',{exact:true}).first().isVisible());
        assert.ok(await page.locator('.example-initials').isVisible());
        assert.equal(await page.locator('.guest-example img').count(),0);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      };
      assert.equal((await page.goto(target)).status(),200); await check();
      await page.goto(base+'/examples/');
      await page.locator(`main a[href="${path}"]`).first().click(); await check();
      await page.goto(base+'/funeral-qr-code/');
      await page.locator('[data-tool-input="url"]').fill(target);
      await page.locator('[data-tool-primary]').click();
      const png = await page.locator('[data-tool-output] img').getAttribute('src');
      const {data,info} = await sharp(Buffer.from(png.split(',')[1],'base64')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
      const decoded = jsQR(new Uint8ClampedArray(data),info.width,info.height);
      assert.equal(decoded?.data,target);
      assert.equal((await page.goto(decoded.data)).status(),200); await check();
      console.log('MEASURE '+JSON.stringify({name:`${name} guest entry ${width}px`,ok:true,value:3,unit:'paths',detail:'Direct, collection link and decoded QR show fictional memorial and initials.'}));
    }
    await page.close();
  }
} finally { await browser.close(); }
