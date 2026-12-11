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
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // chrome
  skipToContent: "Skip to content",
  menu: "Menu",
  close: "Close",
  navLabel: "Main navigation",
  startMemorial: "Create a memorial page",

  // memorial page builder
  mbHeading: "Start the page",
  mbNameLabel: "The person's full name",
  mbNamePlaceholder: "Margaret Ellen Cole",
  mbBornLabel: "Date of birth",
  mbBornPlaceholder: "March 4, 1942",
  mbDiedLabel: "Date of passing",
  mbDiedPlaceholder: "December 30, 2025",
  fictionalExample: "Fictional example memorial",
  mbStoryLabel: "Their story, a few paragraphs",
  mbStoryPlaceholder: "Taught second grade for forty years and grew the tomatoes half the neighborhood ate each August.",
  mbServiceLabel: "Service details (time and place)",
  mbServicePlaceholder: "Visitation Friday 4–7 p.m., Dahl Funeral Home; funeral Saturday 10 a.m.",
  mbNameRequired: "Enter the person's name",
  mbPhotosLabel: "Photos (up to 10 on the free page)",
  mbPhotosButton: "Choose photos",
  mbPhotosHint: "JPG or PNG, up to 10 on the free page.",
  mbRemovePhoto: "Remove this photo",
  mbShowResult: "View your memorial links",
  mbCreateReady: "Create the memorial page",
  mbCreateWaiting: "Add their name first",
  mbCreating: "Writing the page…",
  mbResultLabel: "The page, as it stands",
  mbSubtitlePrefix: "Remembered for",
  mbPhotosHeading: "Photos",
  mbStoryHeading: "Their story",
  mbServiceHeading: "Service",
  mbGuestbookHeading: "Guestbook",
  mbCandlesHeading: "Candles lit",
  mbPhotoCountOne: "1 photo",
  mbPhotoCountMany: "{count} photos",
  mbShareLinkLabel: "Your page's link",
  mbCopyLink: "Copy link",
  mbOpenVisitor: "Open visitor page",
  mbRetry: "Retry remaining photos",
  mbManage: "Save your private management link",
  mbManual: "Select the visitor link and copy it manually.",
  mbCopied: "Copied",
  mbPublishing: "Creating…",
  mbPublishError: "The page is drawn above, but we could not save it just now. Please try again in a moment.",
  mbPhotoRights: "Choose only photos you own or have permission to share.",
  mbPhotoContact: "Report an image concern",
  mbPhotosFailed: "Your page is saved and live at the link below, but one of the photos did not upload. You can add it again from the page's editor.",
  mbLimitTitle: "Ten photos fill the free page",
  mbLimitFree: "The free page holds up to 10 photos.",
  mbLimitPaid: "Tribute ($19 for 31 days) holds 100; Legacy ($49 for 31 days) holds 1,000.",
  mbLimitWorkaround: "You can keep 10 here and swap them any time.",
  mbLimitFreeLabel: "Free",
  mbLimitPaidLabel: "Tribute",
  mbLimitTributeButton: "Get Tribute — $19 once",
  mbLimitCompareLegacy: "Legacy $49 once",
  mbPrivacyLabel: "Who can open the page",
  mbSampleLink: "See a sample memorial",
  mbPrivacyOpen: "Public",
  mbPrivacyRestricted: "Unlisted — link only",
  mbGuestbookHint: "Friends and family can leave a memory and light a candle.",
  mbClosingCta: "Open the memorial page builder",
  vcClosingCta: "Light a candle",
  owClosingCta: "Answer the questions — get the draft",
  qrClosingCta: "Make the QR code",
  faqHeading: "Questions families ask",
  toolClosingHeading: "When you are ready",
  toolClosingBody: "The tools on this page are free and stay on your device. When you want a page to share — with photos, a guestbook and candles — the builder above is where it starts.",
  vcClosingBody: "A candle is one small ritual. When you want a place that holds the whole story — photos, words, a guestbook — the memorial page builder is where it starts.",
  owClosingBody: "The draft is a beginning. Publish it on a memorial page where family can add photos, light candles and sign the guestbook.",
  qrClosingBody: "The code is ready to print. It works best pointing at a memorial page of your own — the builder above is where that starts.",
  homeStripMore: "Light a candle of your own",
  homeCandleRitualCta: "Light a candle",
  exampleLoad: "Load an example",
  exampleCredit: "The example uses a fictional memorial written for this page. Its text is dedicated to the public domain (CC0): free to reuse and adapt.",
  homeMoreHeading: "More ways to remember them",
  homeMoreBody:
    "Three more free tools, right here: light a candle in their name, draft the obituary in your own words, and make a QR code that opens the memorial page at the service.",
  homeCandleToolHeading: "Light a virtual candle",
  homeObituaryToolHeading: "Obituary writer",
  homeQrToolHeading: "Funeral QR code",
  homeContactHeading: "Write to us",
  homeContactIntro:
    "A question about a page, a payment or a story you want to tell? Send a message and we will reply within a day.",

  // virtual candle
  vcCaption: "This candle burns for the person you are remembering",
  vcHeading: "Light a Virtual Candle",
  vcNameLabel: "Who this candle is for",
  vcNamePlaceholder: "Daniel Whitfield",
  vcYourNameLabel: "Your name",
  vcYourNamePlaceholder: "Susan Hale",
  vcNameRequired: "Add your name first",
  vcMessageLabel: "Your message (optional)",
  vcMessagePlaceholder: "A few words, kept beside the flame…",
  vcHoursLabel: "Burns for",
  vcHoursValue: "{hours} h",
  vcLight: "Light the candle",
  vcLit: "Burning",
  vcBlowOut: "Blow it out",
  vcAdded: "Added to the candle wall",
  vcWallHeading: "Candles burning now",
  vcWallEmpty: "No candle is burning yet. The first one could be yours.",
  vcCount: "{n} candles have been lit here",
  vcPending: "Your candle joins the wall in a moment.",

  // obituary writer
  owHeading: "Write the obituary",
  owNameLabel: "Their full name",
  owNamePlaceholder: "Jane Marie Alvarez",
  owBornLabel: "Born",
  owBornPlaceholder: "March 4, 1947",
  owDiedLabel: "Died",
  owDiedPlaceholder: "December 30, 2025",
  owLivedLabel: "Lived in",
  owLivedPlaceholder: "Cedar Falls, Iowa",
  owWorkLabel: "Worked as",
  owWorkPlaceholder: "A second-grade teacher at Lincoln Elementary for 40 years",
  owFamilyLabel: "Survived by",
  owFamilyPlaceholder: "Her husband Robert, three children and seven grandchildren",
  owQualitiesLabel: "Remembered for",
  owQualitiesPlaceholder: "Hand-written birthday cards, always a day early",
  owStyleLabel: "Style of the draft",
  owStyleWarm: "Warm",
  owStyleFormal: "Formal",
  owStyleBrief: "Brief",
  owDividerHint: "Any line you skip is left out of the draft.",
  owPrivacyHint: "Everything runs in your browser. Nothing you type leaves this page.",
  owWriteReady: "Write the obituary",
  owWriteWaiting: "Add their name first",
  owWriting: "Writing…",
  owErrorEmpty: "Enter their name",
  owResultLabel: "Your draft",
  owCopy: "Copy",
  owCopied: "Copied",
  owDownload: "Download (.txt)",
  owEditHint: "Edit the draft here — nothing is saved until you copy or download it.",
  owCloudButton: "Rewrite with the cloud model",
  owCloudBusy: "Writing with the cloud model…",
  owCloudHint: "A free on-device draft is above. A Tribute or Legacy pass also writes a fuller cloud draft.",
  owCloudAuth: "Sign in to use cloud drafting — the on-device draft works without an account.",
  owCloudAuthAction: "Sign in",
  owCloudPlan: "Cloud drafting is part of the Tribute and Legacy passes. Your on-device draft above is free and stays yours.",
  owCloudPlanAction: "See passes",
  owCloudQuota: "Your pass includes {limit} cloud drafts in its 31 days — they are used. It resets {resets}.",
  owCloudKey: "Cloud drafting is not connected right now. Please try again later.",
  owCloudFailed: "The cloud draft did not come back. Your on-device draft is unchanged — please try again.",
  owCloudDone: "Cloud draft ready",

  // funeral QR code
  qrHeading: "Make the funeral QR code",
  qrInputLabel: "Your memorial page link",
  qrInputPlaceholder: "https://onlinememorial.shop/m/margaret-ellis/",
  qrWorking: "Making the QR code…",
  qrGenerateReady: "Generate QR code",
  qrGenerateWaiting: "Paste the page link first",
  qrPrivate: "Use the plain visitor link, without an editing path, credentials, query or fragment. Never print your management link.",
  qrInvalid: "Paste the memorial link as a full address starting with http",
  qrDownload: "Download PNG",
  qrDownloadSvg: "Download SVG",
  qrPrintHint: "The PNG is 660 pixels square. Use the SVG to resize the code for print, then test it with a phone.",
  qrResultLabel: "Your funeral QR code",

  // pricing + contact
  pricingBadge: "Most chosen",
  pricingFreeCta: "Start free",
  contactNameLabel: "Your name",
  contactNamePlaceholder: "Susan Hale",
  contactEmailLabel: "Your email",
  contactEmailPlaceholder: "you@example.com",
  contactMessageLabel: "How can we help?",
  contactSend: "Send message",
  contactMessageRequired: "Write your message.",
  mbUnlistedNote: "Link only: this page is not listed or searchable.",
  mbOfferTitle: "Your page is live — a one-time pass keeps it richer",
  mbOfferB1: "Up to 100 photos instead of 10",
  mbOfferB2: "60 cloud obituary drafts over 31 days",
  mbOfferTerms: "Tribute $19 once · Legacy $49 once — never a subscription",
  contactSending: "Sending…",
  contactSent: "Message sent — we will reply within a day.",
  contactFailed: "Something went wrong — please try again.",

  // shared tool chrome
  toolError: "Something went wrong. Please try again.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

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
