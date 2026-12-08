import sys, re, ezdxf
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
sys.stdout.reconfigure(encoding="utf-8")
d=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố-8122026.dxf"); db=d.entitydb
msp=d.modelspace()
import openpyxl
ws=openpyxl.load_workbook("../data/source/Bảng số hộ dân theo từng tổ - ghép bản đồ.xlsx",data_only=True).active
want={int(r[0]):r[11] for r in ws.iter_rows(min_row=4,max_row=26,values_only=True)}
polys={}
old=[]
for e in msp.query('LWPOLYLINE[layer=="CHI GIOIdiep"]'):
    p=list(e.get_points("xy"))
    if len(p)>=3 and (e.closed or p[0]==p[-1]) and 584000<p[0][0]<587000:
        pg=Polygon(p).buffer(0); a=Polygon(p).area
        for t,w in want.items():
            if abs(a-w)<w*0.0005 and t not in polys: polys[t]=pg
        if e.dxf.handle.startswith("7B9754") and a<80000: old.append(pg)
polys[6]=Polygon(list(db["7B9A60CD"].get_points("xy"))+list(db["7B9A6BC1"].get_points("xy"))).buffer(0)
labels={}
for e in msp.query('MTEXT[layer=="62"]'):
    s=e.plain_text().strip(); m=re.fullmatch(r"Tổ\s*(\d+)",s); i=e.dxf.insert
    if m and i.x<587000: labels.setdefault(int(m.group(1)),[]).append(Point(i.x,i.y))
def oldpoly(n):
    r=[]
    for pg in old:
        if any(pg.contains(pt) for pt in labels.get(n,[])): r.append(pg)
    return r
sel=[]
for n in (31,33,34): 
    o=oldpoly(n); print("old",n,[round(p.area) for p in o]); sel+=o
U=unary_union(sel)
others=unary_union([p for t,p in polys.items() if t!=15])
t15=U.difference(others.buffer(0.5))
parts=sorted(t15.geoms if hasattr(t15,"geoms") else [t15],key=lambda g:-g.area)
print("union31/33/34",round(U.area),"minus others",round(t15.area),[ (round(g.area),[round(v) for v in g.centroid.coords[0]]) for g in parts[:5]],"want 39353.9")
print("--- ward")
from shapely.geometry import LineString
from shapely.ops import polygonize
for lay in ["RG-PHUONGXA","RANHGIOI","RG","CHI GIOI","chi-gioi-noi-bo","RG DA Rieng","Dancu"]:
    for e in msp.query(f'LWPOLYLINE[layer=="{lay}"]'):
        p=list(e.get_points("xy"))
        if p and 584000<p[0][0]<587000: print(lay,e.dxf.handle,len(p),e.closed,round(Polygon(p).buffer(0).area) if len(p)>2 else 0,[round(v) for v in p[0]],[round(v) for v in p[-1]])
print("--- closing")
U22=unary_union([p for t,p in polys.items() if t!=15])
pt=Point(586036,2325625)
for r in (15,30,50,80,120,160):
    cl=U22.buffer(r).buffer(-r)
    diff=cl.difference(U22.buffer(0.3))
    for g in (diff.geoms if hasattr(diff,"geoms") else [diff]):
        if g.area>5000 and (g.contains(pt) or g.distance(pt)<30): print(r,round(g.area),[round(v) for v in g.bounds])
