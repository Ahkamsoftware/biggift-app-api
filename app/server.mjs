import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "dist");
const port = Number(process.env.PORT || 8080);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function sendFile(res, filePath, contentTypePath, encoding = null, statusCode = 200, isAsset = false) {
  const ext = path.extname(contentTypePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const headers = {
    "Content-Type": contentType,
    "Cache-Control": isAsset ? "public, max-age=31536000, immutable" : "no-cache",
  };
  if (encoding) {
    headers["Content-Encoding"] = encoding;
    headers["Vary"] = "Accept-Encoding";
  }
  res.writeHead(statusCode, headers);
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || "/").split("?")[0];

  if (reqUrl === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }

  let decodedPath = "/";
  try {
    decodedPath = decodeURIComponent(reqUrl);
  } catch {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }

  const relativePath = decodedPath.replace(/^\/+/, "");
  const resolvedPath = path.resolve(distDir, relativePath);

  if (
    resolvedPath.startsWith(distDir + path.sep) &&
    fs.existsSync(resolvedPath) &&
    fs.statSync(resolvedPath).isFile()
  ) {
    const acceptEncoding = req.headers["accept-encoding"] || "";
    const isAsset = decodedPath.startsWith("/assets/");

    if (acceptEncoding.includes("br") && fs.existsSync(`${resolvedPath}.br`)) {
      sendFile(res, `${resolvedPath}.br`, resolvedPath, "br", 200, isAsset);
      return;
    }
    if (acceptEncoding.includes("gzip") && fs.existsSync(`${resolvedPath}.gz`)) {
      sendFile(res, `${resolvedPath}.gz`, resolvedPath, "gzip", 200, isAsset);
      return;
    }
    sendFile(res, resolvedPath, resolvedPath, null, 200, isAsset);
    return;
  }

  // Fallback to index.html for client-side React Router routes
  const indexPath = path.join(distDir, "index.html");
  if (!fs.existsSync(indexPath)) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("dist/index.html not found. Run npm run build first.");
    return;
  }
  sendFile(res, indexPath, indexPath, null, 200, false);
});

server.listen(port, "0.0.0.0", () => {
  console.log(`BigGift frontend listening on http://0.0.0.0:${port}`);
});
