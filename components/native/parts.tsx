// Shared page furniture the pages compose from: rich text (approved copy may
// carry markdown links), the page head, FAQ and closing sections, and a body
// renderer for the legal pages. No layout skeleton lives here — each page
// arranges its own sections.
import type { ReactNode } from "react";
import type { PageContent, PageSection, PageCta, Route, SiteConfig } from "@/lib/content";
import { resolveHref } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { SELLING_OPEN } from "@/lib/selling";

const MARKDOWN_LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Renders approved copy: paragraphs split on blank lines, [label](href) links kept. */
export function Rich({ text }: { text: string }) {
  const paragraphs = text.split(/\n\n+/);
  return (
    <>
      {paragraphs.map((para, i) => (
        <p key={i}>{withLinks(para)}</p>
      ))}
    </>
  );
}

export function withLinks(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  MARKDOWN_LINK.lastIndex = 0;
  while ((match = MARKDOWN_LINK.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    out.push(
      <a key={`${match.index}`} href={match[2]}>
        {match[1]}
      </a>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function CtaLink({ cta, config }: { cta: PageCta; config: SiteConfig }) {
  const cls = cta.primary ? "btn btn-primary" : "btn btn-secondary";
  if ((cta.action === "coming-soon" || (cta.action === "checkout" && !SELLING_OPEN)) && cta.product) {
    // A paid tier with nothing to buy today: a marker, not a control.
    return (
      <span className="tier-soon" data-shipsite-plan-soon="true">
        {cta.action === "coming-soon" ? cta.label : "Paid plan — coming soon"}
      </span>
    );
  }
  if (cta.action === "checkout" && cta.product && SELLING_OPEN) {
    return (
      <a className={cls} href={`/api/pay/checkout?plan=${cta.product}`} data-shipsite-checkout data-product={cta.product}>
        {cta.label}
      </a>
    );
  }
  return (
    <a className={cls} href={resolveHref(cta.href, config.routes)}>
      {cta.label}
    </a>
  );
}

export function PageHead({ content, config, ledeOnly }: { content: PageContent; config: SiteConfig; ledeOnly?: boolean }) {
  return (
    <div className="page-head">
      <h1>{content.h1}</h1>
      {content.heroText ? <div className="lede rich-lede">{ledeOnly ? <p>{withLinks(content.heroText)}</p> : <Rich text={content.heroText} />}</div> : null}
      {content.ctas?.length ? (
        <div className="cta-row">
          {content.ctas.map((cta) => (
            <CtaLink key={cta.label} cta={cta} config={config} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function FaqSection({ faq, config, id }: { faq: NonNullable<PageContent["faq"]>; config: SiteConfig; id?: string }) {
  const t = uiStringsFor(config.language);
  if (!faq.length) return null;
  return (
    <section className="band band-warm" id={id}>
      <Container_>
        <h2>{t.faqHeading}</h2>
        <dl className="faq-list">
          {faq.map((entry) => (
            <div key={entry.question} className="faq-item">
              <dt>{entry.question}</dt>
              <dd>{withLinks(entry.answer)}</dd>
            </div>
          ))}
        </dl>
      </Container_>
    </section>
  );
}

export function ClosingSection({ config, heading, body, cta, href }: { config: SiteConfig; heading: string; body: string; cta: string; href: string }) {
  return (
    <section className="band band-warm">
      <Container_>
        <div className="closing">
          <h2>{heading}</h2>
          <p>{body}</p>
          <a className="btn btn-primary" href={href}>
            {cta}
          </a>
        </div>
      </Container_>
    </section>
  );
}

/** A plain section for the legal pages: heading + approved body, one tone step. */
export function LegalSection({ s }: { s: PageSection }) {
  return (
    <section className="band" id={s.id}>
      <Container_>
        <h2>{s.title}</h2>
        <div className="legal-body">
          <Rich text={s.body} />
        </div>
      </Container_>
    </section>
  );
}

// Layout.tsx's Container, imported lazily by name so this module stays tree-shakeable.
import { Container as Container_ } from "@/components/Layout";

export type { Route };
