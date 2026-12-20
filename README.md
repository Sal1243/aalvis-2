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
node tests/a11y.mjs          # axe-core WCAG 2.1 A/AA on both home locales, collection pages and privacy
node tests/interactions.mjs  # preloader, pinned campaign, keyboard rail control, WebGL fallback, reduced motion, overflow
node tests/home-content.mjs  # every supplied sentence verbatim on the home page, nav labels, section order, presence inside Our Story, no stray pages, locales, mobile menu
node tests/presence-globe.mjs # presence globe: no Cesium or outlines, ten crisp non-overlapping upright labels across a full rotation, continuous spin, scroll-only zoom, one aircraft at a time, reduced motion, no-WebGL, mobile
node tests/network.mjs       # Global Network: live WebGL stage, exact headline, six labels, progressive route drawing, determinism, loop motion, reduced motion, mobile, axe, no-WebGL fallback
```

Current status: all six pass (68/68 in `tests/home-content.mjs`, 44/44 in `tests/presence-globe.mjs`, 24/24 in `tests/network.mjs`). Axe reports zero violations on `/en`, `/en/collections/rings`, `/de`, `/en/privacy`, `/en/collections/necklaces` and `/de/privacy` (the oversized `AALVIS` footer wordmark is painted with `background-clip:text` so the decorative watermark is not evaluated as body copy). Both scroll galleries are focusable regions with arrow-key support, and all interactive copy meets 4.5:1 contrast. Screenshots from the last run are in `tests/out/`. Browser checks were run on headless Chromium with SwiftShader (software WebGL), so real-GPU frame rates on client hardware still need confirmation.

## The supplied copy, on the existing home page

The AALVIS business copy lives on the existing home page (`app/[locale]/page.tsx`) — no new route, no separate section pages, no redesign. Each supplied block replaced the placeholder copy of the section that already stood in that position:

- **Hero (`#home`)** — the tagline *Luxury Jewellery. Crafted for Your Business.*, its paragraph, and a **Get in Touch** button that goes to the enquiry section.
- **What We Do (`#collections`)** — the heading and intro sit in the existing section heading, followed by *Explore Existing Designs* / **OR** / *Develop Your Own Collection* with its line.
- **Our Story (`#story`)** — the heading *Who We Are* and its two paragraphs, plus the Global Presence block (below).
- **Services (`#craft`)** — *How We Work*, using the existing accordion for the four steps 01–04.
- **A Partnership Built Around Your Business (`#philosophy`)** — the existing three-column band, filled with 20 Years of Expertise, Design to Manufacturing and A Dedicated US Partner.
- **Closing call to action (`#enquiry`)** — *Let's Create Something Exceptional* and its paragraph, above the existing enquiry form.

The copy is stored verbatim in `lib/companyContent.ts`; `tests/home-content.mjs` re-checks every string against a second, independent transcription of the brief, so an accidental edit fails the suite. Layout, spacing, animation, imagery, the enquiry form, WhatsApp integration and every other section (Signature Creations, Campaign gallery) are untouched. The header keeps its existing structure and labels the three matching sections *What We Do*, *About Us* and *Services*, with *Contact Us* as the call to action; there is no Company or Global Presence menu item.

## Global Presence, inside Our Story

The globe has no page of its own and no menu item — it sits in the flow of `#story`, directly after the Who We Are copy. It is a bespoke Three.js scene (`components/presence-globe/engine.ts`, mounted by `PresenceGlobe.tsx` inside `StoryPresence.tsx`), not an imagery globe and no longer Cesium.

