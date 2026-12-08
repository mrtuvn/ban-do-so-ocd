import sys, ezdxf, collections
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union, polygonize
sys.stdout.reconfigure(encoding="utf-8")
d=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố-8122026.dxf"); msp=d.modelspace()
# open CHI GIOIdiep polylines in main map region
print("open polylines main map:")
for e in msp.query('LWPOLYLINE[layer=="CHI GIOIdiep"]'):
    p=list(e.get_points("xy"))
    if not e.closed and 584000<p[0][0]<587000 and len(p)>=4:
        a=Polygon(p).buffer(0).area
        print(round(a,1),len(p),e.dxf.handle,[round(v) for v in p[0]],[round(v) for v in p[-1]])
# sheet 15 entity census on layer CHI GIOIdiep
x0,y0=593150,2325350
c=collections.Counter()
for e in msp.query('*[layer=="CHI GIOIdiep"]'):
    try:
        p=list(e.dxf.start)[:2] if e.dxftype()=="LINE" else list(e.get_points("xy"))[0] if e.dxftype()=="LWPOLYLINE" else list(e.dxf.insert)[:2]
    except Exception: continue
    if x0<p[0]<x0+1000 and y0<p[1]<y0+900: c[e.dxftype()]+=1
print("sheet15 CGdiep",c)
