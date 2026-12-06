import { renderCopy } from "@/lib/md-inline";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { GenericSection } from "./GenericSection";
import { resolveHref } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

/** The memorial-website-templates landing page: a document page in the same
 *  family as the obituary guide and the memorial-websites comparison — same
 *  header, footer, narrow hero, GenericSection body (the layout gallery and
 *  the how-to-choose cards), FAQ and closing band, with no tool of its own.
 *  Every word is the frozen copy in content/memorial-website-templates.json,
 *  rendered as it is. */

// The route contract records when the page was last revised
// (route.lastModified); the page shows it to the reader as a real <time>.
// Rendered from the ISO date by hand — no Date/locale — so the static export
// is byte-identical everywhere. (Same rule as GuidePage.)
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function longDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match || !match[1] || !match[2] || !match[3]) return iso;
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return iso;
  return `${month} ${Number(match[3])}, ${match[1]}`;
}

export function TemplatesPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  return (
    <>
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="doc-page">
        <div className="hero">
          <div className="container narrow">
            <h1>{content.h1}</h1>
            <p className="lede">{renderCopy(content.heroText)}</p>
            {route.lastModified ? (
              <p className="page-updated">
                Last updated: <time dateTime={route.lastModified}>{longDate(route.lastModified)}</time>
              </p>
            ) : null}
          </div>
        </div>
        {sections.map((s, i) => (
          <GenericSection key={s.id} s={s} className={i % 2 === 1 ? "section alt" : "section"} />
        ))}
        <div className="closing-band">
          <div className="container">
            {content.faq && content.faq.length > 0 ? (
              <div className="faq-list">
                <h2>{t.faqHeading}</h2>
                {content.faq.map((item) => (
                  <div key={item.question}>
                    <h3>{item.question}</h3>
                    <p>{renderCopy(item.answer)}</p>
                  </div>
                ))}
              </div>
            ) : null}
            <p style={{ marginTop: 28 }}>
              {content.ctas.map((cta) => (
                <a key={cta.label} className={cta.primary ? "btn btn-primary" : "btn btn-quiet"} href={resolveHref(cta.href, config.routes)}>
                  {cta.label}
                </a>
              ))}
            </p>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
