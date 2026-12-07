// How to write an obituary: a guide page — the four questions, the seven steps
// numbered plainly, the worked example as quote cards, the FAQ, and the close
// hands the reader to the writer.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { withLinks, PageHead, FaqSection } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";

export default function HowToWriteAnObituaryPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const [answer, steps, example] = content.sections;
  return (
    <main id="main">
      <Container>
        <PageHead content={content} config={config} />
      </Container>
      {answer ? <BodySection s={answer} routes={config.routes} /> : null}
      {steps ? (
        <section className="band" id={steps.id}>
          <Container>
            <h2>{steps.title}</h2>
            <div className="lede rich-lede">
              <p>{withLinks(steps.body)}</p>
            </div>
            <ol className="steps-list">
              {(steps.steps ?? []).map((step, i) => (
                <li key={i}>
                  <div>
                    {step.title ? <h3>{step.title}</h3> : null}
                    <p>{withLinks(step.body)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Container>
        </section>
      ) : null}
      {example ? (
        <section className="band band-warm" id={example.id}>
          <Container>
            <h2>{example.title}</h2>
            <div className="lede rich-lede">
              <p>{withLinks(example.body)}</p>
            </div>
            <div className="example-grid">
              {(example.items ?? []).map((item) => (
                <article key={item.title} className="example-card quote-card">
                  <h3>{item.title}</h3>
                  {item.body.split(/\n\n+/).map((para, i) => (
                    <blockquote key={i}>
                      <p>{withLinks(para)}</p>
                    </blockquote>
                  ))}
                </article>
              ))}
            </div>
          </Container>
        </section>
      ) : null}
      {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
      <section className="band">
        <Container>
          <div className="closing">
            <h2>{t.toolClosingHeading}</h2>
            <p>{t.toolClosingBody}</p>
            <a className="btn btn-primary" href="/online-obituary-writer/">
              {t.owClosingCta}
            </a>
          </div>
        </Container>
      </section>
    </main>
  );
}
