import sys, ezdxf, matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from shapely.geometry import Polygon
sys.stdout.reconfigure(encoding="utf-8")
doc = ezdxf.readfile(sys.argv[1]); msp = doc.modelspace()
L=["2021422","202138","201979","20191016","21-6-2018-Chinh sua","21-7-2018","5-9-2018","sưa ngay 12-5-2021","SuaNgay 25-3-2021_ChuaChien","202039","202172-Sua","Level 33","1 ds","CHI GIOIdiep"]
fig,ax=plt.subplots(figsize=(18,16),dpi=60); cm=plt.get_cmap("tab20")
for i,l in enumerate(L):
    n=0
    for e in msp.query(f'LWPOLYLINE[layer=="{l}"]'):
        p=list(e.get_points("xy"))
        if len(p)>=3 and 584000<p[0][0]<587000 and 2324500<p[0][1]<2327500 and Polygon(p).area>15000:
            xs=[q[0] for q in p]+[p[0][0]]; ys=[q[1] for q in p]+[p[0][1]]
            ax.plot(xs,ys,color=cm(i),lw=1.5,label=l if n==0 else None); n+=1
    print(l,n)
ax.legend(fontsize=8);ax.set_aspect("equal");fig.savefig("../data/source/_preview2.png")
