# AALVIS — Sculpted Elegance / Concept 02

## Creative direction
An architectural exhibition rather than a shop: a warm ivory editorial canvas meets sculptural travertine, champagne-gold lines, natural shadows and a deep-mocha atelier. The composition intentionally alternates light, sand, photography and dark scenes. It uses Cormorant Garamond for expressive editorial headlines and Jost for quiet, precise navigation and details. The palette is warm sand #D9C5A5, pearl #F3EBDD, ivory #FAF7F0, taupe #A98B70, antique gold #B58A54, sage #77785E and mocha #352E28.

## Experience & motion plan
- A short, non-blocking logo reveal leads to a split architectural hero. Real jewellery imagery remains the priority; a lazy-loaded React Three Fiber metallic orbital is a decorative sculpture, not a claimed product model.
- Section 01: an asymmetric horizontal collection exhibition with six dedicated localized collection routes.
- Section 02: a selectable signature gallery; each displayed illustrative piece has enquiry and product-specific WhatsApp paths.
- Sections 03–05: image-led brand story, a dark craftsmanship atelier and a cinematic horizontal campaign gallery with a desktop scroll pin.
- A poetic concept philosophy leads into a localized enquiry form and footer. Editorial animations are scroll-driven with cleanup; reduced-motion, non-WebGL and mobile fallbacks retain all content.
- Images are ten AI-generated demonstration assets, converted to responsive WebP. They are not client photography and must be replaced/approved before launch.

## Content & safety
Demo content is structured separately from presentation. Optional Sanity schemas cover site settings, localized approved copy, collections, pieces, campaigns and testimonials without introducing commerce. The public site consumes approved fields only; translation drafts are separate and never automatically published. English is the fallback. All illustrative jewellery names, visuals and editorial language need client approval; no purity, pricing, certification or provenance is asserted.

## Enquiry & localization
Seven next-intl routes provide English, French, German, Spanish, Italian, Portuguese and Dutch, language-specific metadata and hreflang. Product selections are passed into the enquiry form and a localized WhatsApp draft. A real destination number is configurable; until set, WhatsApp opens the recipient chooser instead of sending to an invented phone number. The server validates and screens requests. Email notifications use configured Resend credentials. Until configured, the form explicitly reports demo validation only and does not claim delivery.

## Launch prerequisites
Connect a Sanity project and publish reviewed content/translations; set the real WhatsApp destination, public contact and social links; configure verified sender, recipient and email API; replace the illustrative imagery and draft stories; obtain legal privacy/cookie copy; configure canonical site URL; review accessibility, security, anti-spam and translation quality with the client. See README for setup.
