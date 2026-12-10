// A legal page: the policy's sections in the approved order, each one tone
// step, with the FAQ under them. Privacy, Terms, Cookies and Refund Policy
// share this component; each route passes its own approved copy.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { Container } from "@/components/Layout";
import { FaqSection, LegalSection, PageHead } from "./parts";

export default function LegalPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  return (
    <main id="main">
      <div className="band">
        <Container>
          <PageHead content={content} config={config} ledeOnly />
          <p className="legal-updated">Last updated: 10 December 2026</p>
        </Container>
      </div>
      {content.sections.map((s) => (
        <LegalSection key={s.id} s={s} />
      ))}
      <FaqSection faq={content.faq ?? []} config={config} />
    </main>
  );
}
