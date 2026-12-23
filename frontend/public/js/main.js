import { CONFIG } from "./core/config.js";
import { h, $ } from "./core/dom.js";
import { dataService } from "./services/data-service.js";
import { MapView } from "./map/map.js";
import { createToDanPhoLayer } from "./layers/to-dan-pho-layer.js";
import { createPoiLayer } from "./layers/poi-layer.js";
import { DetailPanel, wardNodes } from "./ui/panel.js";
import { initSearch } from "./ui/search.js";

const state = { tdp: null, poi: null };

async function boot() {
  document.title = CONFIG.appName;
  const mapView = new MapView("map");
  const panel = new DetailPanel($("#panel"), { onClose: () => { state.tdp?.clear(); state.poi?.clear(true); setHash(""); } });
  const wardPanel = new DetailPanel($("#ward-panel"), {});

  let fc, ward, poiFc;
  try { [fc, ward, poiFc] = await Promise.all([dataService.getToDanPho(), dataService.getWard(), dataService.getPoi()]); }
  catch (err) { $("#status").textContent = "Không tải được dữ liệu: " + err.message; $("#status").classList.remove("hidden"); throw err; }
  $("#loading").remove();

  const ctx = { common: fc.common };
  let poi = null;
  const tdp = createToDanPhoLayer(fc, {
    onSelect(feature, bounds) {
      if (!feature) { panel.close(); return; }
      wardPanel.close(); poi?.clear(true);
      const p = feature.properties;
      panel.show(tdp.def.title(p), tdp.def.renderBody(p, ctx), CONFIG.appName.replace("Bản đồ số ", ""));
      mapView.padding = window.innerWidth >= 768 ? { top: 70, bottom: 20, left: 420, right: 20 } : { top: 70, bottom: Math.round(window.innerHeight * 0.55), left: 20, right: 20 };
      mapView.fit(bounds); setHash(`to/${p.no}`);
    },
  });
  state.tdp = tdp;
  mapView.addLayer(tdp.id, tdp.layer);
  mapView.lockTo(tdp.bounds());
  mapView.padding = { top: 70, bottom: 20, left: 20, right: 20 };
  mapView.fit(tdp.bounds());
  mapView.setFocusMask(fc);   // after the first fit: needs a map view
  // POI layer: one Leaflet group per kind, shown above the polygons
  poi = createPoiLayer(poiFc, {
    onSelect(feature, latlng) {
      if (!feature) { panel.close(); return; }
      tdp.clear(); wardPanel.close();
      const p = feature.properties;
      panel.show(poi.def.title(p), poi.def.renderBody(p, feature.geometry.coordinates), poi.def.kindOf(p.kind).label);
      mapView.padding = window.innerWidth >= 768 ? { top: 70, bottom: 20, left: 420, right: 20 } : { top: 70, bottom: Math.round(window.innerHeight * 0.55), left: 20, right: 20 };
      mapView.fit(L.latLngBounds(latlng, latlng)); setHash("");
    },
  });
  state.poi = poi;
  for (const [kind, group] of poi.groups) mapView.addLayer(`poi:${kind}`, group);
  mapView.map.on("click", () => { tdp.clear(); poi.clear(true); panel.close(); });

  // Layer toggles + legend (extensible: polygons from tdp, one row per POI kind actually present in data)
  const check = (id, on = true) => h("input", { type: "checkbox", checked: on, class: "size-4 shrink-0 accent-brand-600", onchange: (e) => mapView.setVisible(id, e.target.checked) });
  const rowCls = "flex cursor-pointer items-center gap-2 py-1.5 text-sm";
  const head = (t) => h("div", { class: "mb-0.5 mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500" }, t);
  const swatch = (k) => h("span", { class: "poi-swatch", style: `background:${k.color}`, "aria-hidden": "true" }, k.icon);
  $("#layer-list").replaceChildren(
    head("Ranh giới"),
    h("label", { class: rowCls }, check(tdp.id), h("span", { class: "inline-block h-4 w-6 shrink-0 rounded-sm border-2 border-brand-600 bg-brand-600/25", "aria-hidden": "true" }), h("span", { class: "min-w-0 flex-1" }, tdp.def.label)),
    poi.kinds.length ? head("Địa điểm") : null,
    ...poi.kinds.map((k) => h("label", { class: rowCls }, check(`poi:${k.kind}`), swatch(k), h("span", { class: "min-w-0 flex-1" }, k.label), h("span", { class: "text-xs text-slate-400" }, k.count))),
  );
  $("#layers-btn").addEventListener("click", () => $("#layers-card").classList.toggle("hidden"));

  // Ward info
  $("#ward-btn").addEventListener("click", () => {
    tdp.clear(); panel.close();
    wardPanel.show(ward?.ten_chi_tiet || "Phường Ô Chợ Dừa", wardNodes(ward, fc.ward), "Thông tin phường");
  });

  // Locate me
  $("#locate-btn").addEventListener("click", () => mapView.locate());
  let me;
  mapView.onLocation((e) => { me?.remove(); me = L.circleMarker(e.latlng, { radius: 8, color: "#fff", weight: 3, fillColor: "#1d6fd6", fillOpacity: 1 }).addTo(mapView.map); },
    () => alert("Không xác định được vị trí của bạn."));

  // Search
  initSearch({
    input: $("#search"), results: $("#search-results"),
    getItems: () => [...poi.features.map((f) => ({ poi: f.properties.id, title: poi.def.title(f.properties), sub: poi.def.kindOf(f.properties.kind).label, text: poi.def.searchText(f.properties) })), ...tdp.features.map((f) => ({ no: f.properties.no, title: tdp.def.title(f.properties), sub: f.properties.extra.to_truong?.ten ? `Tổ trưởng: ${f.properties.extra.to_truong.ten}` : "", text: tdp.def.searchText(f.properties) }))],
    onPick: (it) => it.poi ? poi.select(it.poi) : tdp.select(it.no),
  });
  $("#reset-btn").addEventListener("click", () => { tdp.clear(); poi.clear(true); mapView.padding = { top: 70, bottom: 20, left: 20, right: 20 }; mapView.fit(tdp.bounds()); });

  // Deep link: #/to/5
  const fromHash = () => { const m = location.hash.match(/^#\/to\/(\d+)/); if (m) tdp.select(+m[1]); else if (!location.hash || location.hash === "#") tdp.clear(); };
  window.addEventListener("hashchange", fromHash); fromHash();

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
function setHash(v) { const nh = v ? `#/${v}` : ""; if (location.hash !== nh) history.replaceState(null, "", nh || location.pathname); }
boot();
