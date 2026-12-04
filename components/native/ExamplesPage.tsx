import { renderCopy } from "@/lib/md-inline";
import { ExampleDirectory } from "./ExampleDirectory";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { GenericSection } from "./GenericSection";
import { resolveHref } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

export function ExamplesPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero">
          <div className="container">
            <h1>{content.h1}</h1>
            <p className="lede">{renderCopy(content.heroText)}</p>
            <ExampleDirectory />
          </div>
        </div>
        {(content.sections ?? []).map((s, i) => (
          <GenericSection key={s.id} s={s} className={i % 2 === 1 ? "section alt" : "section"} />
        ))}
        <div className="closing-band">
          <div className="container">
            <p>
              {content.ctas.map((cta) => (
                <a key={cta.label} className={cta.primary ? "btn btn-primary" : "btn btn-quiet"} href={resolveHref(cta.href, config.routes)}>
                  {cta.label}
                </a>
              ))}
            </p>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
