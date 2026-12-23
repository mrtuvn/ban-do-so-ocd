// Tiny static server for local dev (no deps). http://localhost:8080
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const root = join(process.cwd(), "public");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".geojson": "application/geo+json", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[\/])+/, "");
  // Giả lập "pretty URLs" của Cloudflare Pages: /map.html -> 308 /map ; /map -> map.html ; /index.html -> /
  const bare = p.replace(/\\/g, "/");
  if (/\.html$/.test(bare)) { res.writeHead(308, { Location: bare.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "") || "/" }); return res.end(); }
  if (p.endsWith("/") || p === "\\") p += "index.html";
  else if (!extname(p)) p += ".html";
  try {
    const f = join(root, p); if ((await stat(f)).isDirectory()) throw 0;
    res.writeHead(200, { "Content-Type": types[extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(await readFile(f));
  } catch { res.writeHead(404); res.end("404"); }
}).listen(8080, () => console.log("http://localhost:8080"));
