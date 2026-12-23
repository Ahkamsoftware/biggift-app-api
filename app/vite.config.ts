import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import viteCompression from "vite-plugin-compression";

/**
 * Production-only HTML clean-up and config checks:
 * - drops Lovable's editor script (third-party JS that has no job in production);
 * - warns when the API URL is missing or points at localhost.
 */
const productionGuards = (mode: string): Plugin => ({
  name: "biggift-production-guards",
  apply: "build",
  configResolved() {
    if (mode !== "production") return;
    const env = loadEnv(mode, process.cwd(), "VITE_");
    const url = env.VITE_API_BASE_URL;
    if (!url && !env.VITE_API_ENV) {
      console.warn("\n[biggift] VITE_API_BASE_URL is not set; the build will use https://biggift-app-api-production.up.railway.app.\n");
    } else if (url && /localhost|127\.0\.0\.1/.test(url)) {
      console.warn(`\n[biggift] WARNING: production build is pointing at ${url}. Set VITE_API_BASE_URL for deployment.\n`);
    }
  },
  transformIndexHtml(html) {
    if (mode !== "production") return html;
    return html.replace(/\s*<!-- IMPORTANT: DO NOT REMOVE THIS SCRIPT TAG[^>]*-->\s*<script src="https:\/\/cdn\.gpteng\.co\/gptengineer\.js"[^>]*><\/script>/, "");
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    productionGuards(mode),
    mode === 'development' &&
    componentTagger(),
    viteCompression({
      algorithm: 'gzip',
      ext: '.gz',
    }),
    viteCompression({
      algorithm: 'brotliCompress',
      ext: '.br',
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Keep in sync with "browserslist" in package.json.
    target: ["chrome88", "edge88", "firefox89", "safari15", "ios15"],
    rollupOptions: {
      output: {
        // Only the libraries every page needs get their own long-lived chunks.
        // Everything else stays with the (lazy) route that imports it, so the
        // storefront doesn't download admin-only editors, charts or exporters.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run)\//.test(id)) return "react";
          if (/node_modules\/(@reduxjs|redux|react-redux|immer|reselect|redux-thunk|use-sync-external-store)\//.test(id)) return "state";
          if (/node_modules\/(@radix-ui|@floating-ui|class-variance-authority|clsx|tailwind-merge|react-remove-scroll|aria-hidden)/.test(id)) return "ui";
          if (/node_modules\/(axios|dompurify)\//.test(id)) return "net";
          return undefined;
        },
      }
    }
  }
}));
