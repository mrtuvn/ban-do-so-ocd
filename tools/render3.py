import sys, ezdxf, matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
sys.stdout.reconfigure(encoding="utf-8")
d=ezdxf.readfile("../data/source/Bản đồ 23 tổ dân phố-8122026.dxf"); msp=d.modelspace()
fig,ax=plt.subplots(figsize=(26,10),dpi=55)
for e in msp.query("LWPOLYLINE"):
    if e.dxf.layer!="CHI GIOIdiep": continue
    p=list(e.get_points("xy"))
    if len(p)>=3 and p[0][0]>587500 and e.closed:
        ax.plot([q[0] for q in p]+[p[0][0]],[q[1] for q in p]+[p[0][1]],lw=1)
for e in msp.query("MTEXT TEXT"):
    i=e.dxf.insert
    if i.x>587500 and 2323000<i.y<2328000:
        s=(e.dxf.text if e.dxftype()=="TEXT" else e.plain_text()).strip()
        if len(s)<20: ax.text(i.x,i.y,s,fontsize=7,color="r")
ax.set_aspect("equal"); fig.savefig("../data/source/_preview5.png")
