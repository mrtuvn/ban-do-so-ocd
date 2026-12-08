import sys, re, collections, ezdxf
sys.stdout.reconfigure(encoding="utf-8")
doc = ezdxf.readfile(sys.argv[1]); msp = doc.modelspace()
# layers with names hinting boundaries
print([l.dxf.name for l in doc.layers if re.search(r"(?i)to|tdp|ranh|chi.?gioi|phuong|dan", l.dxf.name)][:60])
pat = re.compile(r"(?i)(t[ổo]\s*(dân|dan)\s*ph[ốo]|\btdp\b|t[ổo]\s*\d+|ô chợ dừa)")
hits = collections.defaultdict(list)
for e in msp:
    t = e.dxftype()
    if t in ("TEXT","MTEXT"):
        s = e.dxf.text if t=="TEXT" else e.plain_text()
        if pat.search(s): hits[e.dxf.layer].append((s.replace("\n"," ")[:60], tuple(round(v) for v in list(e.dxf.insert)[:2])))
for l,v in hits.items(): print(l, len(v), v[:6])
