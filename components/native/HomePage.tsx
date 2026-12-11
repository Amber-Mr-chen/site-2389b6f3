// The home page: the memorial builder is the first screen. A stranger lands,
// reads one sentence, and can publish a page from the same view.

import { ClosingSection, Rich, withLinks, CtaLink } from "@/components/native/parts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PaywallOffer } from "@/components/Paywall";
import type { Route } from "@/lib/site-config";
import type { PageContent, SiteConfig } from "@/lib/content";
import MemorialBuilder from "./tools/MemorialBuilder";
import CandleLighter from "./tools/CandleLighter";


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
        <section className="band hero-band hero-band-tight">
            <div className="hero-copy prose">
              <h1>{content.h1}</h1>
              <p className="lede">{withLinks(content.heroText)}</p>
            </div>
            <div className="hero-tool">
              <MemorialBuilder t={t} offer={offer} id="builder-tool" />
            </div>
        </section>

        {sections.map((section) => {
          if (section.id === "builder") {
            return (
              <section className="band" key={section.id} id={section.id}>
                <div>
                  <div>
                    <h2>{section.title}</h2>
                    <div className="prose"><Rich text={section.body} /></div>

                  </div>

                    {section.items?.length ? (
                      <details className="reading-details"><summary>See the memorial page features</summary>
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
                      </table></details>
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
                <p><a href="/what-is-an-online-memorial/">Read the memorial guide</a> · <a href="#faq">Common questions</a> · <a href="/pricing/">Compare plans</a></p>
              </section>
            );
          }
          if (section.id === "candle-ritual") {
            return (
              <section className="band" key={section.id} id={section.id}>
                <div>
                  <div>
                    <h2>{section.title}</h2>
                    <div className="prose"><Rich text={section.body} /></div>
                    <a className="btn btn-secondary" href="/light-a-virtual-candle/">{t.homeCandleRitualCta}</a>
                  </div>

                  <details className="reading-details"><summary>Light a candle here</summary>
                    <CandleLighter t={t} id="home-candle" />
                  </details>
                </div>
              </section>
            );
          }
          return (
            <section className="band band-warm" key={section.id} id={section.id}>
              <div>
                <div>
                  <h2>{section.title}</h2>
                  <div className="prose"><Rich text={section.body} /></div>
                </div>

                  {section.items?.length ? (
                    <details className="reading-details"><summary>Compare free and paid features</summary>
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
                    </table></details>
                  ) : null}
              </div>
            </section>
          );
        })}

        {content.faq?.length ? <section className="band" id="faq"><h2>Memorial questions and answers</h2>{content.faq.map(item => <details key={item.question}><summary>{item.question}</summary><Rich text={item.answer} /></details>)}</section> : null}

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
