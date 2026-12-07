// Selling is OPEN: the owner decided the site launches with payments and
// Google sign-in fully working in one step, never as a free-only staging
// launch (owner decision 2026-12-06). The preview charges Waffo's test keys;
// production charges the live PAYMENT_* keys and, until the owner saves them,
// its checkout answers with a human-readable notice instead of raw JSON.
// Flip this one flag to false only on the owner's own instruction to pause
// sales (and reword the pricing page's CTAs in content/pricing.json too).
export const SELLING_OPEN = true;
