import { h, $, stripVN } from "../core/dom.js";

/** Search over any layer def that exposes searchText(). */
export function initSearch({ input, results, getItems, onPick }) {
  const render = (items) => {
    results.replaceChildren(...items.map((it) => h("button", { type: "button", class: "block w-full px-4 py-2.5 text-left text-sm hover:bg-brand-50", onclick: () => { onPick(it); results.classList.add("hidden"); input.blur(); } },
      h("span", { class: "font-medium text-slate-800" }, it.title), it.sub ? h("span", { class: "ml-2 text-slate-500" }, it.sub) : null)));
    results.classList.toggle("hidden", items.length === 0);
  };
  const run = () => {
    const q = stripVN(input.value).trim();
    if (!q) return render([]);
    const num = /^\d+$/.test(q) ? q : (q.match(/^(?:to(?: dan pho)?(?: so)?)\s*(\d+)$/) || [])[1];
    const items = getItems().filter((it) => num ? it.no === +num || (!it.no && stripVN(it.text).includes(q)) : stripVN(it.text).includes(q));
    render(items.slice(0, 8));
  };
  input.addEventListener("input", run);
  input.addEventListener("focus", run);
  document.addEventListener("click", (e) => { if (!results.contains(e.target) && e.target !== input) results.classList.add("hidden"); });
}
