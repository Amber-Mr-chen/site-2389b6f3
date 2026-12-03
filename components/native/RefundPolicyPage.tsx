import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { LegalDoc } from "@/components/site/LegalDoc";
import type { PageContent } from "@/lib/content";

type Props = { route: { path: string }; content: PageContent };

export function RefundPolicyPage({ route, content }: Props) {
  return (
    <>
      <SiteHeader activePath={route.path} />
      <main id="main" className="page-doc">
        <LegalDoc content={content} />
      </main>
      <SiteFooter />
    </>
  );
}
