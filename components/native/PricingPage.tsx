// Pricing: tiers side by side, one comparison table, the FAQ under it. A
// conventional, scannable pricing page — no essay.
import type { Route, SiteConfig } from "@/lib/content";
import type { PageContent } from "@/lib/content";
import { Container, Section } from "@/components/Layout";
import { CtaLink, PageHead, Rich } from "./parts";
import { Figure, RecordTable } from "./content-parts";

export default function PricingPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const plans = content.sections.find((s) => s.id === "plans");
  const comparison = content.sections.find((s) => s.id === "comparison");
  const faqNote = content.sections.find((s) => s.id === "faq");
  return (
    <main id="main">
      <div className="band">
        <Container>
          <PageHead content={content} config={config} />
        </Container>
      </div>
      {plans ? (
        <Section id={plans.id} title={plans.title} lead={plans.body} aside={plans.image ? <Figure image={plans.image} /> : undefined}>
          <div className="grid-cards">
            {plans.items?.map((plan) => (
              <div
                key={plan.title}
                className={plan.recommended ? "card plan-card plan-recommended" : "card plan-card"}
                data-plan={plan.title.split(/[ —–-]/)[0].toLowerCase()}
              >
                {plan.recommended ? <p className="plan-flag">Most families choose this</p> : null}
                <h3>{plan.title}</h3>
                <Rich text={plan.body} />
                {plan.cta ? (
                  <div className="plan-cta">
                    <CtaLink cta={plan.cta} config={config} />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </Section>
      ) : null}
      {comparison ? (
        <Section id={comparison.id} title={comparison.title} lead={comparison.body} band>
          {comparison.table ? <RecordTable table={comparison.table} /> : null}
        </Section>
      ) : null}
      {faqNote ? (
        <section className="band band-warm" id="faq">
          <Container>
            <h2>{faqNote.title}</h2>
            <div className="prose measure">
              <Rich text={faqNote.body} />
            </div>
            {content.faq?.length ? <FaqInline faq={content.faq} /> : null}
          </Container>
        </section>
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
