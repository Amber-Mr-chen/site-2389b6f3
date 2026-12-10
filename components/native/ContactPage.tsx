// Contact Everlight Memorial — the way to reach us, where the eye lands. The
// form is the page's main object; what to include and how replies work sit
// beside it, in the approved order.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container, Section } from "@/components/Layout";
import ContactMessage from "./tools/ContactMessage";
import { PageHead, Rich } from "./parts";

export default function ContactPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const rest = content.sections.filter((s) => !s.id.startsWith("contact-form"));
  return (
    <main id="main">
      <div className="band">
        <Container>
          <PageHead content={content} config={config} ledeOnly />
          <p className="contact-email-line">
            Email: <a href="mailto:support@onlinememorial.shop">support@onlinememorial.shop</a>
          </p>
          <Section id="contact-form" title={content.sections[0]?.title}>
            <ContactMessage t={t} id="contact-form-tool" />
          </Section>
        </Container>
      </div>
      {rest.map((s) => (
        <section className="band" id={s.id} key={s.id}>
          <Container>
            <h2>{s.title}</h2>
            <div className="legal-body">
              <Rich text={s.body} />
            </div>
          </Container>
        </section>
      ))}
    </main>
  );
}

