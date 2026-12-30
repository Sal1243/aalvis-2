# Deploy AALVIS — Sculpted Elegance to Vercel

## ✅ Deployed

**Live production URL: https://aalvis-sculpted-elegance.vercel.app** (307 → `/en`)

Verified against the live deployment: all seven locales return 200 with correct `lang`, canonical/hreflang resolve to the production host, all six collection pages render with prefilled WhatsApp links, enquiry prefill + client/server validation + honeypot all pass, mobile language selector and menu work, images and fonts are served from the deployment, WebGL canvas mounts, no console errors, no horizontal overflow at 390 px.

### What the first builds failed on, and the fix

| Error | Cause | Fix applied |
| --- | --- | --- |
| `npm ci exited with 1` (`missing_lock_file`) | Repo root had no `package.json`/lockfile | Diagnosed from the deployment error code |
| `npm install exited with 254` (`ENOENT /vercel/path0/package.json`) | The uploaded folder sits at repo root as `aalvis-sculpted-elegance-source/` | Set project **Root Directory** to `aalvis-sculpted-elegance-source` |
| — | — | Install command `npm ci`, build `npm run build`, framework `nextjs`, env `NODE_VERSION=22.x` |

GitHub's folder upload drops dotfiles, so `.gitignore`, `.vercelignore` and `.env.example` are absent in the repo. Nothing breaks (no secrets are needed and no files need ignoring), but add them next time you push if you want the ignores active.

Every future push to `Sal1243/aalvis-2` `main` redeploys production automatically.

---

The archive below is what was pushed to GitHub as `aalvis-2` and is now serving production. Keep it as the reference source of truth.

| Item | Value |
| --- | --- |
| Vercel project | `aalvis-sculpted-elegance` (`prj_uHj7xadzVz3DUnIbHnonbYrCmXOt`) |
| Vercel account / team | `sal1243` · `sal-1243s-projects` (`team_8RaVyBdYsgsev7riSmZQhhx8`), Hobby |
| Project settings | Framework `nextjs` · install `npm ci` · build `npm run build` · root `aalvis-sculpted-elegance-source` · `NODE_VERSION=22.x` |
| Source bundle in this workspace | `aalvis-sculpted-elegance-source.zip` (1.8 MB · 97 files · 2.0 MB unzipped) |
| Build verified | Clean `npm ci` + `next build` from that exact file set succeeds: 25 pages, 7 locales |

## 1. Push the code to GitHub

Download `aalvis-sculpted-elegance-source.zip` from this workspace, then on your machine:

```bash
unzip aalvis-sculpted-elegance-source.zip -d aalvis-sculpted-elegance
cd aalvis-sculpted-elegance
git init -b main
git add .
git commit -m "AALVIS Sculpted Elegance concept"
```

Create an empty repository on GitHub (no README, no .gitignore) — for example `Sal1243/aalvis-sculpted-elegance` — then:

```bash
git remote add origin https://github.com/Sal1243/aalvis-sculpted-elegance.git
git push -u origin main
```

`node_modules`, `.next`, the old prototype files and the unoptimised source JPEGs are already excluded by `.gitignore` / `.vercelignore`, so the push is small.

## 2. Connect the repository to the project

In the Vercel dashboard, open **aalvis-sculpted-elegance → Settings → Git → Connect Git Repository**, pick the new repo and branch `main`. The first push after connecting builds automatically, and every later push to `main` redeploys production.

Prefer a fresh import instead? Delete the empty `aalvis-sculpted-elegance` project (it has no deployments, so nothing is lost) and use **Add New → Project → Import** on the repo — Vercel auto-detects Next.js and recreates the project under the same name.

## 3. After the first successful build

The demo runs with **no environment variables at all**: it falls back to local concept content, clearly labelled demo form behaviour, and WhatsApp's recipient chooser. When you want the real thing, add these in **Settings → Environment Variables** (all optional, all re-deployable):

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Client's number, international digits only. Empty = WhatsApp recipient chooser. |
| `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, `ENQUIRY_FROM_EMAIL` | Real email notifications for the enquiry form. |
| `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET` | Live editorial content from the Studio. |
| `NEXT_PUBLIC_SITE_URL` | Only needed if you attach a custom domain and want absolute canonical/hreflang URLs pinned to it — without it the app derives them from the request host, which is correct for both preview and production. |

Leave them unset for the client demo and the site is honest about it: the form reports that validation succeeded but nothing was sent or saved.

## Notes and known limits

- Canonical and hreflang URLs follow the request host, so `aalvis-sculpted-elegance.vercel.app`, preview URLs and any custom domain all self-reference correctly.
- No middleware host allow-list, no server-side secret, no database: the deployment is fully self-contained.
- Node runtime on Vercel is 22.x by default, which this Next 15 / React 19 build supports. If a project was pinned to something older, set `NODE_VERSION=22.x`.
- The hero's WebGL scene is lazy and intersection-gated, so it stays out of the first paint; the image hero renders identically when WebGL is unavailable.
- Concept imagery, piece names and translations remain demonstration material pending client approval. Nothing in the build asserts real prices, purity, certification or gemstone specifications.
