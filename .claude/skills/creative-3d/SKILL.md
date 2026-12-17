---
name: creative-3d
description: How to build, change or debug a three.js scene in this portfolio (the hero's 3D schema in src/js/schema3d.js, or a new one): scene construction from real data, lighting and materials, pointer and scroll interaction, travelling-light/particle effects, disposal, responsive sizing, WebGL and reduced-motion fallbacks, and the poster render. Use before touching any three.js code here.
---

# Creative 3D in this portfolio

This site is vanilla ES modules + three.js (no React). The same ideas map 1:1 to React Three Fiber if the site ever moves to React: `build()` ≈ the `<Canvas>` children, the frame loop ≈ `useFrame`, `dispose()` ≈ R3F's automatic disposal, `mount()` props ≈ component props. Don't add R3F to this static page for one scene.

## 1. Architecture: three functions per scene
- `build(canvas, opts)` — creates renderer, scene, camera, meshes; returns handles plus `dispose()`. No DOM listeners, no loop. Used by both the page and the poster render, so the still always matches the live scene.
- `mount(host, opts)` — page only: appends the canvas, sizes it with a ResizeObserver, owns the frame loop, pointer handling and DOM labels; returns `{ setScroll(p), destroy() }`.
- `poster(canvas, w, h)` — renders one frame with `preserveDrawingBuffer` and returns a data URL. `tools/poster3d.py` turns it into WebP files that the page shows first.

## 2. Scene from real data
- Read facts from `data/*.json` (bundled by esbuild). Every object must stand for something true: in `schema3d.js` each slab is a real Doon table (size = column count), each rod a real foreign key, the large slabs the three real hubs.
- Layouts: compute once with a seeded RNG (deterministic between page and poster). A small force simulation (repulsion + springs on edges + weak pull to group centres) is enough for ≤ 100 nodes.

## 3. Lighting and materials
- Environment: `PMREMGenerator.fromScene(new RoomEnvironment(), 0.04)`, intensity 0.6–1.0. It gives metals real reflections without loading an HDR file.
- One warm key `DirectionalLight` and one cool rim from behind-left; a faint ambient in the page's navy.
- `ACESFilmicToneMapping`, exposure ≈ 1. `MeshPhysicalMaterial` with clearcoat for "machined" parts; graphite (`metalness .6, roughness .3`) for secondary objects; brushed aluminium for focal ones.
- Depth: `FogExp2` in the page background colour, so far objects melt into the page rather than ending at a hard edge. Additive point sprites ignore fog (`fog: false`) so the lights stay bright.
- Accent colour (orange) is used only as emissive highlight on interaction, never as a base colour.

## 4. Camera and pointer
- Perspective, fov 30 (38 when the canvas is portrait). Camera orbit is driven by springs (`Spring` in `util.js`) toward a target set from the pointer — it leans, it doesn't follow 1:1.
- Picking: one `Raycaster` against the focal meshes only. Hover = highlight object + neighbours, dim the rest; show a DOM label positioned by projecting the object's world position (crisp text, accessible colour, no font atlas).
- Touch: no hover; tap shows the label. Never block page scrolling on touch (no `preventDefault` on touch moves).

## 5. Scroll-linked 3D
- ScrollTrigger lives in `motion.js`; the scene only exposes `setScroll(p)` with p in 0–1. The scene maps p to camera distance/rotation inside its own frame loop. Keeps GSAP out of the scene module and lets reduced-motion users skip it entirely.

## 6. Particles and travelling lights
- Use `THREE.Points` with a small radial-gradient canvas texture, `AdditiveBlending`, `depthWrite: false`. Update one `Float32Array` per frame and set `needsUpdate`; never create objects per frame.
- Travelling lights along curves: keep each curve (`QuadraticBezierCurve3`), sample `getPointAt(u)` per frame.
- Hundreds of points, not tens of thousands. Fewer on touch devices.

## 7. Performance
- `setPixelRatio(min(devicePixelRatio, 1.75))` (1.5 on touch). Antialias on; no post-processing.
- Render only when visible (IntersectionObserver) and the tab is visible; with reduced motion, render only when something changes.
- Mount on `requestIdleCallback` after `load`; the poster `<img>` is the LCP element, the canvas fades in over it.
- Share materials and geometries where possible; clone only what needs its own emissive state.

## 8. Disposal
- Track every geometry, material and texture in a `disposables` list at creation; `dispose()` walks it, disposes `scene.environment`, then `renderer.dispose()`. `destroy()` also cancels the RAF and removes the canvas and labels.

## 9. Fallbacks
- No WebGL 2, `saveData`, or a crash in `build()` → keep the poster image; log a warning, never an error dialog.
- `prefers-reduced-motion` → still frame, no travelling lights, no scroll movement; hover highlight still works (it's not motion).
- The figure has real `alt` text and a caption saying what it shows.

## 10. Checklist before calling a scene done
- Looks intentional at 1440 and 390 (screenshots, not source). Nothing clipped by the CSS mask.
- Console clean; `poster3d.py` re-run; poster and live frame match.
- Hover works with a mouse; tap works on touch; keyboard users lose nothing (the same information is in the page).
