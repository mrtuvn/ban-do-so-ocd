import { CONFIG } from "../core/config.js";

/** Thin wrapper over Leaflet. Layers register via addLayer(); UI never touches L directly. */
export class MapView {
  constructor(el) {
    this.map = L.map(el, { zoomControl: false, minZoom: CONFIG.view.minZoom, maxZoom: CONFIG.view.maxZoom, preferCanvas: false, zoomSnap: 0.25, zoomDelta: 0.5 });
    L.control.zoom({ position: "bottomright" }).addTo(this.map);
    L.tileLayer(CONFIG.tiles.url, { attribution: CONFIG.tiles.attribution, maxZoom: CONFIG.tiles.maxZoom }).addTo(this.map);
    this.layers = new Map();
    this.padding = { top: 70, bottom: 20, left: 20, right: 20 };
  }
  addLayer(id, leafletLayer, { visible = true } = {}) {
    this.layers.set(id, leafletLayer);
    if (visible) leafletLayer.addTo(this.map);
  }
  setVisible(id, on) { const l = this.layers.get(id); if (l) on ? l.addTo(this.map) : this.map.removeLayer(l); }
  isVisible(id) { const l = this.layers.get(id); return !!l && this.map.hasLayer(l); }
  fit(bounds) {
    this.map.fitBounds(bounds, { paddingTopLeft: [this.padding.left, this.padding.top], paddingBottomRight: [this.padding.right, this.padding.bottom], maxZoom: 17 });
  }
  /** Fade everything outside the ward: a translucent veil with the ward's polygons punched out (canvas destination-out, so overlapping polygons are fine). */
  setFocusMask(featureCollection, { color = CONFIG.mask.color, opacity = CONFIG.mask.opacity } = {}) {
    const map = this.map;
    map.createPane("mask"); const pane = map.getPane("mask");
    pane.style.zIndex = 250; pane.style.pointerEvents = "none";
    const cv = L.DomUtil.create("canvas", "", pane);
    const rings = [];
    for (const f of featureCollection.features) {
      const g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
      for (const poly of polys) rings.push(poly[0].map(([x, y]) => L.latLng(y, x)));
    }
    const draw = () => {
      const size = map.getSize(), r = window.devicePixelRatio || 1, tl = map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(cv, tl);
      cv.width = size.x * r; cv.height = size.y * r; cv.style.width = size.x + "px"; cv.style.height = size.y + "px";
      const ctx = cv.getContext("2d"); ctx.scale(r, r);
      ctx.globalAlpha = opacity; ctx.fillStyle = color; ctx.fillRect(0, 0, size.x, size.y);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "destination-out";
      for (const ring of rings) { ctx.beginPath(); ring.forEach((ll, i) => { const p = map.latLngToContainerPoint(ll); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath(); ctx.fill(); }
    };
    map.on("move zoom viewreset resize", draw); draw();
  }
  lockTo(bounds) { this.map.setMaxBounds(bounds.pad(CONFIG.view.boundsPadding * 10)); }
  locate() { this.map.locate({ setView: true, maxZoom: 17, enableHighAccuracy: true }); }
  onLocation(cb, err) { this.map.on("locationfound", cb); this.map.on("locationerror", err); }
}
