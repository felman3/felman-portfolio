/* Fig. 0 — Doon's schema as a constellation.
   Every slab is one of the 26 real tables in Doon's MySQL database, sized by its column count; every rod is one of
   the 35 real foreign keys, and the three larger slabs are the hubs (users, provinces, destinations). Small lights
   travel along the foreign keys toward the table they reference, the way a JOIN reads across them.
   Pointer: the camera leans toward the pointer; hovering a table lights its keys and names it; selecting it
   jumps to the same table in the ER diagram further down. Scroll: the camera pushes in as the hero leaves.
   Reduced motion: one still frame, no travelling lights, no scroll movement. Nothing here reads a live database. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import schema from "../../data/doon_schema.json";
import { Spring, reduced } from "./util.js";

const ORANGE = new THREE.Color(0xee8e52);
const HUBS = ["users", "provinces", "destinations"];
const BG = 0x070a12;

/* ---------- layout: a small seeded force simulation in 3D, computed once ---------- */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function layout() {
  const T = schema.tables;
  const idx = new Map(T.map((t, i) => [t.name, i]));
  const edges = [];
  T.forEach((t, i) => t.fks.forEach((f) => { const j = idx.get(f.ref); if (j !== undefined && j !== i) edges.push({ a: i, b: j, col: f.col }); }));
  const groups = [...new Set(T.map((t) => t.g))];
  const rnd = rng(26035);
  const gc = groups.map((g, k) => { const a = (k / groups.length) * Math.PI * 2 + 0.4; return new THREE.Vector3(Math.cos(a) * 2.1, Math.sin(a * 2) * 0.55, Math.sin(a) * 1.5); });
  const P = T.map((t, i) => {
    const h = HUBS.indexOf(t.name);
    if (h >= 0) { const a = h * 2.0944 + 0.3; return new THREE.Vector3(Math.cos(a) * 0.62, (h - 1) * 0.18, Math.sin(a) * 0.5); }
    return gc[groups.indexOf(t.g)].clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.8));
  });
  const V = P.map(() => new THREE.Vector3()), d = new THREE.Vector3();
  for (let it = 0; it < 420; it++) {
    const cool = 1 - it / 420;
    V.forEach((v) => v.set(0, 0, 0));
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      d.subVectors(P[i], P[j]); const L = Math.max(0.12, d.length());
      d.multiplyScalar(0.075 / (L * L * L)); V[i].add(d); V[j].sub(d);
    }
    edges.forEach(({ a, b }) => { d.subVectors(P[b], P[a]); const L = d.length(); d.multiplyScalar((L - 1.05) * 0.06 / L); V[a].add(d); V[b].sub(d); });
    T.forEach((t, i) => { V[i].addScaledVector(P[i].clone().sub(gc[groups.indexOf(t.g)]), -0.012); V[i].addScaledVector(P[i], t.fks.length || T.some((o) => o.fks.some((f) => f.ref === t.name)) ? -0.006 : -0.05); });
    P.forEach((p, i) => { if (!HUBS.includes(T[i].name)) p.addScaledVector(V[i].clampLength(0, 0.2), cool); });
  }
  const c = P.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / P.length);
  let R = 0; P.forEach((p) => { p.sub(c); R = Math.max(R, p.length()); });
  P.forEach((p) => p.multiplyScalar(2.2 / R));
  return { T, P, edges, idx };
}

