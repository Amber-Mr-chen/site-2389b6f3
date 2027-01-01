import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { HeroTool, Section } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import FuneralQr from "./tools/FuneralQr";
import { ContentSection } from "./content-parts";
import { FaqSection, Rich } from "./parts";

/** The scan-to-page path, drawn in code: each step keeps the same visitor page as its destination. */
const QR_FLOW_STEPS = [
  {
    title: "Write the obituary",
    body: "Prepare the text in the [online obituary writer](/online-obituary-writer/) and review it with the family before anything is published.",
  },
  {
    title: "Publish the memorial page",
    body: "Create a memorial page, open its visitor view in a signed-out browser and copy the full https:// address.",
  },
  {
    title: "Make the QR code",
    body: "Paste that visitor URL into the tool above and download the PNG or SVG for print.",
  },
  {
    title: "Scan to reach the page",
    body: "A phone camera scanning the printed code opens the same memorial page the address holds.",
  },
];

function QrFlow() {
  return (
    <Section id="obituary-to-qr" title="From written obituary to a scannable code" band>
      <figure className="section-figure">
        <ol className="step-list">
          {QR_FLOW_STEPS.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <Rich text={step.body} />
            </li>
          ))}
        </ol>
        <figcaption>
          One path, one destination: the obituary text, the published visitor page and the QR code all point at the same memorial address, so a scan of the printed code lands directly on the page.
        </figcaption>
      </figure>
    </Section>
  );
}

export default function DigitalObituaryQrPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  return (
    <main id="main">
      <HeroTool id="digital-obituary-qr" title={content.h1} intro={content.heroText}>
        <FuneralQr id="digital-obituary-qr-tool" t={uiStringsFor(config.language)} />
      </HeroTool>
      <QrFlow />
      {content.sections.map((section) => <ContentSection key={section.id} s={section} />)}
      <FaqSection faq={content.faq ?? []} config={config} />
    </main>
  );
}
