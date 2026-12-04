// The site's own stylesheet. PageRenderer inlines this string into every
// page's head. One system: tokens at the top, then chrome, controls, hero,
// the tool surfaces, and the section rhythms every page shares.
export const recipeStyles: string = `
@font-face {
  font-family: 'Source Serif 4';
  src: url('/fonts/source-serif-4-latin.woff2') format('woff2');
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Source Sans 3';
  src: url('/fonts/source-sans-3-latin.woff2') format('woff2');
  font-weight: 300 700;
  font-style: normal;
  font-display: swap;
}

:root {
  --background: #1f2830;
  --background-deep: #1a222a;
  --surface: #2a3640;
  --surface-alt: #33404d;
  --field: #242f39;
  --text: #f4eee3;
  --text-soft: #ddd5c6;
  --text-muted: #b7c1c9;
  --accent: #e2a35c;
  --accent-bright: #f0bd85;
  --accent-deep: #cf9148;
  --secondary: #9db8ac;
  --line: #78868f;
  --line-strong: #8b98a2;
  --bad: #f0a396;
  --ok: #9fcdae;
  --font-display: 'Source Serif 4', Georgia, 'Times New Roman', serif;
  --font-body: 'Source Sans 3', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --type-display: clamp(2rem, 1.1rem + 2.4vw, 2.625rem);
  --type-h2: 1.625rem;
  --type-h3: 1.1875rem;
  --type-lead: 1.1875rem;
  --type-body: 1.0325rem;
  --type-small: 0.875rem;
  --radius: 10px;
  --radius-photo: 150px 150px 12px 12px;
  --space-related: 12px;
  --space-group: 28px;
  --space-section: 48px;
}

*, *::before, *::after { box-sizing: border-box; }
html {
  color-scheme: dark;
  scroll-behavior: smooth;
}
body {
  margin: 0;
  background: var(--background);
  color: var(--text);
  font-family: var(--font-body);
  font-size: var(--type-body);
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
}
h1, h2, h3, .lead { text-wrap: balance; }
p, li, figcaption { text-wrap: pretty; }
h1, h2, h3 {
  font-family: var(--font-display);
  font-weight: 600;
  line-height: 1.22;
  color: var(--text);
  margin: 0 0 var(--space-related);
}
h1 { font-size: var(--type-display); }
h2 { font-size: var(--type-h2); }
h3 { font-size: var(--type-h3); }
p { margin: 0 0 var(--space-related); }
img { max-width: 100%; }
a { color: var(--accent-bright); }
a:hover { color: var(--accent); }
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 3px;
}
::selection { background: rgba(226, 163, 92, 0.35); }

.page { display: flex; flex-direction: column; min-height: 100vh; }
.page > main { flex: 1 0 auto; }
.container {
  max-width: 1200px;
  margin-inline: auto;
  padding-inline: clamp(16px, 4vw, 32px);
}
.prose { max-width: 72ch; margin-inline: auto; }

.skip-link {
  position: fixed;
  top: -60px;
  left: 12px;
  z-index: 60;
  background: var(--accent);
  color: #26201a;
  padding: 10px 18px;
  border-radius: 0 0 var(--radius) 0;
  font-weight: 600;
  text-decoration: none;
}
.skip-link:focus {
  top: 12px;
}

main a:not([class]) { text-decoration: underline; text-underline-offset: 2px; }

/* ---- Header ---- */
.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--background-deep);
}
.header-bar {
  display: flex;
  align-items: center;
  gap: var(--space-group);
  min-height: 64px;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--text);
  text-decoration: none;
}
.brand:hover { color: var(--accent-bright); }
.brand-mark { display: block; }
.brand-name {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.1rem;
  letter-spacing: 0.01em;
}
.header-nav {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.header-link {
  color: var(--text-muted);
  text-decoration: none;
  font-size: 0.9375rem;
  padding: 10px 12px;
  border-radius: 8px;
}
.header-link:hover { color: var(--text); background: rgba(244, 238, 227, 0.06); }
.header-link[aria-current='page'] { color: var(--accent-bright); }
.header-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-related);
}
.signin-link {
  background: none;
  border: 0;
  color: var(--text-muted);
  font: inherit;
  font-size: 0.9375rem;
  text-decoration: underline;
  text-underline-offset: 3px;
  padding: 10px 8px;
  cursor: pointer;
  border-radius: 8px;
}
.signin-link:hover:not([disabled]) { color: var(--text); }
.signin-link[disabled] { opacity: 0.55; cursor: not-allowed; }
.signin-pending { text-decoration: none; opacity: 0; }
.menu-btn { display: none; }
.mobile-nav { display: contents; }

/* ---- Buttons: one family, one fill per role ---- */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: var(--radius);
  border: 0;
  font-family: var(--font-body);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.2;
  min-height: 48px;
  padding: 12px 26px;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease;
}
.btn-primary {
  --ink-on-accent: #26201a;
  background: var(--accent);
  color: var(--ink-on-accent);
}
.btn-primary:hover { --ink-on-accent: #26201a; background: #ecb571; color: var(--ink-on-accent); }
.btn-primary:active { background: var(--accent-deep); }
.btn-primary[aria-disabled='true'],
.btn-primary.is-notready {
  background: #57503f;
  color: #d8d1c1;
  cursor: not-allowed;
}
.btn-primary[aria-disabled='true']:hover { background: #57503f; color: #d8d1c1; }
.btn-secondary {
  background: transparent;
  color: var(--text);
  border: 2px solid var(--line-strong);
  padding: 10px 24px;
}
.btn-secondary:hover { border-color: var(--accent); color: var(--accent-bright); }
.btn-secondary:active { background: var(--field); border-color: var(--accent-bright); }
.btn-small { min-height: 40px; padding: 7px 16px; font-size: 0.9rem; }
.btn-header-cta { min-height: 42px; padding: 9px 18px; font-size: 0.9375rem; }
.quiet-action, .wall-link {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 4px 2px;
  color: var(--accent-bright);
  text-decoration: underline;
  text-underline-offset: 3px;
  background: none;
  border: 0;
  font: inherit;
  cursor: pointer;
}
.quiet-action:hover, .wall-link:hover { color: var(--accent); }

/* ---- Hero ---- */
.hero { padding: clamp(18px, 2.6vw, 34px) 0 var(--space-group); }
.hero-inner { max-width: 900px; }
.hero-title { margin-bottom: 10px; }
.hero-lede {
  color: var(--text-soft);
  font-size: 1.0625rem;
  line-height: 1.6;
  max-width: 68ch;
  margin: 0;
}

/* ---- Tool area ---- */
.tool-row {
  display: grid;
  grid-template-columns: minmax(0, 780px);
  justify-content: center;
  gap: var(--space-group);
  padding-bottom: var(--space-group);
}
.tool-under { display: grid; gap: var(--space-related); }
.wall-link {
  justify-self: start;
  color: var(--accent-strong);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  padding: 6px 2px;
}
.tool-card {
  background: var(--surface);
  border-radius: 14px;
  padding: clamp(20px, 3vw, 30px);
}
.tool-title { font-size: 1.375rem; margin-bottom: 6px; }
.tool-intro {
  color: var(--text-muted);
  font-size: 0.9375rem;
  margin-bottom: var(--space-group);
}
.tool-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-related) 18px;
}
.field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.field-wide { grid-column: 1 / -1; }
.field label, .field-label {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text);
}
.field-hint {
  color: var(--text-muted);
  font-size: var(--type-small);
  margin: 0;
}
.field input, .field select, .field textarea {
  background: var(--field);
  color: var(--text);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  font: inherit;
  font-size: 1rem;
  padding: 10px 14px;
  min-height: 44px;
  width: 100%;
}
.field textarea { resize: vertical; line-height: 1.5; }
.field input::placeholder, .field textarea::placeholder { color: #94a0a9; }
.field input:hover, .field select:hover, .field textarea:hover { border-color: var(--line-strong); }
.field input:focus-visible, .field select:focus-visible, .field textarea:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.field select {
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5 6 6.5 11 1.5' fill='none' stroke='%23b7c1c9' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  padding-right: 38px;
}

.upload-zone {
  position: relative;
  border: 2px dashed var(--line);
  border-radius: var(--radius);
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  min-height: 68px;
}
.upload-zone.is-dragover { border-color: var(--accent); background: rgba(226, 163, 92, 0.07); }
.file-input {
  color: var(--text-muted);
  font-size: var(--type-small);
  max-width: 100%;
}
.file-input::file-selector-button {
  font: inherit;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 8px 14px;
  margin-right: 10px;
  cursor: pointer;
}
.file-input:hover::file-selector-button { border-color: var(--accent); }
.upload-names {
  color: var(--text-muted);
  font-size: var(--type-small);
  word-break: break-word;
  flex: 1 1 160px;
}

.capability-actions { margin-top: 20px; }
.btn-publish { min-width: 220px; }
.tool-result { margin-top: 22px; }
.result-hint { color: var(--text-muted); font-size: 0.9375rem; margin: 0; }
.form-error { color: var(--bad); font-size: 0.9375rem; margin: 0; font-weight: 600; }
.done-line {
  background: rgba(159, 205, 174, 0.12);
  color: var(--ok);
  border-radius: var(--radius);
  padding: 12px 16px;
  margin: 0;
  font-size: 0.9375rem;
}
.progress-block { display: grid; gap: 8px; }
.progress-label { color: var(--text-soft); font-size: 0.9375rem; margin: 0; }
.progress-track {
  height: 8px;
  border-radius: 99px;
  background: #3d4a57;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 99px;
  transition: width 300ms ease;
}

.memorial-preview, .draft-result, .lit-result {
  background: var(--surface-alt);
  border-radius: 12px;
  padding: 22px;
  display: grid;
  gap: 12px;
  animation: rise 280ms ease;
}
.result-flag {
  color: var(--secondary);
  font-size: var(--type-small);
  font-weight: 600;
  margin: 0;
}
.preview-arch {
  width: 116px;
  height: 148px;
  border-radius: var(--radius-photo);
  overflow: hidden;
  background: var(--field);
  display: flex;
  align-items: center;
  justify-content: center;
}
.preview-arch img { width: 100%; height: 100%; object-fit: cover; }
.preview-monogram {
  font-family: var(--font-display);
  font-size: 2rem;
  color: var(--accent);
}
.preview-name { font-size: 1.375rem; margin: 0; }
.preview-dates, .preview-service {
  color: var(--text-muted);
  font-size: 0.9375rem;
  margin: 0;
}
.preview-story { margin: 0; color: var(--text-soft); }
.preview-candles {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-muted);
  font-size: var(--type-small);
}
.share-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.share-url {
  font-size: var(--type-small);
  color: var(--text-soft);
  word-break: break-all;
  flex: 1 1 220px;
}
.manage-line { color: var(--text-muted); font-size: var(--type-small); margin: 0; }
.btn-open { justify-self: start; }

.lit-flame { display: flex; justify-content: center; }
.lit-line { margin: 0; text-align: center; color: var(--text-soft); }
.wall-note { color: var(--text-muted); font-size: var(--type-small); margin: 0; }

.draft-head { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.draft-title { font-size: var(--type-h3); margin: 0; }
.word-count { color: var(--text-muted); font-size: var(--type-small); }
.draft-text p { margin: 0 0 12px; font-family: var(--font-display); font-size: 1.0325rem; line-height: 1.6; }
.draft-text.is-hidden { display: none; }
.draft-editor {
  background: var(--field);
  color: var(--text);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  font: inherit;
  padding: 12px 14px;
  width: 100%;
}
.draft-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.cloud-lane {
  border-top: 0;
  background: rgba(157, 184, 172, 0.08);
  border-radius: 10px;
  padding: 16px;
  display: grid;
  gap: 10px;
  justify-items: start;
}
.cloud-note { color: var(--text-muted); font-size: var(--type-small); margin: 0; }
.cloud-allowance, .cloud-message {
  color: var(--text-soft);
  font-size: var(--type-small);
  margin: 0;
}

/* ---- Candle wall (the signature object) ---- */
.candle-wall {
  background: var(--surface);
  border-radius: 14px;
  padding: 22px;
}
.candle-wall-head { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
.candle-wall-heading { font-size: 1.125rem; margin: 0; }
.candle-count { color: var(--accent-bright); font-size: var(--type-small); margin: 0; }
.candle-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
  gap: 16px 8px;
}
.candle-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 3px;
  animation: rise 280ms ease;
}
.candle-person { font-size: 0.84rem; font-weight: 600; color: var(--text-soft); }
.candle-message {
  font-size: 0.8rem;
  color: var(--text-muted);
  font-style: italic;
}
.candle-when { font-size: 0.78rem; color: var(--text-muted); }
.candle-svg { filter: drop-shadow(0 0 7px rgba(226, 163, 92, 0.45)); }
.candle-svg .flame-outer, .candle-svg .flame-core { transform-origin: 12px 13px; animation: flicker 2.8s ease-in-out infinite; }

/* The candle tool's stage: the flame the visitor lights is the first screen's
   focal point and the place the lit candle lands. */
.candle-stage {
  background: #172028;
  border-radius: 12px;
  min-height: clamp(170px, 24vh, 240px);
  margin-bottom: var(--space-group);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.candle-stage .candle-svg, .candle-stage svg { width: 92px; height: 92px; }
.candle-stage[data-lit="working"] svg,
.candle-stage[data-lit="lit"] svg {
  filter: drop-shadow(0 0 16px rgba(226, 163, 92, 0.55));
}
.page:has(.candle-lighter) .hero-title { font-size: clamp(1.9rem, 3.4vw, 2.8rem); }
.tool-row:has(.candle-lighter) { grid-template-columns: minmax(0, 900px); }
@keyframes flicker {
  0%, 100% { transform: scale(1) rotate(0deg); opacity: 1; }
  30% { transform: scale(1.04, 0.97) rotate(-1.2deg); opacity: 0.92; }
  60% { transform: scale(0.97, 1.05) rotate(1deg); opacity: 1; }
}

/* ---- Builder stages, pre-publish dialog, coming-up ---- */
.step-rail {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  list-style: none;
  margin: 0 0 var(--space-related);
  padding: 0;
}
.step-rail li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px 6px 8px;
  border-radius: 999px;
  color: var(--text-muted);
  font-size: var(--type-small);
  font-weight: 600;
}
.step-rail li .rail-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid #465565;
  color: var(--text-muted);
  flex: 0 0 auto;
}
.step-rail li.is-done { color: var(--text-soft); }
.step-rail li.is-done .rail-dot {
  border-color: var(--accent);
  color: var(--accent-bright);
  background: rgba(226, 163, 92, 0.12);
}
.step-rail li.is-active { color: var(--text); background: rgba(226, 163, 92, 0.08); }
.step-rail li.is-active .rail-dot {
  border-color: var(--accent-bright);
  color: var(--accent-bright);
  box-shadow: 0 0 0 3px rgba(226, 163, 92, 0.18);
}
.stage-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: var(--space-group) 0 10px;
  font-size: 1.0325rem;
  font-weight: 600;
  color: var(--text);
}
.stage-title::after {
  content: "";
  flex: 1 1 auto;
  height: 1px;
  background: #34414e;
}
.tool-fields > .stage-title:first-child { margin-top: 0; }
.dialog-overlay {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(15, 21, 27, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.dialog-card {
  background: var(--surface);
  border-radius: 16px;
  padding: clamp(20px, 3vw, 30px);
  max-width: 480px;
  width: 100%;
}
.dialog-card h3 { margin: 0 0 8px; font-size: 1.2rem; }
.dialog-card > p { color: var(--text-soft); margin: 0 0 var(--space-related); }
.dialog-options { display: grid; gap: 12px; margin-bottom: var(--space-related); }
.dialog-option { background: var(--background-deep); border-radius: 12px; padding: 14px 16px; }
.dialog-option strong { display: block; margin-bottom: 4px; color: var(--text); }
.dialog-option p { margin: 0; font-size: var(--type-small); color: var(--text-soft); }
.dialog-actions { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.quiet-action.as-button {
  background: none;
  border: none;
  padding: 8px 0;
  font: inherit;
  font-size: 0.9375rem;
  cursor: pointer;
  color: var(--text-soft);
}
.coming-up {
  margin-top: var(--space-related);
  background: var(--background-deep);
  border-radius: 12px;
  padding: 14px 18px;
}
.coming-up h3 { margin: 0 0 8px; font-size: 1rem; }
.coming-up ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.coming-up li {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-soft);
  font-size: var(--type-small);
}
.coming-up li .come-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1.5px solid #465565;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
}
.coming-up li.is-done { color: var(--text); }
.coming-up li.is-done .come-dot {
  border-color: var(--accent);
  background: rgba(226, 163, 92, 0.15);
  color: var(--accent-bright);
}
.coming-up li .come-state { margin-left: auto; color: var(--text-muted); }

/* ---- Sections ---- */
.section { padding: var(--space-section) 0; }
.section > .container > h2, .section > .container > .section-lede, .section > .container > p { max-width: 68ch; }
.section .container > :first-child { margin-top: 0; }

/* ---- Builder: the wizard shows one step at a time, so input → start → result
   stays inside one 1440x900 screen and the loop reads top-down on a phone ---- */
.memorial-builder > .tool-result:empty { display: none; }
.memorial-preview { padding: 16px 18px; }
.preview-arch { width: 60px; height: 72px; }
.preview-story { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.coming-up ul { margin-top: 6px; }
.share-row .share-url { font-size: 0.8125rem; }
.preview-head { display: flex; gap: 14px; align-items: center; }
.preview-initials {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(226, 163, 92, 0.12);
  color: var(--accent-bright);
  font-weight: 600;
  border-radius: 8px;
}
.preview-name { margin: 0; font-size: 1.1rem; }
.preview-dates { margin: 2px 0 0; color: var(--text-muted); font-size: 0.9rem; }
.result-intro { margin: 12px 0 6px; color: var(--text-soft); font-size: 0.9375rem; }
.section-lede { color: var(--text-soft); margin-bottom: var(--space-group); }
.section-toned { background: var(--background-deep); padding: var(--space-section) 0; margin-top: 0; }
.quiet-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}
.quiet-card {
  background: var(--surface);
  border-radius: 12px;
  padding: 20px 22px;
}
.quiet-card h3 { margin-bottom: 6px; }
.quiet-card p { margin: 0; color: var(--text-soft); font-size: 0.9688rem; }
.steps-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}
.step-item { display: flex; gap: 14px; align-items: flex-start; }
.step-num {
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(226, 163, 92, 0.14);
  color: var(--accent-bright);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.05rem;
  display: flex;
  align-items: center;
  justify-content: center;
}
.step-item h3 { margin-bottom: 4px; }
.step-item p { margin: 0; color: var(--text-soft); font-size: 0.9688rem; }
.ritual-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 44px;
  align-items: start;
}
.ritual-prose p { color: var(--text-soft); }
.ritual-photo { margin: 0; }
.ritual-photo img {
  width: 100%;
  border-radius: var(--radius-photo);
  aspect-ratio: 3 / 2;
  object-fit: cover;
  display: block;
}
.ritual-photo figcaption { color: var(--text-muted); font-size: var(--type-small); margin-top: 10px; }
.guestbook-demo {
  background: var(--background-deep);
  border-radius: 16px;
  padding: clamp(20px, 3vw, 34px);
  display: grid;
  grid-template-columns: minmax(0, 340px) minmax(0, 1fr);
  gap: var(--space-group);
  align-items: start;
}
.guestbook-prose h2 { margin-bottom: 8px; }
.guestbook-prose p { color: var(--text-soft); margin-bottom: 10px; font-size: 0.9688rem; }
.faq-list { display: grid; gap: 6px; max-width: 72ch; }
.faq-item {
  background: var(--surface);
  border-radius: 12px;
  padding: 4px 18px;
}
.faq-item summary {
  cursor: pointer;
  font-weight: 600;
  font-size: 1.0325rem;
  padding: 12px 0;
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--text);
}
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary::after {
  content: '+';
  color: var(--accent-bright);
  font-size: 1.3rem;
  line-height: 1;
  flex: 0 0 auto;
}
.faq-item[open] summary::after { content: '−'; }
.faq-item .faq-answer { color: var(--text-soft); padding: 0 0 14px; }
.faq-item .faq-answer p { margin: 0; }
.section-closing { padding: var(--space-section) 0 calc(var(--space-section) + 12px); }
.closing-inner { text-align: center; max-width: 640px; }
.closing-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  flex-wrap: wrap;
  margin-top: 6px;
}

/* ---- Narrow tool pages ---- */
.tool-solo { max-width: 780px; margin-inline: auto; }
.tool-solo .tool-card { padding: clamp(22px, 3vw, 34px); }
.assurance-card {
  background: var(--surface);
  border-radius: 14px;
  padding: clamp(22px, 3vw, 34px);
}
.assurance-card p { color: var(--text-soft); margin: 0; max-width: 72ch; }

/* ---- Document pages (legal, about) ---- */
.doc-hero { padding: 44px 0 var(--space-related); }
.doc-body { padding-bottom: var(--space-section); }
.doc-body h2 { margin-top: var(--space-group); }
.doc-body table {
  width: 100%;
  border-collapse: collapse;
  margin: var(--space-related) 0 var(--space-group);
  font-size: 0.9375rem;
}
.doc-body th, .doc-body td {
  text-align: left;
  padding: 10px 12px;
  border-bottom: 1px solid #3d4a57;
  vertical-align: top;
}
.doc-body th { color: var(--accent-bright); font-weight: 600; }

/* ---- Footer ---- */
.site-footer {
  background: var(--background-deep);
  padding: var(--space-section) 0 var(--space-group);
  margin-top: var(--space-section);
}
.footer-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--space-group);
}
.footer-note { color: var(--text-muted); font-size: var(--type-small); max-width: 34ch; }
@media (max-width: 940px) {
  .footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .footer-grid { grid-template-columns: 1fr; }
}
.footer-heading {
  font-size: 0.9375rem;
  font-weight: 600;
  margin-bottom: 10px;
  color: var(--text);
}
.footer-links { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.footer-link {
  display: inline-block;
  padding: 8px 0;
  color: var(--text-muted);
  text-decoration: none;
  font-size: 0.9375rem;
}
.footer-link:hover { color: var(--accent-bright); text-decoration: underline; }
.footer-smallprint {
  margin-top: var(--space-group);
  color: var(--text-muted);
  font-size: var(--type-small);
  display: grid;
  gap: 4px;
}
.footer-smallprint p { margin: 0; }

@keyframes rise {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 920px) {
  .header-nav, .header-actions .signin-link, .header-actions .btn-header-cta { display: none; }
  .menu-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
    background: transparent;
    border: 2px solid var(--line-strong);
    border-radius: var(--radius);
    color: var(--text);
    font: inherit;
    font-size: 0.9375rem;
    font-weight: 600;
    min-height: 44px;
    padding: 8px 14px;
    cursor: pointer;
  }
  .menu-btn:active { background: var(--field); }
  .mobile-nav { display: block; }
  .mobile-nav { position: relative; display: block; margin-left: auto; }
  .header-bar { flex-wrap: wrap; gap: 10px; }
  .mobile-menu {
    position: absolute;
    top: calc(100% + 8px);
    left: clamp(16px, 4vw, 32px);
    right: clamp(16px, 4vw, 32px);
    background: var(--surface);
    border-radius: 14px;
    box-shadow: 0 14px 34px rgba(10, 14, 18, 0.5);
    padding: 12px;
    z-index: 55;
  }
  .mobile-menu-list { list-style: none; margin: 0; padding: 0; display: grid; }
  .mobile-menu-link {
    display: block;
    padding: 12px 14px;
    border-radius: 8px;
    color: var(--text);
    text-decoration: none;
    font-size: 1rem;
  }
  .mobile-menu-link:hover { background: var(--field); }
  .mobile-menu-link[aria-current='page'] { color: var(--accent-bright); }
  .mobile-menu-actions { padding: 10px 14px 6px; border-top: 1px solid #3d4a57; }
  .tool-row { grid-template-columns: 1fr; }
  .tool-aside { order: 2; }
  .ritual-row, .guestbook-demo { grid-template-columns: 1fr; }
  .quiet-list, .steps-list { grid-template-columns: 1fr; }
  .hero { padding-top: 14px; }
}
/* ---- Pricing: tier cards, comparison table, trust line ---- */
.tier-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  align-items: stretch;
  margin-top: 28px;
}
.tier-card {
  position: relative;
  background: var(--surface);
  border-radius: 16px;
  padding: 28px 26px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.tier-card.tier-featured {
  border: 2px solid var(--accent);
}
.tier-flag {
  align-self: auto;
  vertical-align: middle;
  background: var(--accent);
  color: #26201a;
  font-size: 13px;
  font-weight: 600;
  border-radius: 999px;
  padding: 3px 12px;
}
.tier-card h3 {
  font-size: 22px;
}
.tier-price {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.tier-figure {
  font-family: var(--font-display);
  font-size: 42px;
  line-height: 1;
  color: var(--text);
}
.tier-unit {
  color: var(--sage);
  font-size: 14.5px;
}
.tier-body p {
  color: var(--text-soft);
  font-size: 15.5px;
  line-height: 1.55;
}
.tier-buy {
  margin-top: auto;
}

.tier-buy-soon {
  margin-top: auto;
  display: inline-block;
  align-self: flex-start;
  padding: 10px 20px;
  border: 1px dashed var(--line);
  border-radius: 999px;
  color: var(--text-muted);
  font-size: 0.9375rem;
  letter-spacing: 0.02em;
}
.trust-line {
  margin-top: 20px;
  color: var(--sage);
  font-size: 14.5px;
  max-width: 72ch;
}
.table-scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  margin-top: 20px;
}
.table-scroll table {
  width: 100%;
  border-collapse: collapse;
  font-size: 15px;
}
.table-scroll caption {
  text-align: left;
  color: var(--sage);
  font-size: 14px;
  padding-bottom: 10px;
}
.table-scroll th,
.table-scroll td {
  text-align: left;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(244, 238, 227, 0.14);
}
.table-scroll thead th {
  color: var(--sage);
  font-size: 14px;
  font-weight: 600;
}
.table-scroll tbody th {
  color: var(--text);
  font-weight: 600;
}
.table-scroll td {
  color: var(--text-soft);
}

/* ---- About ---- */
.about-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 48px;
  max-width: 1080px;
  margin-inline: auto;
}
.about-note {
  max-width: 780px;
  margin-inline: auto;
  background: var(--surface);
  border-radius: 16px;
  padding: 32px 34px;
}

/* ---- Examples ---- */
.example-split {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: 44px;
  align-items: start;
  margin-top: 28px;
}
.example-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  background: var(--surface);
  border-radius: 18px;
  padding: 36px 28px;
  text-align: center;
  color: inherit;
  text-decoration: none;
  border: 1px solid transparent;
}
.example-preview:hover {
  border-color: var(--accent);
}
.preview-monogram {
  font-family: var(--font-display);
  font-size: 30px;
  letter-spacing: 0.04em;
  color: var(--accent);
  border: 2px solid var(--accent);
  border-radius: 50%;
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.preview-name {
  font-family: var(--font-display);
  font-size: 26px;
  color: var(--text);
  margin-top: 10px;
}
.preview-dates {
  color: var(--sage);
  font-size: 14.5px;
}
.preview-story {
  font-style: italic;
  color: var(--text-soft);
  max-width: 40ch;
  margin-top: 6px;
}
.preview-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-soft);
  font-size: 14px;
  margin-top: 8px;
}
.preview-flame {
  flex: none;
}
.preview-open {
  margin-top: 12px;
  color: var(--accent);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.example-items {
  display: grid;
  gap: 28px;
}
.example-item h3 {
  font-size: 19px;
  margin-bottom: 6px;
}
.example-cta {
  max-width: 860px;
  margin-inline: auto;
}
.example-cta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 18px;
}

/* ---- Legal / policy documents ---- */
.doc-hero {
  padding: 56px 0 4px;
}
.doc-lead {
  max-width: 62ch;
  color: var(--text-soft);
  font-size: 17px;
  line-height: 1.55;
}
.doc-body {
  max-width: 760px;
  margin-inline: auto;
  padding: 16px clamp(16px, 4vw, 32px) 64px;
}
.doc-section {
  margin-top: 44px;
}
.doc-section h2 {
  margin-bottom: 12px;
}
.doc-items {
  display: grid;
  gap: 14px;
  margin-top: 18px;
}
.doc-steps {
  margin: 18px 0 0;
  padding-left: 22px;
  display: grid;
  gap: 12px;
}
.doc-steps li {
  padding-left: 4px;
}
.doc-steps strong {
  color: var(--text);
}
.doc-steps span {
  display: block;
  color: var(--text-soft);
  margin-top: 2px;
}
.doc-closing {
  margin-top: 52px;
}
.doc-closing a {
  color: var(--accent);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 900px) {
  .tier-cards,
  .example-split,
  .about-grid {
    grid-template-columns: 1fr;
  }
}
.field-duo { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

@media (max-width: 700px) {
  .tool-fields { grid-template-columns: 1fr; }
  .field-wide { grid-column: auto; }
  .btn-publish { width: 100%; }
  .section { padding: 40px 0; }
  .hero-lede { font-size: 0.95rem; line-height: 1.5; }
  .hero { padding-top: 22px; }
  .hero-title { font-size: clamp(1.6rem, 7.4vw, 2.1rem); }
  .table-scroll table { min-width: 640px; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .candle-svg .flame-outer, .candle-svg .flame-core { animation: none; }
  .memorial-preview, .draft-result, .lit-result, .candle-item { animation: none; }
  .progress-fill, .btn, .btn-secondary { transition: none; }
}

/* Memorial builder: every stage's inputs stay in the DOM (QA's runner and the
   platform walker fill by marker before pressing), but only the active stage
   is visible to the visitor; veiled stages are inert and painted away. */
.tool-fields { position: relative; }
.step-stage { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-related) 18px; }
.step-stage.is-veiled {
  position: absolute;
  inset: 0;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
}
.example-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin: 6px 0 16px; }
.example-credit { color: var(--text-muted); font-size: 13.5px; }

/* Obituary writer: input, start, draft and its controls share one screen. */
.ow-loop { display: grid; grid-template-columns: minmax(0, 11fr) minmax(0, 9fr); gap: 24px; align-items: start; margin-top: 4px; }
.ow-form { min-width: 0; }
.ow-loop .tool-result { margin-top: 0; }
.ow-loop .draft-result { max-height: 260px; overflow-y: auto; }
.ow-loop .tool-result textarea { max-height: 250px; }
.more-options { grid-column: 1 / -1; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: 8px 14px; }
.more-options summary { cursor: pointer; color: var(--text-muted); font-size: 0.92rem; font-weight: 600; padding: 3px 0; }
.more-options summary:hover { color: var(--text); }
.more-options[open] { padding-bottom: 14px; }
.more-options[open] summary { margin-bottom: 10px; }
.page-obituary .tool-solo { max-width: 1080px; }
.page-obituary .hero-lede { max-width: 72ch; }

/* Examples: a scannable directory with person-type chips. */
.example-directory { margin-bottom: 28px; }
.filter-chips { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 22px; }
.filter-chip { border: 1.5px solid var(--line); background: var(--surface); color: var(--text); font: inherit; font-size: 0.92rem; font-weight: 600; padding: 9px 16px; border-radius: 999px; cursor: pointer; }
.filter-chip:hover { border-color: var(--line-strong); }
.filter-chip.is-on { background: var(--text); border-color: var(--text); color: var(--surface); }
.example-directory .example-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; align-items: stretch; }
.person-chip { align-self: flex-start; font-size: 0.78rem; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--accent); border: 1px solid currentColor; border-radius: 999px; padding: 3px 10px; }

@media (max-width: 1023px) {
  .ow-loop { grid-template-columns: 1fr; }
  .page-obituary .tool-solo { max-width: 780px; }
  .example-directory .example-grid { grid-template-columns: 1fr; }
}
@media (max-width: 700px) {
  .step-stage { grid-template-columns: 1fr; }
}

/* ---- Visual layer (owner: pages read as one grey text block) — a calm dusk
   treatment on the hero, line-icon cards, tinted alternation between
   sections. Same palette and type throughout. ---- */
.hero {
  position: relative;
  background:
    radial-gradient(1100px 460px at 50% -140px, rgba(226, 163, 92, 0.13), transparent 68%),
    radial-gradient(760px 380px at 12% -70px, rgba(157, 184, 172, 0.07), transparent 62%),
    linear-gradient(180deg, #1d262e 0%, var(--background) 86%);
}
.hero::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.05;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='gr'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23gr)'/%3E%3C/svg%3E");
}
.hero-inner { position: relative; }
.card-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: rgba(226, 163, 92, 0.12);
  color: var(--accent-bright);
  margin-bottom: 12px;
  flex: 0 0 auto;
}
.card-icon svg { width: 22px; height: 22px; display: block; }
.quiet-card h3 { margin-top: 0; }
.step-head { display: flex; align-items: center; gap: 10px; }
.step-head .card-icon {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  margin-bottom: 0;
}
.step-head .card-icon svg { width: 19px; height: 19px; }
.step-head h3 { margin: 0; }

/* ---- Live flame (canvas): one shared animation loop serves every flame on
   the page; a static candle svg stands in under reduced motion. ---- */
.flame { position: relative; display: inline-flex; align-items: flex-end; }
.flame-canvas { display: block; }
.flame .flame-static { display: none; }
@media (prefers-reduced-motion: reduce) {
  .flame .flame-canvas { display: none; }
  .flame .flame-static { display: block; }
}
/* Keep tool cards' titles on the page's shared content edge: bleed the card
   back left by its own padding so its title aligns with sibling blocks. */
@media (min-width: 900px) {
  .page-home .section > .container > .tool-card {
    margin-left: calc(-1 * clamp(20px, 3vw, 30px));
    padding-left: clamp(20px, 3vw, 30px);
  }
}
.stage-actions { margin: -6px 0 12px; }
`;
