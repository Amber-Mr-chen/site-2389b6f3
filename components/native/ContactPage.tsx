import type { PageContent, PageSection } from "@/lib/content";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { paragraphs, renderCopy } from "@/lib/md-inline";
import { ContactForm } from "./tools/ContactForm";
import { GenericSection } from "./GenericSection";

type Props = { route: { path: string }; content: PageContent };

export function ContactPage({ route, content }: Props) {
  const t = uiStringsFor("en");
  const primaryCta = content.ctas?.find((c) => c.primary);

  const renderSection = (s: PageSection) => {
    if (s.id === "topics") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            <p className="section-lede">{renderCopy(s.body)}</p>
            <ul className="quiet-list">
              {s.items?.map((it) => (
                <li key={it.title} className="quiet-card">
                  <h3>{it.title}</h3>
                  <p>{renderCopy(it.body)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      );
    }
    if (s.id === "limits") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container assurance-card">
            <h2>{s.title}</h2>
            {paragraphs(s.body).map((p, i) => (
              <p key={i}>{renderCopy(p)}</p>
            ))}
          </div>
        </section>
      );
    }
    if (s.id === "how") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            {paragraphs(s.body).map((p, i) => (
              <p key={i}>{renderCopy(p)}</p>
            ))}
            <div className="closing-actions" style={{ justifyContent: "flex-start" }}>
              {primaryCta ? (
                <a className="btn btn-primary" href="#contact-form">{primaryCta.label}</a>
              ) : null}
            </div>
          </div>
        </section>
      );
    }
    return <GenericSection key={s.id} s={s} />;
  };

  return (
    <div className="page page-contact">
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="hero">
          <div className="container hero-inner">
            <h1 className="hero-title">{content.h1}</h1>
            <p className="hero-lede">{renderCopy(content.heroText)}</p>
          </div>
        </section>

        <section id="contact-form" className="container tool-solo" aria-label={t.ctLegend}>
          <ContactForm strings={t} />
        </section>

        {content.sections.map((s) => renderSection(s))}
      </main>
      <SiteFooter config={siteConfig} />
    </div>
  );
}
