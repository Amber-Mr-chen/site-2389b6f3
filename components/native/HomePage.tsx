// The home page: the memorial builder is the first screen. A stranger lands,
// reads one sentence, and can publish a page from the same view.

import { FaqSection, ClosingSection, Rich, withLinks, CtaLink } from "@/components/native/parts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PaywallOffer } from "@/components/Paywall";
import type { Route } from "@/lib/site-config";
import type { PageContent, SiteConfig } from "@/lib/content";
import MemorialBuilder from "./tools/MemorialBuilder";
import CandleLighter from "./tools/CandleLighter";
import { imageSize } from "@/lib/image-sizes";

type Props = { route: Route; content: PageContent; config: SiteConfig };

export default function HomePage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language);
  const offer: PaywallOffer = {
    id: "tribute",
    tierId: "tribute",
    button: t.mbLimitTributeButton,
    terms: t.mbLimitCompareLegacy,
    href: "/api/pay/checkout?plan=tribute",
  };

  const sections = content.sections ?? [];

  return (
    <>
      <main id="main">
        <section className="band hero-band">
          <div className="hero-grid">
            <div className="hero-copy">
              <h1>{content.h1}</h1>
              <p className="lede">{withLinks(content.heroText)}</p>
              {content.ctas?.length ? (
                <div className="cta-row">
                  {content.ctas.map((cta) => (
                    <CtaLink key={cta.label} cta={cta} config={config} />
                  ))}
                </div>
              ) : null}
              {content.hero ? (
                <figure className="hero-figure">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={content.hero.src} alt={content.hero.alt} width={900} height={600} />
                  <figcaption>
                    {content.hero.caption ? `${content.hero.caption} ` : ""}
                    {content.hero.credit && content.hero.sourceUrl ? (
                      <a href={content.hero.sourceUrl} rel="noopener">({content.hero.credit})</a>
                    ) : null}
                  </figcaption>
                </figure>
              ) : null}
            </div>
            <div className="hero-tool">
              <MemorialBuilder t={t} offer={offer} id="builder-tool" />
            </div>
          </div>
        </section>

        {sections.map((section) => {
          if (section.id === "builder") {
            return (
              <section className="band" key={section.id} id={section.id}>
                <div className="section-grid">
                  <div>
                    <h2>{section.title}</h2>
                    <div className="prose"><Rich text={section.body} /></div>

                  </div>
                  {section.image ? (
                    <figure className="section-figure">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={section.image.src} alt={section.image.alt} width={imageSize(section.image.src).width} height={imageSize(section.image.src).height} loading="lazy" />
                      <figcaption>
                        {section.image.credit ? (
                          <a href={section.image.sourceUrl} rel="noopener">{section.image.credit}</a>
                        ) : null}
                      </figcaption>
                    </figure>
                  ) : null}
                    {section.items?.length ? (
                      <table className="draft-table">
                        <thead>
                          <tr><th scope="col">Part of the page</th><th scope="col">What it holds</th></tr>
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
                    ) : null}
                </div>
              </section>
            );
          }
          if (section.id === "how-it-works") {
            return (
              <section className="band band-warm" key={section.id} id={section.id}>
                <h2>{section.title}</h2>
                <div className="prose"><Rich text={section.body} /></div>
                <ol className="step-list">
                  {section.steps?.map((step) => (
                    <li key={step.title}>
                      <h3>{step.title}</h3>
                      <Rich text={step.body} />
                    </li>
                  ))}
                </ol>
              </section>
            );
          }
          if (section.id === "candle-ritual") {
            return (
              <section className="band" key={section.id} id={section.id}>
                <div className="section-grid">
                  <div>
                    <h2>{section.title}</h2>
                    <div className="prose"><Rich text={section.body} /></div>
                    <div className="point-grid">
                      {section.items?.map((item) => (
                        <div key={item.title} className="point">
                          <h3>{item.title}</h3>
                          <Rich text={item.body} />
                        </div>
                      ))}
                    </div>
                    <a className="btn btn-secondary" href="/light-a-virtual-candle/">{t.homeCandleRitualCta}</a>
                  </div>
                    {section.image ? (
                      <figure className="section-figure">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={section.image.src} alt={section.image.alt} width={imageSize(section.image.src).width} height={imageSize(section.image.src).height} loading="lazy" />
                        <figcaption>
                          {section.image.credit ? (
                            <a href={section.image.sourceUrl} rel="noopener">{section.image.credit}</a>
                          ) : null}
                        </figcaption>
                      </figure>
                    ) : null}
                  <div className="section-wide">
                    <CandleLighter t={t} id="home-candle" />
                  </div>
                </div>
              </section>
            );
          }
          return (
            <section className="band band-warm" key={section.id} id={section.id}>
              <div className="section-grid">
                <div>
                  <h2>{section.title}</h2>
                  <div className="prose"><Rich text={section.body} /></div>
                </div>
                {section.image ? (
                  <figure className="section-figure">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={section.image.src} alt={section.image.alt} width={imageSize(section.image.src).width} height={imageSize(section.image.src).height} loading="lazy" />
                    <figcaption>
                      {section.image.credit ? (
                        <a href={section.image.sourceUrl} rel="noopener">{section.image.credit}</a>
                      ) : null}
                    </figcaption>
                  </figure>
                ) : null}
                  {section.items?.length ? (
                    <table className="draft-table">
                      <thead>
                        <tr><th scope="col">What you get</th><th scope="col">What it means</th></tr>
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
                  ) : null}
              </div>
            </section>
          );
        })}

        {content.faq?.length ? <FaqSection faq={content.faq} config={config} image={content.faqImage} /> : null}

        <ClosingSection
          config={config}
          heading={t.toolClosingHeading}
          body={t.toolClosingBody}
          cta={t.mbClosingCta}
          href="#builder-tool"
        />
      </main>
    </>
  );
}
