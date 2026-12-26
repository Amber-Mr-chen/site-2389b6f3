// The home page: the memorial builder is the first screen. A stranger lands,
// reads one sentence, and can publish a page from the same view.

import { ClosingSection, Rich, withLinks, CtaLink } from "@/components/native/parts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PaywallOffer } from "@/components/Paywall";
import type { Route } from "@/lib/site-config";
import type { PageContent, SiteConfig } from "@/lib/content";
import { Container } from "@/components/Layout";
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
            <Container><div className="hero-copy prose">
              <h1>{content.h1}</h1>
              <p className="lede">{withLinks(content.heroText)}</p>
              {content.toolHint ? <p className="tool-hint">{withLinks(content.toolHint)}</p> : null}
            </div></Container>
            <div className="hero-tool">
              <MemorialBuilder t={t} offer={offer} id="builder-tool" />
            </div>
        </section>

        {sections.map((section) => {
          if (section.id === "builder") {
            return (
              <section className="band" key={section.id} id={section.id}>
                <Container>
                    <h2>{section.title}</h2>
                    <div className="prose"><Rich text={section.body} /></div>

                    {section.items?.length ? (
                      <details className="reading-details"><summary>See the memorial page features</summary>
                      <div className="ss-scroll"><table className="draft-table">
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
                      </table></div></details>
                    ) : null}
                </Container>
              </section>
            );
          }
          if (section.id === "how-it-works") {
            return (
              <section className="band band-warm" key={section.id} id={section.id}>
                <Container>
                <h2>{section.title}</h2>
                <div className="prose"><Rich text={section.body} /></div>
                <p><a href="/what-is-an-online-memorial/">Read the memorial guide</a> · <a href="#faq">Common questions</a> · <a href="/pricing/">Compare plans</a></p>
                </Container>
              </section>
            );
          }
          if (section.id === "candle-ritual") {
            return (
              <section className="band" key={section.id} id={section.id}>
                <Container>
                    <h2>{section.title}</h2>
                    <div className="prose"><Rich text={section.body} /></div>
                    <a className="btn btn-secondary" href="/light-a-virtual-candle/">{t.homeCandleRitualCta}</a>

                  <details className="reading-details" open><summary>Light a candle here</summary>
                    <CandleLighter t={t} id="home-candle" />
                  </details>
                </Container>
              </section>
            );
          }
          if (section.id === "start-building") {
            return (
              <section className="band band-warm" key={section.id} id={section.id}>
                <Container>
                  <h2>{section.title}</h2>
                  <div className="prose"><Rich text={section.body} /></div>
                  <p><a className="btn btn-primary" href="#builder-tool">Open the memorial builder</a></p>
                </Container>
              </section>
            );
          }
          if (section.id === "common-questions") {
            return (
              <section className="band band-warm" key={section.id} id={section.id}>
                <Container>
                  <h2>{section.title}</h2>
                  <div className="prose"><Rich text={section.body} /></div>
                  {section.items?.length ? (
                    <div>
                      {section.items.map((item) => (
                        <details key={item.title}><summary>{item.title}</summary><Rich text={item.body} /></details>
                      ))}
                    </div>
                  ) : null}
                </Container>
              </section>
            );
          }
          return (
            <section className="band band-warm" key={section.id} id={section.id}>
              <Container>
                  <h2>{section.title}</h2>
                  <div className="prose"><Rich text={section.body} /></div>

                  {section.steps?.length ? (
                    <ol className="step-list ss-cards">
                      {section.steps.map((step) => (
                        <li key={step.title}>
                          <h3>{step.title}</h3>
                          <Rich text={step.body} />
                        </li>
                      ))}
                    </ol>
                  ) : null}

                  {section.items?.length ? (
                    <details className="reading-details"><summary>Compare free and paid features</summary>
                    <div className="ss-scroll"><table className="draft-table">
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
                    </table></div></details>
                  ) : null}
              </Container>
            </section>
          );
        })}

        {content.faq?.length ? <section className="band" id="faq"><Container><h2>Memorial questions and answers</h2>{content.faq.map(item => <details key={item.question}><summary>{item.question}</summary><Rich text={item.answer} /></details>)}</Container></section> : null}

        <ClosingSection
          config={config}
          heading={t.toolClosingHeading}
          body={t.toolClosingBody}
          cta={t.mbClosingCta}
          alignWithSections
          href="#builder-tool"
        />
      </main>
    </>
  );
}
