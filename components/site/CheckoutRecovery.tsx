"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
const KEY = "everlight-checkout-reminder-v1";
type Reminder = { plan: "tribute" | "legacy"; shown: boolean };
function report(name: string, plan: string) {
  void fetch("/api/_site/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, path: "/pricing/", props: { plan, channel: "browser_reminder" } }), keepalive: true }).catch(() => {});
}
export default function CheckoutRecovery() {
  const path = usePathname();
  const [consent, setConsent] = useState(false);
  const [reminder, setReminder] = useState<Reminder | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const saved = raw ? JSON.parse(raw) : null;
      if (saved && ["tribute", "legacy"].includes(saved.plan) && !saved.shown) {
        localStorage.setItem(KEY, JSON.stringify({ ...saved, shown: true }));
        setReminder(saved);
        report("checkout_reminder_shown", saved.plan);
      }
    } catch { /* storage is optional */ }
  }, [path]);
  useEffect(() => {
    if (!consent || reminder) return;
    const remember = (event: MouseEvent) => {
      const el = (event.target as Element | null)?.closest("[data-shipsite-checkout]");
      const plan = el?.getAttribute("data-product");
      if (plan !== "tribute" && plan !== "legacy") return;
      try { localStorage.setItem(KEY, JSON.stringify({ plan, shown: false })); report("checkout_reminder_saved", plan); } catch { /* no success claim */ }
    };
    document.addEventListener("click", remember, true);
    return () => document.removeEventListener("click", remember, true);
  }, [consent, reminder]);
  function clear() { try { localStorage.removeItem(KEY); } catch {} setReminder(null); setConsent(false); }
  if (path !== "/pricing" && path !== "/pricing/") return null;
  return <aside className="result-card" aria-label="Optional checkout reminder">
    {reminder ? <><h2>Your saved plan: {reminder.plan === "tribute" ? "Tribute" : "Legacy"}</h2><p>Plans start with Tribute — $19 once: 60 cloud drafts and 100 photos, compared with 10 photos on Free. Your saved selection and its price remain unchanged.</p><p>You asked this browser to remember your selection. This is a one-time reminder, not a payment confirmation. No special discount or resetting deadline applies.</p><a className="btn btn-primary" href={`/api/pay/checkout?tier=${reminder.plan}`} data-shipsite-checkout data-shipsite-moment="recovery" data-product={reminder.plan} onClick={() => { report("checkout_reminder_resumed", reminder.plan); clear(); }}>{reminder.plan === "tribute" ? "Get Tribute — $19 once" : "Get Legacy — $49 once"}</a><button className="btn btn-secondary" onClick={clear}>Forget this selection</button></> : <label><input type="checkbox" checked={consent} onChange={e => { setConsent(e.target.checked); if (!e.target.checked) clear(); }} /> Remember my selected plan in this browser and remind me once when I return. Optional; no email or personal details are saved.</label>}
  </aside>;
}
