import sys, collections, ezdxf
sys.stdout.reconfigure(encoding="utf-8")
doc = ezdxf.readfile(sys.argv[1]); msp = doc.modelspace()
def txt(e): return (e.dxf.text if e.dxftype()=="TEXT" else e.plain_text()).replace("\n"," ").strip()
# spatial cluster of all text entities by 2km grid
grid=collections.Counter()
for e in msp:
    if e.dxftype() in("TEXT","MTEXT","INSERT","LWPOLYLINE","LINE"):
        p=e.dxf.start if e.dxftype()=="LINE" else (list(e.get_points("xy"))[0] if e.dxftype()=="LWPOLYLINE" and len(e)>0 else e.dxf.insert)
        x,y=p[0],p[1]
        grid[(round(x/2000)*2,round(y/2000)*2)]+=1
print(sorted(grid.items(), key=lambda x:-x[1])[:20])
for e in msp.query("TEXT MTEXT"):
    s=txt(e)
    if any(k in s.upper() for k in ["23 TỔ","PHƯƠNG ÁN","SẮP XẾP","TỔ DÂN PHỐ SỐ","GHI CHÚ","CHÚ THÍCH"]):
        print(e.dxf.layer, s[:100], [round(v) for v in list(e.dxf.insert)[:2]])
