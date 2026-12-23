import { h } from "../core/dom.js";

/** Small non-blocking message (replaces alert()). */
export function toast(msg, ms = 4000) {
  document.querySelector("#toast")?.remove();
  const el = h("div", { id: "toast", role: "status", class: "pointer-events-none fixed inset-x-4 bottom-24 z-[3000] mx-auto w-fit max-w-sm rounded-xl bg-slate-900/90 px-4 py-2.5 text-center text-sm text-white shadow-lg" }, msg);
  document.body.append(el); setTimeout(() => el.remove(), ms);
}

/** Modal with two or more buttons. Resolves with the value of the chosen button (Esc / backdrop = null). */
function dialog({ title, body, buttons }) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    const done = (v) => { overlay.remove(); document.removeEventListener("keydown", onKey); prevFocus?.focus?.(); resolve(v); };
    const onKey = (e) => { if (e.key === "Escape") done(null); };
    const btn = (b, i) => h("button", { type: "button", class: b.primary ? "rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700" : "rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200", onclick: () => done(b.value), ...(i === buttons.length - 1 ? { "data-autofocus": "" } : {}) }, b.label);
    const overlay = h("div", { class: "fixed inset-0 z-[3000] flex items-end justify-center bg-black/40 p-3 sm:items-center", onclick: (e) => { if (e.target === overlay) done(null); } },
      h("div", { role: "dialog", "aria-modal": "true", "aria-label": title, class: "w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl" },
        h("h2", { class: "text-lg font-bold text-brand-900" }, title),
        h("div", { class: "mt-2 space-y-2 text-sm text-slate-600" }, ...body),
        h("div", { class: "mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end" }, ...buttons.map(btn))));
    document.body.append(overlay); document.addEventListener("keydown", onKey);
    overlay.querySelector("[data-autofocus]")?.focus();
  });
}

const supported = () => "geolocation" in navigator;
async function permissionState() {
  try { return (await navigator.permissions.query({ name: "geolocation" })).state; } catch { return "unknown"; } // Safari/older: no Permissions API for geolocation
}

/**
 * Ask-first location gate. Never touches geolocation by itself.
 * Resolves true only when we may call getCurrentPosition / watchPosition now.
 *  - granted by the device already -> true (no dialog)
 *  - not decided -> our own explanation, user chooses "Cho phép" / "Không"
 *  - blocked in the browser -> explain how to unblock (we cannot override it)
 */
export async function ensureLocationPermission() {
  if (!supported()) { toast("Thiết bị này không hỗ trợ định vị."); return false; }
  const state = await permissionState();
  if (state === "granted") return true;
  if (state === "denied") {
    await dialog({
      title: "Vị trí đang bị chặn",
      body: [h("p", {}, "Trình duyệt đang chặn quyền vị trí của trang này, nên bản đồ không thể xác định vị trí của bạn."),
        h("p", {}, "Để bật lại: bấm biểu tượng ổ khoá cạnh địa chỉ trang → Quyền → Vị trí → Cho phép (hoặc vào Cài đặt thiết bị → trình duyệt → Vị trí). Sau đó bấm lại nút 📍.")],
      buttons: [{ label: "Đã hiểu", value: true, primary: true }],
    });
    return false;
  }
  const ok = await dialog({
    title: "Chia sẻ vị trí của bạn?",
    body: [h("p", {}, "Bản đồ cần vị trí hiện tại để hiển thị bạn trên bản đồ và chỉ đường."),
      h("p", { class: "rounded-lg bg-slate-50 p-2 text-xs text-slate-500" }, "🔒 Vị trí chỉ được xử lý ngay trên thiết bị của bạn, không gửi đi đâu và không được lưu. Bạn có thể từ chối và vẫn xem bản đồ bình thường.")],
    buttons: [{ label: "Không, cảm ơn", value: false }, { label: "Cho phép", value: true, primary: true }],
  });
  return ok === true;
}

const OPTS = { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 };
const toPos = (p) => ({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy });
export function geoErrorText(err) {
  if (err?.code === 1) return "Bạn chưa cho phép chia sẻ vị trí.";
  if (err?.code === 3) return "Không lấy được vị trí kịp thời. Hãy ra chỗ thoáng và thử lại.";
  return "Không xác định được vị trí của bạn.";
}
/** One-shot fix. Call only after ensureLocationPermission() resolved true. */
export const getPosition = () => new Promise((res, rej) => navigator.geolocation.getCurrentPosition((p) => res(toPos(p)), rej, OPTS));
/** Continuous tracking (navigation). Returns a stop() function. */
export function watchPosition(onPos, onErr) {
  const id = navigator.geolocation.watchPosition((p) => onPos(toPos(p)), onErr, { ...OPTS, maximumAge: 2000 });
  return () => navigator.geolocation.clearWatch(id);
}
