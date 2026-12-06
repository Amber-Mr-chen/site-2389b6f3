// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Chrome
  skipToContent: "Skip to content",
  navMenu: "Menu",
  navClose: "Close",
  navAria: "Site navigation",
  navMenuAria: "Site menu",
  faqHeading: "Questions families ask",
  clFaqHeading: "Questions about lighting a candle",
  owFaqHeading: "Questions about writing an obituary",
  cmFaqHeading: "Questions about free memorial websites",
  mpFaqHeading: "Questions about creating a memorial page",
  signIn: "Sign in",
  signInSoon: "Sign-in coming soon",
  signOut: "Sign out",
  headerCta: "Create a memorial page",
  footerPhotoCredit: "Photographs courtesy of Pexels contributors.",
  footerMadeWith: "Made with",
  footerSmallprint:
    "Free memorial pages, candles and obituary drafts; one-time paid upgrades, no subscription.",

  // Candle wall (shared)
  cwLabel: "A live candle wall",
  cwCount: "{count} candles lit on Online Memorial",
  cwLatest: "Lit recently",
  cwEmpty: "The first candle lights this wall.",
  cwError: "The candle wall is resting for a moment — try again shortly.",
  cwLightYours: "Light a candle",

  // Memorial builder
  mbLegend: "Create the memorial page",
  mbRailLabel: "Progress",
  mbStepName: "Name",
  mbStepStory: "Story",
  mbStepPhotos: "Photos",
  mbStepPublish: "Publish",
  mbStageName: "Who is this page for?",
  mbStageStory: "Write their story",
  mbStagePhotos: "Add their photos",
  mbStageFinish: "Service details and privacy",
  mbDialogTitle: "Before you publish",
  mbDialogLine: "{name}'s memorial page is ready to go live.",
  mbDialogFreeHeading: "Remember, free",
  mbDialogFreeNote: "Online forever, with candles, guestbook messages and family editing.",
  mbDialogTributeHeading: "Get Tribute — $19 once",
  mbDialogTributeNote: "Keepsake exports, a video tribute and more help writing their story.",
  mbDialogFree: "Publish free now",
  mbDialogSee: "See Tribute pricing",
  mbDialogCancel: "Go back and edit",
  mbPrivacyPassword: "Family password",
  mbPasswordLabel: "Family password",
  mbPasswordHint: "Only visitors who enter it can read the page.",
  mbErrorPassword: "Choose a family password, or switch back to public.",
  mbComingTitle: "Coming up",
  mbComingPhotos: "Add more photographs",
  mbComingStory: "Write their full story",
  mbComingShare: "Share the link with family",
  mbComingDone: "done",
  mbComingTodo: "to do",
  mbSubmit: "Create the memorial page",
  mbStepSaving: "Saving their page",
  mbStepDone: "Their page is ready",
  mbCandlesEmpty: "No candles lit yet - family and friends can light the first one.",
  mbEmptyResult: "Their page preview and your share link appear here.",  mbIntro: "Only their name is needed to begin.",
  mbFirstUseHint: "No account is needed. The page is public unless you choose private or a family password in the last step.",
  mbNext: "Continue",
  mbBack: "Back",
  mbNameLabel: "Their name",
  mbBornLabel: "Birth year (e.g. 1941)",
  mbDiedLabel: "Year they died (optional)",
  mbStoryLabel: "Their story",
  mbStoryHint: "A few lines are plenty - you can edit any time.",
  mbPhotosLabel: "Photos",
  mbAddPhotos: "Add photos",
  mbPhotosHint: "The first photo becomes the portrait. Photos are used only to display on the memorial page — never sold or reused, and the family can remove them at any time.",
  mbChoose: "Choose photos",
  mbNoPhotos: "No photos chosen yet",
  mbServiceLabel: "Service details (optional)",
  mbServicePlaceholder: "St Mary's Church, Friday at 2 pm — donations to the hospice",
  mbDonationLabel: "Donations link (optional)",
  mbDonationHint: "Donations go straight to the family — the platform takes no cut.",
  mbPrivacyLabel: "Who can visit",
  mbPrivacyPublic: "Anyone with the link",
  mbPrivacyUnlisted: "Only people the family invites",
  mbSubmitWorking: "Publishing…",
  mbSubmitNeedName: "Add the person's name",
  mbResultIntro: "The page is live — this is how it looks:",
  mbOpenPage: "Open the page",
  mbCopyLink: "Copy share link",
  mbCopyEdit: "Copy edit link",
  mbCopied: "Copied",
  mbKeepLink: "Keep this link — it is the only way to edit the page:",
  mbErrorName: "Enter the person's name to create the page.",
  mbErrorNetwork: "We couldn't reach the server — check your connection and try again.",
  mbLimitTitle: "Your one free memorial page is already published",
  mbLimitFreeName: "Remember — free",
  mbLimitFreeValue: "1 memorial page, online always",
  mbLimitPaidName: "Tribute — $19 once",
  mbLimitPaidValue: "60 cloud drafts over 31 days",
  mbLimitCta: "See the Tribute pass — $19 once",
  mbLimitTerms: "One-time pass, no subscription.",
  mbLimitWorkaround: "Your page stays online free — share its link with the family.",
  mbExampleLoad: "Load the worked example (fills the fields below)",
  mbExampleCredit:
    "Worked example — Margaret Anne Ellis (1941–2024). Her details are invented for this demonstration; the text is public domain (CC0).",

  // Candle lighter
  clLegend: "Light a candle",
  clIntro: "The candle stays lit on the wall.",
  clPersonLabel: "Who is the candle for?",
  clMessageLabel: "A short message (optional)",
  clMessagePlaceholder: "Always in our hearts",
  clPersonPh: "Their name",
  clSubmit: "Light the candle",
  clSubmitWorking: "Lighting…",
  clSubmitNeedPerson: "Name the person first",
  clErrorName: "Please name the person the candle is for.",
  clErrorNetwork: "The candle didn't light — check your connection and try again.",
  clLitFor: "Your candle is lit for {person} — “{message}” It is candle number {n} on this wall, and it stays lit.",
  clLitNoMessage: "Your candle is lit for {person}. It is candle number {n} on this wall, and it stays lit.",
  clShareLine: "Share this candle:",
  clCopy: "Copy link",
  clCopied: "Copied",
  clWallNote: "Your candle appears on the wall below too.",
  clEmptyResult: "Name the person, add a few words if you like, then light the candle — it joins the wall with your message.",
  clExampleLoad: "Load the worked example",
  clExampleCredit: "Worked example — Eleanor Thompson, a fictional remembrance written for this site (CC0).",

  // Condolence form (guestbook demo)
  cfLegend: "Leave a condolence",
  cfIntro: "This writes to the guestbook of our example page — messages reach the family for approval before they appear.",
  cfExampleLoad: "Load the worked example",
  cfExampleCredit: "Worked example — Cousin Ruth's message for Margaret Ellis's guestbook, written for this site (CC0).",
  cfNameLabel: "Your name",
  cfMessageLabel: "Your message",
  cfMessagePlaceholder: "A memory, a few kind words…",
  cfTargetLabel: "On the example page of",
  cfSubmit: "Send for review",
  cfSubmitWorking: "Sending…",
  cfSubmitNeedMessage: "Write a message first",
  cfErrorEmpty: "Please write a message before sending.",
  cfErrorName: "Add your name so the family knows who it is from.",
  cfErrorNetwork: "The message didn't send — check your connection and try again.",
  cfDone: "Thank you, {name} — your message is waiting for the family to approve it. It isn't shown on the page yet.",
  cfLimit: "You've written a few messages already — please try again a little later.",
  cfEmptyResult: "Your message reaches the family first — nothing appears on the page until they approve it.",

  // Obituary writer
  owLegend: "Write the obituary",
  owIntro: "Answer what you know — the draft weaves it together, and you edit every word.",
  owNameLabel: "Their full name",
  owYearsLabel: "Years (optional)",
  owHometownLabel: "Where they lived",
  owFamilyLabel: "The family they leave",
  owWorkLabel: "Their work or life's calling",
  owMemoriesLabel: "A memory or two",
  owStyleLabel: "Draft style",
  owStyleTraditional: "Traditional notice",
  owStyleWarm: "Warm and personal",
  owStyleCelebration: "Celebration of life",
  owMoreOptions: "More options",
  owSubmit: "Write my draft",
  owSubmitWorking: "Writing the draft…",
  owSubmitNeedName: "Add their name first",
  owErrorName: "Enter your loved one's name to start the draft.",
  owDraftTitle: "Your draft",
  owWords: "{n} words",
  owCopy: "Copy draft",
  owCopied: "Copied",
  owDownload: "Download .txt",
  owEdit: "Edit the draft",
  owDoneEditing: "Back to the draft",
  owResultEmpty: "Your draft appears here, ready to edit.",
  owCloud: "Draft with the cloud model",
  owCloudNote: "Part of Tribute — weaves a longer, warmer draft from the same answers.",
  owCloudWorking: "The cloud model is writing…",
  owCloudKeyMissing: "Cloud drafting isn't connected yet — the site owner still needs to add the model key. Your on-device draft above works as usual.",
  owCloudSignIn: "Sign in to use the cloud model",
  owCloudSoon: "Cloud drafting isn't available yet — your on-device draft above works as usual.",
  owCloudQuota: "Tribute includes {n} cloud drafts a month — yours are used up until {date}. Your on-device draft above always works.",
  owCloudDaily: "The site's daily cloud quota is used up — it returns at 08:00 UTC. Your on-device draft above always works.",
  owCloudError: "The cloud draft didn't come back — your on-device draft above still stands.",
  owCloudBlocked: "Cloud drafting isn't connected yet — the site owner still needs to add the model key. Your on-device draft above works as usual.",
  owAllowance: "{used} of {limit} cloud drafts used this month — resets {date}.",
  owSaved: "Your answers are saved — after signing in, the cloud model picks up where you left off.",

  // Contact form
  ctLegend: "Send a message",
  ctIntro: "Questions, corrections, a page that needs removing — this reaches the operator directly.",
  ctExampleLoad: "Load the worked example",
  ctExampleCredit: "Worked example — Sam's question about a page photo, written for this site (CC0).",
  owExampleLoad: "Load the worked example",
  owExampleCredit: "Worked example — Margaret Ellis of Leeds. These answers are a demonstration composed by this site and released under CC0.",
  ctNameLabel: "Your name",
  ctEmailLabel: "Your email",
  ctTopicLabel: "What is this about?",
  ctMessageLabel: "Your message",
  ctTopicMemorial: "A memorial page",
  ctTopicObituary: "An obituary draft",
  ctTopicBilling: "A payment or plan",
  ctTopicPrivacy: "Privacy or removal",
  ctSubmit: "Send message",
  ctSubmitWorking: "Sending…",
  ctSubmitNeedFields: "Add your message first",
  ctStatusIdle: "",
  ctStatusSent: "Your message was sent. A reply usually comes within a day or two.",
  ctStatusError: "The message didn't send — please try again in a moment.",
  ctErrorEmail: "Please enter a valid email address.",
  ctErrorFields: "Add your name and a short message, then send.",

  // Pricing page (chrome around the approved plan copy)
  prRecommended: "Recommended",
  prOnce: "once",
  prFreeNote: "free forever",
  prBuyTribute: "Get Tribute — $19 once",
  prBuyLegacy: "Get Legacy — $49 once",
  prComingSoon: "Coming soon",
  prTrust: "One-time payment · nothing renews · refunds within 14 days",
  prCheckoutUnavailable: "Checkout isn't connected yet — the owner's payment key is still being set up.",
  prNotePaid: "Payment received — your pass is active. Everything it unlocks is ready below.",
  prNotePending: "We haven't received the payment confirmation yet — give it a moment, then reload this page.",
  prNoteUnknown: "We couldn't find that order — if you just paid, give it a moment and reload this page.",
  prTableNote: "The exact numbers behind each pass, in one place.",

  // Home: embedded surfaces
  obituaryWriterTitle: "Draft the obituary",
  guestbookTitle: "Leave a message of condolence",
  contactFormTitle: "Write to us",

  // Legal pages
  legalFaqHeading: "Common questions",
  legalBackCta: "Create a free memorial page",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
