/* Fig. 0, the hero's index: a B-tree (one root, three inner nodes, nine leaves) on three frosted layers,
   sealed in a glass block on a machined aluminium base. Nothing moves on its own. Hovering the figure tilts it a
   little on a spring and runs one lookup, root to inner node to leaf, lit in the page's orange. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Spring, loop, reduced } from "./util.js";

const ORANGE = 0xee8e52;

/* a soft navy backdrop for the glass to bend; the page masks the edges into its own background */
function backdrop() {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const x = c.getContext("2d"), g = x.createRadialGradient(256, 236, 20, 256, 256, 300);
  g.addColorStop(0, "#1A2440"); g.addColorStop(0.55, "#0E1528"); g.addColorStop(1, "#070A12");
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function build(canvas, { poster = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: poster, powerPreference: "high-performance" });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = backdrop();
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.95; pm.dispose();
  const key = new THREE.DirectionalLight(0xfff4e8, 1.6); key.position.set(2.5, 6, 3); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 8;
  key.shadow.camera.left = key.shadow.camera.bottom = -2.5; key.shadow.camera.right = key.shadow.camera.top = 2.5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6f8fd8, 0.9); rim.position.set(-4, 2.5, -3); scene.add(rim);

  const M = {
    alu: new THREE.MeshPhysicalMaterial({ color: 0xc9ced3, metalness: 1, roughness: 0.3, clearcoat: 0.25, clearcoatRoughness: 0.35 }),
    graphite: new THREE.MeshStandardMaterial({ color: 0x151a22, metalness: 0.5, roughness: 0.5 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.05, transmission: 1, thickness: 0, ior: 1.5, specularIntensity: 1 }),
    plate: new THREE.MeshStandardMaterial({ color: 0xd6deef, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false }),
  };
  const box = (w, h, d, rad, m) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, rad), m);
  const g = new THREE.Group();
  const base = box(1.9, 0.24, 1.9, 0.05, M.alu); base.position.y = -0.12; g.add(base);
  const inlay = box(1.62, 0.02, 1.62, 0.01, M.graphite); inlay.position.y = 0.006; g.add(inlay);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.014, 0.01), new THREE.MeshStandardMaterial({ color: 0x1a0d05, emissive: ORANGE, emissiveIntensity: 1.4 }));
  led.position.set(0.72, -0.12, 0.951); g.add(led);
  const block = box(1.56, 1.66, 1.56, 0.07, M.glass); block.position.y = 0.85; g.add(block);

  const levels = [1.4, 0.9, 0.4], nodes = [];
  const pos = [[[0, 0]], [], []];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.0944 + 0.5236; pos[1].push([Math.cos(a) * 0.36, Math.sin(a) * 0.36]);
    for (let k = -1; k <= 1; k++) { const b = a + k * 0.62; pos[2].push([Math.cos(b) * 0.6, Math.sin(b) * 0.6, i]); }
  }
  levels.forEach((y, L) => {
    const plate = box(1.32, 0.012, 1.32, 0.005, M.plate); plate.position.y = y - 0.035; plate.renderOrder = 2; g.add(plate);
    pos[L].forEach(([x, z, par]) => {
      const rad = L ? 0.075 : 0.1;
      const n = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.05, 48), M.alu); n.position.set(x, y, z); g.add(n);
      const capM = new THREE.MeshStandardMaterial({ color: 0x262c34, metalness: 0.6, roughness: 0.35, emissive: ORANGE, emissiveIntensity: 0 });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.55, rad * 0.55, 0.004, 40), capM); cap.position.set(x, y + 0.027, z); g.add(cap);
      nodes.push({ L, cap, par, x, y, z });
    });
  });
  const up = new THREE.Vector3(0, 1, 0), inner = nodes.filter((n) => n.L === 1);
  const rods = new Map();
  const link = (p, c) => {
    const a = new THREE.Vector3(p.x, p.y - 0.025, p.z), b = new THREE.Vector3(c.x, c.y + 0.025, c.z), d = b.clone().sub(a);
    const m = new THREE.MeshStandardMaterial({ color: 0x8f989f, metalness: 1, roughness: 0.28, emissive: ORANGE, emissiveIntensity: 0 });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, d.length(), 10), m);
    rod.position.copy(a).addScaledVector(d, 0.5); rod.quaternion.setFromUnitVectors(up, d.normalize()); g.add(rod); rods.set(c, m);
  };
  inner.forEach((c) => link(nodes[0], c));
  nodes.filter((n) => n.L === 2).forEach((c) => link(inner[c.par], c));
  g.traverse((m) => { if (m.isMesh && m.material !== M.plate) { m.castShadow = m.material !== M.glass; m.receiveShadow = true; } });
  g.position.y = -0.72; scene.add(g);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.45 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.96; ground.receiveShadow = true; scene.add(ground);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40); cam.position.set(0, 1.0, 6.7); cam.lookAt(0, -0.02, 0);

  const REST_Y = -0.62, REST_X = 0.02;
  g.rotation.y = REST_Y; g.rotation.x = REST_X;
  const leaves = nodes.filter((n) => n.L === 2);
  const lit = new Set();
  /* light the path to one leaf; k runs 0 → 1 along root, inner node, leaf */
  const paint = (path, t, fade = 1) => {
    lit.forEach((m) => { m.emissiveIntensity = 0; }); lit.clear();
    path.forEach((n, i) => {
      const k = Math.min(1, Math.max(0, (t - i * 0.32) / 0.18)) * fade;
      n.cap.material.emissiveIntensity = 3 * k; lit.add(n.cap.material);
      if (i) { const m = rods.get(n); m.emissiveIntensity = 1.8 * Math.min(1, Math.max(0, (t - i * 0.32 + 0.16) / 0.16)) * fade; lit.add(m); }
    });
  };
  return { r, scene, cam, g, key, nodes, inner, leaves, paint, lit, REST_Y, REST_X };
}

