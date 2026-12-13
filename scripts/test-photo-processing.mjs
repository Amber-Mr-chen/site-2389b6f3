// Local synthetic pixels only; no family images or external requests.
import { chromium } from 'playwright';
import sharp from 'sharp';
import ts from 'typescript';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const source = await sharp({create:{width:120,height:80,channels:3,background:'#f00'}}).jpeg({quality:100}).withMetadata({orientation:6}).withExif({IFD0:{ImageDescription:'Synthetic location marker; not a real place'}}).toBuffer();
const browser = await chromium.launch({headless:true});
try {
 const page=await browser.newPage();
 const code=ts.transpileModule(await readFile('lib/photo-processing.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText.replace('export async function','async function');
 await page.addScriptTag({content:code+';window.preparePhoto=preparePhoto;'});
 const result=await page.evaluate(async bytes=>{
  const original=new File([new Uint8Array(bytes)],'synthetic.jpg',{type:'image/jpeg'});
  const processed=await window.preparePhoto(original);
  const display=await createImageBitmap(processed.display);
  const thumb=await createImageBitmap(processed.thumbnail);
  const out={originalBytes:original.size,displayBytes:processed.display.size,thumbnailBytes:processed.thumbnail.size,display:[display.width,display.height],thumbnail:[thumb.width,thumb.height],bytes:Array.from(new Uint8Array(await processed.display.arrayBuffer()))};
  const saved=window.createImageBitmap;window.createImageBitmap=async()=>{throw new Error('simulated decoder failure')};
  try {await window.preparePhoto(original)} catch {out.failurePreserved=original.size===bytes.length && (await original.arrayBuffer()).byteLength===bytes.length}
  window.createImageBitmap=saved;return out;
 },Array.from(source));
 assert.deepEqual(result.display,[80,120]);assert.deepEqual(result.thumbnail,[80,120]);assert.equal(result.failurePreserved,true);
 const meta=await sharp(Buffer.from(result.bytes)).metadata();assert.equal(meta.exif,undefined);delete result.bytes;
 await mkdir('.cache/photo-evidence',{recursive:true});await writeFile('.cache/photo-evidence/results.json',JSON.stringify(result,null,2));console.log(result);
 console.log('EXIF absent from processed display. GPS-specific fixture and human-face fidelity remain untested.');
} finally {await browser.close()}
