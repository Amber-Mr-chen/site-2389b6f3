// Contact: the form is the page's first object, the reply address beside it,
// then what to write about and the FAQ.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { Container } from "@/components/Layout";
import { PageHead, FaqSection, ClosingSection, withLinks } from "./parts";
import { BodySection } from "./CreateAMemorialPagePage";
import ContactForm from "@/components/site/ContactForm";

export default function ContactPage({ content, config }: { route?: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const [first, ...rest] = content.sections;
  return (
    <main id="main">
      <Container>
        <PageHead content={content} config={config} ledeOnly />
        <div className="split contact-split">
          <ContactForm strings={t} />
          <div>
            {first ? (
              <>
                <h2>{first.title}</h2>
                <div className="lede rich-lede">
                  {first.body.split(/\n\n+/).map((para, i) => (
                    <p key={i}>{withLinks(para)}</p>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </Container>
      {rest.map((s) => (
        <BodySection key={s.id} s={s} routes={config.routes} />
      ))}
      {content.faq?.length ? <FaqSection faq={content.faq} config={config} /> : null}
      <ClosingSection config={config} heading={t.toolClosingHeading} body={t.toolClosingBody} cta={t.mbClosingCta} href="/create-a-memorial-page/" />
    </main>
  );
}
