// Examples: what a finished memorial page holds — the parts of an example
// page, how to read one before building your own, the FAQ, and the way in.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { PageHead, FaqSection, ClosingSection } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";

export default function ExamplesPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const [showcase, using] = content.sections;
  return (
    <main id="main">
      <Container>
        <PageHead content={content} config={config} ledeOnly />
        {showcase ? <BodySection s={showcase} routes={config.routes} /> : null}
        {using ? <BodySection s={using} routes={config.routes} /> : null}
        {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
        <ClosingSection
          config={config}
          heading={t.toolClosingHeading}
          body={t.toolClosingBody}
          cta={t.mbClosingCta}
          href="/create-a-memorial-page/"
        />
      </Container>
    </main>
  );
}
