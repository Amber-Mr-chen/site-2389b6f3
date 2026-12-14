import type { Metadata } from "next";
import PricingPreview from "@/components/site/PricingPreview";

export const metadata: Metadata = {
  title: "Isolated pricing preview | Everlight Memorial",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <main id="main"><PricingPreview /></main>;
}
