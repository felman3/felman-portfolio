"""Lay out each schema's foreign-key graph with Graphviz and keep the geometry for the page's SVG ER diagrams."""
import json, subprocess, re
CH = 6.62  # px per character, Geist Mono at 11px
def layout(schema, out, groups, hubs=(), rankdir="LR", ranksep=0.55, nodesep=0.16):
    tables = {t["name"]: t for t in schema["tables"]}
    edges = [(t["name"], f["col"], f["ref"]) for t in schema["tables"] for f in t["fks"]]
    linked = {a for a, _, _ in edges} | {b for _, _, b in edges}
    alone = sorted(n for n in tables if n not in linked)
    lines = [f'digraph G {{ rankdir={rankdir}; ranksep={ranksep}; nodesep={nodesep}; splines=true; node [shape=box, fixedsize=true];']
    for n in tables:
        if n in alone: continue
        w = (len(n) * CH + 26) / 72; h = 26 / 72
        lines.append(f'"{n}" [width={w:.3f}, height={h:.3f}];')
    seen = set()
    for a, col, b in edges:
        # parent -> child so the hubs sit upstream; parallel keys between the same pair share one drawn line
        k = (b, a)
        if k in seen: continue
        seen.add(k)
        lines.append(f'"{b}" -> "{a}" [dir=none];')
    lines.append("}")
    dot = "\n".join(lines)
    j = json.loads(subprocess.run(["dot", "-Tjson"], input=dot, capture_output=True, text=True, check=True).stdout)
    bb = [float(v) for v in j["bb"].split(",")]
    W, H = bb[2], bb[3]
    nodes = {}
    for o in j["objects"]:
        x, y = (float(v) for v in o["pos"].split(","))
        w, h = float(o["width"]) * 72, float(o["height"]) * 72
        nodes[o["name"]] = {"x": round(x - w / 2, 1), "y": round(H - y - h / 2, 1), "w": round(w, 1), "h": round(h, 1)}
    paths = []
    for e in j.get("edges", []):
        a, b = j["objects"][e["tail"]]["name"], j["objects"][e["head"]]["name"]
        pts = [tuple(float(v) for v in p.split(",")) for p in e["pos"].split() if not p.startswith(("e,", "s,"))]
        pts = [(x, H - y) for x, y in pts]
        d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}" + "".join(f"C{pts[i][0]:.1f} {pts[i][1]:.1f} {pts[i+1][0]:.1f} {pts[i+1][1]:.1f} {pts[i+2][0]:.1f} {pts[i+2][1]:.1f}" for i in range(1, len(pts) - 2, 3))
        paths.append({"a": a, "b": b, "d": d})
    # tables with no foreign keys either way go in a row under the graph
    pad, x, y = 0, 0.0, H + 34
    for n in alone:
        w = len(n) * CH + 26
        if x + w > W: x = 0; y += 34
        nodes[n] = {"x": round(x, 1), "y": round(y, 1), "w": round(w, 1), "h": 26.0}
        x += w + 10
    H2 = (y + 26) if alone else H
    gmap = {t: g for g, ts in groups.items() for t in ts}
    tl = []
    for n, t in tables.items():
        refs = [{"col": f["col"], "ref": f["ref"]} for f in t["fks"]]
        by = sorted({a for a, _, b in edges if b == n})
        tl.append({"n": n, "g": gmap.get(n, "?"), "hub": n in hubs, "cols": [[c["n"], c["t"], (c["n"] in t["pk"]), any(f["col"] == c["n"] for f in t["fks"])] for c in t["cols"]], "refs": refs, "by": by, "box": nodes[n]})
    miss = [n for n in tables if gmap.get(n) is None]
    assert not miss, miss
    res = {"W": round(W, 1), "H": round(H2, 1), "graphH": round(H, 1), "alone": alone, "tables": tl, "paths": paths, "fkCount": len(edges), "groups": list(groups.keys())}
    json.dump(res, open(out, "w"))
    print(out, len(tables), "tables", len(edges), "fks", len(paths), "lines", f"{W:.0f}x{H2:.0f}", "alone:", alone)

doon = json.load(open("data/doon_schema.json"))
layout(doon, "data/erd_doon.json", {
 "Places": ["provinces", "municipalities", "destinations", "activity_categories"],
 "Trip planning": ["itineraries", "itinerary_items", "favorites", "packing_templates", "weather_cache"],
 "Reviews": ["reviews", "review_helpful_votes"],
 "Local businesses": ["local_provider_profiles", "provider_listings"],
 "Personalization and AI": ["tourist_profiles", "recommendation_requests", "recommendation_results", "chatbot_sessions", "chatbot_messages"],
 "Accounts and operations": ["users", "notifications", "analytics_events", "admin_activity_logs", "lgu_monthly_reports", "system_settings", "password_reset_tokens", "personal_access_tokens"],
}, hubs=("users", "destinations", "provinces"))
lay = json.load(open("data/layrate_schema.json"))
layout(lay, "data/erd_layrate.json", {
 "Flock and cages": ["cages", "cage_slots", "hens", "cage_transfers", "culling_logs", "removals", "mortality_logs", "mortality_log_hens", "health_events", "weight_checks"],
 "Production": ["production_logs", "egg_size_logs", "egg_stock_batches", "pre_orders"],
 "Feed": ["feed_batches", "farm_feed_entries", "feed_consumption_logs"],
 "Sensors and hardware": ["environmental_logs", "devices", "hardware_items", "hardware_item_cage_slot", "sensor_occupancy_readings", "alerts"],
 "Forecasting": ["forecast_runs", "forecasts"],
 "Operations": ["users", "settings", "notes", "finance_transactions", "sessions", "password_reset_tokens"],
 "Framework": ["cache", "cache_locks", "jobs", "job_batches", "failed_jobs", "migrations"],
}, hubs=("users", "cages", "cage_slots", "hens", "production_logs"))
