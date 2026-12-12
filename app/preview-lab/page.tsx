import type { Metadata } from "next";
import InvitationPreview from "@/components/site/InvitationPreview";
export const metadata: Metadata = { title: "Everlight isolated invitation preview", robots: { index: false, follow: false } };
export default function Page() { return <InvitationPreview />; }
