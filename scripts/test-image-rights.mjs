import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('photo upload explains permission and associates guidance with the file input', async () => {
  const source = await readFile(new URL('../components/native/tools/MemorialBuilder.tsx', import.meta.url), 'utf8');
  assert.match(source, /type="file"\s+aria-describedby=\{`\$\{id\}-photo-rights`\}/);
  assert.match(source, /id=\{`\$\{id\}-photo-rights`\}>Only upload photos you own or have permission to share\./);
  assert.match(source, /href="mailto:hello@onlinememorial.shop\?subject=Image%20complaint">Report an image concern<\/a>/);
});

test('image complaints remain accessible from the shared footer', async () => {
  const source = await readFile(new URL('../components/site/SiteChrome.tsx', import.meta.url), 'utf8');
  assert.match(source, /href="mailto:hello@onlinememorial.shop\?subject=Image%20complaint">Report an image concern<\/a> — include the page link and identify the photo\./);
});
