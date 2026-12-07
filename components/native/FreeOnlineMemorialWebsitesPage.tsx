// Free online memorial websites compared: the comparison table is the
// evidence, so it leads the article, and the page hands its reader to the
// builder rather than carrying it again.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { PageHead, FaqSection, ClosingSection } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";

export default function FreeOnlineMemorialWebsitesPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  return (
    <main id="main">
      <Container>
        <PageHead content={content} config={config} ledeOnly />
        {content.hero ? (
          <figure className="hero-figure">
            <img src={content.hero.src} alt={content.hero.alt} />
            {content.hero.caption ? <figcaption>{content.hero.caption}</figcaption> : null}
          </figure>
        ) : null}
      </Container>
      {content.sections.map((s) => (
        <BodySection key={s.id} s={s} routes={config.routes} />
      ))}
      {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
      <ClosingSection config={config} heading={t.toolClosingHeading} body={t.toolClosingBody} cta={t.mbClosingCta} href="/create-a-memorial-page/" />
    </main>
  );
}
