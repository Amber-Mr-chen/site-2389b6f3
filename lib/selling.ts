// Selling is closed: the payment platform's live keys are not saved yet, so
// lib/site-config.json sets publicSalesAllowed to false and no page may offer
// a checkout control (data-shipsite-checkout) or a link into /api/pay. Paid
// plans stay on the pricing page as "Coming soon". Flip this one flag when
// buying turns on (and restore the pricing page's checkout CTAs in
// content/pricing.json at the same time).
export const SELLING_OPEN = false;
