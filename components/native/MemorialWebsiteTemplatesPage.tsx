// Memorial website templates: the gallery of ready-made layouts, what each
// section does for visitors, how to choose, what free covers against the
// one-time unlock, and the close hands the reader to the builder — the same
// family as the plain guide and the obituary how-to.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { PageHead, FaqSection } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";

// The gallery and the how-to-choose sit on the warm band, the way the
// carried-elements sections do on the plain guide.
const WARM_SECTIONS = new Set(["templates", "how-to-choose"]);

export default function MemorialWebsiteTemplatesPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  return (
    <main id="main">
      <Container>
        <PageHead content={content} config={config} />
      </Container>
      {content.sections.map((s) => (
        <BodySection key={s.id} s={s} routes={config.routes} warm={WARM_SECTIONS.has(s.id)} />
      ))}
      {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
      <section className="band">
        <Container>
          <div className="closing">
            <h2>{t.toolClosingHeading}</h2>
            <p>{t.toolClosingBody}</p>
            <a className="btn btn-primary" href="/create-a-memorial-page/">
              {t.mbClosingCta}
            </a>
          </div>
        </Container>
      </section>
    </main>
  );
}
