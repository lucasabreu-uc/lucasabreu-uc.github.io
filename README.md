# Cookiebot banner test lab

Static test site (GitHub Pages) for manual banner testing.

| Page | Purpose |
|---|---|
| `index.html` / `trial.html` / `freemium.html` | One page per plan, each with its own banner script (cbid) |
| `tcf.html` | Premium cbid with `data-framework="TCFv2.3"`, to test the TCF banner |
| `csp-strict.html` | Strict nonce-only CSP (EUD-6150/6151/6152/6244) |
| `csp-none.html` | Control page without CSP (EUD-6153) |
| `csp-empty-style.html` / `csp-empty-style-preprod.html` | Strict CSP + Premium cbid whose banner texts must be seeded with `<br style="">` . Dev has the fix, preprod is the control (errors expected until release) |
| `modal-overlay.html` / `modal-bottom.html` / `modal-compact.html` | CCT-1567 modal semantics: overlay (native modal `<dialog>`), bottom bar and compact (`role="region"`). Lean pages for VoiceOver and old browsers (BrowserStack), with a status panel (`modal-panel.js`, ES5) |
| `gpc-donotsell.html` / `gpc-optinout.html` / `gpc-consentmode.html` | CCT-2617: GPC over a stored opt-in. Do Not Sell, Accept/Decline and Inline multilevel banners, with a status panel (`gpc-panel.js`, ES5) that shows consent, the stored cookie, logconsent requests and the Consent Mode pushes in the dataLayer (no GTM container) |

| File | Purpose |
|---|---|
| `status.js` | Consent status panel, cookie declaration, clear-consent tools |
| `lab-ui.js` | Shared DOM helpers for the panels below |
| `inspector.js` | Consent cookie (decoded), TC string / TCF response, GPC |
| `api-panel.js` | Buttons for `Cookiebot.*` calls + result log |
| `a11y-panel.js` | Banner accessibility: axe-core, static audit, focus tracker, text spacing / zoom / 320px reflow, environment info |
| `dsr-panel.js` | DSR link: settings the script received, container/anchor in the banner DOM, leftover `[#TOKEN#]` placeholders (read-only) |
| `vendor/axe.min.js` | axe-core 4.10.2, loaded on demand by `a11y-panel.js` (local copy so the strict CSP allows it) |
| `context-panel.js` | Test Context: browser / bot hints, GPC, regulation, country, page |
| `event-log.js` | Records every `CookiebotOn*` event from page start (load it in `<head>` BEFORE the banner script) |
| `events-panel.js` | Event Log panel + JSON export (log and full report for Xray) |
| `glossary.js` | Glossary list + automatic tooltips on technical terms (edit the `GLOSSARY` array to add or fix a term) |
| `csp-checker.js` | CSP violation list + nonce audit |
| `empty-style-panel.js` | Empty `style=""` attributes in the raw banner texts vs the rendered banner + style-src violations (CCT-684) |
| `modal-panel.js` | CCT-1567: banner role / aria-modal / modal `<dialog>`, focused element, site click counter, Change consent, Clear consent (plain ES5) |

Notes
- After changing a `.js` file, bump the `?v=` on its `<script>` tags in the pages, otherwise browsers keep the cached copy (GitHub Pages caches for 10 min).
- Banner script must stay in the `<head>`, before any other tracker.
- CSP pages: no inline scripts/styles/handlers, otherwise the page itself causes violations.
- GitHub Pages cannot send headers, so CSP is set via `<meta>` with a fixed nonce.
