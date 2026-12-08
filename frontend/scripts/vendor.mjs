// Copy Leaflet to public/vendor (no CDN -> works offline, cached by service worker).
import { cpSync, mkdirSync } from "node:fs";
const dest = "public/vendor/leaflet";
mkdirSync(dest, { recursive: true });
cpSync("node_modules/leaflet/dist/leaflet.js", `${dest}/leaflet.js`);
cpSync("node_modules/leaflet/dist/leaflet.css", `${dest}/leaflet.css`);
cpSync("node_modules/leaflet/dist/images", `${dest}/images`, { recursive: true });
console.log("vendor: leaflet copied");
