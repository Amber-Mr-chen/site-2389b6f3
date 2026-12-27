// The preview-lab routes are plain Next pages under the root layout, which is
// only a fragment (PageRenderer owns <html>/<head> for the site's authored
// routes). Without a layout of their own Next emits its minimal <html> shell
// with no lang attribute, and the accessibility gate reports html-has-lang
// (serious) on every page here — the same hole app/not-found.tsx fixes for
// /404/. These drafts are English-only isolated review pages, so the document
// is emitted here with the site's language. globals.css is still hoisted into
// the head by the root layout's import, and each page's metadata export still
// applies, so nothing else about these routes changes.
import { siteConfig } from "@/lib/site-config";

function documentLanguage(raw: string): string {
  const value = (raw || "").trim();
  return /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(value) ? value : "en";
}

export default function PreviewLabLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={documentLanguage(siteConfig.language)}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>{children}</body>
    </html>
  );
}
