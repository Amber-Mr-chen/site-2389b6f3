// About: how the tools work, what the site deliberately does not do, and who
// runs it — closing back at the builder.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { PageHead, FaqSection, ClosingSection } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";

export default function AboutPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  return (
    <main id="main">
      <Container>
        <PageHead content={content} config={config} ledeOnly />
      </Container>
      {content.sections.map((s) => (
        <BodySection key={s.id} s={s} routes={config.routes} />
      ))}
      {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
      <ClosingSection config={config} heading={t.toolClosingHeading} body={t.toolClosingBody} cta={t.mbClosingCta} href="/create-a-memorial-page/" />
    </main>
  );
}
