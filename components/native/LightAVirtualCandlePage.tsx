import { withLinks } from "./parts";
// Light a virtual candle: the candle stage and the wall are the first
// screen's subject — one dark, quiet band that carries the ritual — with the
// page's sections beneath and the FAQ last.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { resolveHref } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import VirtualCandle from "@/components/site/VirtualCandle";
import { Container } from "@/components/Layout";
import { BodySection } from "./CreateAMemorialPagePage";

export default function LightAVirtualCandlePage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  return (
    <main id="main">
      <section className="band band-dark candle-band">
        <Container>
          <div className="page-head page-head-light">
            <h1>{content.h1}</h1>
            <p className="lede">{withLinks(content.heroText)}</p>
            <div className="cta-row">
              {content.ctas.map((cta) => (
                <a key={cta.href} className={cta.primary ? "btn btn-primary" : "btn btn-secondary"} href={resolveHref(cta.href, config.routes)}>
                  {cta.label}
                </a>
              ))}
            </div>
          </div>
          <div id="candle-tool">
            <VirtualCandle strings={t} />
          </div>
        </Container>
      </section>
      {content.sections.map((s) => (
        <BodySection key={s.id} s={s} routes={config.routes} />
      ))}
      {content.faq?.length ? (
        <section className="band">
          <Container>
            <h2>{t.faqHeading}</h2>
            <dl className="faq-list">
              {content.faq.map((entry) => (
                <div key={entry.question} className="faq-item">
                  <dt>{entry.question}</dt>
                  <dd>{withLinks(entry.answer)}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </section>
      ) : null}
      <section className="band band-warm">
        <Container>
          <div className="closing">
            <h2>{t.toolClosingHeading}</h2>
            <p>{t.toolClosingBody}</p>
            <a className="btn btn-primary" href="#candle-tool">
              {t.vcClosingCta}
            </a>
          </div>
        </Container>
      </section>
    </main>
  );
}
