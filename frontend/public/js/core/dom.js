// Safe DOM builder: never injects data as HTML.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const fmtInt = (n) => new Intl.NumberFormat("vi-VN").format(n);
export const fmtArea = (m2) => m2 >= 10000
  ? `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(m2 / 10000)} ha`
  : `${fmtInt(Math.round(m2))} m²`;
export const phoneHref = (p) => "tel:" + String(p).replace(/[^\d+]/g, "");
export const stripVN = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
