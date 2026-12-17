# Felman Eleponga — portfolio: notes for Claude

A static one-page portfolio. `site/` is the deployable output; everything else builds it. Read `README.md` for the build, and `PORTFOLIO_PROGRESS.md` for where the current work stands.

## Architecture
- **Template**: `src/tpl/index.html.j2` (Jinja), facts in `tools/content.py` and `data/*.json`. `python3 tools/build.py` renders the page, draws diagrams and charts as static SVG, bundles JS/CSS with esbuild (code-split ESM), and writes `site/vercel.json` with security headers and a CSP that hashes the one inline script. Never hand-edit `site/`.
- **JS** (`src/js/`): `main.js` is the only entry. It lazy-loads each interactive module when it nears the viewport, mounts the hero 3D (`schema3d.js`) on idle, and loads `motion.js` (GSAP) unless the visitor prefers reduced motion.
- **No framework.** Vanilla ES modules + three.js + GSAP. React Three Fiber was considered and rejected: adding React to a static, fast page for one scene would cost far more than it gives. The 3D skill in `.claude/skills/creative-3d/` describes the same patterns in plain three.js.
- **CSP**: `script-src 'self'` + one hash. No CDNs, no inline handlers, no `eval`. Inline styles are allowed (`'unsafe-inline'` for style-src), which GSAP and SplitText need.

## Design direction
- Dark editorial: near-black navy (`--bg #070A12`), warm white text, one restrained orange (`--accent #EE8E52`), a cool blue only for data series. Serif (Newsreader) for headlines, Geist for body, Geist Mono for technical labels.
- The page argues "backend, databases, analytics". Visuals should come from **real project data** (schemas, production logs, triggers), never from invented numbers.
- Avoid: neon, glow borders, glassmorphism, gradients for their own sake, constantly floating objects, cursor gimmicks.

## Motion conventions (motion.js)
- Everything is readable without JS. Only `[data-intro]` is hidden, and only while `<html class="intro">`; a CSS failsafe reveals it after 3 s.
- One sequence on load (the hero). Everything else is scroll-triggered, plays once, 0.6–1.2 s, `expo.out`.
- Transforms and opacity only. Headings rise from SplitText line masks; project titles by character.
- One pinned section (the project reel, ≥981px). No scroll hijacking, no smooth-scroll library.
- Create ScrollTriggers top-to-bottom; wrap breakpoint-specific animation in `gsap.matchMedia()`; refresh once (debounced) after layout changes.
- `prefers-reduced-motion: reduce` → motion.js never loads; 3D renders one still frame.

## Skills available in this repo
- `.claude/skills/gsap-*` — the official GSAP skills (MIT, github.com/greensock/gsap-skills): core, timeline, scrolltrigger, plugins, utils, performance, react, frameworks.
- `.claude/skills/creative-3d` — project skill for three.js scenes here: architecture, lighting, interaction, scroll, disposal, fallbacks.

## Coding standards
- Small modules, one responsibility each; comments say *why*.
- Interactive elements are real `<button>`/`<a>` with visible focus and ARIA state (`aria-pressed`, `aria-expanded`, `aria-current`).
- Never fetch from or expose a production database, credentials or private user data. Explorers read static JSON exported at build time.

## Performance budget
- 3D: DPR ≤ 1.75 (≤ 1.5 on touch), render only while visible and the tab is shown, dispose GPU resources on destroy, poster image first.
- No extra network requests at load beyond the page, CSS, main bundle and hero poster; heavy modules load near the viewport.

## Visual QA workflow
1. `python3 tools/build.py && python3 tools/serve.py 8080`
2. `python3 tools/qa.py http://localhost:8080/ tmp/qa --shots 1440 390` (add `--reduced`, `--nogl`)
3. Look at the screenshots, not the source. Check the hero at 1440 and 390, the pinned reel mid-scroll, reduced motion, and no-WebGL.
4. Console must be clean apart from `/_vercel/insights` (Vercel-only) and the GitHub calendar API when offline.
5. If the 3D scene changes, re-render the poster: `python3 tools/poster3d.py`.
