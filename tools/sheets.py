import sys, re, ezdxf, collections
from shapely.geometry import Polygon
sys.stdout.reconfigure(encoding="utf-8")
d=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố-8122026.dxf"); msp=d.modelspace()
def txt(e): return (e.dxf.text if e.dxftype()=="TEXT" else e.plain_text()).replace("\n"," ").strip()
titles={}
for e in msp.query("TEXT MTEXT"):
    s=txt(e); m=re.match(r"(?i)t[ổo]\s*d[âa]n\s*ph[ốo]\s*s[ốo]\s*(\d+)\s*$",s)
    if m and e.dxf.insert.x>587500: titles.setdefault(int(m.group(1)),[]).append((e.dxf.layer,round(e.dxf.insert.x),round(e.dxf.insert.y)))
print(sorted(titles.items()))
for t,(x0,y0) in {6:(589300,2324400),15:(593150,2325350)}.items():
    print("== sheet",t)
    for e in msp:
        ty=e.dxftype(); pts=None
        if ty=="LWPOLYLINE": pts=list(e.get_points("xy"))
        elif ty=="HATCH":
            try: pts=[(v[0],v[1]) for v in e.paths[0].vertices]
            except Exception: pass
        if pts and len(pts)>=3 and x0<pts[0][0]<x0+1000 and y0<pts[0][1]<y0+900:
            a=Polygon(pts).buffer(0).area
            if a>8000: print(ty,e.dxf.layer,round(a,1),len(pts),getattr(e,"closed",None),e.dxf.handle)
    for e in msp.query("TEXT MTEXT"):
        i=e.dxf.insert
        if x0<i.x<x0+1000 and y0<i.y<y0+900 and re.search(r"(?i)di[ệe]n t[íi]ch|số hộ|SỐ PHIẾU",txt(e)): print("  T",txt(e)[:80])
