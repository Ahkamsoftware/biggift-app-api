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

const CSP_REPORT_URI =
  process.env.CSP_REPORT_URI ||
  "https://biggift-app-api-production.up.railway.app/api/csp-report";

// Defense-in-depth headers for the static/SPA host. The API and nginx set the
// same headers for their own responses; this covers the frontend origin.
// The CSP is report-only until the violation report volume is understood.
function applySecurityHeaders(req, res) {
  const proto = req.headers["x-forwarded-proto"] || "http";
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https: http://localhost:8001",
    "connect-src 'self' https://biggift-app-api-production.up.railway.app https://api.biggift.in https://*.razorpay.com https://nominatim.openstreetmap.org http://localhost:8001 ws://localhost:*",
    "frame-src 'self' https://www.google.com https://maps.google.com https://www.openstreetmap.org https://checkout.razorpay.com",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `report-uri ${CSP_REPORT_URI}`,
    "report-to csp-endpoint",
  ].join("; ");

  const headers = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // The storefront uses navigator.geolocation for address detection; camera/mic are unused.
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(self)",
    "Content-Security-Policy-Report-Only": csp,
    "Reporting-Endpoints": `csp-endpoint="${CSP_REPORT_URI}"`,
  };
  if (proto === "https") {
    headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains";
  }
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
}

const server = http.createServer((req, res) => {
  applySecurityHeaders(req, res);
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
