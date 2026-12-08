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
  lockTo(bounds) { this.map.setMaxBounds(bounds.pad(CONFIG.view.boundsPadding * 10)); }
  locate() { this.map.locate({ setView: true, maxZoom: 17, enableHighAccuracy: true }); }
  onLocation(cb, err) { this.map.on("locationfound", cb); this.map.on("locationerror", err); }
}
