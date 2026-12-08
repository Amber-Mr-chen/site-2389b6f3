// Light a Virtual Candle: the ritual page. The candle tool is the first
// screen's main object; the prose beside it answers why light one, and the
// sections below answer when, and how a candle joins a memorial page.

import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { FaqSection, ClosingSection, Rich, withLinks, CtaLink } from "@/components/native/parts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection, SiteConfig } from "@/lib/content";
import CandleLighter from "./tools/CandleLighter";

type Props = { route: unknown; content: PageContent; config: SiteConfig };

function SectionText({ section }: { section: PageSection }) {
  return (
    <>
      <h2>{section.title}</h2>
      <div className="prose"><Rich text={section.body} /></div>
      {section.steps?.length ? (
        <ol className="step-list">
          {section.steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p><Rich text={step.body} /></p>
            </li>
          ))}
        </ol>
      ) : null}
      {section.items?.length ? (
        <div className="point-grid">
          {section.items.map((item) => (
            <div key={item.title} className="point">
              <h3>{item.title}</h3>
              <p><Rich text={item.body} /></p>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}

function SectionFigure({ section }: { section: PageSection }) {
  if (!section.image) return null;
  return (
    <figure className="section-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={section.image.src} alt={section.image.alt} loading="lazy" />
      <figcaption>
        {section.image.credit ? (
          <a href={section.image.sourceUrl} rel="noopener">{section.image.credit}</a>
        ) : null}
      </figcaption>
    </figure>
  );
}

export default function CandlePage({ content, config }: Props) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const [toolSection, ...rest] = sections;

  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="band hero-band">
          <div className="hero-copy hero-copy-narrow">
            <h1>{content.h1}</h1>
            <p className="lede">{withLinks(content.heroText)}</p>
            {content.ctas?.length ? (
              <div className="cta-row">
                {content.ctas.map((cta) => (
                  <CtaLink key={cta.label} cta={cta} config={config} />
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="band" id="candle-tool">
          <div className="section-grid section-grid-tool-first">
            <CandleLighter t={t} id="candle-tool" />
            <div className="prose-col">
              <h2>{toolSection?.title}</h2>
              <div className="prose">{toolSection ? <Rich text={toolSection.body} /> : null}</div>
            </div>
          </div>
        </section>

        {rest.map((section, index) => (
          <section className={index % 2 === 0 ? "band band-warm" : "band"} key={section.id} id={section.id}>
            <div className={section.image ? "section-grid" : undefined}>
              <SectionText section={section} />
              <SectionFigure section={section} />
            </div>
          </section>
        ))}

        {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}

        <ClosingSection
          config={config}
          heading={t.toolClosingHeading}
          body={t.vcClosingBody}
          cta={t.vcClosingCta}
          href="#candle-tool"
        />
      </main>
      <SiteFooter />
    </>
  );
}