- **The sphere.** A unit sphere drawn with a custom shader: warm key light from the upper left, a cool fill from the lower right, a warm bounce from below and a champagne fresnel rim. There is no satellite imagery, no country outline, no border and no coastline anywhere — the earth is a softly lit object, never a flat black disc.
- **The geography.** Continents appear only as a whisper-faint field of land points (Natural Earth 1:110m, decoded from `lib/landDots.ts`, 13% opacity), so the globe reads as a map without being drawn as one.
- **Markers.** Each of the eleven locations gets a glowing gold marker: a small bright core and a steady halo, both faded by depth so nothing shows through the far side. Nothing pulses on its own except the arrival ring when an aircraft lands. The India hub is slightly stronger than the markets it serves.
- **Country labels.** Real text, not painted pixels: one label per country, 11 px spaced caps in warm white with a tight shadow, and always upright — DOM text cannot be spun upside down. The earth turns continuously, so the labels travel with their geography rather than sitting still: each frame every label is re-anchored beside its own marker, on the side that points into the globe so it stays clear of the limb, and nudged vertically only as far as needed to clear the other labels and the other markers. A short fade covers the moment a country turns in or reaches the horizon; in between, the text is fully legible — never half faded, never overlapping, never spilling off the sphere. Placement order follows the data, not the depth ranking, so two neighbouring markets can never trade places mid-rotation, and the resolved position is damped so the motion is smooth rather than sticky.
- **Flights.** `lib/presenceRoutes.ts` turns the existing location data into nine India-hub round trips, flown one at a time in a coordinated sequence rather than all at once: India → Singapore → India, then India → Dubai, and so on, cycling. The departure marker pulses as the aircraft leaves, the arc lifts off the surface and banks along its tangent, the destination marker pulses when it lands, and the aircraft flies home, easing in and out on a cubic curve so no leg starts, ends or loops with a snap. A 0.3 s beat separates one aircraft landing home from the next departure. The route picker walks the list in order but skips a leg whose two endpoints are currently on the far side of the globe, so an aircraft never flies invisible behind the earth. The trail is a soft dotted taper rather than a glow, and aircraft and paths are hidden by the globe's own occlusion test, never floating outside the silhouette.
- **Motion.** The earth turns continuously — one revolution every 75 s, the unhurried speed of a slowly rotating object, never stopping when the page is idle and never pausing for a scroll. Dragging adds to that rotation with inertia, so the globe can be spun by hand and settles back into its own rhythm. Zoom is independent of rotation and belongs to the page: as the block crosses the viewport the camera eases in from 1.0× to 1.3× of its resting distance, damped so it can never jump, holds whatever level it reached the moment scrolling stops, and returns as you scroll back up. Under `prefers-reduced-motion` the rotation stops, zoom snaps instantly, the aircraft are grounded and every route stays drawn.
- **No background effects.** There is no glow, halo, gradient, particle field or animated background behind the globe — the sphere sits on the flat ivory page and carries the whole composition.
- **Performance.** The scene only boots when the block is within 600 px of the viewport, pauses when it scrolls away, caps the device pixel ratio at 2 and disposes everything on unmount.
- **Data.** Everything comes from `lib/globalPresence.ts`: a Sanity `presenceLocation` type when a CMS is connected, otherwise a clearly labelled sample set (14 branches / 10 countries / 5 regions across 11 cities) with a "sample data" notice. No branch name, address or count is presented as real, and the reference countries are labelled as illustrative markets rather than confirmed AALVIS branches.
- **Fallback.** Without WebGL the block renders `components/PresenceGlobeFallback.tsx`: a server-rendered SVG globe with keyboard-operable pins carrying the same data.

## Launch checklist

1. Replace AI-generated concept images, illustrative names/copy and all demo labels with client-approved material. Confirm translations and jewellery details; do not invent material specifications, origin or certifications.
2. Create and secure a Sanity project and deploy the separate Studio. Set allowed CORS origins, roles and backups. Publish reviewed content.
3. Configure actual WhatsApp, contact and social details, a verified email sender and recipient, canonical `NEXT_PUBLIC_SITE_URL`, monitoring and distributed spam protection.
4. Replace the draft privacy/cookie pages with counsel-approved policies. Verify actual cookies and third-party data handling on the deployed configuration.
5. Test all routes/languages, devices, assistive technologies and notification delivery with the production credentials.

The ten original demonstration images are in `assets/`; optimized WebP and responsive variants are in `public/images/`. The local fonts are served from `public/fonts/` (Cormorant Garamond and Jost). `AALVIS_IMPLEMENTATION.md` records the creative, motion and architecture plan.
