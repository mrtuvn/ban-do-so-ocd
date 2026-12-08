import sys, ezdxf
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union, polygonize
sys.stdout.reconfigure(encoding="utf-8")
d=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố-8122026.dxf"); db=d.entitydb
def ring(h1,h2):
    ls=[LineString(list(db[h].get_points("xy"))) for h in (h1,h2)]
    ps=list(polygonize(unary_union(ls)))
    return ps
for t,(a,b),w in ((6,("7B9A60CD","7B9A6BC1"),62768.3),(15,("7B975487","7B975489"),39353.9)):
    ps=ring(a,b); print(t,"want",w,[(round(p.area,1),p.is_valid) for p in ps])
print("--- concat")
import itertools
for t,(a,b),w in ((6,("7B9A60CD","7B9A6BC1"),62768.3),(15,("7B975487","7B975489"),39353.9)):
    A=list(db[a].get_points("xy")); B=list(db[b].get_points("xy"))
    for name,pts in (("A+B",A+B),("A+rev B",A+B[::-1])):
        pg=Polygon(pts); print(t,name,round(pg.area,1),round(pg.buffer(0).area,1),pg.is_valid, "want",w)
    print(" ends",[round(v,1) for v in A[0]],[round(v,1) for v in A[-1]],[round(v,1) for v in B[0]],[round(v,1) for v in B[-1]])
print("--- 15 analysis")
import openpyxl
ws=openpyxl.load_workbook("../data/source/Bảng số hộ dân theo từng tổ - ghép bản đồ.xlsx",data_only=True).active
want={int(r[0]):r[11] for r in ws.iter_rows(min_row=4,max_row=26,values_only=True)}
polys={}
for e in msp.query('LWPOLYLINE[layer=="CHI GIOIdiep"]') if (msp:=d.modelspace()) else []:
    p=list(e.get_points("xy"))
    if len(p)>=3 and (e.closed or p[0]==p[-1]) and 584000<p[0][0]<587000:
        a=Polygon(p).area
        for t,w in want.items():
            if abs(a-w)<w*0.0005 and t not in polys: polys[t]=Polygon(p).buffer(0)
A=list(db["7B975487"].get_points("xy")); B=list(db["7B975489"].get_points("xy"))
r15=Polygon(A+B).buffer(0)
for t,p in sorted(polys.items()):
    i=r15.intersection(p).area
    if i>50: print("ring15 ∩ tổ",t,round(i,1))
others=unary_union(list(polys.values()))
rest=r15.difference(others); print("ring15 minus tổ",round(rest.area,1),"want 39353.9")
r6=Polygon(list(db["7B9A60CD"].get_points("xy"))+list(db["7B9A6BC1"].get_points("xy"))).buffer(0)
for t,p in sorted(polys.items()):
    i=r6.intersection(p).area
    if i>50: print("ring6 ∩ tổ",t,round(i,1))
print("ring6 centroid",[round(v) for v in r6.centroid.coords[0]],"ring15 centroid",[round(v) for v in r15.centroid.coords[0]],"ring15∩ring6",round(r15.intersection(r6).area,1))
print("--- gap")
polys[6]=r6
old=[]
for e in msp.query('LWPOLYLINE[layer=="CHI GIOIdiep"]'):
    p=list(e.get_points("xy"))
    if len(p)>=3 and (e.closed or p[0]==p[-1]) and 584000<p[0][0]<587000 and e.dxf.handle.startswith("7B9754") and Polygon(p).area<80000: old.append(Polygon(p).buffer(0))
O=unary_union(old).buffer(2).buffer(-2)
print("old union area",round(O.area),"new22 union",round(unary_union(list(polys.values())).area))
gap=O.difference(unary_union(list(polys.values())).buffer(1))
gs=sorted(gap.geoms if hasattr(gap,"geoms") else [gap],key=lambda g:-g.area)
for g in gs[:6]: print(round(g.area,1),[round(v) for v in g.centroid.coords[0]],[round(v) for v in g.bounds])
