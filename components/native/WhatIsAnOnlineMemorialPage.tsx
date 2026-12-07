// What is an online memorial: the plain definition page — the definition,
// what a page carries, memorial vs. obituary, the three formats, the FAQ,
// and the close hands the reader to the builder.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { PageHead, FaqSection } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";

// The two list sections (what a page carries, the three formats) sit on the
// warm band, the way the worked example does on the obituary guide.
const WARM_SECTIONS = new Set(["elements", "formats"]);

export default function WhatIsAnOnlineMemorialPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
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
