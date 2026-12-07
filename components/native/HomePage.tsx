// The home page: the builder is the first screen, the candle strip breathes
// beneath it, then the page's own sections in the approved order, ending back
// at the builder.
import type { PageContent, PageSection, Route, SiteConfig } from "@/lib/content";
import { resolveHref } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import MemorialBuilder from "@/components/site/MemorialBuilder";
import VirtualCandle from "@/components/site/VirtualCandle";
import ObituaryWriter from "@/components/site/ObituaryWriter";
import QrGenerator from "@/components/site/QrGenerator";
import ContactForm from "@/components/site/ContactForm";
import { withLinks } from "./parts";
import CandleStrip from "@/components/site/CandleStrip";
import { Container } from "@/components/Layout";

export default function HomePage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const section = (id: string) => content.sections.find((s) => s.id === id);
  const builder = section("builder");
  const how = section("how-it-works");
  const ritual = section("candle-ritual");
  const why = section("why-us");

  return (
    <main id="main">
      <Container>
        <div className="home-hero">
          <div className="home-hero-copy">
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
          <div className="home-hero-tool" id="builder-tool">
            <MemorialBuilder strings={t} />
          </div>
        </div>
      </Container>

      <section className="band band-warm" aria-label={t.vcWallHeading}>
        <Container>
          <CandleStrip strings={t} moreLabel={t.homeStripMore} />
        </Container>
      </section>

      {builder ? <PartsSection s={builder} routes={config.routes} /> : null}
      {how ? <StepsSection s={how} routes={config.routes} /> : null}
      {ritual ? <RitualSection s={ritual} routes={config.routes} /> : null}
      {why ? <WhySection s={why} routes={config.routes} /> : null}

      <section className="band band-warm" id="more-tools">
        <Container>
          <h2>{t.homeMoreHeading}</h2>
          <p className="lede">{t.homeMoreBody}</p>
          <div className="more-tools-grid">
            <ObituaryWriter strings={t} />
            <VirtualCandle strings={t} />
            <QrGenerator strings={t} />
            <ContactForm strings={t} />
          </div>
        </Container>
      </section>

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

function Rich({ text, routes }: { text: string; routes: Route[] }) {
  // Approved copy carries [label](/href/) links; render them as anchors.
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!m) return <span key={i}>{part}</span>;
        return (
          <a key={i} href={resolveHref(m[2], routes)}>
            {m[1]}
          </a>
        );
      })}
    </>
  );
}

function PartsSection({ s, routes }: { s: PageSection; routes: Route[] }) {
  return (
    <section className="band" id={s.id}>
      <Container>
        <div className="split">
          <div>
            <h2>{s.title}</h2>
            <p className="lede">{withLinks(s.body)}</p>
            <ul className="point-list">
              {(s.items ?? []).map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>
                    <Rich text={item.body} routes={routes} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
          {s.image ? (
            <figure className="side-figure">
              <img src={s.image.src} alt={s.image.alt} loading="lazy" />
              <figcaption>{s.image.alt}</figcaption>
            </figure>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

function StepsSection({ s, routes }: { s: PageSection; routes: Route[] }) {
  return (
    <section className="band" id={s.id}>
      <Container>
        <h2>{s.title}</h2>
        <p className="lede">{withLinks(s.body)}</p>
        <div className="split">
          <ol className="step-list">
            {(s.steps ?? []).map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>
                  <Rich text={step.body} routes={routes} />
                </p>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}

function RitualSection({ s, routes }: { s: PageSection; routes: Route[] }) {
  return (
    <section className="band band-warm" id={s.id}>
      <Container>
        <div className="split">
          <div>
            <h2>{s.title}</h2>
            <p className="lede">{withLinks(s.body)}</p>
            <ul className="point-list">
              {(s.items ?? []).map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>
                    <Rich text={item.body} routes={routes} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
          {s.image ? (
            <figure className="side-figure">
              <img src={s.image.src} alt={s.image.alt} loading="lazy" />
              <figcaption>{s.image.caption ?? s.image.alt}</figcaption>
            </figure>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

function WhySection({ s, routes }: { s: PageSection; routes: Route[] }) {
  const table = s.table;
  return (
    <section className="band" id={s.id}>
      <Container>
        <h2>{s.title}</h2>
        <p className="lede">{withLinks(s.body)}</p>
        <ul className="point-list point-cols">
          {(s.items ?? []).map((item) => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>
                <Rich text={item.body} routes={routes} />
              </p>
            </li>
          ))}
        </ul>
        {table ? (
          <div className="table-wrap">
            <table className="compare-table">
              <caption>{table.caption}</caption>
              <thead>
                <tr>
                  {table.columns.map((col) => (
                    <th key={col} scope="col">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row.cells[0]}>
                    {row.cells.map((cell, i) => (
                      <td key={i} data-label={table.columns[i]}>
                        {i === 0 && row.sourceUrl ? <a href={row.sourceUrl}>{cell}</a> : cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {table.lastCheckedAt ? (
              <p className="table-note">
                Checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time> on each company&apos;s own pricing page.
              </p>
            ) : null}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
