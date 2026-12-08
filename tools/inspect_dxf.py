import sys, collections, ezdxf
doc = ezdxf.readfile(sys.argv[1])
print("version", doc.dxfversion, "units", doc.header.get("$INSUNITS"), "extmin", doc.header.get("$EXTMIN"), "extmax", doc.header.get("$EXTMAX"))
msp = doc.modelspace()
cnt = collections.Counter(); bylayer = collections.defaultdict(collections.Counter)
for e in msp:
    cnt[e.dxftype()] += 1; bylayer[e.dxf.layer][e.dxftype()] += 1
print(cnt.most_common())
for l, c in sorted(bylayer.items(), key=lambda x: -sum(x[1].values())):
    print(l, dict(c))
