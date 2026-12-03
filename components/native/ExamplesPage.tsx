import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { paragraphs, renderCopy } from "@/lib/md-inline";
import type { PageContent, PageSection } from "@/lib/content";
import { GenericSection } from "./GenericSection";
import { ExampleDirectory } from "./ExampleDirectory";

type Props = { route: { path: string }; content: PageContent };

export function ExamplesPage({ route, content }: Props) {
  const primaryCta = content.ctas?.find((c) => c.primary) ?? content.ctas?.[0];

  const renderSection = (s: PageSection) => {
    if (s.id === "showcase") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            {s.body ? <p className="section-lede">{renderCopy(s.body)}</p> : null}
            <ExampleDirectory />
            <div className="example-items">
              {(s.items ?? []).map((item) => (
                <div key={item.title} className="example-item">
                  <h3>{item.title}</h3>
                  <div className="prose">
                    {paragraphs(item.body).map((p, i) => (
                      <p key={i}>{renderCopy(p)}</p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }
    if (s.id === "open-an-example") {
      return (
        <section key={s.id} id={s.id} className="section section-alt">
          <div className="container example-cta">
            <h2>{s.title}</h2>
            {s.body ? <p className="section-lede">{renderCopy(s.body)}</p> : null}
            <div className="example-cta-actions">
              <a className="btn btn-secondary" href="/m/margaret-ellis/">
                See the example memorial
              </a>
              {primaryCta ? (
                <Link className="btn btn-primary" href={primaryCta.href}>
                  {primaryCta.label}
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      );
    }
    return <GenericSection key={s.id} s={s} />;
  };

  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="page-hero">
          <div className="container">
            <h1>{content.h1 ?? content.title}</h1>
            <p className="hero-lede">{renderCopy(content.heroText)}</p>
            {primaryCta ? (
              <Link className="btn btn-primary" href={primaryCta.href}>
                {primaryCta.label}
              </Link>
            ) : null}
          </div>
        </section>
        {content.sections.map((s) => renderSection(s))}
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
