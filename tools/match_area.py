import sys, ezdxf, openpyxl
from shapely.geometry import Polygon
sys.stdout.reconfigure(encoding="utf-8")
ws=openpyxl.load_workbook("../data/source/Bảng số hộ dân theo từng tổ - ghép bản đồ.xlsx",data_only=True).active
want={int(r[0]):r[11] for r in ws.iter_rows(min_row=4,max_row=26,values_only=True)}
doc=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố sua1806.dxf"); msp=doc.modelspace()
polys=[]
for e in msp.query("LWPOLYLINE"):
    p=list(e.get_points("xy"))
    if len(p)>=3 and (e.closed or p[0]==p[-1]) and 584000<p[0][0]<587000 and 2324500<p[0][1]<2327500:
        polys.append((Polygon(p).area,e.dxf.layer,len(p),e.dxf.handle))
ok=0
for t,a in want.items():
    c=[x for x in polys if abs(x[0]-a)<a*0.002]
    print(t,round(a,1),[(round(x[0],1),x[1],x[3]) for x in c][:3]); ok+=bool(c)
print("matched",ok,"/23")
print("--- layer polys not matched")
used={x for t,a in want.items() for x in [y[3] for y in polys if abs(y[0]-a)<a*0.002]}
for a,l,n,h in sorted(polys):
    if l=="CHI GIOIdiep" and h not in used: print(round(a,1),n,h)
print("--- loose")
for t in (6,15):
    a=want[t]; print(t,round(a,1),[(round(y[0],1),y[1],y[3]) for y in polys if abs(y[0]-a)<a*0.03])
from shapely.ops import unary_union
sel=[]
for t,a in want.items():
    c=[y for y in polys if y[1]=="CHI GIOIdiep" and abs(y[0]-a)<a*0.002]
    if c:
        e=msp.entitydb[c[0][3]]; sel.append((t,Polygon(list(e.get_points("xy")))))
u=unary_union([p.buffer(0) for _,p in sel]); print("union area",round(u.area),"bounds",[round(v) for v in u.bounds],"geom",u.geom_type)
ov=[(a,b,round(p.intersection(q).area)) for i,(a,p) in enumerate(sel) for b,q in sel[i+1:] if p.intersection(q).area>50]
print("overlaps",ov); print("invalid",[t for t,p in sel if not p.is_valid])
print("sum wanted all",round(sum(want.values())), "sum matched", round(sum(p.area for _,p in sel)))
print("--- gaps")
b=u.buffer(3).buffer(-3)
polysb=list(b.geoms) if b.geom_type=="MultiPolygon" else [b]
for g in polysb: print("part",round(g.area),[round(v) for v in g.bounds],"holes",[round(Polygon(i).area) for i in g.interiors])
hull=u.convex_hull; gap=hull.difference(b); 
for g in (gap.geoms if hasattr(gap,"geoms") else [gap]):
    if g.area>3000: print("hullgap",round(g.area),[round(v) for v in g.bounds],round(g.centroid.x),round(g.centroid.y))
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
fig,ax=plt.subplots(figsize=(18,16),dpi=60)
for a,l,n,h in polys:
    if l=="CHI GIOIdiep" and h.startswith("7B9754") and a<80000:
        e=msp.entitydb[h]; p=list(e.get_points("xy")); ax.plot([q[0] for q in p]+[p[0][0]],[q[1] for q in p]+[p[0][1]],color="lightgray",lw=1)
for t,p in sel:
    x,y=p.exterior.xy; ax.plot(x,y,lw=2); ax.text(p.centroid.x,p.centroid.y,str(t),fontsize=16,color="r")
ax.set_aspect("equal"); fig.savefig("../data/source/_preview3.png")
