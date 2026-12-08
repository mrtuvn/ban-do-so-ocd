import sys, collections, ezdxf
from shapely.geometry import Polygon
sys.stdout.reconfigure(encoding="utf-8")
d=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố-8122026.dxf"); msp=d.modelspace()
grid=collections.Counter(); cand=[]
for e in msp:
    t=e.dxftype()
    try:
        if t=="LINE": p=e.dxf.start
        elif t=="LWPOLYLINE":
            pts=list(e.get_points("xy")); p=pts[0]
            if len(pts)>=3 and (e.closed or pts[0]==pts[-1]):
                a=Polygon(pts).buffer(0).area
                for k,w in ((6,62768.3),(15,39353.9)):
                    if abs(a-w)<w*0.01: cand.append((k,round(a,1),e.dxf.layer,e.dxf.handle,[round(v) for v in pts[0]]))
        elif hasattr(e.dxf,"insert"): p=e.dxf.insert
        else: continue
        grid[(round(p[0]/5000)*5,round(p[1]/5000)*5)]+=1
    except Exception: pass
print(sorted(grid.items(),key=lambda x:-x[1])[:15]); print(cand)
