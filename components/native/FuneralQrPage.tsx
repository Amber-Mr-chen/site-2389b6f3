// Funeral QR Code: the print tool page. The QR maker is the first screen's
// main object; the sections answer what it is, how it works, where codes get
// used, and how to start the page behind the code.

import { FaqSection, ClosingSection, Rich, withLinks, CtaLink } from "@/components/native/parts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection, SiteConfig } from "@/lib/content";
import FuneralQr from "./tools/FuneralQr";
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

export default function FuneralQrPage({ content, config }: Props) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];

  return (
    <>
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

        <section className="band" id="qr-tool-band">
          <div className="section-grid section-grid-tool-first">
            <FuneralQr t={t} id="qr-tool" />
            <div className="prose-col">
              <h2>{sections[0]?.title}</h2>
              <div className="prose">{sections[0] ? <Rich text={sections[0].body} /> : null}</div>
            </div>
          </div>
        </section>

        {sections.slice(1).map((section, index) => (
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
          body={t.qrClosingBody}
          cta={t.qrClosingCta}
          href="#qr-tool"
        />
      </main>
    </>
  );
}
