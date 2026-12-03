import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { paragraphs, renderCopy } from "@/lib/md-inline";
import type { PageContent, PageSection } from "@/lib/content";
import { GenericSection } from "./GenericSection";

type Props = { route: { path: string }; content: PageContent };

function Flame() {
  return (
    <svg className="preview-flame" viewBox="0 0 24 32" width="16" height="22" aria-hidden="true" focusable="false">
      <path d="M12 2 C 15 8, 19 12, 19 18 A 7 7 0 0 1 5 18 C 5 12, 9 8, 12 2 Z" fill="#e2a35c" />
      <path d="M12 10 C 13.5 14, 15 16, 15 19 A 3 3 0 0 1 9 19 C 9 16, 10.5 14, 12 10 Z" fill="#f6e6c8" />
    </svg>
  );
}

export function ExamplesPage({ route, content }: Props) {
  const primaryCta = content.ctas?.find((c) => c.primary) ?? content.ctas?.[0];

  const renderSection = (s: PageSection) => {
    if (s.id === "showcase") {
      return (
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            {s.body ? <p className="section-lede">{renderCopy(s.body)}</p> : null}
            <div className="example-split">
              <a className="example-preview" href="/m/margaret-ellis/">
                <span className="preview-monogram" aria-hidden="true">
                  ME
                </span>
                <span className="preview-name">Margaret Anne Ellis</span>
                <span className="preview-dates">2 April 1941 – 30 November 2024</span>
                <span className="preview-story">
                  “Taught primary school in the same classroom for thirty-one years…”
                </span>
                <span className="preview-stats">
                  <Flame />
                  A real page — candles, guestbook and her story, live now
                </span>
                <span className="preview-open">Open the example page</span>
              </a>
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
