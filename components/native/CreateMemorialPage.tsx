// Create a Memorial Page: the dedicated builder page. The builder runs the
// first screen; the sections walk what you get, the steps, tips, and what
// happens after publish.

import { FaqSection, ClosingSection, Rich, withLinks, CtaLink } from "@/components/native/parts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PaywallOffer } from "@/components/Paywall";
import type { PageContent, PageSection, SiteConfig } from "@/lib/content";
import MemorialBuilder from "./tools/MemorialBuilder";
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

export default function CreateMemorialPage({ content, config }: Props) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];

  const offer: PaywallOffer = {
    id: "tribute",
    tierId: "tribute",
    button: t.mbLimitTributeButton,
    terms: t.mbLimitCompareLegacy,
    href: "/api/pay/checkout?plan=tribute",
  };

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

        <section className="band" id="builder-tool-band">
          <MemorialBuilder t={t} offer={offer} id="builder-tool-page" />
        </section>

        {sections.map((section, index) => (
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
          body="Prepare the details you want visitors to see, then create the page in the builder above. Save the management link separately; anyone receiving the visitor link, including a forwarded link, can open an unlisted page."
          cta={t.mbClosingCta}
          href="#builder-tool-page"
        />
      </main>
    </>
  );
}
