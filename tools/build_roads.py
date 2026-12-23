"""Sinh data/duong-di.json: đồ thị đường (từ OSM, ODbL) quanh phường để chỉ đường offline.
Chạy: python -I tools/build_roads.py   (cần mạng; lấy qua api.openstreetmap.org/map theo ô lưới nhỏ)
Định dạng gọn: nodes=[[lat,lon],...] (5 số lẻ); ways=[{h:loại đường, n:tên, o:0|1|-1 (một chiều), p:[chỉ số nút]}]
"""
import json, sys, time, urllib.request
from shapely.geometry import shape
sys.stdout.reconfigure(encoding="utf-8")
BUF_M = 350
t = json.load(open("data/adj-to-dan-pho.geojson", encoding="utf-8"))
xs, ys = [], []
for f in t["features"]:
    for x, y in shape(f["geometry"]).exterior.coords if f["geometry"]["type"] == "Polygon" else [c for g in shape(f["geometry"]).geoms for c in g.exterior.coords]:
        xs.append(x); ys.append(y)
W, E = min(xs) - BUF_M / 104000, max(xs) + BUF_M / 104000
S, N = min(ys) - BUF_M / 111000, max(ys) + BUF_M / 111000
print("bbox", W, S, E, N)
STEP = 0.006
HW = {"motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link",
      "residential", "living_street", "unclassified", "service", "pedestrian", "footway", "path", "steps", "cycleway", "track"}
nodes, ways = {}, {}
def get(url):
    for a in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "ocd-map-roads/1.0"}), timeout=60))
        except Exception as e: print("  retry", e); time.sleep(4)
    raise SystemExit("không tải được " + url)
x = W
while x < E:
    y = S
    while y < N:
        r = get(f"https://api.openstreetmap.org/api/0.6/map.json?bbox={x},{y},{min(x+STEP,E)},{min(y+STEP,N)}")
        for e in r["elements"]:
            if e["type"] == "node": nodes[e["id"]] = (e["lat"], e["lon"])
            elif e["type"] == "way" and e.get("tags", {}).get("highway") in HW: ways[e["id"]] = e
        print(f"ô {x:.3f},{y:.3f}: nodes {len(nodes)} ways {len(ways)}", flush=True)
        time.sleep(1); y += STEP
    x += STEP
used = {}
out = []
for w in ways.values():
    tg = w["tags"]
    if tg.get("access") in ("private", "no") and tg.get("foot") not in ("yes", "designated"): continue
    ids = [n for n in w["nodes"] if n in nodes]
    if len(ids) < 2: continue
    one = 1 if tg.get("oneway") in ("yes", "true", "1") or tg.get("junction") == "roundabout" else -1 if tg.get("oneway") == "-1" else 0
    p = [used.setdefault(n, len(used)) for n in ids]
    out.append({"h": tg["highway"], "n": tg.get("name") or "", "o": one, "p": p})
arr = [None] * len(used)
for nid, i in used.items(): arr[i] = [round(nodes[nid][0], 5), round(nodes[nid][1], 5)]
json.dump({"_comment": "Đồ thị đường OSM (ODbL) quanh phường – sinh bởi tools/build_roads.py", "bbox": [W, S, E, N], "nodes": arr, "ways": out},
          open("data/duong-di.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("ghi data/duong-di.json:", len(arr), "nút,", len(out), "đoạn đường")
