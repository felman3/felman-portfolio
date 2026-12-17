# Portfolio transformation — progress report

Last updated: 2026-12-17. Branch: `creative-redesign` (backup of the starting point: `backup/pre-creative-2026-12-17`, same commit as `main`, dd92574).
**Not deployed. Not pushed.** Production (felman-portfolio.vercel.app) is unchanged until Felman approves.

## Done
### Skills and project notes
- Installed the official GSAP skills (MIT) into `.claude/skills/gsap-*` from github.com/greensock/gsap-skills.
- Wrote `.claude/skills/creative-3d/SKILL.md` (three.js architecture, lighting, interaction, scroll, particles, disposal, fallbacks, checklist).
- Wrote `CLAUDE.md` (architecture, design direction, motion conventions, standards, performance budget, QA workflow).
- Decision: no React Three Fiber. The site is a fast static page; the same patterns are used in vanilla three.js.

### Packages
- Added `gsap@3.15` (ScrollTrigger, SplitText — free since 3.13). three.js 0.170 was already there.

### Hero
- New 3D centrepiece `src/js/schema3d.js`: Doon's **real** schema — 26 tables as slabs sized by column count, 35 real foreign keys as rods, the three hubs (users, provinces, destinations) larger and labelled, lights travelling along each FK toward the referenced table, fog, floor grid, dust.
- Hover a table → its keys and neighbours light up and a label shows its name, column count and FK count. Click → scrolls to the ER diagram and selects the same table (new `erd:select` event in `erd.js`).
- Camera leans toward the pointer (springs); the camera pushes in as the hero scrolls away.
- Works on mobile too now (WebGL 2, not saveData). Still image rendered from the same scene (`tools/poster3d.py` → `hero-schema-760/1400.webp`) shows first and covers no-WebGL. Old B-tree scene (`hero3d.js`, `poster-entry.js`, `tools/poster.py`, `hero-index-*.webp`) removed.
- Intro choreography (`motion.js`): kicker, name by character from line masks, statement word by word, rest staggered, 3D fades/scales in, facts count up.

### Motion (`src/js/motion.js`, GSAP)
- Section headings rise line by line (SplitText masks); project titles by character with the "Project 0n" label wiping in.
- Hero copy drifts and fades as it scrolls away.
- Project reel: new "Three projects" cards (Doon, LayRate, Riders' Choice) — pinned horizontal scroll on ≥981px with slight image counter-movement; stacked with a fade-up below. Keyboard focus scrolls to the right card.
- ER diagrams draw their foreign keys on first view; LayRate pipeline stages stagger in; section labels slide in.
- Magnetic primary buttons (mouse only). One sliding nav indicator.
- All inside `gsap.matchMedia()`; reduced motion → motion.js not loaded.

### Functionality
- "Hiring for a role?" filter in Skills (Backend, Database/data engineering, Data or business analyst, Web/full-stack): dims skills that don't fit and links to the best evidence.
- Copy button on every code block (SQL, trigger source, PHP snippets).
- OJT start changed from January to **February 2027** everywhere on the page (Felman's correction, 15 Dec).
- Riders' Choice card shows the 8 real tiers from the project's `tiers` table (bronze → radiant), not a shortened list.

## Tested (local, Playwright + SwiftShader WebGL)
- Builds; CSP passes (no violations); no page errors. Only console noise: `/_vercel/insights` 404 (exists only on Vercel) and the GitHub calendar API (blocked in this sandbox).
- Screens checked by eye: hero at 1440 and 390, hover label, pinned reel at 4 scroll positions, Doon ER diagram, role filter, reduced motion, no-WebGL poster.
- No horizontal overflow at 390 and 1440. Overflow/tiny-text probe at 320, 375, 768, 1024, 1280, 1920: see the QA section below.

## Not verified
- Real GPUs and real phones (only SwiftShader in headless Chrome); frame rate on low-end devices.
- Lighthouse after the change (before: mobile 99/100/96/100).
- Safari.

## Known issues / follow-ups
- The résumé PDF and the share image (`og.jpg`) still say what they said before (the PDF may still say January 2027; the share image shows the old B-tree). Regenerate when approved.
- `package.json` scripts still have no test/lint commands (none existed).

## Next steps
1. Felman reviews screenshots; on approval: commit, push the branch, merge to `main`, deploy with the pinned-SHA flow (update `vercel.json` SHA + sha256) or connect the repo in Vercel (root `site`).
2. Regenerate `og.jpg` with the new hero still.
3. Optional: LayRate chart line draw-on, actual-vs-predicted toggle animation, Riders' tier ladder tied to the existing trigger demo.
