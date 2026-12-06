import { renderCopy } from "@/lib/md-inline";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { GenericSection } from "./GenericSection";
import { resolveHref } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

/** The create-a-memorial-page walkthrough: a member of the guide family
 *  (same header, footer, narrow hero, GenericSection body, FAQ and closing
 *  band as GuidePage), with its own FAQ heading string — GuidePage names the
 *  obituary guide's heading, which would be wrong on this page. */

// The route contract records when the guide was last revised
// (route.lastModified); the page shows it to the reader as a real <time>.
// Rendered from the ISO date by hand — no Date/locale — so the static export
// is byte-identical everywhere.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function longDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match || !match[1] || !match[2] || !match[3]) return iso;
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return iso;
  return `${month} ${Number(match[3])}, ${match[1]}`;
}

export function MemorialGuidePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  return (
    <>
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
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
                <h2>{t.mpFaqHeading}</h2>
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
