// Create a memorial page: the builder fills the first screen, then the
// page's own sections (how it works, what's included, cost) and the FAQ,
// closing back at the builder.
import type { PageContent, PageSection, Route, SiteConfig } from "@/lib/content";
import { resolveHref } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import MemorialBuilder from "@/components/site/MemorialBuilder";
import { withLinks } from "./parts";
import { Container } from "@/components/Layout";

export default function CreateAMemorialPagePage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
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
        <div id="builder-tool">
          <MemorialBuilder strings={t} />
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
            <a className="btn btn-primary" href="#builder-tool">
              {t.mbClosingCta}
            </a>
          </div>
        </Container>
      </section>
    </main>
  );
}

export function BodySection({ s, routes, warm }: { s: PageSection; routes: Route[]; warm?: boolean }) {
  return (
    <section className={warm ? "band band-warm" : "band"} id={s.id}>
      <Container>
        <div className="split">
          <div>
            <h2>{s.title}</h2>
            <p className="lede">{withLinks(s.body)}</p>
            {s.steps?.length ? (
              <ol className="step-list">
                {s.steps.map((step) => (
                  <li key={step.title}>
                    <h3>{step.title}</h3>
                    <p>{withLinks(step.body)}</p>
                  </li>
                ))}
              </ol>
            ) : null}
            {s.items?.length ? (
              <ul className="point-list">
                {s.items.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{withLinks(item.body)}</p>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {s.image ? (
            <figure className="side-figure">
              <img src={s.image.src} alt={s.image.alt} loading="lazy" />
              {s.image.caption ? <figcaption>{s.image.caption}</figcaption> : null}
            </figure>
          ) : null}
        </div>
        {s.table ? (
          <div className="table-wrap">
            <table className="compare-table">
              <caption>{s.table.caption}</caption>
              <thead>
                <tr>
                  {s.table.columns.map((col) => (
                    <th key={col} scope="col">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.table.rows.map((row) => (
                  <tr key={row.cells[0]}>
                    {row.cells.map((cell, i) => (
                      <td key={i} data-label={s.table!.columns[i]}>
                        {i === 0 && row.sourceUrl ? <a href={row.sourceUrl}>{cell}</a> : cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {s.table.lastCheckedAt ? (
              <p className="table-note">
                Checked <time dateTime={s.table.lastCheckedAt}>{s.table.lastCheckedAt}</time>.
              </p>
            ) : null}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
