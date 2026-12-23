import { CONFIG } from "./core/config.js";
import { h, $ } from "./core/dom.js";
import { dataService } from "./services/data-service.js";
import { MapView } from "./map/map.js";
import { createToDanPhoLayer } from "./layers/to-dan-pho-layer.js";
import { createPoiLayer } from "./layers/poi-layer.js";
import { DetailPanel, wardNodes } from "./ui/panel.js";
import { initSearch } from "./ui/search.js";
import { Router } from "./services/routing.js";
import { createOfflineRoads } from "./layers/offline-roads.js";
import { createNavigation } from "./ui/navigation.js";
import { ensureLocationPermission, getPosition, geoErrorText, toast } from "./ui/location.js";

const state = { tdp: null, poi: null };

async function boot() {
  document.title = CONFIG.appName;
  const mapView = new MapView("map");
  const panel = new DetailPanel($("#panel"), { onClose: () => { state.tdp?.clear(); state.poi?.clear(true); setHash(""); } });
  const wardPanel = new DetailPanel($("#ward-panel"), {});
  const navPanel = new DetailPanel($("#nav-panel"), { onClose: () => nav.end() });
  const stopNav = () => { nav.end(); navPanel.close(); };

  let fc, ward, poiFc;
  try { [fc, ward, poiFc] = await Promise.all([dataService.getToDanPho(), dataService.getWard(), dataService.getPoi()]); }
  catch (err) { $("#status").textContent = "Không tải được dữ liệu: " + err.message; $("#status").classList.remove("hidden"); throw err; }
  $("#loading").remove();

  const ctx = { common: fc.common };
  let poi = null;
  const tdp = createToDanPhoLayer(fc, {
    onSelect(feature, bounds) {
      if (!feature) { panel.close(); return; }
      wardPanel.close(); stopNav(); poi?.clear(true);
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
      tdp.clear(); wardPanel.close(); stopNav();
      const p = feature.properties;
      panel.show(poi.def.title(p), poi.def.renderBody(p, feature.geometry.coordinates, { onNavigate: (d) => nav.start(d) }), poi.def.kindOf(p.kind).label);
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
    tdp.clear(); panel.close(); stopNav();
    wardPanel.show(ward?.ten_chi_tiet || "Phường Ô Chợ Dừa", wardNodes(ward, fc.ward), "Thông tin phường");
  });

  // Location: never requested automatically. Only after the user taps 📍 / "Chỉ đường" and agrees.
  let me, meAcc;
  const showMe = (pos) => {
    me?.remove(); meAcc?.remove();
    if (pos.acc < 500) meAcc = L.circle([pos.lat, pos.lon], { radius: pos.acc, color: "#1d6fd6", weight: 1, fillOpacity: 0.1, interactive: false }).addTo(mapView.map);
    me = L.circleMarker([pos.lat, pos.lon], { radius: 8, color: "#fff", weight: 3, fillColor: "#1d6fd6", fillOpacity: 1, interactive: false }).addTo(mapView.map);
  };
  $("#locate-btn").addEventListener("click", async () => {
    if (!(await ensureLocationPermission())) return;
    try { const pos = await getPosition(); showMe(pos); mapView.map.setView([pos.lat, pos.lon], Math.max(mapView.map.getZoom(), 17)); if (!mapView.map.getBounds().contains([pos.lat, pos.lon])) toast("Bạn đang ở ngoài khu vực phường."); }
    catch (e) { toast(geoErrorText(e)); }
  });

  // Offline: road graph (routing + self-drawn street map when OSM tiles are unreachable)
  let roadsP = null; const roadData = () => (roadsP ||= fetch(CONFIG.dataBase + "duong-di.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { roadsP = null; throw e; }));
  let routerP = null; const loadRouter = () => (routerP ||= roadData().then((d) => new Router(d)).catch((e) => { routerP = null; throw e; }));
  const nav = createNavigation({ mapView, panel: navPanel, loadRouter, onPosition: showMe, onStart: () => { panel.close(); wardPanel.close(); }, onEnd: () => { me?.remove(); meAcc?.remove(); me = meAcc = null; } });
  let roads = null, tileErrors = 0;
  const syncOffline = async () => {
    const off = navigator.onLine === false || tileErrors >= 3;
    $("#offline-badge").classList.toggle("hidden", navigator.onLine !== false);
    if (!off && !roads) return;
    try { roads ||= createOfflineRoads(mapView.map, await roadData()); roads.setVisible(off); } catch { /* no cached road data yet */ }
  };
  mapView.tiles.on("tileerror", () => { if (++tileErrors === 3) syncOffline(); });
  mapView.tiles.on("tileload", () => { if (tileErrors && navigator.onLine !== false) { tileErrors = 0; syncOffline(); } });
  window.addEventListener("online", () => { tileErrors = 0; syncOffline(); }); window.addEventListener("offline", syncOffline); syncOffline();

  // Search
  initSearch({
    input: $("#search"), results: $("#search-results"),
    getItems: () => [...poi.features.map((f) => ({ poi: f.properties.id, title: poi.def.title(f.properties), sub: poi.def.kindOf(f.properties.kind).label, text: poi.def.searchText(f.properties) })), ...tdp.features.map((f) => ({ no: f.properties.no, title: tdp.def.title(f.properties), sub: f.properties.extra.to_truong?.ten ? `Tổ trưởng: ${f.properties.extra.to_truong.ten}` : "", text: tdp.def.searchText(f.properties) }))],
    onPick: (it) => it.poi ? poi.select(it.poi) : tdp.select(it.no),
  });
  $("#reset-btn").addEventListener("click", () => { stopNav(); tdp.clear(); poi.clear(true); mapView.padding = { top: 70, bottom: 20, left: 20, right: 20 }; mapView.fit(tdp.bounds()); });

  // Deep link: #/to/5
  const fromHash = () => { const m = location.hash.match(/^#\/to\/(\d+)/); if (m) tdp.select(+m[1]); else if (!location.hash || location.hash === "#") tdp.clear(); };
  window.addEventListener("hashchange", fromHash); fromHash();

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
function setHash(v) { const nh = v ? `#/${v}` : ""; if (location.hash !== nh) history.replaceState(null, "", nh || location.pathname); }
boot();
