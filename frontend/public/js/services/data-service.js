// UI only talks to DataService. Swap FileAdapter -> ApiAdapter (REST) later without touching the UI.
import { CONFIG } from "../core/config.js";

class FileAdapter {
  constructor(base) { this.base = base; this.cache = new Map(); }
  async json(name) {
    if (!this.cache.has(name)) {
      this.cache.set(name, fetch(this.base + name).then((r) => {
        if (!r.ok) throw new Error(`Không tải được ${name} (${r.status})`);
        return r.json();
      }));
    }
    return this.cache.get(name);
  }
  getLayerGeoJSON(layer) { return this.json(`${layer}.geojson`); }
  getExtra(layer) { return this.json(`${layer === "to-dan-pho" ? "tdp" : layer}-extra.json`).catch(() => ({})); }
  getWard() { return this.json("thongtinphuong.json").catch(() => null); }
}

export class DataService {
  constructor(adapter = new FileAdapter(CONFIG.dataBase)) { this.adapter = adapter; }

  /** Tổ dân phố: GeoJSON feature + phần thông tin bổ sung (tdp-extra), gộp theo số tổ. */
  async getToDanPho() {
    const [geo, extra] = await Promise.all([this.adapter.getLayerGeoJSON("to-dan-pho"), this.adapter.getExtra("to-dan-pho")]);
    const features = geo.features.map((f) => {
      const no = parseInt(String(f.id ?? f.properties.id).replace(/\D/g, ""), 10);
      return { ...f, properties: { ...f.properties, no, extra: extra[String(no)] || {} } };
    });
    return { type: "FeatureCollection", features, common: extra._chung || {}, ward: extra._phuong || {} };
  }
  getWard() { return this.adapter.getWard(); }
  getFeatureCollection(layer) { return this.adapter.getLayerGeoJSON(layer); }
}
export const dataService = new DataService();
