// Central config. Change here, not in feature code.
export const CONFIG = {
  appName: "Bản đồ số phường Ô Chợ Dừa",
  // Basemap. OSM public tiles are fine for light use; switch to a hosted/own tile server for heavy traffic.
  tiles: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    maxZoom: 19,
  },
  // Veil over everything outside the ward (keeps context, hides clutter)
  mask: { color: "#eef1f5", opacity: 0.85 },
  view: { minZoom: 14, maxZoom: 19, boundsPadding: 0.01 },
  dataBase: "data/",          // FileAdapter base path. ApiAdapter later: "/api/"
};
