# Portfolio transformation — final report

Updated: 2026-12-18, 00:40 PHT.
**Deployed.** felman-portfolio.vercel.app serves commit d2d3b10 (deployment dpl_AiowvbK2MuL9qJwfjdRJPCjng6tw), built from `main`.
`creative-redesign` and `main` are on GitHub at the same commit; `backup/pre-creative-2026-12-17` (dd92574, the previous production) is on GitHub too, untouched.

## Final changes before deploy (Dec 18)
- Résumé: phone number removed (email is the only contact); street address removed; LayRate tests stated run by run:
  24/24 Playwright + Python (Sep 16), 30/30 Postman API cases, and a later Playwright re-run after code and data changes that passed 11 of 21. The old combined "54 of 54" claim is gone.
- Share image URL versioned (`og.jpg?v=20261218`) so social sites fetch the new one; `og:image:type` and a new alt added.
- Hero intro uses `gsap.ticker.lagSmoothing(0)` plus a 3.2 s hard stop, so it completes on time even when a browser throttles frames (seen in the first live check).

## Live verification (Dec 18)
- Deployment READY and aliased to felman-portfolio.vercel.app; the build checked `index.html` against its sha256 before publishing.
- Live page serves `main-7O2YWYL7.js`, says "February 2027", and its og:image/twitter:image point to `https://felman-portfolio.vercel.app/assets/og.jpg?v=20261218` (200, image/jpeg).
- Résumé: `/Felman-Eleponga-Resume.pdf` returns 200 `application/pdf`, 20,651 bytes, ETag `8acee79d…` = MD5 of the new file (no phone, no street address). All 4 résumé links on the page point to that one path; there is no other résumé file on the site.
- Old B-tree image `/assets/img/hero-index-1100.webp` now returns 404.
- In Felman's Chrome (AMD GPU, 1920 wide): the 3D scene goes live on pointer movement, motion loads, and the hero completes within 4 s.
- Phones: checked on the local build (identical files, hash-verified) at 320–390 px, with touch-start loading the 3D and GSAP. Not checked on a physical phone.

## Still public elsewhere (not fixed; needs a decision)
- The old résumé (phone number and full address) remains in GitHub history (commits 804b955 and dd92574, also the backup branch) and in old immutable Vercel deployment URLs (e.g. felman-portfolio-8c6uz0nio-fireball9.vercel.app). Removing it needs a history rewrite with a force-push, which would also change the backup branch, and deletion of old deployments. Both are destructive, so neither was done.

## Audit results

| # | Check | Result |
|---|---|---|
| 1 | Riders' Choice tiers vs. source | ✅ The project's SQL export (`loyalty_db` dump, `INSERT INTO tiers`) has exactly 8 rows: bronze 0 pts ×1.00, silver 501 ×1.05, gold 1001 ×1.10, platinum 3001 ×1.15, diamond 5001 ×1.20, ascendant 8001 ×1.25, immortal 10001 ×1.30, radiant 15001 ×1.35. `data/riders_schema.json` and the page match. The same dump confirms 23 tables, 13 foreign keys, 5 triggers. |
| 2 | Résumé PDF | ✅ Rebuilt (`tools/resume/build_site_resume.py`, same Lato layout, 1 page). Added "Available for a 500-hour OJT from February 2027". Served with 200 `application/pdf`; all 4 résumé links point to it with `download`. Privacy change: the street address and barangay were replaced with "Lian, Batangas, Philippines". |
| 3 | Share image | ✅ `og.jpg`/`og.png` regenerated from `tools/og.html`: new 3D schema still, February 2027, same fonts. `tools/og.py` now renders it without the old template. |
| 4 | Deleted B-tree files | ✅ No references left in `src/`, `tools/`, `site/`, docs (the only "btree" match is the word "subtree" in code). Old `hero-index-*.webp` removed from `src/static` and `site/` (they were also stale in `site/`). Nothing imports `hero3d.js`, `poster-entry.js` or `tools/poster.py`. |
| 5 | Lighthouse | ✅ See the next section. |
| 6 | Three.js / GSAP performance | ✅ See "Performance review". |
| 7 | Links, buttons, layouts | ✅ See "Functional tests". |
| 8 | Secrets and sensitive data | ✅ No API keys, tokens, passwords, private keys, DB credentials or `.env` files in the repo or in `site/`. Schema JSON files contain table/column names only, no rows. Fixed: `tools/extract.py` had the Hostinger database file name (an account prefix) in a path; replaced with a placeholder. The only email on the page is Felman's own. |
| 9 | Backup | ✅ `backup/pre-creative-2026-12-17` = dd92574 = `main` = `origin/main` = the commit production was built from. Checked out in a separate worktree: complete `site/` with the old hero and bundle. Restore: `git checkout main` (or the backup branch) and redeploy `site/`. |
| 10 | Final build and tests | ✅ `python3 tools/build.py` OK; `tools/qa.py` at 8 widths + reduced motion + no WebGL; `tools/interact.py` (all existing interactions); new audit script for the new features. No page errors. |

