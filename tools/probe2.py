import sys, collections, ezdxf
sys.stdout.reconfigure(encoding="utf-8")
doc = ezdxf.readfile(sys.argv[1]); msp = doc.modelspace()
def txt(e): return (e.dxf.text if e.dxftype()=="TEXT" else e.plain_text()).replace("\n"," ").strip()
for lay in ["62","RANHGIOIPhuong","RG-PHUONGXA","RANHGIOI"]:
    es=list(msp.query(f'*[layer=="{lay}"]'))
    print("==",lay,collections.Counter(e.dxftype() for e in es))
    for e in es[:12]:
        if e.dxftype() in("TEXT","MTEXT"): print("  T",txt(e),[round(v) for v in list(e.dxf.insert)[:2]])
        elif e.dxftype()=="LWPOLYLINE":
            pts=list(e.get_points("xy")); print("  P closed",e.closed,len(pts),[round(v) for v in pts[0]])
        else: print("  ",e.dxftype())
# closed lwpolylines by layer with area, only those with big area
from shapely.geometry import Polygon
by=collections.defaultdict(list)
for e in msp.query("LWPOLYLINE"):
    pts=list(e.get_points("xy"))
    if len(pts)>=3 and (e.closed or pts[0]==pts[-1]):
        a=Polygon(pts).area
        if 20000<a<5e6 and 580000<pts[0][0]<590000: by[e.dxf.layer].append(round(a))
for l,v in sorted(by.items(), key=lambda x:-len(x[1]))[:25]: print(l,len(v),sorted(v)[:5],sorted(v)[-3:])
