import sys, ezdxf, matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
sys.stdout.reconfigure(encoding="utf-8")
doc = ezdxf.readfile(sys.argv[1]); msp = doc.modelspace()
X0,X1,Y0,Y1 = 584300,586700,2324900,2327000
segs=[]
for e in msp:
    t=e.dxftype()
    if t=="LINE":
        a,b=e.dxf.start,e.dxf.end
        if X0<a.x<X1 and Y0<a.y<Y1: segs.append([(a.x,a.y),(b.x,b.y)])
    elif t=="LWPOLYLINE":
        p=list(e.get_points("xy"))
        if p and X0<p[0][0]<X1 and Y0<p[0][1]<Y1: segs.append(p+([p[0]] if e.closed else []))
fig,ax=plt.subplots(figsize=(24,21),dpi=70)
ax.add_collection(LineCollection(segs,linewidths=0.3,colors="k"))
for e in msp.query('MTEXT[layer=="62"]'):
    i=e.dxf.insert; ax.text(i.x,i.y,e.plain_text().strip(),color="r",fontsize=9)
ax.set_xlim(X0,X1);ax.set_ylim(Y0,Y1);ax.set_aspect("equal");fig.savefig("../data/source/_preview.png")
print(len(segs))
