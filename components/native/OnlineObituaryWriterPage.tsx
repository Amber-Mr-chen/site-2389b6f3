import type { PageContent, PageSection } from "@/lib/content";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderCopy } from "@/lib/md-inline";
import { ObituaryWriter } from "./tools/ObituaryWriter";
import { GenericSection } from "./GenericSection";

type Props = { route: { path: string }; content: PageContent };

export function OnlineObituaryWriterPage({ route, content }: Props) {
  const t = uiStringsFor("en");
  const faq = content.faq ?? [];
  const secondaryCta = content.ctas?.find((c) => !c.primary);

  const renderSection = (s: PageSection) => {
    if (s.id === "writer-tool") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            <p className="section-lede">{renderCopy(s.body)}</p>
            <ul className="quiet-list">
              {s.items?.map((it) => (
                <li key={it.title} className="quiet-card">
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
        <section key={s.id} id={s.id} className="section section-toned">
          <div className="container">
            <h2>{s.title}</h2>
            <p className="section-lede">{renderCopy(s.body)}</p>
            <ol className="steps-list">
              {s.steps?.map((st, i) => (
                <li key={st.title} className="step-item">
                  <span className="step-num" aria-hidden="true">{i + 1}</span>
                  <div>
                    <h3>{st.title}</h3>
                    <p>{renderCopy(st.body)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      );
    }
    return <GenericSection key={s.id} s={s} />;
  };

  return (
    <div className="page page-obituary">
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="hero">
          <div className="container hero-inner">
            <h1 className="hero-title">{content.h1}</h1>
            <p className="hero-lede">{renderCopy(content.heroText)}</p>
          </div>
        </section>

        <section className="container tool-solo" aria-label={t.owLegend}>
          <ObituaryWriter strings={t} />
        </section>

        {content.sections.map((s) => renderSection(s))}

        {faq.length > 0 && (
          <section id="faq" className="section">
            <div className="container">
              <h2>{t.owFaqHeading}</h2>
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
              <a className="btn btn-primary" href="#obituary-writer">{t.owSubmit}</a>
              {secondaryCta ? (
                <Link className="quiet-action" href={secondaryCta.href}>{secondaryCta.label}</Link>
              ) : null}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter config={siteConfig} />
    </div>
  );
}
