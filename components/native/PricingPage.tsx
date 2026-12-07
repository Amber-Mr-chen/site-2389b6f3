// Pricing: the three tiers side by side on the first screen, each with its
// price and one call to action (the paid tiers go straight to their checkout),
// then the comparison table, the FAQ, and the way back to the builder.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { CtaLink, FaqSection, ClosingSection, withLinks } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";
import CheckoutNotice from "@/components/site/CheckoutNotice";

export default function PricingPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const plans = content.sections[0];
  const rest = content.sections.slice(1);
  return (
    <main id="main">
      <CheckoutNotice />
      <Container>
        <div className="page-head">
          <h1>{content.h1}</h1>
          <div className="lede rich-lede">
            <p>{withLinks(content.heroText)}</p>
          </div>
        </div>
        <div className="tier-grid">
          {(plans?.items ?? []).map((item) => {
            const product = item.title.toLowerCase();
            const cta = content.ctas.find((c) => (c as { product?: string }).product === product);
            const featured = product === "tribute";
            return (
              <div key={item.title} className="tier" data-featured={featured ? "true" : undefined}>
                {featured ? <span className="tier-badge">{t.pricingBadge}</span> : null}
                <h2>{item.title}</h2>
                <div className="tier-body">
                  {item.body.split(/\n\n+/).map((para, j) => (
                    <p key={j}>{j === 0 ? <span className="tier-price-line">{para}</span> : withLinks(para)}</p>
                  ))}
                </div>
                {cta ? (
                  <CtaLink cta={cta} config={config} />
                ) : (
                  <a className="btn btn-secondary btn-block" href="/create-a-memorial-page/">
                    {t.pricingFreeCta}
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </Container>
      {rest.map((s) => (
        <BodySection key={s.id} s={s} routes={config.routes} />
      ))}
      {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
      <ClosingSection config={config} heading={t.toolClosingHeading} body={t.toolClosingBody} cta={t.mbClosingCta} href="/create-a-memorial-page/" />
    </main>
  );
}
