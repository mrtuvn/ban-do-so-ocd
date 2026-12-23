// Layer definition: style + schema (fields shown in the detail panel). Add a field = add one line here + data.
import { h, fmtInt, fmtArea, phoneHref } from "../core/dom.js";

export const toDanPho = {
  id: "to-dan-pho",
  label: "Tổ dân phố",
  geometry: "polygon",

  color: (no) => `hsl(${Math.round((no * 137.508) % 360)} 62% 52%)`,   // golden-angle palette, stable per tổ
  title: (p) => `Tổ dân phố số ${p.no}`,
  searchText: (p) => [p.name, `to ${p.no}`, p.extra.bi_thu?.ten, p.extra.to_truong?.ten, p.extra.cskv?.ten].filter(Boolean).join(" "),

  // Chỉ số nổi bật. `get` trả null/undefined => ẩn.
  stats: [
    { label: "Số hộ", get: (p) => p.extra.ho_dan || p.meta?.so_ho, fmt: fmtInt, hidden: true },     // hidden: true => thẻ có class `hidden` (bỏ dòng này để hiện lại)
    { label: "Nhân khẩu", get: (p) => p.extra.nhan_khau || null, fmt: fmtInt },   // 0 = chưa có số liệu
    { label: "Diện tích", get: (p) => p.meta?.dien_tich_m2, fmt: fmtArea, hidden: true },
  ],
  // Người phụ trách (liên hệ gọi nhanh).
  contacts: [
    { label: "Bí thư chi bộ", key: "bi_thu" },
    { label: "Tổ trưởng", key: "to_truong" },
    { label: "Cảnh sát khu vực", key: "cskv" },
  ],
  // Trường văn bản đơn.
  texts: [
    { label: "Địa điểm sinh hoạt", get: (p) => (p.extra.dia_diem_sinh_hoat && p.extra.dia_diem_sinh_hoat !== "-") ? p.extra.dia_diem_sinh_hoat : null },
    { label: "Giới thiệu", get: (p, ctx) => p.extra.gioi_thieu || ctx.common.gioi_thieu, collapse: true, hidden: true },   // hidden: true => không hiển thị (dữ liệu vẫn giữ)
    { label: "Ghi chú", get: (p) => p.extra.ghi_chu },
  ],
  // sections tuỳ ý trong tdp-extra: [{title, body}]
  sections: (p) => p.extra.sections || [],

  renderBody(p, ctx) {
    const out = [];
    const stats = this.stats.map((s) => ({ s, v: s.get(p) })).filter((x) => x.v != null && x.v !== "");
    if (stats.some(({ s }) => !s.hidden)) out.push(h("div", { class: "grid grid-cols-3 gap-2" }, stats.map(({ s, v }) =>
      h("div", { class: `rounded-xl bg-brand-50 px-2 py-2 text-center${s.hidden ? " hidden" : ""}` },
        h("div", { class: "text-base font-bold text-brand-900" }, s.fmt ? s.fmt(v) : v),
        h("div", { class: "text-[11px] text-slate-500" }, s.label)))));
    const people = this.contacts.map((c) => ({ c, v: p.extra[c.key] })).filter((x) => x.v?.ten);
    if (people.length) out.push(h("div", { class: "space-y-2" }, people.map(({ c, v }) =>
      h("div", { class: "flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2" },
        h("div", { class: "min-w-0" },
          h("div", { class: "text-[11px] uppercase tracking-wide text-slate-500" }, c.label),
          h("div", { class: "truncate font-semibold text-slate-800" }, v.ten)),
        v.dt ? h("a", { href: phoneHref(v.dt), class: "shrink-0 rounded-full bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700", "aria-label": `Gọi ${v.ten}` }, v.dt) : null))));
    for (const t of this.texts) {
      if (t.hidden) continue;
      const v = t.get(p, ctx); if (!v) continue;
      out.push(t.collapse
        ? h("details", { class: "rounded-xl border border-slate-200 px-3 py-2" },
            h("summary", { class: "cursor-pointer text-sm font-semibold text-slate-700" }, t.label),
            h("p", { class: "mt-2 text-sm leading-relaxed text-slate-600" }, v))
        : h("div", {}, h("div", { class: "text-[11px] uppercase tracking-wide text-slate-500" }, t.label), h("p", { class: "text-sm text-slate-800" }, v)));
    }
    for (const s of this.sections(p)) out.push(h("div", {}, h("div", { class: "text-sm font-semibold text-slate-700" }, s.title), h("p", { class: "text-sm text-slate-600" }, s.body)));
    return out;
  },
};