## Lighthouse (local, Lighthouse 12, headless Chromium)

| | Performance | Accessibility | Best Practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Before (live site, earlier) — mobile | 99 | 100 | 96 | 100 | | | |
| First run of the redesign — mobile | 56 | 100 | 96 | 100 | 4.2 s | 3,060 ms | 0.003 |
| First run of the redesign — desktop | 68 | 100 | 96 | 100 | 0.6 s | 12,160 ms | 0.015 |
| **Final — mobile** (2 runs) | **98 / 98** | **100** | **100** | **100** | 2.1 s | 0–10 ms | 0 |
| **Final — desktop** | **100** | **100** | **100** | **100** | 0.6 s | 30 ms | 0.001 |

Best Practices is 100 with the Vercel Analytics script present (stubbed locally, because `/_vercel/insights/script.js` only exists on Vercel). Without the stub it reads 96 for that 404 alone, the same as before.

Fixes that got there:
- **3D starts on intent**: the still image paints first; the live scene loads only after the visitor moves the pointer, touches, scrolls or presses a key.
- **No 3D on software GPUs** (SwiftShader, llvmpipe): those devices keep the still, which is the same scene. `?force3d` overrides this for local testing.
- **Phones**: the hero is no longer hidden for an intro (it was the LCP element, delayed 2.4 s); GSAP loads on the first scroll or touch.
- **Brand link**: its accessible name now contains its visible text (axe "label-content-name-mismatch").

## Performance review
- **3D**: DPR ≤ 1.75 (≤ 1.5 on touch); 30 fps cap on phones; renders only while the hero is on screen and the tab is visible; 26 meshes, 35 tubes, two point clouds, no post-processing; every geometry, material and texture is tracked and disposed in `destroy()`.
- **GSAP**: transforms and opacity only. Breakpoint work is in `gsap.matchMedia()`, which reverts it. SplitText is reverted after each reveal, so text gets its kerning back and no extra DOM stays. One debounced `ScrollTrigger.refresh()` after layout changes.
- **Lazy loading**: three.js and GSAP are separate chunks; ER diagrams, map, charts and GitHub still load near the viewport.
- **Reduced motion**: GSAP never loads; the 3D shows a still frame; pointer highlights still work; content is visible immediately.
- **Fallback**: no WebGL 2, saveData or a failure in `build()` → the WebP still stays, with real alt text.

## Functional tests (Playwright)
- **Nav**: all 5 links land on their sections. A bug was found and fixed: `#skills` landed 1,406 px short because content above it changed height mid-scroll. A post-scroll correction now lands every link (checked: skills, contact, doon, riders → 80 px).
- **Project reel**: all 3 cards go to their case studies. Keyboard focus on an off-screen card scrolls it into view.
- **Role filter**: Backend → 9 skills → `#doon-architecture`; Data engineering → 7 → `#doon-db`; Analyst → 8 → `#layrate-data`; Web → 12 → `#doon-screens`; Everything → all 26. All targets exist.
- **Copy**: 5 code-copy buttons; the SQL copy puts the query on the clipboard and shows "Copied". The email copy button copies felmaneleponga0030@gmail.com. Both `mailto:` links are present.
- **3D**: not mounted before intent; mounted after (desktop with pointer, phone with tap); hovering a table shows its label; clicking it opens the same table in the ER diagram; not mounted on software GL.
- **Existing interactions** (`tools/interact.py`): architecture diagram, ERD select/jump, SQL tabs, map, LayRate charts and tooltips, Riders' trigger demo, skills evidence, certificate dialog, gallery, tabs, mobile menu — all pass, 0 errors.
- **Same-site files**: résumé PDF and assets return 200. All 10 in-page anchors have targets.
- **Layout** (`tools/qa.py`): 320, 375, 390, 768, 1024, 1280, 1440, 1920, plus reduced motion and no WebGL at 390 and 1440. Zero horizontal overflow, zero text under 11 px, zero console errors other than the two sandbox-only items below.

