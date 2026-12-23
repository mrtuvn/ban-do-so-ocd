// Offline routing on the road graph shipped in data/duong-di.json (OSM, ODbL). No network, no external service.

const M_LAT = 110540, M_LON = 111320;
const dist = (a, b) => { const dy = (a[0] - b[0]) * M_LAT, dx = (a[1] - b[1]) * M_LON * Math.cos(a[0] * Math.PI / 180); return Math.hypot(dx, dy); };
const bearing = (a, b) => Math.atan2((b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), b[0] - a[0]) * 180 / Math.PI; // 0 = north, clockwise

/** Modes: which highway classes are usable and whether one-way is respected. */
export const MODES = {
  walk: { label: "Đi bộ", icon: "🚶", speed: 80, oneway: false, deny: new Set(["motorway", "motorway_link"]) },                       // 80 m/phút ≈ 4,8 km/h
  bike: { label: "Xe máy", icon: "🛵", speed: 330, oneway: true, deny: new Set(["motorway", "motorway_link", "footway", "pedestrian", "steps", "path", "cycleway", "track"]) }, // ≈ 20 km/h trong phố
};

class MinHeap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
}

export class Router {
  constructor(data) {
    this.nodes = data.nodes; this.ways = data.ways; this.bbox = data.bbox; this.g = {};
  }
  /** adjacency per mode (built lazily) + largest connected component, so snapping never lands on an island. */
  graph(mode) {
    if (this.g[mode]) return this.g[mode];
    const m = MODES[mode], n = this.nodes.length, adj = Array.from({ length: n }, () => []), und = Array.from({ length: n }, () => []);
    this.ways.forEach((w, wi) => {
      if (m.deny.has(w.h)) return;
      for (let i = 0; i + 1 < w.p.length; i++) {
        const a = w.p[i], b = w.p[i + 1]; if (a === b) continue;
        const d = dist(this.nodes[a], this.nodes[b]);
        const fwd = !m.oneway || w.o !== -1, back = !m.oneway || w.o !== 1;
        if (fwd) adj[a].push([b, d, wi]); if (back) adj[b].push([a, d, wi]);
        und[a].push(b); und[b].push(a);
      }
    });
    const comp = new Int32Array(n).fill(-1), sizes = [];
    for (let s = 0; s < n; s++) {
      if (comp[s] !== -1 || !und[s].length) continue;
      const id = sizes.length, st = [s]; comp[s] = id; let c = 0;
      while (st.length) { const u = st.pop(); c++; for (const v of und[u]) if (comp[v] === -1) { comp[v] = id; st.push(v); } }
      sizes.push(c);
    }
    const main = sizes.indexOf(Math.max(...sizes));
    return (this.g[mode] = { adj, comp, main });
  }
  nearest(ll, mode) {
    const { comp, main } = this.graph(mode); let best = -1, bd = Infinity;
    for (let i = 0; i < this.nodes.length; i++) { if (comp[i] !== main) continue; const d = dist(ll, this.nodes[i]); if (d < bd) { bd = d; best = i; } }
    return { node: best, dist: bd };
  }
  inCoverage(ll, margin = 0) { const [w, s, e, n] = this.bbox; return ll[1] >= w - margin / M_LON && ll[1] <= e + margin / M_LON && ll[0] >= s - margin / M_LAT && ll[0] <= n + margin / M_LAT; }

