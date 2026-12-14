import { poster } from "./hero3d.js";
const c = document.createElement("canvas"); c.width = c.height = 1100; document.body.appendChild(c);
try { window.__poster = poster(c, 1100); } catch (e) { window.__err = String(e && e.stack || e); }
