// Pricing keeps the original offers and checkout actions in responsive kit cards.
import type { Route, SiteConfig } from "@/lib/content";
import type { PageContent } from "@/lib/content";
import { Cards, PlanCard, Plans, Section } from "@/components/Layout";
import { CtaLink, Rich } from "./parts";


export default function PricingPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const plans = content.sections.find((s) => s.id === "plans");
  const comparison = content.sections.find((s) => s.id === "comparison");
  const faqNote = content.sections.find((s) => s.id === "faq");
  return (
    <main id="main">
      <Section title={content.h1} lead={content.heroText} level={1} />
      {plans ? (
        <Section id={plans.id} title={plans.title} lead={plans.body}>
          <Plans>
            {plans.items?.map((plan, index) => (
              <PlanCard key={plan.title} name={plan.title} price={plan.body.match(/^\$\d+/)?.[0] ?? ""}
                action={content.ctas?.[index] ? <CtaLink cta={content.ctas[index]} config={config} /> : undefined}>
                <Rich text={plan.body.replace(/^\$\d+[ ,]*/, "")} />
              </PlanCard>
            ))}
          </Plans>
        </Section>
      ) : null}
      {comparison ? (
        <Section id={comparison.id} title={comparison.title} lead={comparison.body} band>
          {comparison.table ? (
            <div className="ss-feature">
            <details className="ss-faq-item">
              <summary>{comparison.table.caption}</summary>
              <Cards>
                {comparison.table.columns.slice(1).map((name, index) => (
                  <article className="card" key={name}>
                    <h3>{name}</h3>
                    <dl>{comparison.table!.rows.map((row, rowIndex) => (
                      <div key={rowIndex}>
                        <dt>{row.cells[0]}</dt>
                        <dd>{row.cells[index + 1]}</dd>
                      </div>
                    ))}</dl>
                  </article>
                ))}
              </Cards>
            </details>
            </div>
          ) : null}
        </Section>
      ) : null}
      {faqNote ? (
        <Section id="faq" title={faqNote.title} lead={faqNote.body}>
          <div>{content.faq?.length ? <FaqInline faq={content.faq} /> : null}</div>
        </Section>
      ) : null}
    </main>
  );
}

function FaqInline({ faq }: { faq: NonNullable<PageContent["faq"]> }) {
  return (
    <dl className="faq-list">
      {faq.map((entry) => (
        <div key={entry.question} className="faq-item">
          <dt>{entry.question}</dt>
          <dd>
            <Rich text={entry.answer} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
