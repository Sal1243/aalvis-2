AALVIS — files missing from github.com/Sal1243/aalvis-2 (branch: main)
=======================================================================

Why the Vercel build fails
--------------------------
The deploy log says:

  Error: missing_root_layout
  Command "npm run build" exited with 1

because the repo has app/[locale]/collections/, app/[locale]/cookies/ and
app/[locale]/global-network/ but NOT app/[locale]/layout.tsx or
app/[locale]/page.tsx. Without a root layout and a home page Next.js cannot
build, so nothing newer than the 2 December build can go live.

These 7 files are the only difference between your repo (130 files) and the
project source (137 files).

How to add them — option A, GitHub web UI (2 minutes)
-----------------------------------------------------
1. Unzip this folder somewhere on your computer.
2. Open https://github.com/Sal1243/aalvis-2
3. Click:  Add file  ->  Upload files
4. Drag in the "app" folder AND the three dotfiles (.env.example, .gitignore,
   .vercelignore). GitHub keeps the folder structure, so app/[locale]/layout.tsx
   lands in the right place.
5. Commit to the "main" branch (message: "Add missing app layout and page").
   Drag studio/.env.example into the studio/ folder the same way.

How to add them — option B, git CLI (most reliable)
---------------------------------------------------
   git clone https://github.com/Sal1243/aalvis-2
   cd aalvis-2
   # copy the 7 files from this folder over the clone, keeping paths
   git add -A
   git commit -m "Add missing app layout and page files"
   git push origin main

After that
----------
Tell me and I will redeploy from main and verify the live site shows the
Global Presence globe.
