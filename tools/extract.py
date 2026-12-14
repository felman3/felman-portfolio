"""Pull every verified fact the new site needs out of the sources: the database exports, the old page, the manuscript data."""
import re, json, html as H
# One-time extraction from the private database exports (not part of this folder) and the previous site.
from pathlib import Path
OUT = str(Path(__file__).resolve().parent.parent / "data") + "/"
legacy = open("/home/claude/live/legacy.html").read()

def schema(path, name):
    s = open(path).read()
    tables = {}
    for m in re.finditer(r"CREATE TABLE `(\w+)` \((.*?)\n\) ENGINE", s, re.S):
        t, body = m.group(1), m.group(2)
        cols = []
        for line in body.split("\n"):
            line = line.strip().rstrip(",")
            cm = re.match(r"`(\w+)` ([a-z]+(?:\([^)]*\))?)", line)
            if cm:
                cols.append({"n": cm.group(1), "t": cm.group(2)})
        tables[t] = {"name": t, "cols": cols, "pk": [], "fks": []}
    # keys from ALTER TABLE blocks
    for m in re.finditer(r"ALTER TABLE `(\w+)`\n(.*?);", s, re.S):
        t, body = m.group(1), m.group(2)
        pk = re.search(r"ADD PRIMARY KEY \(([^)]*)\)", body)
        if pk and t in tables:
            tables[t]["pk"] = re.findall(r"`(\w+)`", pk.group(1))
        for fm in re.finditer(r"FOREIGN KEY \(`(\w+)`\) REFERENCES `(\w+)` \(`(\w+)`\)", body):
            tables[t]["fks"].append({"col": fm.group(1), "ref": fm.group(2), "refcol": fm.group(3)})
    # row counts from INSERTs (count tuples roughly: lines starting with "(" inside INSERT blocks)
    counts = {}
    for m in re.finditer(r"INSERT INTO `(\w+)` [^\n]*VALUES\n(.*?);\n", s, re.S):
        counts[m.group(1)] = counts.get(m.group(1), 0) + len(re.findall(r"^\(", m.group(2), re.M))
    for t in tables:
        tables[t]["rows"] = counts.get(t, 0)
    trig = [{"name": a, "timing": b, "event": c, "table": d} for a, b, c, d in re.findall(r"CREATE TRIGGER `(\w+)` (BEFORE|AFTER) (INSERT|UPDATE|DELETE) ON `(\w+)`", s)]
    nfk = sum(len(t["fks"]) for t in tables.values())
    print(name, len(tables), "tables", nfk, "fks", len(trig), "triggers")
    return {"tables": list(tables.values()), "triggers": trig, "fkCount": nfk}

doon = schema("/mnt/user-data/uploads/u700131888_doon_db.sql", "doon")
lay = schema("/mnt/user-data/uploads/layrate__1_.sql", "layrate")
rid = schema("/mnt/user-data/uploads/loyalty_db__49_.sql", "riders")
# Doon groups exactly as the old page grouped them
groups = {
 "Places": ["provinces", "municipalities", "destinations", "activity_categories"],
 "Trip planning": ["itineraries", "itinerary_items", "favorites", "packing_templates", "weather_cache"],
 "Reviews": ["reviews", "review_helpful_votes"],
 "Local businesses": ["local_provider_profiles", "provider_listings"],
 "Personalization and AI": ["tourist_profiles", "recommendation_requests", "recommendation_results", "chatbot_sessions", "chatbot_messages"],
 "Accounts and operations": ["users", "notifications", "analytics_events", "admin_activity_logs", "lgu_monthly_reports", "system_settings", "password_reset_tokens", "personal_access_tokens"],
}
gmap = {t: g for g, ts in groups.items() for t in ts}
for t in doon["tables"]:
    t["g"] = gmap.get(t["name"], "?")
missing = [t["name"] for t in doon["tables"] if t["g"] == "?"]
print("doon ungrouped:", missing)
# strip row counts that could reveal private data volume? keep only for reference tables
json.dump(doon, open(OUT + "doon_schema.json", "w"))
json.dump(lay, open(OUT + "layrate_schema.json", "w"))
# Riders: the tiers table rows and the trigger source
s = open("/mnt/user-data/uploads/loyalty_db__49_.sql").read()
tiers = [{"id": int(a), "name": b, "min": int(c), "mult": float(d)} for a, b, c, d, e in re.findall(r"\((\d+), '(\w+)', (\d+), ([\d.]+), '([^']*)'\)", s[s.find("INSERT INTO `tiers`"):s.find("INSERT INTO `tiers`") + 800])]
trig_src = re.search(r"(CREATE TRIGGER `points_ledger_ai_update_tier`.*?END)\n\$\$", s, re.S).group(1)
rid["tiers"] = tiers
rid["triggerSource"] = trig_src
json.dump(rid, open(OUT + "riders_schema.json", "w"))
print("tiers", tiers)

# Doon destinations map from the old page (positions already projected from the stored coordinates)
i = legacy.find('id="doon-map"'); seg = legacy[i:i + 80000]
paths = re.findall(r'<path class="prov[^"]*"[^>]*? d="([^"]+)"', seg)
pts = [{"n": H.unescape(n), "p": p, "c": H.unescape(c), "x": float(x), "y": float(y)} for x, y, n, p, c in re.findall(r'<i class="pt" style="left:([\d.]+)%;top:([\d.]+)%" data-n="([^"]+)" data-p="([^"]+)" data-c="([^"]+)"', seg)]
labs = [{"t": H.unescape(t), "w": "is-water" in cls, "x": float(x), "y": float(y)} for cls, x, y, t in re.findall(r'<span class="(map-lab[^"]*)" style="left:([\d.]+)%;top:([\d.]+)%" aria-hidden="true">([^<]+)<', seg)]
json.dump({"w": 1000, "h": 753, "paths": paths, "pts": pts, "labs": labs}, open(OUT + "doon_map.json", "w"))
print("map", len(paths), "paths", len(pts), "points", len(labs), "labels")

# LayRate daily production
d = json.loads(re.search(r"const DATA = (\{.*?\});\n", legacy).group(1))["hdep"]
json.dump(d, open(OUT + "hdep.json", "w"))
print("hdep days", len(d["eggs"]))
