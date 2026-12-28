import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Container } from "@/components/Layout";

export const metadata: Metadata = {
  title: "Still-life image review — isolated draft",
  robots: { index: false, follow: false },
};

type ReviewImage = {
  file: string;
  sha256: string;
  bytes: number;
  title: string;
  creator: string;
  license: string;
  licenseUrl: string;
  verifyAt: string;
  imageUrl: string;
  source: string;
};
type Manifest = {
  standard: string;
  generatedAt: string;
  source: string;
  count: number;
  images: ReviewImage[];
};

export default async function Page() {
  const manifest: Manifest = JSON.parse(
    await readFile(path.join(process.cwd(), "public/preview/pd-still-life/manifest.json"), "utf8"),
  );
  return (
    <main>
      <Container>
        <nav aria-label="Draft review">
          <a href="/preview-lab/">Back to preview lab</a>
        </nav>
      <h1>Still-life image review — isolated draft</h1>
      <p>
        Isolated owner review set. Nothing here is published or wired into any production page: the
        standard for site imagery is public-domain still-life photography, verifiable one by one,
        and this page exists so each image and its provenance can be checked before anything is
        approved. Public site pages are unchanged.
      </p>
      <p>
        {manifest.count} images, generated {manifest.generatedAt.slice(0, 10)} from {manifest.source}. Every
        image is licensed CC0 or Public Domain Mark; open the source page next to each image to
        verify the license and the description yourself. sha256 and file size are recorded so what
        is reviewed is exactly what would ship.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.5rem" }}>
        {manifest.images.map(img => (
          <figure key={img.file} style={{ margin: 0 }}>
            <img
              src={`/preview/pd-still-life/${img.file}`}
              alt={`${img.title} — public-domain still-life photograph by ${img.creator}`}
              style={{ width: "100%", height: "auto", display: "block" }}
              loading="lazy"
            />
            <figcaption style={{ fontSize: "0.9rem", lineHeight: 1.5 }}>
              <strong>{img.title}</strong>
              <br />
              {img.creator} · {img.license} (<a href={img.licenseUrl}>license text</a>)
              <br />
              <a href={img.verifyAt}>Verify on the source page</a>
              <br />
              {img.file} · {Math.round(img.bytes / 1024)} KB · sha256 {img.sha256.slice(0, 12)}…
            </figcaption>
          </figure>
        ))}
      </div>
      <h2>Asset list</h2>
      <div className="ss-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">File</th>
              <th scope="col">Title</th>
              <th scope="col">Creator</th>
              <th scope="col">License</th>
              <th scope="col">Source page</th>
            </tr>
          </thead>
          <tbody>
            {manifest.images.map(img => (
              <tr key={img.file}>
                <td>{img.file}</td>
                <td>{img.title}</td>
                <td>{img.creator}</td>
                <td>{img.license}</td>
                <td>
                  <a href={img.verifyAt}>verify</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </Container>
    </main>
  );
}
