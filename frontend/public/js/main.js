import { CONFIG } from "./core/config.js";
import { h, $ } from "./core/dom.js";
import { dataService } from "./services/data-service.js";
import { MapView } from "./map/map.js";
import { createToDanPhoLayer } from "./layers/to-dan-pho-layer.js";
import { DetailPanel, wardNodes } from "./ui/panel.js";
import { initSearch } from "./ui/search.js";

const state = { tdp: null };

async function boot() {
  document.title = CONFIG.appName;
  const mapView = new MapView("map");
  const panel = new DetailPanel($("#panel"), { onClose: () => { state.tdp?.clear(); setHash(""); } });
  const wardPanel = new DetailPanel($("#ward-panel"), {});

  let fc, ward;
  try { [fc, ward] = await Promise.all([dataService.getToDanPho(), dataService.getWard()]); }
  catch (err) { $("#status").textContent = "Không tải được dữ liệu: " + err.message; $("#status").classList.remove("hidden"); throw err; }
  $("#loading").remove();

  const ctx = { common: fc.common };
  const tdp = createToDanPhoLayer(fc, {
    onSelect(feature, bounds) {
      if (!feature) { panel.close(); return; }
      wardPanel.close();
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
  mapView.map.on("click", () => { tdp.clear(); });

  // Layer toggle (extensible: each future layer pushes one entry here)
  const layerDefs = [{ id: tdp.id, label: tdp.def.label, color: "#1d6fd6" }];
  const list = $("#layer-list");
  list.replaceChildren(...layerDefs.map((l) => h("label", { class: "flex cursor-pointer items-center gap-2 py-1.5 text-sm" },
    h("input", { type: "checkbox", checked: true, class: "size-4 accent-brand-600", onchange: (e) => mapView.setVisible(l.id, e.target.checked) }), l.label)));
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
    getItems: () => tdp.features.map((f) => ({ no: f.properties.no, title: tdp.def.title(f.properties), sub: f.properties.extra.to_truong?.ten ? `Tổ trưởng: ${f.properties.extra.to_truong.ten}` : "", text: tdp.def.searchText(f.properties) })),
    onPick: (it) => tdp.select(it.no),
  });
  $("#reset-btn").addEventListener("click", () => { tdp.clear(); mapView.padding = { top: 70, bottom: 20, left: 20, right: 20 }; mapView.fit(tdp.bounds()); });

  // Deep link: #/to/5
  const fromHash = () => { const m = location.hash.match(/^#\/to\/(\d+)/); if (m) tdp.select(+m[1]); else if (!location.hash || location.hash === "#") tdp.clear(); };
  window.addEventListener("hashchange", fromHash); fromHash();

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
function setHash(v) { const nh = v ? `#/${v}` : ""; if (location.hash !== nh) history.replaceState(null, "", nh || location.pathname); }
boot();
