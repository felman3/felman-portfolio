# Felman Eleponga — portfolio

The one-page portfolio at https://felman-portfolio.vercel.app/: three case studies (Doon, LayRate, Riders’ Choice), skills with evidence, credentials and GitHub activity.

It is a static site. Everything a visitor needs is in `site/`, ready to deploy. The rest of this folder is how `site/` is made.

## Layout

| Path | What it is |
|---|---|
| `site/` | The built site: `index.html`, `assets/`, `vercel.json`, `404.html`, `robots.txt`, `sitemap.xml`, the résumé PDF. Deploy this folder. |
| `src/tpl/index.html.j2` | The page, as a Jinja template. All copy lives here or in `tools/content.py`. |
| `src/css/site.css` | One stylesheet: tokens, layout, components. |
| `src/js/` | `main.js` (navigation, reveals, tabs, dialog, skills, lazy loading) and one module per interactive piece: `erd.js`, `map.js`, `charts.js` + `charts-core.js`, `riders.js`, `flow.js`, `arch.js`, `github.js`, `schema3d.js` (the hero's 3D schema, three.js) and `motion.js` (GSAP, ScrollTrigger and SplitText choreography). |
| `src/static/` | Copied into `site/` as is: fonts, images, certificates, résumé, favicon, share image. |
| `data/` | Facts the page is built from: ER-diagram layouts, the destinations map, LayRate production data, a GitHub snapshot, image sizes. |
| `tools/` | `build.py` builds `site/`; `render-charts.mjs` draws the charts; `assets.py`, `fonts.py`, `erd.py`, `poster3d.py`, `og.py` regenerate images, fonts, diagram layouts, the hero's still image and the share image; `serve.py`, `qa.py`, `interact.py` are for local testing. |

## Build

Needs Node 20+ and Python 3.11+ with `jinja2` and `pillow`.

```
npm install
python3 tools/build.py        # writes site/
python3 tools/serve.py 8080   # serves site/ the way Vercel will (headers, redirects, 404)
```

`build.py` renders the charts with the same JavaScript the browser uses, draws every diagram as static SVG (so the page reads without JavaScript), bundles and hashes the JS and CSS with esbuild, and writes `vercel.json` with security headers and a Content-Security-Policy that includes the hash of the page's one inline script.

## Deploy

The site is static. With the Vercel CLI, from this folder:

```
cd site
npx vercel link --project felman-portfolio
npx vercel deploy --prod
```

Or connect this repository to the `felman-portfolio` project in Vercel with the root directory set to `site` and no build command.

## Updating facts

Numbers on the page come from the Doon and Riders’ Choice database exports, the code repositories, and the LayRate manuscript. If a fact changes, change it in `tools/content.py` or the template, then rebuild. The GitHub calendar refreshes itself in the browser; the snapshot it falls back to is `data/github.json`.
