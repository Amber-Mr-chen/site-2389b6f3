import { renderCopy } from "@/lib/md-inline";
import { ObituaryWriter } from "./tools/ObituaryWriter";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { GenericSection } from "./GenericSection";
import { resolveHref } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

export function ObituaryPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero">
          <div className="container">
            <h1>{content.h1}</h1>
            <p className="lede">{renderCopy(content.heroText)}</p>
            <ObituaryWriter strings={t} />
          </div>
        </div>
        {(content.sections ?? []).map((s, i) => (
          <GenericSection key={s.id} s={s} className={i % 2 === 1 ? "section alt" : "section"} />
        ))}
        <div className="closing-band">
          <div className="container">
            <p className="related-links">
              Deciding what a free memorial site should give you? Read <a href="/free-online-memorial-websites/">Free Online Memorial Websites, Compared</a> — the facts in one table. Written the draft and need somewhere to put it? <a href="/create-a-memorial-page/">How to Create an Online Memorial Page</a> walks through building the free page it belongs on.
            </p>
            {content.faq && content.faq.length > 0 ? (
              <div className="faq-list">
                <h2>{t.owFaqHeading}</h2>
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
