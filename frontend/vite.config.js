import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

/** Serve nginx-style clean URLs for static HTML under public/ during Vite dev. */
function publicCleanHtml() {
  const mapExact = new Map([
    ["/blog", "/blog.html"],
    ["/businesses", "/businesses.html"],
    ["/salon", "/salon.html"],
    ["/avtoservis", "/avtoservis.html"],
    ["/kafe", "/kafe.html"],
    ["/avtoinstruktor", "/avtoinstruktor.html"],
  ]);
  return {
    name: "public-clean-html",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const raw = (req.url || "").split("?")[0];
        const mapped = mapExact.get(raw);
        if (mapped) {
          req.url = mapped + ((req.url || "").includes("?") ? "?" + (req.url || "").split("?")[1] : "");
          return next();
        }
        const blogArticle = raw.match(/^\/blog\/([^/]+)\/?$/);
        if (blogArticle) {
          const file = path.join(server.config.root, "public", "blog", `${blogArticle[1]}.html`);
          if (fs.existsSync(file)) {
            req.url = `/blog/${blogArticle[1]}.html`;
          }
        }
        return next();
      });
    },
  };
}

// Web deep links (/m/…, /t/…) need absolute base "/". Capacitor mobile keeps "./".
export default defineConfig(({ mode }) => ({
  plugins: [react(), publicCleanHtml()],
  base: mode === "mobile" ? "./" : "/",
  server: {
    port: 5173,
    host: true,
    // Dev convenience: when local Django is down, point VITE_API_URL=/api
    // and this proxy forwards to production (avoids browser CORS).
    proxy: {
      "/api": {
        target: process.env.VITE_API_PROXY_TARGET || "https://vsevmeste.space",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  esbuild: { legalComments: "none" },
  build: {
    sourcemap: false,
    reportCompressedSize: false,
    cssCodeSplit: true,
    minify: "esbuild",
    cssMinify: "esbuild",
    target: "es2020",
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/grapesjs") || id.includes("grapesjs-preset-webpage")) {
            return "grapesjs";
          }
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{js,jsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: ["src/**/*.{js,jsx}"],
      exclude: [
        "src/**/*.test.{js,jsx}",
        "src/main.jsx",
        "src/e2eHooks.js",
      ],
    },
  },
}));
