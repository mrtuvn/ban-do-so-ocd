import { toDanPho as def } from "./to-dan-pho.js";

/** Build the Leaflet layer for tổ dân phố and wire selection. Returns controller. */
export function createToDanPhoLayer(fc, { onSelect }) {
  const byNo = new Map();
  let selected = null;
  const base = (no) => ({ color: def.color(no), weight: 2, opacity: 0.95, fillColor: def.color(no), fillOpacity: 0.28 });
  const hover = (no) => ({ weight: 3.5, fillOpacity: 0.45 });
  const active = () => ({ weight: 5, color: "#0f2f5c", fillOpacity: 0.5 });

  const layer = L.geoJSON(fc, {
    style: (f) => base(f.properties.no),
    onEachFeature(f, lyr) {
      const p = f.properties;
      byNo.set(p.no, lyr);
      lyr.bindTooltip(String(p.no), { permanent: true, direction: "center", className: "tdp-label" });
      lyr.on({
        mouseover: () => { if (selected !== p.no) lyr.setStyle(hover(p.no)); },
        mouseout: () => { if (selected !== p.no) lyr.setStyle(base(p.no)); },
        click: (e) => { L.DomEvent.stopPropagation(e); controller.select(p.no); },
      });
    },
  });

  const controller = {
    id: def.id, layer, def,
    bounds: () => layer.getBounds(),
    features: fc.features,
    select(no, { silent = false } = {}) {
      if (selected != null && byNo.has(selected)) byNo.get(selected).setStyle(base(selected));
      selected = no;
      if (no == null || !byNo.has(no)) { selected = null; if (!silent) onSelect(null); return; }
      const lyr = byNo.get(no); lyr.setStyle(active()); lyr.bringToFront();
      if (!silent) onSelect(lyr.feature, lyr.getBounds());
    },
    clear() { controller.select(null); },
  };
  return controller;
}
