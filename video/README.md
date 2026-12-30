# AALVIS — premium 3D global network animation

Rendered from the written brief (the reference video itself was never uploaded to the workspace —
if this differs from your reference, re-upload it and I will match the shot list exactly).

## Files

| File | Details |
| --- | --- |
| `aalvis-global-network-1080p.mp4` | 1920×1080, 60 fps, 17.30 s, H.264 High, CRF 16, no audio — the master |
| `aalvis-global-network-1080p.webm` | Same frames, VP9 CRF 30 — web/LinkedIn fallback |
| `poster-1080p.png` | Single frame at 9.0 s — poster / `poster` attribute |
| `stills/frame-*.png` | Frames at 0.2 s, 6 s, 9 s, 14 s, 17.25 s |

## What is on screen

* Real sphere (orthographic projection, 1/r falloff), charcoal surface on pure black, no imagery — the
  continents are ~10,000 individually projected grey-white dots sampled from Natural Earth 1:110m land,
  plus hairline country outlines at 10 % opacity.
* Gold great-circle routes with a surface-hugging bulge, drawn progressively (eleven routes, staggered
  between 0.5 s and 16.6 s), each with a lit drawing head, glowing endpoints and a dimmed continuation
  where the arc passes behind the sphere.
* Small white labels with gold markers at geographically exact positions: India, UAE, Qatar, Malaysia,
  Singapore. Labels cull themselves when they rotate onto the limb or the far side.
* Fixed headline, top-centre, for the whole 17.3 s: “Manufacturer & Exporter of” in white and
  “Finest Gold Jewellery in The World.” in metallic gold, Cormorant Garamond, unchanged wording,
  alignment and hierarchy.

## Sequence

| Time | Shot |
| --- | --- |
| 0.0–2.0 s | Wide dark globe, slow rotation, first gold route draws |
| 2.0–5.0 s | Routes 2–4 draw in turn, rotation reveals more regions, labels appear |
| 5.0–7.0 s | Camera pushes in, dot texture grows more prominent |
| 7.0–11.0 s | Asia/India focus, India–Gulf routes, maximum zoom |
| 11.0–14.0 s | Pan to a second perspective, two further routes, camera eases out |
| 14.0–17.3 s | Return to the opening wide composition, last routes settle, motion continues smoothly to the final frame |

Camera is driven by a monotone cubic spline (C1-continuous), so there is no velocity jump, no cut and
no shake at any keyframe boundary.

## Regenerating

```bash
npm run build && npm run start          # serves public/render/network.html
node render/capture.mjs --all           # 1038 PNGs into render/frames
ffmpeg -framerate 60 -i render/frames/%04d.png -c:v libx264 -preset slow -crf 16 \
       -pix_fmt yuv420p -movflags +faststart -an video/aalvis-global-network-1080p.mp4
```

`public/render/network.html` exposes `window.renderAt(seconds)`, which draws a single deterministic
frame — no timers and no randomness, so any frame can be re-rendered byte-identically. Preview a few
moments with `node render/capture.mjs --stills 0.5,6,9,14,17.3`.
