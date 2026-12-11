// Pricing: tiers side by side, one comparison table, the FAQ under it. A
// conventional, scannable pricing page — no essay.
import type { Route, SiteConfig } from "@/lib/content";
import type { PageContent } from "@/lib/content";
import { Container, Section } from "@/components/Layout";
import { CtaLink, PageHead, Rich } from "./parts";
import { RecordTable } from "./content-parts";

export default function PricingPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  return (
    <main id="main" className="plans-page">
      <div className="band"><Container><PageHead content={{...content, ctas: []}} config={config} /></Container></div>
      {content.sections.map(section => section.table ? (
        <section className="band" id={section.id} key={section.id}><Container>
          <details className="plan-comparison"><summary>{section.title}</summary><Rich text={section.body} /><RecordTable table={section.table} /></details>
        </Container></section>
      ) : (
        <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
          {section.items ? <div className="grid-cards plan-grid">{section.items.map(plan => {
            const button = content.ctas?.find(c => c.product === plan.title.toLowerCase()) ?? content.ctas?.find(c => !c.product);
            const price = plan.body.match(/^\$\d+(?: once)?/);
            return <article key={plan.title} className="card plan-card"><h3>{plan.title}</h3>
              {price && <p className="plan-price">{price[0]}</p>}
              <Rich text={price ? plan.body.slice(price[0].length).replace(/^\.\s*/, '') : plan.body} />
              {button && <CtaLink cta={button} config={config} />}
            </article>;
          })}</div> : section.id === 'faq' && content.faq && <FaqInline faq={content.faq} />}
        </Section>
      ))}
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
