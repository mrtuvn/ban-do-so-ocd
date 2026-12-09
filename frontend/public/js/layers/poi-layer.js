import { poi as def } from "./poi.js";

const icon = (d) => L.divIcon({
  className: "poi-marker", iconSize: [34, 34], iconAnchor: [17, 17], tooltipAnchor: [0, -16],
  html: `<span style="background:${d.color}">${d.icon}</span>`,
});

/** Leaflet layer for POIs: one L.layerGroup per kind (toggle + legend), click -> onSelect(feature). */
export function createPoiLayer(fc, { onSelect }) {
  const groups = new Map(), byId = new Map(), counts = new Map();
  let selected = null;

  for (const f of fc.features) {
    const p = f.properties, d = def.kindOf(p.kind);
    if (!groups.has(d.kind)) groups.set(d.kind, L.layerGroup());
    counts.set(d.kind, (counts.get(d.kind) || 0) + 1);
    const [lon, lat] = f.geometry.coordinates;
    const m = L.marker([lat, lon], { icon: icon(d), title: def.title(p), riseOnHover: true, keyboard: true });
    m.bindTooltip(def.title(p), { direction: "top", className: "poi-tip" });
    m.on("click", (e) => { L.DomEvent.stopPropagation(e); controller.select(p.id); });
    byId.set(p.id, { marker: m, feature: f });
    groups.get(d.kind).addLayer(m);
  }

  const controller = {
    id: def.id, def, features: fc.features, groups,
    /** kinds present in data, ordered, with counts -> legend */
    kinds: [...groups.keys()].map((k) => ({ ...def.kindOf(k), count: counts.get(k) })).sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, "vi")),
    select(id, { silent = false } = {}) {
      const hit = byId.get(id);
      this.clear(true);
      if (!hit) { if (!silent) onSelect(null); return; }
      selected = id; hit.marker.getElement()?.classList.add("poi-active");
      if (!silent) onSelect(hit.feature, hit.marker.getLatLng());
    },
    clear(silent = false) {
      if (selected != null) byId.get(selected)?.marker.getElement()?.classList.remove("poi-active");
      selected = null; if (!silent) onSelect(null);
    },
    latlngs: () => [...byId.values()].map((x) => x.marker.getLatLng()),
  };
  return controller;
}
