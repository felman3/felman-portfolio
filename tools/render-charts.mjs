// Render the LayRate charts to static SVG for the HTML, using the same module the browser uses.
import { readFileSync, writeFileSync } from "node:fs";
import * as C from "../src/js/charts-core.js";

const raw = JSON.parse(readFileSync(new URL("../data/hdep.json", import.meta.url)));
const data = { ...raw, holdout: 32 };
const md = C.hdepModel(data);
const lo = Math.min(...md.pct), hi = Math.max(...md.pct);
const out = {
  hdepData: data,
  hdep: {
    svg: C.hdep(md, 1240), w: 1240,
    n: md.n, avg: C.fmt(md.avg, 1),
    min: C.fmt(lo, 1), min_day: md.label(md.pct.indexOf(lo)),
    max: C.fmt(hi, 1), max_day: md.label(md.pct.indexOf(hi)),
    months: md.months.map((m) => ({ short: m.short, name: m.name, days: m.days, avg: C.fmt(m.avg, 1), lo: C.fmt(m.lo, 1), hi: C.fmt(m.hi, 1) })),
  },
  acc: { svg: C.acc(C.ACC, 560), w: 560, rows: C.ACC },
  rt: { svg: C.rt(C.RT, 560), w: 560, rows: C.RT },
  scale: { svg: C.scale(C.SCALE, 560), w: 560, rows: C.SCALE },
};
writeFileSync(new URL("../data/charts.json", import.meta.url), JSON.stringify(out));
console.log("charts:", md.n, "days, avg", out.hdep.avg, "months", out.hdep.months.map((m) => `${m.short} ${m.avg}`).join(", "));