  /** from/to = [lat, lon]. Returns {coords, distance, duration, steps} or {error}. */
  route(from, to, mode = "walk") {
    const MAX_SNAP = 400;
    if (!this.inCoverage(from) || !this.inCoverage(to)) return { error: "outside" };
    const A = this.nearest(from, mode), B = this.nearest(to, mode);
    if (A.dist > MAX_SNAP || B.dist > MAX_SNAP) return { error: "outside" };
    const { adj } = this.graph(mode), N = this.nodes, goal = N[B.node];
    const gs = new Map([[A.node, 0]]), prev = new Map(), heap = new MinHeap(), closed = new Set();
    heap.push(dist(N[A.node], goal), A.node);
    while (heap.size) {
      const [, u] = heap.pop(); if (closed.has(u)) continue; closed.add(u);
      if (u === B.node) break;
      const gu = gs.get(u);
      for (const [v, d, wi] of adj[u]) {
        const ng = gu + d; if (ng < (gs.get(v) ?? Infinity)) { gs.set(v, ng); prev.set(v, [u, wi]); heap.push(ng + dist(N[v], goal), v); }
      }
    }
    if (!closed.has(B.node)) return { error: "noroute" };
    const path = [B.node], wayOf = []; for (let c = B.node; c !== A.node;) { const [p, wi] = prev.get(c); wayOf.unshift(wi); path.unshift(p); c = p; }
    const coords = [from, ...path.map((i) => N[i]), to];
    const total = A.dist + gs.get(B.node) + B.dist;
    return { coords, distance: total, duration: Math.max(1, Math.round(total / MODES[mode].speed)), steps: this.steps(coords, path.length, wayOf, mode, A.dist, B.dist), mode };
  }

  /** Group consecutive edges by street name -> turn-by-turn list. coords = from + path + to. */
  steps(coords, nPath, wayOf, mode, snapA, snapB) {
    const steps = [], nameOf = (wi) => this.ways[wi].n || "";
    const seg = []; // each edge: {name, len, b0 (start index in coords), b1}
    for (let i = 0; i + 1 < nPath; i++) seg.push({ name: nameOf(wayOf[i]), len: dist(coords[i + 1], coords[i + 2]), a: coords[i + 1], b: coords[i + 2] });
    const groups = [];
    for (const s of seg) { const g = groups[groups.length - 1]; if (g && g.name === s.name) { g.len += s.len; g.last = s; } else groups.push({ name: s.name, len: s.len, first: s, last: s, at: s.a }); }
    const turnText = (delta) => { const ad = Math.abs(delta); if (ad < 25) return ["straight", "Đi thẳng"]; if (ad > 155) return ["uturn", "Quay đầu"]; const side = delta > 0 ? "phải" : "trái"; return [delta > 0 ? "right" : "left", ad > 120 ? `Rẽ gấp sang ${side}` : ad > 60 ? `Rẽ ${side}` : `Chếch sang ${side}`]; };
    groups.forEach((g, i) => {
      const road = g.name ? (/^(Phố|Đường|Ngõ|Ngách|Hẻm|Đại lộ|Quốc lộ)(?=\s)/i.test(g.name) ? g.name : `đường ${g.name}`) : "đường nhỏ";
      let kind = "start", text = `Xuất phát, đi theo ${road}`;
      if (i > 0) { const p = groups[i - 1].last; let d = bearing(g.first.a, g.first.b) - bearing(p.a, p.b); d = ((d + 540) % 360) - 180; const [k, t] = turnText(d); kind = k; text = `${t} vào ${road}`; }
      steps.push({ kind, text, distance: g.len, at: g.at });
    });
    if (!steps.length) steps.push({ kind: "start", text: "Đi thẳng tới đích", distance: snapA + snapB, at: coords[0] });
    steps.push({ kind: "arrive", text: "Đến nơi", distance: 0, at: coords[coords.length - 1] });
    return steps;
  }
}

export const fmtDist = (m) => m < 950 ? `${Math.round(m / 10) * 10 || Math.round(m)} m` : `${(m / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`;
export const fmtTime = (min) => min < 60 ? `${min} phút` : `${Math.floor(min / 60)} giờ ${min % 60} phút`;
export { dist as distanceM };

/** Distance from point p to polyline coords + index of the nearest vertex (for progress tracking). */
export function projectOnRoute(p, coords, fromIdx = 0) {
  let best = Infinity, idx = fromIdx;
  for (let i = fromIdx; i < coords.length; i++) { const d = dist(p, coords[i]); if (d < best) { best = d; idx = i; } }
  return { off: best, idx };
}