## Remaining limitations (honest list)
- **Tested only in headless Chromium with software WebGL.** Not tested on real phones, real GPUs, Safari or Firefox. Frame rate on low-end phones is unmeasured.
- **Lighthouse ran on a local server**, not on Vercel; production numbers can differ a little.
- **External links not re-checked from here**: the sandbox blocks most of github.com, LinkedIn and Certiport. doon-app.com responded and github.com/felman3/doon-app2 is reachable. These links are unchanged from the live site.
- **GitHub calendar** couldn't load live data in the sandbox (API host blocked); it fell back to its snapshot, as designed.
- **Résumé content, for Felman to confirm**:
  - "54 of 54 automated tests passed" adds the 24/24 and 30/30 runs but leaves out the later run (11 passed, 10 failed) that the portfolio shows.
  - riderschoice.mllsys.com wasn't checked.
  - The phone number is still on the public PDF.
- **Already public in git history and on the live site**: the old résumé with the street address, and the old extract path. Removing them from history would need a force-push; it isn't done.
- **Backup branch is local only.** `origin/main` holds the same commit, so the restore point also exists on GitHub.

## Files changed (dd92574 → creative-redesign)
Added
- `CLAUDE.md`, `PORTFOLIO_PROGRESS.md`
- `.claude/skills/creative-3d/SKILL.md`
- `.claude/skills/gsap-{core,timeline,scrolltrigger,plugins,utils,performance,react,frameworks}/SKILL.md`, `.claude/skills/llms.txt`, `.claude/skills/GSAP-SKILLS-LICENSE`
- `src/js/schema3d.js`, `src/js/motion.js`, `src/js/poster3d-entry.js`
- `src/static/assets/img/hero-schema-{760,1400}.webp`
- `tools/poster3d.py`, `tools/og.html`
- `tools/resume/build_site_resume.py`, `tools/resume/Lato-{Regular,Bold}.woff`

Modified
- `README.md`, `package.json`, `package-lock.json` (gsap 3.15)
- `src/tpl/index.html.j2`, `src/css/site.css`, `src/js/main.js`, `src/js/erd.js`
- `src/static/Felman-Eleponga-Resume.pdf`, `src/static/assets/og.{jpg,png}`
- `tools/og.py`, `tools/extract.py`, `tools/interact.py`

Deleted
- `src/js/hero3d.js`, `src/js/poster-entry.js`, `tools/poster.py`
- `src/static/assets/img/hero-index-{700,1100}.webp`

Built output (`site/`)
- `index.html`, `vercel.json` (new CSP hash), the résumé, `og.*`, the hero images, and rebuilt hashed bundles in `assets/build/`.

## Deploy plan (waiting for approval)
1. Push `creative-redesign` and the backup branch to GitHub; merge into `main`.
2. Deploy `site/` to the `felman-portfolio` Vercel project with the same pinned-SHA flow (update the SHA and the index.html sha256 in the deploy config).
3. Smoke-test production: hero, 3D on a real device, résumé download, share preview (LinkedIn Post Inspector), Lighthouse on the live URL.
4. Roll back if needed: redeploy dd92574 (the current production commit).

## Privacy cleanup (Dec 18, 2026) — old résumé removed from Git history and Vercel

**What was exposed:** two older résumé PDFs (one with phone number and full street address, one with phone number) and one version of `tools/resume/build_site_resume.py` that contained the phone number.

### Git history rewrite
- Recovery reference made first: a full `git bundle` of every ref before the rewrite, kept **only in the private workspace** (`/home/claude/recovery/felman-portfolio-pre-rewrite-2026-12-18.bundle`). Never pushed or published; it contains the old personal data. To restore if needed: `git clone <bundle> restore && cd restore && git push --force origin main creative-redesign backup/pre-creative-2026-12-17` (restores the pre-rewrite history; only if the rewrite had failed).
- Tool: `git filter-repo` (blob callback). The three exposed blobs were replaced in every commit with the safe current versions (the current résumé PDF and the current build script). Nothing else in any commit changed; each rewritten commit differs from its original only in `site/Felman-Eleponga-Resume.pdf`, `src/static/Felman-Eleponga-Resume.pdf` and (two commits) `tools/resume/build_site_resume.py`.
- Scan after rewrite: all 237 blobs in all branches checked (PDF text extracted); no phone number, street or barangay found. No tags existed.
- Force-pushed with lease to GitHub:

