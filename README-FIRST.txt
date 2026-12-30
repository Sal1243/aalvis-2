AALVIS — complete website project
=================================
Last updated: 30 December 2026 · 159 files · Next.js 15.5.29 / React 19 / TypeScript
Deployed: https://aalvis-sculpted-elegance-live.vercel.app

WHAT THIS IS
------------
The full, working source for the AALVIS site — every page, component, asset,
style, script and config file. Nothing is a snippet: unpack it and it builds.

RUN IT
------
    npm ci
    npm run dev          # http://localhost:3000  (redirects to /en)
    npm run build && npm run start

Node 22 LTS or newer. No environment variables are required to build or run;
the enquiry form falls back to WhatsApp when email delivery is not configured.

OPTIONAL ENVIRONMENT (copy .env.example to .env.local)
------------------------------------------------------
    RESEND_API_KEY, ENQUIRY_TO_EMAIL, ENQUIRY_FROM_EMAIL   -> enables email enquiries
    NEXT_PUBLIC_WHATSAPP_NUMBER                            -> WhatsApp destination
    Sanity variables (see .env.example)                    -> live CMS content
Without them the site runs on the built-in demo content in lib/content.ts.

TEST IT
-------
    npx playwright install chromium
    node tests/home-content.mjs     # 72 checks: every supplied string, verbatim
    node tests/presence-globe.mjs   # 44 checks: rotation, zoom, flights, labels
    node tests/e2e.mjs              # navigation, collections, enquiry, mobile
    node tests/a11y.mjs             # axe: 0 serious/critical violations
Run `npm run start` on port 3000 first; the tests read http://127.0.0.1:3000.

WHAT'S IN THE BOX
-----------------
    app/            pages and routes (/[locale], collections, privacy, cookies,
                    global-network, /api/enquiry)
    components/     Header, Footer, HeroOrbital, CollectionsRail, SignatureGallery,
                    CraftAccordion, CampaignGallery, EnquiryForm, StoryPresence,
                    presence-globe/ (WebGL globe engine), MotionSystem, PageMotion
    lib/            companyContent.ts (client copy, verbatim), globalPresence.ts,
                    presenceRoutes.ts, content.ts, presentation.ts
    messages/       en / de / fr copy
    public/         images, fonts, globe geography data, land dots
    assets/         original full-resolution photography
    studio/         Sanity Studio schemas (optional CMS)
    tests/          the four test suites above
    video/          Global Network promo video (mp4 / webm / stills)
    extras/         standalone-preview.html (single-file build) + client brief

RECENT CHANGES IN THIS BUILD
----------------------------
1. Navigation is exactly Services | What We Do | About Us | Contact Us, on
   desktop and mobile, each an in-page anchor that lands clear of the fixed
   header.
2. Site-wide effects: entrance reveals on every page (including Privacy and
   Cookies, which had none), consistent hover transitions, and a
   prefers-reduced-motion rule that keeps content visible instead of hidden.
3. Custom cursor no longer throws when the pointer target is not an element.
4. Global Presence globe inside Our Story: continuous rotation, scroll-driven
   zoom, Chennai -> Singapore -> Chennai flight with arrival highlight.

DEPLOY
------
Vercel builds from the GitHub repo Sal1243/aalvis-2, branch main, with the
project root at the repository root (no Root Directory setting).
Upload the CONTENTS of this folder — not the folder itself — and keep
package-lock.json so `npm ci` matches the tested dependency tree.
