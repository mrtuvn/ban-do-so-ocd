import { h, $ } from "../core/dom.js";

/** Detail panel: bottom sheet on mobile, left card on md+. Content comes from the layer schema. */
export class DetailPanel {
  constructor(root, { onClose }) {
    this.root = root; this.onClose = onClose;
    this.titleEl = $("[data-title]", root); this.bodyEl = $("[data-body]", root);
    $("[data-close]", root).addEventListener("click", () => this.close(true));
  }
  show(title, bodyNodes, subtitle = "") {
    this.titleEl.textContent = title;
    $("[data-sub]", this.root).textContent = subtitle;
    this.bodyEl.replaceChildren(...bodyNodes);
    this.bodyEl.scrollTop = 0;
    this.root.classList.remove("translate-y-full", "md:-translate-x-[110%]", "pointer-events-none", "opacity-0");
  }
  close(notify = false) {
    this.root.classList.add("translate-y-full", "md:-translate-x-[110%]", "pointer-events-none", "opacity-0");
    if (notify) this.onClose?.();
  }
  get isOpen() { return !this.root.classList.contains("pointer-events-none"); }
}

export function wardNodes(ward, extra) {
  const row = (k, v) => v ? h("div", { class: "flex gap-3 py-1.5 text-sm" }, h("div", { class: "w-28 shrink-0 text-slate-500" }, k), h("div", { class: "min-w-0 text-slate-800" }, v)) : null;
  const tel = (arr) => (arr || []).map((p, i) => [i ? " · " : "", h("a", { href: "tel:" + p.replace(/[^\d+]/g, ""), class: "text-brand-600 underline" }, p)]);
  const nodes = [];
  if (ward) nodes.push(h("div", { class: "divide-y divide-slate-100" },
    row("Trung tâm HC", ward.trung_tam_hc), row("Diện tích", ward.dien_tich ? `${ward.dien_tich} km²` : null),
    row("Dân số", ward.dan_so ? new Intl.NumberFormat("vi-VN").format(+ward.dan_so) : null),
    row("Bí thư", ward.biThu), row("Chủ tịch UBND", ward.chuTichUBND), row("Chủ tịch MTTQ", ward.MTTQ)));
  for (const k of ["ubnd", "tiep_cong_dan"]) {
    const x = extra?.[k]; if (!x) continue;
    nodes.push(h("div", { class: "rounded-xl border border-slate-200 p-3" },
      h("div", { class: "font-semibold text-slate-800" }, x.ten), h("div", { class: "text-sm text-slate-600" }, x.dia_chi),
      x.dien_thoai ? h("div", { class: "mt-1 text-sm" }, "ĐT: ", tel(x.dien_thoai)) : null,
      x.email ? h("div", { class: "text-sm" }, "Email: ", h("a", { href: "mailto:" + x.email, class: "text-brand-600 underline" }, x.email)) : null));
  }
  if (ward?.sat_nhap_tu) nodes.push(h("details", { class: "rounded-xl border border-slate-200 px-3 py-2" }, h("summary", { class: "cursor-pointer text-sm font-semibold text-slate-700" }, "Sáp nhập từ"), h("p", { class: "mt-2 text-sm text-slate-600" }, ward.sat_nhap_tu)));
  //if (ward?.link) nodes.push(h("a", { href: ward.link, target: "_blank", rel: "noopener", class: "text-sm text-brand-600 underline" }, "Trang thông tin của phường"));
  return nodes;
}
