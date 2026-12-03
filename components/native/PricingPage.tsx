import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { paragraphs, renderCopy } from "@/lib/md-inline";
import type { PageContent, PageSection } from "@/lib/content";
import { GenericSection } from "./GenericSection";

type Props = { route: { path: string }; content: PageContent };

// The figures the checkout actually charges, shown big on each card. The
// table below the cards carries the same numbers as approved copy.
const PRICE_FIGURES: Record<string, { figure: string; unit: string }> = {
  Remember: { figure: "$0", unit: "free forever" },
  Tribute: { figure: "$19", unit: "once" },
  Legacy: { figure: "$49", unit: "once" },
};

export function PricingPage({ route, content }: Props) {
  const t = uiStringsFor("en");
  const primaryCta = content.ctas?.find((c) => c.primary) ?? content.ctas?.[0];

  const renderSection = (s: PageSection) => {
    if (s.id === "plans") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            {s.body ? <p className="section-lede">{renderCopy(s.body)}</p> : null}
            <div className="tier-cards">
              {(s.items ?? []).map((item) => {
                const figure = PRICE_FIGURES[item.title];
                const plan = item.title === "Tribute" ? "tribute" : item.title === "Legacy" ? "legacy" : "";
                const buyLabel =
                  item.title === "Tribute" ? t.prBuyTribute : item.title === "Legacy" ? t.prBuyLegacy : "";
                return (
                  <div key={item.title} className={item.title === "Tribute" ? "tier-card tier-featured" : "tier-card"}>
                    <h3>
                      {item.title}
                      {item.title === "Tribute" ? <span className="tier-flag">{t.prRecommended}</span> : null}
                    </h3>
                    {figure ? (
                      <p className="tier-price">
                        <span className="tier-figure">{figure.figure}</span>{" "}
                        <span className="tier-unit">{figure.unit}</span>
                      </p>
                    ) : null}
                    <div className="tier-body">
                      {paragraphs(item.body).map((p, i) => (
                        <p key={i}>{renderCopy(p)}</p>
                      ))}
                    </div>
                    {plan ? (
                      <a
                        className="btn btn-primary tier-buy"
                        href={`/api/pay/checkout?plan=${plan}`}
                        data-shipsite-checkout
                        data-product={plan}
                      >
                        {buyLabel}
                      </a>
                    ) : primaryCta ? (
                      <Link className="btn btn-secondary tier-buy" href={primaryCta.href}>
                        {primaryCta.label}
                      </Link>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <p className="trust-line">{t.prTrust}</p>
          </div>
        </section>
      );
    }
    if (s.id === "comparison" && s.table) {
      return (
        <section key={s.id} id={s.id} className="section section-alt">
          <div className="container">
            <h2>{s.title}</h2>
            {s.body ? <p className="section-lede">{renderCopy(s.body)}</p> : null}
            <div className="table-scroll">
              <table>
                {s.table.caption ? <caption>{s.table.caption}</caption> : null}
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="visually-hidden">What separates the plans</span>
                    </th>
                    {(s.table.columns ?? []).map((c) => (
                      <th scope="col" key={c}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.table.rows.map((row) => (
                    <tr key={row.cells[0]}>
                      <th scope="row">{row.cells[0]}</th>
                      {row.cells.slice(1).map((cell, i) => (
                        <td key={i}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      );
    }
    if (s.id === "faq" && content.faq?.length) {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            {s.body ? <p className="section-lede">{renderCopy(s.body)}</p> : null}
            <dl className="faq">
              {content.faq.map((q) => (
                <div key={q.question} className="faq-item">
                  <dt>{q.question}</dt>
                  <dd>{renderCopy(q.answer)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      );
    }
    return <GenericSection key={s.id} s={s} />;
  };

  return (
    <>
      <SiteHeader activePath={route.path} />
      <main id="main">
        <section className="page-hero">
          <div className="container">
            <h1>{content.h1 ?? content.title}</h1>
            <p className="hero-lede">{renderCopy(content.heroText)}</p>
            {primaryCta ? (
              <Link className="btn btn-primary" href={primaryCta.href}>
                {primaryCta.label}
              </Link>
            ) : null}
          </div>
        </section>

        {content.sections.map((s) => renderSection(s))}
      </main>
      <SiteFooter />
    </>
  );
}
