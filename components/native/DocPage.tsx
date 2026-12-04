import { renderCopy } from "@/lib/md-inline";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { GenericSection } from "./GenericSection";
import { resolveHref } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

/** Shared page body for the single-column document pages: about and the
 *  legal policies. Sections render in content order, the FAQ (if any) below,
 *  and the page closes on the content's own call to action. */
export function DocPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const hasFaq = (content.faq ?? []).length > 0;
  return (
    <>
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero">
          <div className="container narrow">
            <h1>{content.h1}</h1>
            <p className="lede">{renderCopy(content.heroText)}</p>
          </div>
        </div>
        {(content.sections ?? []).map((s, i) => (
          <GenericSection key={s.id} s={s} className={i % 2 === 1 ? "section alt" : "section"} />
        ))}
        {hasFaq ? (
          <section className="section">
            <div className="container narrow">
              <h2>{t.faqHeading}</h2>
              <div className="faq-list">
                {content.faq!.map((item) => (
                  <div key={item.question}>
                    <h3>{item.question}</h3>
                    <p>{renderCopy(item.answer)}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}
        {content.ctas.length > 0 ? (
          <div className="closing-band">
            <div className="container">
              <p>
                {content.ctas.map((cta) => (
                  <a key={cta.label} className={cta.primary ? "btn btn-primary" : "btn btn-quiet"} href={resolveHref(cta.href, config.routes)}>
                    {cta.label}
                  </a>
                ))}
              </p>
            </div>
          </div>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
