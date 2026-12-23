import { CONFIG } from "../core/config.js";

const STYLE = { // [color, weight at z17] by highway class
  major: ["#e9a23b", 6], minor: ["#9fabbd", 4], small: ["#bcc6d3", 2.5], foot: ["#d9b8b8", 1.5],
};
const cls = (h) => /^(motorway|trunk|primary|secondary)/.test(h) ? "major" : /^(tertiary|residential|unclassified|living_street)/.test(h) ? "minor" : /^(footway|path|steps|pedestrian|cycleway|track)$/.test(h) ? "foot" : "small";

/**
 * Self-drawn street map from data/duong-di.json. Shown only when the OSM tiles are unreachable (offline),
 * so the map stays usable without network. Sits under the ward mask (pane z 215 < 250).
 */
export function createOfflineRoads(map, data) {
  map.createPane("roads").style.zIndex = 215;
  const canvas = L.canvas({ pane: "roads", padding: 0.3 });
  const group = L.layerGroup(), labels = L.layerGroup();
  const byClass = { foot: [], small: [], minor: [], major: [] }, named = new Map();
  for (const w of data.ways) {
    const pts = w.p.map((i) => data.nodes[i]); byClass[cls(w.h)].push(pts);
    if (w.n && cls(w.h) !== "foot" && cls(w.h) !== "small") { const cur = named.get(w.n); if (!cur || pts.length > cur.length) named.set(w.n, pts); }
  }
  for (const k of ["foot", "small", "minor", "major"]) {
    const [color, weight] = STYLE[k];
    group.addLayer(L.polyline(byClass[k], { renderer: canvas, color, weight, opacity: 1, lineCap: "round", lineJoin: "round", interactive: false, smoothFactor: 1.5 }));
  }
  for (const [name, pts] of named) {
    const m = pts[Math.floor(pts.length / 2)];
    labels.addLayer(L.marker(m, { interactive: false, keyboard: false, icon: L.divIcon({ className: "road-label", html: `<span>${name.replace(/^(Phố|Đường) /, "")}</span>`, iconSize: [0, 0] }) }));
  }
  let on = false;
  const syncLabels = () => { const show = on && map.getZoom() >= 16; show ? labels.addTo(map) : map.removeLayer(labels); };
  map.on("zoomend", syncLabels);
  return {
    setVisible(v) { if (v === on) return; on = v; v ? group.addTo(map) : map.removeLayer(group); syncLabels(); },
    get visible() { return on; },
  };
}
