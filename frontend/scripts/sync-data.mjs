// Single source of truth = ../data. Copy only what the public site needs into public/data.
// NOT copied on purpose: to-chuyen-doi-so.json (161 personal phone numbers), source/ (CAD files).
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/data", { recursive: true });
const files = [
  ["../data/adj-to-dan-pho.geojson", "public/data/to-dan-pho.geojson"],
  ["../data/tdp-extra.json", "public/data/tdp-extra.json"],
  ["../data/thongtinphuong.json", "public/data/thongtinphuong.json"],
  ["../data/poi.geojson", "public/data/poi.geojson"],
  ["../data/duong-di.json", "public/data/duong-di.json"],
];
for (const [from, to] of files) { cpSync(from, to); console.log("data:", to); }
