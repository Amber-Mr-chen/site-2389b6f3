import { renderCopy } from "@/lib/md-inline";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { GenericSection } from "./GenericSection";
import { resolveHref } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

export function PricingPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const plans = sections.find((s) => s.id === "plans");
  const comparison = sections.find((s) => s.id === "comparison");
  const billingFaq = sections.find((s) => s.id === "faq");
  return (
    <>
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero">
          <div className="container">
            <h1>{content.h1}</h1>
            <p className="lede">{renderCopy(content.heroText)}</p>
          </div>
        </div>
        <section id="plans" className="section">
          <div className="container">
            <h2>{plans?.title}</h2>
            {plans?.body ? <p>{renderCopy(plans.body)}</p> : null}
            <div className="tier-cards">
              {(plans?.items ?? []).map((item) => (
                <div className="tier-card" key={item.title}>
                  <h3>{item.title}</h3>
                  <span className="tier-pill">{t.prComingSoon}</span>
                  <p>{renderCopy(item.body)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        {comparison ? <GenericSection s={comparison} className="section alt" /> : null}
        <section id="faq" className="section">
          <div className="container narrow">
            <h2>{billingFaq?.title}</h2>
            {billingFaq?.body ? <p>{renderCopy(billingFaq.body)}</p> : null}
            <div className="faq-list">
              {(content.faq ?? []).map((item) => (
                <div key={item.question}>
                  <h3>{item.question}</h3>
                  <p>{renderCopy(item.answer)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <div className="closing-band">
          <div className="container">
            <p>
              {content.ctas.map((cta) => (
                <a key={cta.label} className={cta.primary ? "btn btn-primary" : "btn btn-quiet"} href={resolveHref(cta.href, config.routes)}>
                  {cta.label}
                </a>
              ))}
            </p>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
