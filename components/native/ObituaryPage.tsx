// Online Obituary Writer: the drafting page. The writer is the first screen's
// main object; the sections answer how it works, what free vs cloud drafting
// gives, and what the draft includes.

import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { FaqSection, ClosingSection, Rich, withLinks, CtaLink } from "@/components/native/parts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PaywallOffer } from "@/components/Paywall";
import type { PageContent, SiteConfig } from "@/lib/content";
import type { PageSection } from "@/lib/content";
import ObituaryWriter from "./tools/ObituaryWriter";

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

export default function ObituaryPage({ content, config }: Props) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const [toolSection, ...rest] = sections;

  const offer: PaywallOffer = {
    id: "tribute",
    tierId: "tribute",
    button: t.mbLimitTributeButton,
    terms: t.mbLimitCompareLegacy,
    href: "/api/pay/checkout?plan=tribute",
  };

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

        <section className="band" id="writer-tool">
          <div className="section-grid section-grid-tool-first">
            <ObituaryWriter t={t} offer={offer} id="writer-tool" />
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
          body={t.owClosingBody}
          cta={t.owClosingCta}
          href="#writer-tool"
        />
      </main>
      <SiteFooter />
    </>
  );
}
