"""DXF (VN-2000 Hà Nội, CM 105°00', k=0.9999) + Excel -> data/to-dan-pho.geojson (WGS84)."""
import sys, json, ezdxf, openpyxl
from shapely.geometry import Polygon, Point, mapping
from shapely.ops import unary_union, transform
from pyproj import CRS, Transformer
sys.stdout.reconfigure(encoding="utf-8")
SRC = "../data/source/"
DXF = SRC + "Bản đồ 23 tổ dân phố-8122026.dxf"
XLS = SRC + "Bảng số hộ dân theo từng tổ - ghép bản đồ.xlsx"
OPEN_6 = ("7B9A60CD", "7B9A6BC1")            # 2 polyline hở nối thành vòng Tổ 6
P15_ANCHOR = Point(586036, 2325625)         # vị trí Tổ 15 (theo preview-6-15.png)

vn2000 = CRS.from_proj4("+proj=tmerc +lat_0=0 +lon_0=105 +k=0.9999 +x_0=500000 +y_0=0 "
    "+ellps=WGS84 +towgs84=-191.90441429,-39.30318279,-111.45032835,-0.00928836,0.01975479,-0.00427372,0.252906278 +units=m +no_defs")
# tmerc ở đây: CAD X = Đông, Y = Bắc (không đảo trục)
tf = Transformer.from_crs(vn2000, "EPSG:4326", always_xy=True)

ws = openpyxl.load_workbook(XLS, data_only=True).active
rows = {int(r[0]): r for r in ws.iter_rows(min_row=4, max_row=26, values_only=True)}

d = ezdxf.readfile(DXF); msp = d.modelspace(); db = d.entitydb
polys, quality = {}, {}
for e in msp.query('LWPOLYLINE[layer=="CHI GIOIdiep"]'):
    p = list(e.get_points("xy"))
    if len(p) >= 3 and (e.closed or p[0] == p[-1]) and 584000 < p[0][0] < 587000:
        a = Polygon(p).area
        for t, r in rows.items():
            if t not in polys and abs(a - r[11]) < r[11] * 0.0005:
                polys[t] = Polygon(p).buffer(0); quality[t] = "cad-exact"
pts6 = list(db[OPEN_6[0]].get_points("xy")) + list(db[OPEN_6[1]].get_points("xy"))
polys[6] = Polygon(pts6).buffer(0); quality[6] = "cad-open-polylines-joined"
others = unary_union([p for t, p in polys.items()])
cl = others.buffer(160).buffer(-160).difference(others.buffer(0.3))
g15 = [g for g in (cl.geoms if hasattr(cl, "geoms") else [cl]) if g.contains(P15_ANCHOR) or g.distance(P15_ANCHOR) < 30]
assert g15, "Không dựng được Tổ 15"
polys[15] = max(g15, key=lambda g: g.area).buffer(-5).buffer(5).simplify(1.5); quality[15] = "provisional-derived"
assert sorted(polys) == list(range(1, 24)), sorted(polys)

feats = []
for t in range(1, 24):
    r = rows[t]; g = polys[t]
    if g.geom_type == "MultiPolygon": g = max(g.geoms, key=lambda x: x.area)
    gw = transform(lambda x, y, z=None: tf.transform(x, y), g)
    c = transform(lambda x, y, z=None: tf.transform(x, y), g.representative_point())
    feats.append({"type": "Feature", "id": f"tdp-{t:02d}",
        "geometry": json.loads(json.dumps(mapping(gw), default=float)),
        "properties": {"id": f"tdp-{t:02d}", "name": r[8] or f"TDP số {t}", "type": "to_dan_pho", "status": "active",
            "centroid": [round(c.x, 7), round(c.y, 7)],
            "meta": {"so_ho": int(r[10]), "dien_tich_m2": round(float(r[11]), 1),
                     "dien_tich_cad_m2": round(g.area, 1),
                     "so_ho_kt1": int(r[1]), "nhan_khau_kt1": int(r[2]), "so_ho_kt2": int(r[3]), "nhan_khau_kt2": int(r[4]),
                     "tong_nhan_khau": int(r[6]), "phuong_an_sap_xep": (r[9] or "").strip(),
                     "to_truong": None, "to_pho": None, "bi_thu": None, "canh_sat_khu_vuc": None,
                     "do_chinh_xac_ranh_gioi": quality[t]}}})
fc = {"type": "FeatureCollection", "name": "to-dan-pho", "crs_note": "WGS84 EPSG:4326 [lng,lat]; nguồn CAD VN-2000 105°00' k=0.9999", "features": feats}
json.dump(fc, open("../data/to-dan-pho.geojson", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
allg = unary_union([polys[t] for t in range(1, 24)])
print("features", len(feats), "quality", {k: sum(1 for v in quality.values() if v == k) for k in set(quality.values())})
for t in (1, 6, 15, 23):
    f = feats[t-1]; print(t, f["properties"]["centroid"], "cad", f["properties"]["meta"]["dien_tich_cad_m2"], "excel", f["properties"]["meta"]["dien_tich_m2"])
ov = [(a, b, round(polys[a].intersection(polys[b]).area)) for a in polys for b in polys if a < b and polys[a].intersection(polys[b]).area > 50]
print("overlaps >50m2:", ov)
