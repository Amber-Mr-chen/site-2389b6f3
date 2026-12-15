import type { Metadata } from "next";
import FreeSitesPage from "@/components/native/FreeSitesPage";
import { loadPageContent } from "@/lib/content-loader";
import { siteConfig } from "@/lib/site-config";
export const metadata: Metadata = { title: "Comparison content — isolated review draft", robots: { index: false, follow: false } };
export default async function Page() {
 const route = siteConfig.routes.find(r => r.path.replace(/\/$/, "") === "/free-online-memorial-websites")!;
 const content = await loadPageContent("preview-free-online-memorial-websites", route);
 return <><nav aria-label="Draft review"><a href="/preview-lab/">Back to preview lab</a><p>Isolated content draft for review. The public comparison page is unchanged.</p></nav><FreeSitesPage content={content} route={route} config={siteConfig} /></>;
}
