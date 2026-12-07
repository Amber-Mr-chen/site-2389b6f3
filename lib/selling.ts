// Selling is open (owner decision 2026-12-06: "做就直接一步到位" — payments and
// Google sign-in opened in one step, no staged free launch). lib/site-config.json
// sets publicSalesAllowed to true. The preview charges Waffo's test keys
// (PAYMENT_TEST_*, chosen by the Worker from [env.preview]); production charges
// the live PAYMENT_* keys. Paid plans carry real checkout CTAs
// (data-shipsite-checkout → /api/pay/checkout?plan=<tier id>).
export const SELLING_OPEN = true;
