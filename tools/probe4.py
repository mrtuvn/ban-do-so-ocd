import sys, collections, ezdxf
from shapely.geometry import Polygon
sys.stdout.reconfigure(encoding="utf-8")
n=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố-8122026.dxf"); o=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố sua1806.dxf")
def cnt(d):
    c=collections.Counter()
    for e in d.modelspace(): c[(e.dxf.layer,e.dxftype())]+=1
    return c
cn,co=cnt(n),cnt(o)
print("DIFF new vs old:")
for k in sorted(set(cn)|set(co)):
    if cn[k]!=co[k]: print(k,co[k],"->",cn[k])
msp=n.modelspace()
want={6:62768.3,15:39353.9}
# any entity type: polylines (incl. open, closing them), hatches
for e in msp:
    t=e.dxftype(); pts=None
    try:
        if t=="LWPOLYLINE": pts=list(e.get_points("xy"))
        elif t=="POLYLINE": pts=[(v.dxf.location.x,v.dxf.location.y) for v in e.vertices]
        elif t=="HATCH":
            for p in e.paths:
                if hasattr(p,"vertices"): pts=[(v[0],v[1]) for v in p.vertices]
    except Exception: pass
    if pts and len(pts)>=3 and 584000<pts[0][0]<587000:
        a=Polygon(pts).buffer(0).area
        for k,w in want.items():
            if abs(a-w)<w*0.01: print("cand",k,t,e.dxf.layer,round(a,1),e.dxf.handle,getattr(e,"closed",None))
