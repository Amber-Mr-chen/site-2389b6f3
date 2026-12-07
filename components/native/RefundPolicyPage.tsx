// Refund policy: the legal page's own sections, one after another.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { Container } from "@/components/Layout";
import { PageHead, FaqSection, LegalSection } from "./parts";

export default function RefundPolicyPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  return (
    <main id="main">
      <Container>
        <PageHead content={content} config={config} ledeOnly />
      </Container>
      {content.sections.map((s) => (
        <LegalSection key={s.id} s={s} />
      ))}
      {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
    </main>
  );
}
