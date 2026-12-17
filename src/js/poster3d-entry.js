import { poster } from "./schema3d.js";
const W = +(new URLSearchParams(location.search).get("w") || 1400), H = +(new URLSearchParams(location.search).get("h") || 1400);
const c = document.createElement("canvas"); c.width = W; c.height = H; document.body.appendChild(c);
try { window.__poster = poster(c, W, H); } catch (e) { window.__err = String(e && e.stack || e); }
