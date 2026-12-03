import type { ReactNode } from "react";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { paragraphs, renderCopy } from "@/lib/md-inline";
import type { PageContent } from "@/lib/content";
import { GenericSection } from "./GenericSection";

type Props = { route: { path: string }; content: PageContent };

function Prose({ body }: { body?: string }) {
  if (!body) return null;
  return (
    <div className="prose">
      {paragraphs(body).map((p, i) => (
        <p key={i}>{renderCopy(p)}</p>
      ))}
    </div>
  );
}

export function AboutPage({ route, content }: Props) {
  const primaryCta = content.ctas?.find((c) => c.primary) ?? content.ctas?.[0];

  // Sections render in content order. When who-it-is-for and how-it-works sit
  // adjacent they share one two-column band; every other section stands alone.
  const blocks: ReactNode[] = [];
  for (let i = 0; i < content.sections.length; i++) {
    const s = content.sections[i];
    const next = content.sections[i + 1];
    if (s.id === "who-it-is-for" && next?.id === "how-it-works") {
      blocks.push(
        <section key={s.id} id={s.id} className="section">
          <div className="container about-grid">
            <div>
              <h2>{s.title}</h2>
              <Prose body={s.body} />
            </div>
            <div id={next.id}>
              <h2>{next.title}</h2>
              <Prose body={next.body} />
            </div>
          </div>
        </section>,
      );
      i++;
      continue;
    }
    if (s.id === "what-it-does-not-do") {
      blocks.push(
        <section key={s.id} id={s.id} className="section section-alt">
          <div className="container about-note">
            <h2>{s.title}</h2>
            <Prose body={s.body} />
          </div>
        </section>,
      );
      continue;
    }
    if (s.id === "who-runs-it") {
      blocks.push(
        <section key={s.id} id={s.id} className="section">
          <div className="container">
            <h2>{s.title}</h2>
            <Prose body={s.body} />
          </div>
        </section>,
      );
      continue;
    }
    blocks.push(<GenericSection key={s.id} s={s} />);
  }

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

        {blocks}
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
