// Local evidence only. Never write candidate media to public or dist.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
const revision = '845a52d5ebe4ec12cb36f25c1e859fc4e61d3461';
const read = path => execFileSync('git', ['show', `${revision}:public${path}`]);
const manifest = JSON.parse(read('/art-realistic/manifest.json'));
const dir = '.cache/still-life-review';
mkdirSync(dir, {recursive:true});
const cards = [];
const rows = [];
for (const {old, new: path, sha256, group} of manifest.assets) {
  const bytes = read(path);
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw Error(path);
  const {width, height} = await sharp(bytes).metadata();
  const src = `data:image/jpeg;base64,${bytes.toString('base64')}`;
  rows.push({old, path, group, width, height, sha256, source:revision, origin:manifest.origin, publicDomainEvidence:null, approved:false});
  cards.push(`<figure><img src="${src}" alt="${group} candidate"><figcaption>${old} → ${path}<br>${width} × ${height} · SHA-256 verified<br><code>${sha256}</code><br>Render · No public-domain photo evidence · On hold</figcaption></figure>`);
}
if (rows.length !== 17) throw Error('Incomplete delivery');
writeFileSync(`${dir}/inventory.json`, JSON.stringify(rows,null,2));
writeFileSync(`${dir}/index.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Everlight | Still-life review</title><style>body{background:#241a12;color:#f4ead9;font:1rem/1.6 system-ui}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr))}figure{margin:1rem;overflow-wrap:anywhere}img{width:100%;height:auto}a{color:inherit}</style><h1>Everlight Memorial · Image review only</h1><p>17 procedural Blender renders, not public-domain photographs. No replacements approved. Confirm the larger flame and source requirements before use.</p><a href="inventory.json" download>Download verified inventory</a><main>${cards.join('')}</main></html>`);
console.log(dir, rows.length);
