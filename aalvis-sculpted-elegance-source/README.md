# AALVIS — Sculpted Elegance

A client-facing, enquiry-only concept website: Next.js, TypeScript, next-intl, GSAP/ScrollTrigger, Motion, React Three Fiber/Three.js, Sanity-ready editorial content, and a server-validated contact endpoint. No cart, checkout, pricing, or commerce infrastructure.

## Run locally

```bash
npm install
cp .env.example .env.local  # leave blank for the safe demonstration defaults
npm run dev                  # http://localhost:3000 redirects to /en
npm run typecheck
npm run build
```

The seven localized routes are `/en`, `/fr`, `/de`, `/es`, `/it`, `/pt`, `/nl`; collections are at `/<locale>/collections/<slug>`. Navigation, collection galleries, signature selector, form, translations, WhatsApp drafts, scroll pin and reduced-motion alternatives are interactive. The product names and generated images are illustrative, not verified AALVIS inventory. All translations are demo drafts requiring human approval.

## Demo mode versus real enquiries

- With no WhatsApp number configured, links open WhatsApp's **recipient chooser** with a localized, prefilled enquiry; they do not route to an invented number. Set `NEXT_PUBLIC_WHATSAPP_NUMBER` (international digits only) or the published Sanity setting to link directly to the client's number.
- The form performs client- and server-side validation, checks a hidden honeypot and has an in-process rate limiter. When email is not configured it clearly reports that validation succeeded but **nothing was sent or saved**. For delivery, set `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL` and `ENQUIRY_FROM_EMAIL` to a verified sender. The API sends plain-text notifications through Resend and sets the visitor's address as reply-to. Do not expose these server-only credentials in public client variables.
- Before production, add a distributed rate limiter/WAF or CAPTCHA appropriate to the deployment; the included in-memory limiter is per process and not sufficient across serverless instances. Obtain consent and an approved privacy policy, configure monitoring, and verify the sender/domain.

## Sanity editorial content

Set `NEXT_PUBLIC_SANITY_PROJECT_ID` and `NEXT_PUBLIC_SANITY_DATASET` in the website. It queries **published** site settings, collections, jewellery pieces, campaigns and approved UI translations, caching for 60 seconds; if unavailable, it falls back to local demo content. Site settings control imagery, WhatsApp, email, socials and localized SEO. See `studio/README.md` for the separate, deployable Sanity Studio and schemas. Editorial documents support seven language fields and English fallback. The translation document keeps `draftValue` separate from `approvedValue`; only the latter is read by the site. Testimonials have a schema but are deliberately not displayed without verified client-approved content.

To seed the Studio with illustrative data as **drafts only**, configure the Sanity variables plus `SANITY_WRITE_TOKEN` and run `node --env-file=.env.local scripts/seed-sanity.mjs`. It uses `createIfNotExists`, so no existing published document or draft is overwritten. Review before publishing. In the absence of credentials the app works from the local demo content; the CMS has not been connected on your behalf.

## Translation drafts

An optional review-only helper accepts an OpenAI-compatible chat-completions endpoint: set `AI_TRANSLATION_API_URL`, `AI_TRANSLATION_API_KEY` and `AI_TRANSLATION_MODEL`, then run `node --env-file=.env.local scripts/draft-translations.mjs fr` (or `de`, `es`, `it`, `pt`, `nl`). It writes a timestamped local draft file, never publishes it or overwrites approved translations. Optionally append specific message keys. A human must review and paste approved entries into the Studio.

## Verification

With the production server running (`npm run build && npm run start`), three suites run against `http://127.0.0.1:3000` (override with `TEST_BASE`):

```bash
node tests/e2e.mjs           # seven locales, collection pages, enquiry prefill, form, honeypot, mobile menu
node tests/a11y.mjs          # axe-core WCAG 2.1 A/AA on home, collection, German home and privacy
node tests/interactions.mjs  # preloader, pinned campaign, keyboard rail control, WebGL fallback, reduced motion, overflow
```

Current status: all three pass. Axe reports zero violations on `/en`, `/en/collections/rings`, `/de` and `/en/privacy` (the oversized `AALVIS` footer wordmark is excluded because it is `aria-hidden` decoration, not content). Both scroll galleries are focusable regions with arrow-key support, and all interactive copy meets 4.5:1 contrast. Screenshots from the last run are in `tests/out/`. Browser checks were run on headless Chromium with SwiftShader (software WebGL), so real-GPU frame rates on client hardware still need confirmation.

## Launch checklist

1. Replace AI-generated concept images, illustrative names/copy and all demo labels with client-approved material. Confirm translations and jewellery details; do not invent material specifications, origin or certifications.
2. Create and secure a Sanity project and deploy the separate Studio. Set allowed CORS origins, roles and backups. Publish reviewed content.
3. Configure actual WhatsApp, contact and social details, a verified email sender and recipient, canonical `NEXT_PUBLIC_SITE_URL`, monitoring and distributed spam protection.
4. Replace the draft privacy/cookie pages with counsel-approved policies. Verify actual cookies and third-party data handling on the deployed configuration.
5. Test all routes/languages, devices, assistive technologies and notification delivery with the production credentials.

The ten original demonstration images are in `assets/`; optimized WebP and responsive variants are in `public/images/`. The local fonts are served from `public/fonts/` (Cormorant Garamond and Jost). `AALVIS_IMPLEMENTATION.md` records the creative, motion and architecture plan.
