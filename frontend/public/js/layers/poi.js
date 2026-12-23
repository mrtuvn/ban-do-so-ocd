import { h } from "../core/dom.js";

/** Schema of the POI layer. One entry per `kind` in data/poi.geojson: drives marker, legend and toggle. */
const FALLBACK = { label: null, icon: "📍", color: "#64748b", order: 99 };
export const poi = {
  id: "poi",
  label: "Địa điểm",
  kinds: {
    school: { label: "Trường học", icon: "🏫", color: "#2563eb", order: 1 },
    health: { label: "Trạm y tế", icon: "🏥", color: "#dc2626", order: 2 },
    office: { label: "Cơ quan, công an phường", icon: "🏛️", color: "#7c3aed", order: 3 },
    "military-office": { label: "Quân sự phường", icon: "🎖️", color: "#4d7c0f", order: 4 },
    community: { label: "Nhà sinh hoạt cộng đồng", icon: "🏘️", color: "#d97706", order: 5 },
    heritage: { label: "Di tích", icon: "⛩️", color: "#b45309", order: 6 },
    fire: { label: "Điểm cứu hỏa", icon: "🚒", color: "#ea580c", order: 7 },
    parking: { label: "Bãi đỗ xe", icon: "🅿️", color: "#0891b2", order: 8 },
  },
  kindOf(kind) {
    const d = this.kinds[kind];
    return d ? { kind, ...d } : { kind, ...FALLBACK, label: String(kind || "Khác") };
  },
  title: (p) => p.name || "(Chưa đặt tên)",
  searchText(p) { return [p.name, p.address, p.principal, this.kindOf(p.kind).label].filter(Boolean).join(" "); },

  // properties shown by dedicated rows; anything else goes to "Thông tin khác" (extensible)
  known: ["id", "kind", "name", "address", "principal", "to_dan_pho", "approx", "osm", "phone", "dien_thoai"],
  labels: { principal: "Hiệu trưởng", address: "Địa chỉ" },

  renderBody(p, [lon, lat], { onGoToTo, onNavigate } = {}) {
    const d = this.kindOf(p.kind);
    const row = (k, v) => v ? h("div", { class: "flex gap-3 py-1.5 text-sm" }, h("div", { class: "w-28 shrink-0 text-slate-500" }, k), h("div", { class: "min-w-0 text-slate-800" }, v)) : null;
    const to = p.to_dan_pho !== "" && p.to_dan_pho != null ? Number(p.to_dan_pho) : null;
    const phone = p.phone || p.dien_thoai;
    const rows = [
      row("Loại", `${d.icon} ${d.label}`),
      row("Địa chỉ", p.address),
      row("Hiệu trưởng", p.principal),
      row("Điện thoại", phone ? h("a", { href: "tel:" + String(phone).replace(/[^\d+]/g, ""), class: "text-brand-600 underline" }, phone) : null),
      row("Thuộc tổ", to ? h("a", { href: `#/to/${to}`, class: "text-brand-600 underline", onclick: () => onGoToTo?.(to) }, `Tổ dân phố ${to}`) : null),
    ];
    const extra = Object.entries(p).filter(([k, v]) => !this.known.includes(k) && v !== "" && v != null && typeof v !== "object")
      .map(([k, v]) => row(this.labels[k] || k.replace(/_/g, " "), String(v)));
    const nodes = [h("div", { class: "divide-y divide-slate-100" }, ...rows, ...extra)];
    if (p.approx) nodes.push(h("p", { class: "rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800" }, "Vị trí trên bản đồ chỉ mang tính gần đúng."));
    nodes.push(h("button", { type: "button", class: "inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700", onclick: () => onNavigate?.({ lat, lon, name: this.title(p) }) }, "🧭 Chỉ đường"));
    if (navigator.onLine !== false) nodes.push(h("a", { href: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`, target: "_blank", rel: "noopener", class: "ml-3 text-sm text-brand-600 underline" }, "Google Maps"));
    return nodes;
  },
};
