import { h } from "../core/dom.js";
import { MODES, fmtDist, fmtTime, distanceM, projectOnRoute } from "../services/routing.js";
import { ensureLocationPermission, getPosition, watchPosition, geoErrorText, toast } from "./location.js";

const ICON = { start: "🟢", straight: "⬆️", left: "↰", right: "↱", uturn: "↩️", arrive: "🏁" };

/**
 * Turn-by-turn navigation. Works with no network (route computed on the shipped road graph).
 * Location is read only after the user agreed (ensureLocationPermission) and is never sent anywhere.
 */
export function createNavigation({ mapView, panel, loadRouter, onPosition, onStart, onEnd }) {
  const map = mapView.map, layer = L.layerGroup().addTo(map);
  let st = null; // {dest, mode, pos, route, stops, cum, stepIdx, watching, stopWatch, lastReroute, ui}
  const online = () => navigator.onLine !== false;

  const clearDrawing = () => layer.clearLayers();
  /** Stop everything and forget the position (nothing is kept after navigation ends). */
  function end() {
    const was = !!st;
    st?.stopWatch?.(); clearDrawing(); st = null;
    if (was) onEnd?.();
  }
  /** Tracking only while the app is open and visible: stop at once when it goes to the background; never resume by itself. */
  function stopTracking(msg) {
    if (!st?.watching) return;
    st.stopWatch?.(); st.stopWatch = null; st.watching = false;
    if (st.ui?.btn) st.ui.btn.textContent = "▶ Bắt đầu dẫn đường";
    st.ui?.status?.classList.add("hidden"); st.ui?.banner?.classList.add("hidden");
    if (msg) toast(msg, 6000);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (st?.watching) { stopTracking(); st.wasHidden = true; } }
    else if (st?.wasHidden) { st.wasHidden = false; toast("Đã dừng dùng vị trí khi bạn rời ứng dụng. Bấm \"Bắt đầu dẫn đường\" để tiếp tục.", 6000); }
  });
  window.addEventListener("pagehide", () => stopTracking());

  async function start(dest) {
    if (!(await ensureLocationPermission())) return;
    toast("Đang xác định vị trí của bạn…", 8000);
    let pos;
    try { pos = await getPosition(); } catch (e) { toast(geoErrorText(e)); return; }
    document.querySelector("#toast")?.remove();
    st?.stopWatch?.();
    st = { dest, mode: st?.mode || "walk", pos, watching: false, stopWatch: null, lastReroute: 0 };
    onStart?.(); onPosition?.(pos);
    await compute(true);
  }

  async function compute(fit) {
    const { dest, pos, mode } = st;
    let router; try { router = await loadRouter(); } catch { router = null; }
    st.route = null;
    if (router) {
      const r = router.route([pos.lat, pos.lon], [dest.lat, dest.lon], mode);
      if (!r.error) st.route = r; else st.error = r.error;
    } else st.error = "nodata";
    draw(fit); render();
  }

  function draw(fit) {
    clearDrawing(); const { route, dest, pos } = st;
    const pin = L.marker([dest.lat, dest.lon], { interactive: false, icon: L.divIcon({ className: "poi-marker", iconSize: [34, 34], iconAnchor: [17, 30], html: '<span style="background:#dc2626">🏁</span>' }) });
    layer.addLayer(pin);
    const line = route ? route.coords : [[pos.lat, pos.lon], [dest.lat, dest.lon]];
    if (route) { layer.addLayer(L.polyline(line, { color: "#fff", weight: 10, opacity: 0.95, lineCap: "round", lineJoin: "round", interactive: false })); layer.addLayer(L.polyline(line, { color: "#1d6fd6", weight: 5, opacity: 1, lineCap: "round", lineJoin: "round", interactive: false })); }
    else layer.addLayer(L.polyline(line, { color: "#64748b", weight: 3, dashArray: "6 8", interactive: false }));
    if (fit) {
      mapView.padding = window.innerWidth >= 768 ? { top: 70, bottom: 20, left: 420, right: 20 } : { top: 70, bottom: Math.round(window.innerHeight * 0.55), left: 20, right: 20 };
      map.fitBounds(L.latLngBounds(line), { paddingTopLeft: [mapView.padding.left, mapView.padding.top], paddingBottomRight: [mapView.padding.right, mapView.padding.bottom], maxZoom: 18 });
    }
    if (route) { // cumulative distance along the route + route index of each step (for live progress)
      const c = route.coords; st.cum = [0]; for (let i = 1; i < c.length; i++) st.cum.push(st.cum[i - 1] + distanceM(c[i - 1], c[i]));
      st.stops = route.steps.map((s) => Math.max(0, c.indexOf(s.at))); st.stepIdx = 0; st.progress = 0;
    }
  }

  function render() {
    const { dest, route, mode, error, pos } = st, ui = (st.ui = {});
    const chips = h("div", { class: "flex gap-2", role: "group", "aria-label": "Phương tiện" }, ...Object.entries(MODES).map(([k, m]) =>
      h("button", { type: "button", "aria-pressed": String(k === mode), class: `flex-1 rounded-xl px-3 py-2 text-sm font-medium ${k === mode ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`, onclick: () => { st.mode = k; compute(false); } }, `${m.icon} ${m.label}`)));
    const gmaps = h("a", { href: `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lon}`, target: "_blank", rel: "noopener", class: "text-sm text-brand-600 underline" }, "Mở bằng Google Maps");
    const nodes = [chips];
    let sub = "Chỉ đường";
    if (route) {
      sub = `${fmtDist(route.distance)} · khoảng ${fmtTime(route.duration)}`;
      ui.banner = h("div", { class: "hidden rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white", "aria-live": "polite" });
      ui.status = h("div", { class: "hidden rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800", role: "status" }, "📍 Đang dùng vị trí của bạn để dẫn đường (chỉ trên thiết bị, không lưu). Bấm Dừng để tắt.");
      ui.btn = h("button", { type: "button", class: "w-full rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-brand-700", onclick: toggleWatch }, "▶ Bắt đầu dẫn đường");
      ui.list = h("ol", { class: "divide-y divide-slate-100" }, ...route.steps.map((s, i) =>
        h("li", { class: "flex items-start gap-3 py-2 text-sm", "data-i": i }, h("span", { class: "w-6 shrink-0 text-center text-lg leading-none", "aria-hidden": "true" }, ICON[s.kind] || "•"),
          h("span", { class: "min-w-0 flex-1 text-slate-800" }, s.text), s.distance ? h("span", { class: "shrink-0 text-xs text-slate-500" }, fmtDist(s.distance)) : null)));
      nodes.push(ui.banner, ui.btn, ui.status, ui.list);
      if (pos.acc > 60) nodes.push(h("p", { class: "rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800" }, `Vị trí hiện tại sai số khoảng ${Math.round(pos.acc)} m, tuyến đường có thể lệch.`));
    } else {
      const msg = error === "outside" ? "Bạn đang ở ngoài vùng dữ liệu đường offline (khu vực quanh phường Ô Chợ Dừa), hoặc điểm đến quá xa đường đi." :
        error === "noroute" ? `Không tìm thấy đường đi bằng ${MODES[mode].label.toLowerCase()} giữa hai điểm này. Thử đổi phương tiện.` : "Chưa có dữ liệu đường để tính tuyến. Hãy mở ứng dụng khi có mạng một lần để tải dữ liệu.";
      sub = `Cách bạn khoảng ${fmtDist(distanceM([pos.lat, pos.lon], [dest.lat, dest.lon]))} theo đường chim bay`;
      nodes.push(h("p", { class: "rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" }, msg));
    }
    if (online()) nodes.push(gmaps);
    nodes.push(h("p", { class: "text-xs text-slate-400" }, "Tuyến đường tính ngay trên thiết bị, chỉ mang tính tham khảo. Hãy tuân thủ biển báo và quan sát thực tế."));
    panel.show(`Đến: ${dest.name}`, nodes, sub);
  }

  // ---- live guidance (only after the user presses "Bắt đầu dẫn đường") ----
  function toggleWatch() {
    if (st.watching) { stopTracking(); return; }
    st.stopWatch = watchPosition(onFix, (e) => { toast(geoErrorText(e)); });
    st.watching = true; st.wasHidden = false; st.ui.btn.textContent = "■ Dừng dẫn đường"; st.ui.status.classList.remove("hidden");
    mapView.map.setZoom(Math.max(map.getZoom(), 17));
  }

  function onFix(pos) {
    if (!st?.route) return;
    st.pos = pos; onPosition?.(pos);
    const here = [pos.lat, pos.lon], { route, cum, stops } = st;
    const { off, idx } = projectOnRoute(here, route.coords, Math.max(0, st.progress - 2));
    if (off > Math.max(60, pos.acc)) { // left the route -> recompute from here (at most every 8 s)
      if (Date.now() - st.lastReroute > 8000) { st.lastReroute = Date.now(); toast("Bạn đã lệch tuyến, đang tính lại đường…"); const watching = st.watching, stop = st.stopWatch; compute(false).then(() => { if (st) { st.watching = watching; st.stopWatch = stop; if (watching) { st.ui.btn.textContent = "■ Dừng dẫn đường"; st.ui.status.classList.remove("hidden"); } } }); }
      return;
    }
    st.progress = idx;
    const remaining = cum[cum.length - 1] - cum[idx];
    let next = stops.findIndex((s, i) => i > 0 && s > idx); if (next < 0) next = stops.length - 1;
    const step = route.steps[next], toNext = Math.max(0, cum[stops[next]] - cum[idx]);
    const { ui } = st;
    if (distanceM(here, [st.dest.lat, st.dest.lon]) < 25) { toast("Bạn đã đến nơi 🎉", 6000); ui.banner.textContent = "Bạn đã đến nơi"; ui.banner.classList.remove("hidden"); st.stopWatch?.(); st.watching = false; ui.btn.textContent = "▶ Bắt đầu dẫn đường"; ui.status.classList.add("hidden"); return; }
    ui.banner.textContent = `${next === stops.length - 1 ? "Đến nơi" : `Sau ${fmtDist(toNext)}`}: ${step.text}  ·  còn ${fmtDist(remaining)}`;
    ui.banner.classList.remove("hidden");
    ui.list.querySelectorAll("li").forEach((li) => li.classList.toggle("bg-brand-50", +li.dataset.i === next));
    map.panTo(here, { animate: true });
  }

  return { start, end, get active() { return !!st; } };
}
