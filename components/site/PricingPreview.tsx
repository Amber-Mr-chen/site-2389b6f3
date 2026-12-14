"use client";
import { useState } from "react";
import { Section, Plans, PlanCard, Fields, Field } from "@/components/Layout";

const tiers = [
  { id: "remember", name: "Remember", price: "$0", photos: 10, drafts: 0 },
  { id: "tribute", name: "Tribute", price: "$19", photos: 100, drafts: 60 },
  { id: "legacy", name: "Legacy", price: "$49", photos: 1000, drafts: 300 },
] as const;
type Tier = typeof tiers[number]["id"];

export default function PricingPreview() {
  const [tier, setTier] = useState<Tier>("tribute");
  const [expired, setExpired] = useState(false);
  const [photos, setPhotos] = useState(11);
  const [notice, setNotice] = useState("");
  const selected = tiers.find(item => item.id === tier)!;
  const paid = tier !== "remember" && !expired;
  const cap = paid ? selected.photos : 10;
  function reset() { setTier("tribute"); setExpired(false); setPhotos(11); setNotice(""); }
  return <>
    <Section>
      <p>Everlight · isolated pricing preview</p>
      <h1>Compare plans and test what happens after a pass expires.</h1>
      <p>Fictional examples only. These controls simulate allowances in this tab: they do not purchase a plan, change an account, upload files or call paid services. Public pricing and checkout are unchanged.</p>
      <a href="/preview-lab/">Back to the invitation experiment</a>
    </Section>
    <Section>
      <h2>Choose a fictional plan</h2>
      <p>Tribute and Legacy are one-time 31-day passes, not subscriptions. The cloud drafting period and photo allowance are separate from continued access to existing photos. Purchases may be refunded within 7 days if you are not satisfied.</p>
      <Plans>{tiers.map(item => <PlanCard key={item.id} name={item.name} price={item.price} period={item.id === "remember" ? "free" : "once"} features={[
        `Up to ${item.photos.toLocaleString("en-US")} photos per memorial while this allowance applies`,
        item.drafts ? `${item.drafts} cloud drafts during the 31-day pass` : "No paid cloud draft allowance",
      ]} action={<button className="btn btn-secondary" aria-pressed={tier === item.id} onClick={() => { setTier(item.id); setNotice(""); }}>Preview {item.name}</button>} />)}</Plans>
    </Section>
    <Section>
      <h2>Test expiry without risking family photos</h2>
      <Fields>
        <Field label="Pass state" htmlFor="pricing-preview-state"><select id="pricing-preview-state" value={expired ? "expired" : "active"} onChange={event => { setExpired(event.target.value === "expired"); setNotice(""); }}><option value="active">Within the 31-day pass</option><option value="expired">At or after expiry</option></select></Field>
        <Field label="Fictional existing photos" htmlFor="pricing-preview-photos"><input id="pricing-preview-photos" type="number" min="0" max="1000" value={photos} onChange={event => { setPhotos(Math.max(0, Math.min(1000, Math.floor(Number(event.target.value) || 0)))); setNotice(""); }} /></Field>
      </Fields>
      <div aria-live="polite" data-tool-output>
        <h3>{selected.name}: {paid ? "active paid pass" : "free allowance applies"}</h3>
        <p>{photos} existing fictional photos remain viewable. Expiry does not delete them.</p>
        <p>New uploads use the current allowance of {cap.toLocaleString("en-US")} photos per memorial. {photos >= cap ? "No new photo can be added until the count is below this allowance or a paid pass is active." : "There is room to add another fictional photo."}</p>
        <p>{paid ? "Paid cloud drafting and premium exports are available during the pass, within its allowances." : "Paid cloud drafting and premium exports are unavailable. Existing photos remain accessible."}</p>
      </div>
      <div className="btn-row"><button className="btn btn-primary" onClick={() => { if (photos >= cap) { setNotice("Simulated upload blocked: current photo allowance reached. All existing photos are preserved."); } else { setPhotos(count => count + 1); setNotice("One fictional photo added in this tab only. No file was uploaded."); } }}>Simulate adding one photo</button><button className="btn btn-secondary" onClick={reset}>Reset fictional example</button></div>
      <p role="status">{notice}</p>
      <p>This is a behavior preview, not a promise of permanent storage. It does not test payment, sign-in, real uploads or deletion. No real family data is needed.</p>
      <a href="/pricing/">View the unchanged public pricing</a>
    </Section>
  </>;
}
