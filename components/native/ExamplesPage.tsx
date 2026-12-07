// Examples: three finished memorial pages the visitor can open straight from
// the cards, then what every example includes, the FAQ, and the way to build one.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { PageHead, FaqSection, ClosingSection, withLinks } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";

// Each example's screenshot lives in public/images/examples/, named for the
// /m/ slug its card opens. The pages themselves are served by the Worker
// (backend/page-m.mjs) from the seeded demo memorials.
const EXAMPLE_SHOTS: Record<string, string> = {
  "/m/margaret-ellis/": "/images/examples/margaret-ellis.jpg",
  "/m/peter-lawton/": "/images/examples/peter-lawton.jpg",
  "/m/barney/": "/images/examples/barney.jpg",
};

export default function ExamplesPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const [showcase, includes] = content.sections;
  return (
    <main id="main">
      <Container>
        <PageHead content={content} config={config} ledeOnly />
        <section className="band" id={showcase?.id}>
          <h2>{showcase?.title}</h2>
          <div className="lede rich-lede">{showcase?.body.split(/\n\n+/).map((para, i) => <p key={i}>{withLinks(para)}</p>)}</div>
          <div className="example-grid example-grid-3">
            {(showcase?.items ?? []).map((item) => {
              const shot = item.href ? EXAMPLE_SHOTS[item.href] : undefined;
              return (
                <article key={item.title} className="example-card">
                  {shot && item.href ? (
                    <a className="example-shot" href={item.href}>
                      <img src={shot} alt={`Screenshot of the ${item.title} example page`} loading="lazy" width={1200} height={760} />
                    </a>
                  ) : null}
                  <h3>{item.title}</h3>
                  <div>{item.body.split(/\n\n+/).map((para, i) => <p key={i}>{withLinks(para)}</p>)}</div>
                  {item.href ? (
                    <a className="example-open" href={item.href}>
                      Open this example
                    </a>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
        {includes ? <BodySection s={includes} routes={config.routes} /> : null}
        {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
        <ClosingSection
          config={config}
          heading={content.closing?.heading ?? t.toolClosingHeading}
          body={content.closing?.body ?? t.toolClosingBody}
          cta={t.mbClosingCta}
          href="/create-a-memorial-page/"
        />
      </Container>
    </main>
  );
}