| Branch | Before | After |
|---|---|---|
| main | e20bc87 | 56b3f66 |
| creative-redesign | e20bc87 | 56b3f66 |
| backup/pre-creative-2026-12-17 | dd92574 | f1bfead |

  Old → new commits: 804b955→c5d316b, dd92574→f1bfead, 77c3a73→5dc85c1, f160c8a→2724581, 43e2b85→f1b3c77, e1281b3→858a9e3, d2d3b10→072d224, e20bc87→56b3f66. Commit SHAs mentioned earlier in this report refer to the old history.
- Usability: all three branches check out; `tools/build.py` builds main/creative-redesign and the backup branch; each branch's committed `site/` is complete and carries the safe résumé.

### Vercel
- Audited all 44 deployments of `felman-portfolio` (and the 6 other projects: no PDFs). Text files in all deployments scanned: none contained the phone number or address. Only résumé PDFs were affected.
- **Deleted 25 deployments** that served an outdated résumé (23 uploads containing an old PDF, plus 2 that pulled the pre-cleanup commit):
  dpl_3PTNPaoWrzKXyaLbSsc617RMkdZ9, dpl_8GyPhEABTcLxRrgT2QxNMb23Q8ui, dpl_HtM3cmrBEK6ULSkcf9pfJHFC1SiJ, dpl_HdPDSzMwMsU9CUcPKyPKsyEXByEQ, dpl_AMxHPPmZvTxSM4zv1AF4Se1SRtzq, dpl_CekRpKxhidEyoDLEWVM35Z3LCsBV, dpl_6DpfhunjA2rLwrUx3z6N94AHWFV3, dpl_EDjQg3WbaEpGB7gKuwmjj99hfoDf, dpl_7gVVYuzFrDXzLTZGLpXFXvLkxLvY, dpl_FBcN9cdT7NkkJyRLeFPZ3KhCZqYZ, dpl_DCVuHx2HCBPqFu6s9rxamFUzbirb, dpl_ELZP32wFLwnofq3wcDeRBZX5DkJW, dpl_BLK47ieNHX1mVZzuwJhf1hzVkWez, dpl_5RD8uunPSPM2wyjU1cmb11wpbSFc, dpl_67kJ8xo1uiQhjKLQMp5fjozV597T, dpl_EQT4K5UbhAEFeMCSaDJX84fjxK5E, dpl_FKyNPskm4wiBiEpECADJ23AMQHsq, dpl_CXezKSvByJfgfqXCDMZQusP1StWa, dpl_xgEDvLpDjn8YcCDPV5jyRhxcX47Y, dpl_2HjE5PYb9D4pFA4YgvnHxmTG816s, dpl_2LYHW6Bbvgm67shHYUjE4jAMFDXZ, dpl_jTkwWQRoTDt8xjMA2VCpuwfPdjqk, dpl_31PykntxPGmteudp5YfWhyZ3QMmX, dpl_4rRehHpPRgeDh4CJqDnr9KuFsofJ, dpl_HPLYGuxhVPLUYWfTfPEJs4bUgRD8.
- **Kept:** production dpl_AiowvbK2MuL9qJwfjdRJPCjng6tw (felman-portfolio.vercel.app), dpl_7e7hF9HtpbxfNYYrasBbz3s6j2yg (already had the safe résumé; a rollback option), and 17 small partial deployments with no résumé and no personal data. 19 remain.
- Note: the project has Vercel Authentication on all deployment URLs except the production domain, so the deleted ones were visible only to signed-in team members; they are now gone entirely.

### Verification
- All 25 deleted IDs return 404 from the Vercel API; old URLs (e.g. felman-portfolio-8c6uz0nio…/Felman-Eleponga-Resume.pdf, felman-portfolio-mrql4lom5…/Felman-Eleponga-Resume.pdf) show `404 DEPLOYMENT_NOT_FOUND`.
- felman-portfolio.vercel.app still serves the production deployment; `/Felman-Eleponga-Resume.pdf` → 200 `application/pdf`, 20,651 bytes, SHA-1 c7c9aec0… (the safe résumé); 4 links on the page point to it.

### Remaining copies (outside this cleanup's reach)
- **GitHub caches unreferenced commits.** The old commit SHAs (listed above) can still be fetched or viewed directly by SHA until GitHub garbage-collects them; checked: 804b955 was still fetchable right after the push. Only GitHub Support can purge them (github.com/contact → "Remove sensitive data"; give the repo and the old SHAs). No forks exist (forks_count 0); anyone who cloned before today still has a copy.
- The production deployment's build script pins old commit d2d3b10 (now unreferenced). Its built output is unaffected. Future deploys must pin the new SHA (072d224 or later).
- Private copies: the recovery bundle in the workspace (temporary; deleted when the workspace is), and résumé PDFs in Felman's private chat files used for job applications.