function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,230,210,.55)"); g.addColorStop(1, "rgba(255,200,160,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- the scene ---------- */
export function build(canvas, { poster = false, mobile = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: poster, powerPreference: "high-performance" });
  r.setClearColor(BG, 1);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BG, 0.085);
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.9; pm.dispose();
  const key = new THREE.DirectionalLight(0xfff1e2, 1.5); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x6f8fd8, 1.1); rim.position.set(-5, 1.5, -3); scene.add(rim);
  scene.add(new THREE.AmbientLight(0x22304d, 0.6));

  const { T, P, edges } = layout();
  const world = new THREE.Group(); scene.add(world);
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };

  /* tables */
  const slabMat = keep(new THREE.MeshPhysicalMaterial({ color: 0x2b3546, metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.25 }));
  const nodes = T.map((t, i) => {
    const hub = HUBS.includes(t.name), n = t.cols.length;
    const w = hub ? 0.62 : 0.24 + Math.min(n, 24) * 0.011, h = hub ? 0.11 : 0.05, dep = hub ? 0.34 : 0.15;
    const geo = keep(new RoundedBoxGeometry(w, h, dep, 3, Math.min(h, dep) * 0.32));
    const mat = hub ? keep(new THREE.MeshPhysicalMaterial({ color: 0xc9ced3, metalness: 1, roughness: 0.26, clearcoat: 0.4, emissive: ORANGE, emissiveIntensity: 0 })) : keep(slabMat.clone());
    if (!hub) mat.emissive = ORANGE.clone(), mat.emissiveIntensity = 0;
    const m = new THREE.Mesh(geo, mat); m.position.copy(P[i]);
    m.rotation.y = Math.atan2(P[i].x, P[i].z) * 0.35; m.userData.i = i;
    world.add(m);
    /* a thin lit strip on the front edge, like a row index; brighter on the hubs */
    const strip = new THREE.Mesh(keep(new THREE.BoxGeometry(w * 0.55, 0.008, 0.004)), keep(new THREE.MeshBasicMaterial({ color: hub ? 0xee8e52 : 0x5f7cb8, transparent: true, opacity: hub ? 0.95 : 0.55 })));
    strip.position.set(-w * 0.12, h * 0.18, dep / 2 + 0.002); m.add(strip);
    return { t, i, m, hub, base: mat.emissiveIntensity, strip, nb: new Set(), fk: 0 };
  });

  /* foreign keys: gently curved rods, bowed away from the centre */
  const rodMat = keep(new THREE.MeshStandardMaterial({ color: 0xa3adbd, metalness: 0.9, roughness: 0.3, transparent: true, opacity: 0.75, emissive: ORANGE, emissiveIntensity: 0 }));
  const links = edges.map((e) => {
    const a = P[e.a], b = P[e.b];
    const mid = a.clone().add(b).multiplyScalar(0.5); mid.add(mid.clone().normalize().multiplyScalar(0.28 + a.distanceTo(b) * 0.08));
    const curve = new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
    const mat = rodMat.clone(); keep(mat);
    const rod = new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 28, 0.0055, 5)), mat); world.add(rod);
    nodes[e.a].nb.add(e.b); nodes[e.b].nb.add(e.a); nodes[e.a].fk++; nodes[e.b].fk++;
    return { ...e, curve, rod, mat };
  });

  /* queries: one travelling light per foreign key, from the referencing table to the one it references */
  const tex = keep(glowTexture());
  const pulseGeo = keep(new THREE.BufferGeometry()); const pp = new Float32Array(links.length * 3);
  pulseGeo.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  const pulses = new THREE.Points(pulseGeo, keep(new THREE.PointsMaterial({ size: mobile ? 0.26 : 0.22, map: tex, color: 0xffb98c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false })));
  world.add(pulses);
  const rnd = rng(7);
  const speeds = links.map(() => 0.16 + rnd() * 0.22), offs = links.map(() => rnd());
  const placePulses = (time) => {
    const v = new THREE.Vector3();
    links.forEach((l, k) => { const u = (offs[k] + time * speeds[k]) % 1; l.curve.getPointAt(u, v); pp[k * 3] = v.x; pp[k * 3 + 1] = v.y; pp[k * 3 + 2] = v.z; });
    pulseGeo.attributes.position.needsUpdate = true;
  };
  placePulses(0.37);

  /* dust: a few hundred specks for depth, not decoration; they drift with the world, never on their own */
  const N = mobile ? 220 : 420, dp = new Float32Array(N * 3), dr = rng(99);
  for (let k = 0; k < N; k++) { const rr = 2.6 + dr() * 4.2, th = dr() * Math.PI * 2, ph = Math.acos(2 * dr() - 1); dp[k * 3] = rr * Math.sin(ph) * Math.cos(th); dp[k * 3 + 1] = rr * Math.cos(ph) * 0.6; dp[k * 3 + 2] = rr * Math.sin(ph) * Math.sin(th); }
  const dustGeo = keep(new THREE.BufferGeometry()); dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  world.add(new THREE.Points(dustGeo, keep(new THREE.PointsMaterial({ size: 0.05, map: tex, color: 0x8ea6d8, transparent: true, opacity: 0.55, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }))));

  /* a faint floor grid, so the tables read as standing in a space rather than floating in a void */
  const grid = new THREE.GridHelper(16, 40, 0x2a3a5c, 0x18233a); grid.position.y = -1.75;
  grid.material.transparent = true; grid.material.opacity = 0.55; keep(grid.geometry); keep(grid.material); world.add(grid);
  /* a soft light behind the three hubs: the centre of gravity of the schema */
  const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: tex, color: 0x3d5ba8, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  halo.scale.set(5.5, 5.5, 1); halo.position.set(0, 0, -0.6); world.add(halo);

  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const REST = { yaw: -0.55, pitch: 0.2, dist: 6.6 };
  world.rotation.set(0.08, REST.yaw, 0);

  /* highlight one table and the keys around it; null clears */
  const focus = (n) => {
    nodes.forEach((o) => {
      const on = n && (o === n || n.nb.has(o.i));
      o.m.material.emissiveIntensity = !n ? 0 : o === n ? 0.55 : on ? 0.18 : 0;
      o.m.material.opacity = 1;
      o.strip.material.opacity = !n ? (o.hub ? 0.95 : 0.55) : on ? 1 : 0.15;
    });
    links.forEach((l) => {
      const on = n && (l.a === n.i || l.b === n.i);
      l.mat.emissiveIntensity = on ? 1.6 : 0;
      l.mat.opacity = !n ? 0.75 : on ? 1 : 0.16;
    });
  };
  const dispose = () => { disposables.forEach((d) => d.dispose && d.dispose()); scene.environment?.dispose(); r.dispose(); };
  return { r, scene, cam, world, nodes, links, focus, placePulses, REST, dispose, key };
}

