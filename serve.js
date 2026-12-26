// Local preview at http://localhost:8080. Every page load rebuilds, so just refresh to see a change.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const TYPES = { ".html": "text/html", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const build = (...args) => execFileSync(process.execPath, ["build.js", ...args], { stdio: "inherit" });

createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  try {
    if (path === "/") build("--offline");   // leaves out the GitHub details, which are rate limited
    const file = join("_site", normalize(path === "/" ? "/index.html" : path));
    const body = await readFile(file);
    response.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }).end(body);
  } catch (error) {
    response.writeHead(404, { "content-type": "text/plain" }).end(path === "/" ? `Build failed. ${error.message}` : "Not found");
  }
}).listen(8080, "127.0.0.1", () => console.log("http://localhost:8080"));
