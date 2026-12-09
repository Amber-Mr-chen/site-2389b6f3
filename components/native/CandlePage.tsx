// Light a Virtual Candle: the ritual page. The candle tool is the first
// screen's main object; the prose beside it answers why light one, and the
// sections below answer when, and how a candle joins a memorial page.

import { FaqSection, ClosingSection, Rich, withLinks, CtaLink } from "@/components/native/parts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection, SiteConfig } from "@/lib/content";
import CandleLighter from "./tools/CandleLighter";
import { imageSize } from "@/lib/image-sizes";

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
              <Rich text={step.body} />
            </li>
          ))}
        </ol>
      ) : null}
      {section.items?.length ? (
        <div className="point-grid">
          {section.items.map((item) => (
            <div key={item.title} className="point">
              <h3>{item.title}</h3>
              <Rich text={item.body} />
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
      <img src={section.image.src} alt={section.image.alt} width={imageSize(section.image.src).width} height={imageSize(section.image.src).height} loading="lazy" />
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
      <main id="main">
        <section className="band hero-band hero-band-tight">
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
          {toolSection?.items?.length ? (
            <table className="draft-table">
              <thead>
                <tr><th scope="col">What the candle gives you</th><th scope="col">How it works</th></tr>
              </thead>
              <tbody>
                {toolSection.items.map((item) => (
                  <tr key={item.title}>
                    <th scope="row">{item.title}</th>
                    <td><Rich text={item.body} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </section>

        {rest.map((section, index) => (
          <section className={index % 2 === 0 ? "band band-warm" : "band"} key={section.id} id={section.id}>
            <div className={section.image ? "section-grid" : undefined}>
              <SectionText section={section} />
              <SectionFigure section={section} />
            </div>
          </section>
        ))}

        {content.faq?.length ? <FaqSection faq={content.faq} config={config} image={content.faqImage} /> : null}

        <ClosingSection
          config={config}
          heading={t.toolClosingHeading}
          body={t.vcClosingBody}
          cta={t.vcClosingCta}
          href="#candle-tool"
        />
      </main>
    </>
  );
}
