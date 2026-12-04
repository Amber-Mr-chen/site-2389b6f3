import type { PageContent } from "@/lib/content";

type Props = { route: { path: string }; content: PageContent };
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { paragraphs, renderCopy } from "@/lib/md-inline";
import { MemorialBuilder } from "./tools/MemorialBuilder";
import { CandleWall } from "./tools/CandleWall";
import { CondolenceForm } from "./tools/CondolenceForm";
import { CandleLighter } from "./tools/CandleLighter";
import { ObituaryWriter } from "./tools/ObituaryWriter";
import { ContactForm } from "./tools/ContactForm";
import { SectionIcon } from "./SectionIcon";


export function HomePage({ route, content }: Props) {
  const t = uiStringsFor("en");
  const faq = content.faq ?? [];

  const faqBlock = (
    <section id="faq" className="section">
      <div className="container">
        <h2>{t.faqHeading}</h2>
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
  );

  return (
    <div className="page page-home">
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="hero">
          <div className="container hero-inner">
            <h1 className="hero-title">{content.h1}</h1>
            <p className="hero-lede">{renderCopy(content.heroText)}</p>
          </div>
        </section>

        <section className="container tool-row" aria-label={t.mbLegend}>
          <MemorialBuilder strings={t} />
          <div className="tool-under">
            <CandleWall
              heading={t.cwLabel}
              countTemplate={t.cwCount}
              emptyLine={t.cwEmpty}
              errorLine={t.cwError}
              limit={8}
            />
            <Link className="wall-link" href="/light-a-virtual-candle/">
              {t.cwLightYours}
            </Link>
          </div>
        </section>
        <div className="section">
          <div className="container">
            <CandleLighter strings={t} />
          </div>
        </div>
        <div className="section">
          <div className="container">
            <ObituaryWriter strings={t} />
          </div>
        </div>
        <div className="section">
          <div className="container">
            <ContactForm strings={t} />
          </div>
        </div>

        {content.sections.map((s) => {
          if (s.id === "builder") {
            return (
              <section key={s.id} id={s.id} className="section section-toned">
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
          if (s.id === "candle-ritual") {
            return (
              <section key={s.id} id={s.id} className="section section-toned">
                <div className="container guestbook-demo">
                  <div className="guestbook-prose">
                    <h2>{s.title}</h2>
                    {paragraphs(s.body).map((p, i) => (
                      <p key={i}>{renderCopy(p)}</p>
                    ))}
                    <Link className="quiet-action" href="/light-a-virtual-candle/">
                      {t.cwLightYours}
                    </Link>
                  </div>
                  <CondolenceForm strings={t} />
                </div>
              </section>
            );
          }
          if (s.id === "why-us") {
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
          if (s.id === "start") {
            return (
              <section key={s.id} id={s.id} className="section section-closing">
                <div className="container closing-inner">
                  <h2>{s.title}</h2>
                  <p className="section-lede">{renderCopy(s.body)}</p>
                  <div className="closing-actions">
                    <a className="btn btn-primary" href="#memorial-builder">{t.mbSubmit}</a>
                    <Link className="quiet-action" href="/light-a-virtual-candle/">
                      {t.cwLightYours}
                    </Link>
                  </div>
                </div>
              </section>
            );
          }
          return (
            <section key={s.id} id={s.id} className="section">
              <div className="container">
                <h2>{s.title}</h2>
                {paragraphs(s.body).map((p, i) => (
                  <p key={i}>{renderCopy(p)}</p>
                ))}
              </div>
            </section>
          );
        }).flatMap((node, i, arr) => {
          // The FAQ sits between the last argument section and the close.
          const prev = content.sections[i - 1];
          return prev && prev.id === "why-us" ? [faqBlock, node] : [node];
        })}
      </main>
      <SiteFooter config={siteConfig} />
    </div>
  );
}
