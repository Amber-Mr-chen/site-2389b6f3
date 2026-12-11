// Online Obituary Writer: the drafting page. The writer is the first screen's
// main object; the sections answer how it works, what free vs cloud drafting
// gives, and what the draft includes.

import { FaqSection, ClosingSection, Rich, withLinks, CtaLink } from "@/components/native/parts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PaywallOffer } from "@/components/Paywall";
import type { PageContent, SiteConfig } from "@/lib/content";
import type { PageSection } from "@/lib/content";
import ObituaryWriter from "./tools/ObituaryWriter";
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
      {section.items?.length && section.id === "what-draft-includes" ? (
        <table className="draft-table">
          <thead>
            <tr><th scope="col">Part of the obituary</th><th scope="col">What it holds</th></tr>
          </thead>
          <tbody>
            {section.items.map((item) => (
              <tr key={item.title}>
                <th scope="row">{item.title}</th>
                <td><Rich text={item.body} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : section.items?.length ? (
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
      <main id="main">
        <section className="band hero-band hero-band-tight">
          <div className="hero-copy hero-copy-narrow">
            <h1>{content.h1}</h1>
            <p className="lede">{withLinks(content.heroText)}</p>

          </div>
        </section>

        <section className="band" id="writer-tool">
          <div className="section-grid section-grid-tool-first">
            <ObituaryWriter t={t} offer={offer} id="writer-tool" />
            <div className="prose-col">
              <h2>{toolSection?.title}</h2>
            {content.ctas?.length ? (
              <div className="cta-row">
                {content.ctas.map((cta) => (
                  <CtaLink key={cta.label} cta={cta} config={config} />
                ))}
              </div>
            ) : null}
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

        {content.faq?.length ? <FaqSection faq={content.faq} config={config} image={content.faqImage} /> : null}

        <ClosingSection
          config={config}
          heading={t.toolClosingHeading}
          body={t.owClosingBody}
          cta={t.owClosingCta}
          href="#writer-tool"
        />
      </main>
    </>
  );
}
