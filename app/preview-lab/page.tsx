import type { Metadata } from "next";
import InvitationPreview from "@/components/site/InvitationPreview";
export const metadata: Metadata = { title: "Everlight isolated invitation preview", robots: { index: false, follow: false } };
export default function Page() { return <><nav aria-label="Isolated previews"><a href="/preview-lab/pricing/">Test the isolated pricing and expiry preview</a> <a href="/preview-lab/free-online-memorial-websites/">Review the comparison content draft</a> <a href="/preview-lab/still-life/">Review the still-life image standard draft</a></nav><InvitationPreview /></>; }