export function mount(host) {
  const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  let S;
  try { S = build(canvas); } catch (e) { canvas.remove(); return; }
  const { r, scene, cam, g, key, nodes, inner, leaves, paint, lit, REST_Y, REST_X } = S;
  const ry = new Spring(REST_Y), rx = new Spring(REST_X), calm = reduced();
  host.addEventListener("pointermove", (e) => {
    if (calm || e.pointerType === "touch") return;
    const b = host.getBoundingClientRect();
    const px = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1)), py = Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height) * 2 - 1));
    ry.t = REST_Y + px * 0.3; rx.t = REST_X + py * 0.08; kick();
  });
  host.addEventListener("pointerleave", () => { ry.t = REST_Y; rx.t = REST_X; kick(); });
  let look = null;
  const lookup = () => {
    if (look && performance.now() - look.t0 < 1500) return;
    const leaf = leaves[(Math.random() * leaves.length) | 0];
    look = { t0: performance.now(), path: [nodes[0], inner[leaf.par], leaf] }; kick();
  };
  host.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") lookup(); });
  host.addEventListener("click", lookup);
  const light = (now) => {
    if (!look) { if (lit.size) { paint([], 0); } return false; }
    const t = (now - look.t0) / 1000; if (t > 2.8) { look = null; paint([], 0); return true; }
    paint(look.path, t, t > 2.0 ? 1 - (t - 2.0) / 0.8 : 1);
    return true;
  };
  let w = 0, h = 0;
  const size = () => {
    const b = host.getBoundingClientRect(); if (b.width === w && b.height === h) return; w = b.width; h = b.height;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); r.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  new ResizeObserver(() => { size(); kick(); }).observe(host);
  const kick = loop(host, (dt, now) => {
    size();
    g.rotation.y = ry.step(dt); g.rotation.x = rx.step(dt);
    const oy = g.rotation.y - REST_Y, ox = g.rotation.x - REST_X;
    key.position.set(2.5 - oy * 3, 6 + ox * 4, 3); scene.environmentRotation.set(ox * 0.6, -oy * 0.9, 0);
    const busy = light(now);
    r.render(scene, cam);
    return ry.moving || rx.moving || busy;
  });
  host.classList.add("is-live"); host.closest("figure")?.classList.add("is-live");
  kick();
  setTimeout(lookup, 900); // one lookup when it first appears, to show what it is; after that only on hover
}

/* used by the build to render the static poster from the same scene */
export function poster(canvas, px) {
  const S = build(canvas, { poster: true });
  S.r.setPixelRatio(1); S.r.setSize(px, px, false); S.cam.aspect = 1; S.cam.updateProjectionMatrix();
  const leaf = S.leaves[4];
  S.paint([S.nodes[0], S.inner[leaf.par], leaf], 3, 1);
  S.r.render(S.scene, S.cam);
  return canvas.toDataURL("image/png");
}
