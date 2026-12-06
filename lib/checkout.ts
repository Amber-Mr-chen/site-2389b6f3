// The site's selling switch — one flag for every buy control.
//
// Paywall.tsx is a "use client" module: a server component (the static
// pricing page) must not import from it, because a client module's exports
// become client references in a server render, not values. This plain module
// is importable from both client and server components.
//
//   true  → paid tiers and paywall cards show their real buy control:
//           data-shipsite-checkout → /api/pay/checkout?plan=<tier>.
//   false → paid tiers show "Coming soon" pills and every card links
//           /pricing/ — no data-shipsite-checkout anywhere (free-first).
//
// true since 2026-12-06: the owner asked for the test-mode checkout entry on
// the pricing page (orq_rao3c41ext) and the Waffo test keys are bound —
// GET /api/pay/status answers {"keysBound":true,"mode":"test"}. Flip it to
// false to close selling again.
export const CHECKOUT_OPEN = true;
