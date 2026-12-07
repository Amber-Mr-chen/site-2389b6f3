import { withLinks } from "./parts";
// Online obituary writer: the writer fills the first screen on a paper-toned
// panel, then the sections walk a family through the draft, with the FAQ and
// a close back at the writer.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { resolveHref } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import ObituaryWriter from "@/components/site/ObituaryWriter";
import { Container } from "@/components/Layout";
import { BodySection } from "./CreateAMemorialPagePage";

export default function OnlineObituaryWriterPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  return (
    <main id="main">
      <Container>
        <div className="page-head">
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
        <div id="writer-tool">
          <ObituaryWriter strings={t} />
        </div>
      </Container>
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
            <a className="btn btn-primary" href="#writer-tool">
              {t.owClosingCta}
            </a>
          </div>
        </Container>
      </section>
    </main>
  );
}
