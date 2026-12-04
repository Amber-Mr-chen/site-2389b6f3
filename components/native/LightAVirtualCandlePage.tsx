import type { PageContent, PageSection } from "@/lib/content";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { paragraphs, renderCopy } from "@/lib/md-inline";
import { CandleToolWithWall } from "./tools/CandleToolWithWall";
import { GenericSection } from "./GenericSection";
import { SectionIcon } from "./SectionIcon";

type Props = { route: { path: string }; content: PageContent };

export function LightAVirtualCandlePage({ route, content }: Props) {
  const t = uiStringsFor("en");
  const faq = content.faq ?? [];

  const renderSection = (s: PageSection) => {
    if (s.id === "candle-tool") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            <p className="section-lede">{renderCopy(s.body)}</p>
            <ul className="quiet-list">
              {s.items?.map((it) => (
                <li key={it.title} className="quiet-card">
                  <SectionIcon title={it.title} />
                  <h3>{it.title}</h3>
                  <p>{renderCopy(it.body)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      );
    }
    if (s.id === "how-it-works") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            <p className="section-lede">{renderCopy(s.body)}</p>
            <ol className="steps-list">
              {s.steps?.map((st, i) => (
                <li key={st.title} className="step-item">
                  <span className="step-num" aria-hidden="true">{i + 1}</span>
                  <div>
                    <div className="step-head">
                      <SectionIcon title={st.title} />
                      <h3>{st.title}</h3>
                    </div>
                    <p>{renderCopy(st.body)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      );
    }
    if (s.id === "why-a-candle") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container ritual-row">
            <div className="ritual-prose">
              <h2>{s.title}</h2>
              {paragraphs(s.body).map((p, i) => (
                <p key={i}>{renderCopy(p)}</p>
              ))}
            </div>
            <figure className="ritual-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/lighting-candle-hands.png"
                alt="Hands cupped around a small lit candle in a dark room"
                loading="lazy"
              />
              <figcaption>The same intention, carried by a flame. Photo: Pexels.</figcaption>
            </figure>
          </div>
        </section>
      );
    }
    return <GenericSection key={s.id} s={s} />;
  };

  return (
    <div className="page page-candle">
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="hero">
          <div className="container hero-inner">
            <h1 className="hero-title">{content.h1}</h1>
            <p className="hero-lede">{renderCopy(content.heroText)}</p>
          </div>
        </section>

        <section className="container tool-row" aria-label={t.clLegend}>
          <CandleToolWithWall strings={t} wallLimit={12} />
        </section>

        {content.sections.map((s) => renderSection(s))}

        {faq.length > 0 && (
          <section id="faq" className="section">
            <div className="container">
              <h2>{t.clFaqHeading}</h2>
              <div className="faq-list">
                {faq.map((f) => (
                  <details key={f.question} className="faq-item">
                    <summary>{f.question}</summary>
                    <div className="faq-answer">
                      <p>{renderCopy(f.answer)}</p>
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="section section-closing">
          <div className="container closing-inner">
            <div className="closing-actions">
              <a className="btn btn-primary" href="#candle-lighter">{t.clSubmit}</a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter config={siteConfig} />
    </div>
  );
}
