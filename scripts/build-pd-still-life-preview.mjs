// B2 (orq_r1ewzhv2cx): the owner's final image standard — only images that can
// be verified one by one as public-domain (CC0 / public domain mark) still-life
// photography. This script builds the isolated review set: it queries the
// Openverse API restricted to license cc0,pdm, keeps photographic still lifes,
// downloads each file, hashes it and writes
// public/preview/pd-still-life/manifest.json with per-image provenance (title,
// creator, license, and the source page where the license can be verified) so
// the owner can check every image one by one before anything is published
// (B1: isolated preview + asset list, no publication). Run by hand; it is not
// part of the build.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT_DIR = path.resolve("public/preview/pd-still-life");
const TARGET = 8;
const QUERIES = [
  "still life flowers photograph",
  "still life fruit photograph",
  "still life photography table",
];
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "everlight-review-builder/1.0" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const seen = new Set();
  const candidates = [];
  for (const q of QUERIES) {
    const url =
      "https://api.openverse.org/v1/images/?license=cc0,pdm&size=large&peer_reviewed=false&page_size=20&q=" +
      encodeURIComponent(q);
    let page;
    try {
      page = await getJson(url);
    } catch (err) {
      console.log(`query "${q}": failed (${err.message})`);
      continue;
    }
    for (const item of page.results || []) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      const ext = (item.filetype || "").toLowerCase();
      if (ext && ext !== "jpeg" && ext !== "jpg" && ext !== "png") continue;
      if (item.category && item.category !== "photograph") continue;
      candidates.push(item);
    }
    console.log(`query "${q}": ${candidates.length} candidates so far`);
    await sleep(1000);
  }

  const images = [];
  for (const item of candidates) {
    if (images.length >= TARGET) break;
    const ext = item.filetype === "png" ? "png" : "jpg";
    const file = `pd-${images.length + 1}-${item.id.slice(0, 8)}.${ext}`;
    try {
      const bin = await fetch(item.url, { headers: { "User-Agent": "everlight-review-builder/1.0" } });
      if (!bin.ok) {
        console.log(`! download ${bin.status} for ${item.id}`);
        continue;
      }
      const buf = Buffer.from(await bin.arrayBuffer());
      if (buf.length < 20000) {
        console.log(`! too small (${buf.length}b) for ${item.id}`);
        continue;
      }
      await writeFile(path.join(OUT_DIR, file), buf);
      images.push({
        file,
        sha256: createHash("sha256").update(buf).digest("hex"),
        bytes: buf.length,
        title: item.title || "Untitled",
        creator: item.creator || "Unknown",
        license: `${item.license.toUpperCase()} ${item.license_version || ""}`.trim(),
        licenseUrl:
          item.license === "cc0"
            ? "https://creativecommons.org/publicdomain/zero/1.0/"
            : "https://creativecommons.org/publicdomain/mark/1.0/",
        verifyAt: item.foreign_landing_url,
        imageUrl: item.url,
        source: item.source,
      });
      console.log(`+ ${file} — ${(item.title || "Untitled").slice(0, 70)} [${item.license}]`);
    } catch (err) {
      console.log(`! download failed for ${item.id}: ${err.message}`);
    }
    await sleep(800);
  }

  const manifest = {
    standard:
      "Owner final image standard (orq_r1ewzhv2cx): every image is public-domain still-life photography, verifiable one by one — license CC0 or Public Domain Mark, checked on the source page listed in verifyAt. Nothing here is published; this set exists for isolated owner review.",
    generatedAt: new Date().toISOString(),
    source: "Openverse API (aggregator; license cc0/pdm only)",
    count: images.length,
    images,
  };
  await writeFile(path.join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(`manifest: ${images.length} images in ${OUT_DIR}/manifest.json`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