/* ---------- live version on the page ---------- */
export function mount(host, { onPick } = {}) {
  const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  const mobile = matchMedia("(pointer: coarse)").matches;
  let S;
  try { S = build(canvas, { mobile }); } catch (e) { canvas.remove(); console.warn("3D view unavailable", e); return null; }
  const { r, scene, cam, world, nodes, focus, placePulses, REST, dispose } = S;
  const calm = reduced();
  const yaw = new Spring(REST.yaw, 40, 11), pitch = new Spring(REST.pitch, 40, 11);
  let scrollP = 0, hovered = null, t = 0, running = false, raf = 0, last = 0, visible = true;

  /* labels for the three hubs, plus one for whatever is hovered; DOM text so it stays crisp and readable */
  const label = document.createElement("div"); label.className = "s3-tip"; label.setAttribute("aria-hidden", "true"); host.appendChild(label);
  const hubTags = nodes.filter((n) => n.hub).map((n) => { const el = document.createElement("span"); el.className = "s3-hub"; el.textContent = n.t.name; el.setAttribute("aria-hidden", "true"); host.appendChild(el); return { n, el }; });

  let w = 0, h = 0;
  const size = () => {
    const b = host.getBoundingClientRect(); if (!b.width || (b.width === w && b.height === h)) return; w = b.width; h = b.height;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75)); r.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = w / h < 0.9 ? 38 : 30; cam.updateProjectionMatrix();
  };
  const v = new THREE.Vector3();
  const place = () => {
    const dist = REST.dist - scrollP * 2.2, p = pitch.x + scrollP * 0.12;
    cam.position.set(0, Math.sin(p) * dist, Math.cos(p) * dist); cam.lookAt(0, 0, 0);
    world.rotation.y = yaw.x + scrollP * 0.9;
    world.updateMatrixWorld();
    const proj = (obj, el, dy = -16) => {
      obj.getWorldPosition(v); v.project(cam);
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y + dy).toFixed(1)}px) translate(-50%, -100%)`;
      return v.z < 1;
    };
    hubTags.forEach(({ n, el }) => { el.style.opacity = hovered ? (hovered === n ? 0 : hovered.nb.has(n.i) ? 1 : 0.2) : 1; proj(n.m, el, -18); });
    if (hovered) proj(hovered.m, label, -20);
  };
  /* phones: 30 frames a second is plenty for slow travelling lights and halves the GPU work */
  const minGap = mobile ? 1000 / 31 : 0;
  const frame = (now) => {
    raf = 0;
    if (minGap && last && now - last < minGap) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    size(); yaw.step(dt); pitch.step(dt);
    if (!calm) { t += dt; placePulses(t); }
    place(); r.render(scene, cam);
    if (running && visible && !document.hidden && (!calm || yaw.moving || pitch.moving)) raf = requestAnimationFrame(frame); else last = 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  running = true;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; kick(); }, { rootMargin: "60px" }).observe(host);
  document.addEventListener("visibilitychange", kick);
  new ResizeObserver(() => { size(); kick(); }).observe(host);

  /* pointer: lean toward it, and pick tables */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), meshes = nodes.map((n) => n.m);
  const pick = (e) => {
    const b = host.getBoundingClientRect();
    ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(meshes, false)[0];
    return hit ? nodes[hit.object.userData.i] : null;
  };
  const setHover = (n) => {
    if (n === hovered) return; hovered = n; focus(n);
    host.classList.toggle("is-pick", !!n);
    if (n) label.innerHTML = `<b>${n.t.name}</b><span>${n.t.cols.length} columns · ${n.fk} foreign key${n.fk === 1 ? "" : "s"}${n.hub ? " · hub" : ""}</span>`;
    label.classList.toggle("is-on", !!n); kick();
  };
  host.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const b = host.getBoundingClientRect();
    const px = ((e.clientX - b.left) / b.width) * 2 - 1, py = ((e.clientY - b.top) / b.height) * 2 - 1;
    if (!calm) { yaw.t = REST.yaw + px * 0.35; pitch.t = REST.pitch + py * 0.12; }
    setHover(pick(e)); kick();
  });
  host.addEventListener("pointerleave", () => { yaw.t = REST.yaw; pitch.t = REST.pitch; setHover(null); kick(); });
  host.addEventListener("click", (e) => { const n = pick(e); if (e.pointerType === "touch" || !n) { setHover(n); return; } onPick?.(n.t.name); });

  host.classList.add("is-live"); host.closest("figure")?.classList.add("is-live");
  kick();
  return {
    /* 0 → 1 as the hero scrolls away; driven by ScrollTrigger in motion.js */
    setScroll(p) { if (calm) return; scrollP = p; kick(); },
    destroy() { running = false; cancelAnimationFrame(raf); dispose(); canvas.remove(); label.remove(); hubTags.forEach(({ el }) => el.remove()); },
  };
}

/* used by tools/poster3d.py to render the still that loads first and covers no-WebGL and reduced-data visitors */
export function poster(canvas, wpx, hpx) {
  const S = build(canvas, { poster: true });
  S.r.setPixelRatio(1); S.r.setSize(wpx, hpx, false); S.cam.aspect = wpx / hpx; S.cam.updateProjectionMatrix();
  const p = S.REST.pitch, d = S.REST.dist;
  S.cam.position.set(0, Math.sin(p) * d, Math.cos(p) * d); S.cam.lookAt(0, 0, 0);
  S.world.rotation.y = S.REST.yaw; S.placePulses(0.37);
  S.r.render(S.scene, S.cam);
  return canvas.toDataURL("image/png");
}
