# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-03 · Maker chose build: The home route "/" renders a runnable surface for every tool the platform's real-use steps drive there: a candle-lighter embed with data-capability="candle-ligh — why: QA run run_30161e38-de2-infra-qa blocked: the platform's real-use steps drive candle-lighter, obituary-writer and contact-message on route "/" but the home HTML only carries data-capability="memorial-builder" and "condolence-form"; the comp (from run_30161e38-de2-infra-qa)
- 2026-12-03 · Maker chose build: Make every server-side tool drivable by QA and a real visitor: the memorial-builder's Story step field marked data-tool-input="story" and Photos step file input — why: The Worker fix restores the server, but five findings are pure frontend defects QA and the real-path runner cannot get past: unmarked inputs (story/photos), a condolence submit button with no action marker, no example loader on the builder (from run_5992e306-2dd)
- 2026-12-03 · Site launches free-first: no sign-in or checkout controls anywhere. Pricing tiers show a "Coming soon" pill (ui-strings prComingSoon); the ObituaryWriter cloud section has no sign-in anchor and a 401 shows the owCloudSoo — why: free_first_entry_points fails the build while data-shipsite-google-login / data-shipsite-checkout exist; payments and sign-in come back only when the owner connects them. (from run_4acb4ad2-bf9)

## Open issues
_(none yet)_

## Lessons
- 2026-12-03 · Pages whose content/*.json declares its own non-redundant JSON-LD (a @graph, or a single SoftwareApplication/Product) never get the renderer's default WebPage node, so they render no dateModified and fail run_build_check — why: run_build_check flagged content-freshness on /, /light-a-virtual-candle/, /online-obituary-writer/, /pricing/ after the B5 repair (2026-12-03): completeJsonLd stamps dateModified only on Article/WebPage nodes and isRedundantWebPageSchema skips any schema that  (from run_9c9b4009-2e1)
- 2026-12-03 · The platform's real-use step drives every tool on route "/": each tool needs its [data-capability="…"] surface rendered on the home page, not only on its own route (/light-a-virtual-candle/, /online-obituary-writer/, /co — why: QA run run_30161e38-de2-infra-qa: platform log "real-use-run:candle-lighter: no tool surface … on /" while the component rendered fine on its own route; condolence-form passed only because its embed was already on "/". (from run_30161e38-de2-infra-qa)
- 2026-12-03 · SiteChrome is a platform contract: SiteHeader takes { config: SiteConfig; currentPath?: string } and calls usePathname(); SiteFooter takes { config: SiteConfig } and must render config.footerGroups (legal links) from the — why: The build check's site_chrome_contract names each rule every round and QA blocks release while one stays; the footer rule was hit because SiteFooter read site-config.json directly instead of the config prop. (from run_4acb4ad2-bf9)
- 2026-12-03 · The recipe stylesheet is emitted as public/__shipsite/static/recipe.<hash>.css with the hash in lib/static-assets.json. After editing components/native/recipe-styles.ts, delete the old hashed file from public/ or it ship — why: Hit in this repair: emit regenerated a new hash but left recipe.bafaab97c5d9ee10.css behind in public/. (from run_4acb4ad2-bf9)
- 2026-12-03 · SiteHeader's props in components/site/SiteChrome.tsx are a platform contract: config: SiteConfig is required, currentPath? is accepted, and the component itself calls usePathname() for aria-current. Never narrow or resha — why: The build check's site_chrome_contract fails the version while the signature differs; the platform compiles FrozenCopy and NativeToolHome against this exact shape. (from run_4acb4ad2-bf9)
