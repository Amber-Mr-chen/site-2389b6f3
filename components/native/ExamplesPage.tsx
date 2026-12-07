// Examples: the two fictional memorials shown as the finished pages a visitor
// gets, then what every example includes, the FAQ, and the way to build one.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { PageHead, FaqSection, ClosingSection, withLinks } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";

export default function ExamplesPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const [showcase, includes] = content.sections;
  return (
    <main id="main">
      <Container>
        <PageHead content={content} config={config} ledeOnly />
        <section className="band" id={showcase?.id}>
          <Container>
            <h2>{showcase?.title}</h2>
            <div className="lede rich-lede">{showcase?.body.split(/\n\n+/).map((para, i) => <p key={i}>{withLinks(para)}</p>)}</div>
            <div className="example-grid">
              {(showcase?.items ?? []).map((item) => (
                <article key={item.title} className="example-card">
                  <h3>{item.title}</h3>
                  <div>{item.body.split(/\n\n+/).map((para, i) => <p key={i}>{withLinks(para)}</p>)}</div>
                </article>
              ))}
            </div>
          </Container>
        </section>
        {includes ? <BodySection s={includes} routes={config.routes} /> : null}
        {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
        <ClosingSection config={config} heading={t.toolClosingHeading} body={t.toolClosingBody} cta={t.mbClosingCta} href="/create-a-memorial-page/" />
      </Container>
    </main>
  );
}
