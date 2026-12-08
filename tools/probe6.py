import sys, ezdxf, openpyxl, collections
from shapely.geometry import Polygon
sys.stdout.reconfigure(encoding="utf-8")
ws=openpyxl.load_workbook("../data/source/Bảng số hộ dân theo từng tổ - ghép bản đồ.xlsx",data_only=True).active
want={int(r[0]):r[11] for r in ws.iter_rows(min_row=4,max_row=26,values_only=True)}
d=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố-8122026.dxf"); msp=d.modelspace()
res=collections.defaultdict(list)
for e in msp.query("LWPOLYLINE"):
    pts=list(e.get_points("xy"))
    if len(pts)>=3 and (e.closed or pts[0]==pts[-1]) and pts[0][0]>580000:
        a=Polygon(pts).buffer(0).area
        for t,w in want.items():
            if abs(a-w)<w*0.003: res[t].append((round(a,1),e.dxf.layer,round(pts[0][0]/1000)))
for t in sorted(want): print(t,res.get(t))
