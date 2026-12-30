# AALVIS Editorial Studio

1. Create a Sanity project and dataset. Add the Studio URL and website URL to its CORS origins in Sanity, with credentials for the Studio.
2. Copy `.env.example` to `.env` and supply the project ID and dataset. Run `npm install`, then `npm run dev`. Use `npm run deploy` to host the Studio for the client, or build and deploy it independently.
3. Log in as an authorized Sanity user. Edit settings, photography, collections, jewellery pieces, campaigns and localized approved copy; publish only reviewed work. Product details must be client-approved. There are no commerce schemas.
4. For first-run demonstration drafts, the root `scripts/seed-sanity.mjs` can upload the AI imagery and create **draft-only** documents. It never replaces existing documents. Publish them manually if appropriate.
5. In UI & editorial translations, `draftValue` is never displayed. Review and copy an approved translation into `approvedValue`, then publish. Do not publish illustrative claims as verified brand facts.

The website consumes published content with a short revalidation interval. Its English demonstration text remains the fallback for missing approved translations. The optional testimonial schema is not rendered until verified and integrated.
