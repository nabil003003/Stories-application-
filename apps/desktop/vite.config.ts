import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { cpSync, readFileSync } from "node:fs";
import path from "path";

function phoneApp(hosted: boolean): Plugin {
  return {
    name: "storyforge-phone",
    transformIndexHtml(html) {
      return {
        html: hosted ? html : html.replace(/\s*<link[^>]+https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>/g, ""),
        tags: [
          { tag: "link", attrs: { rel: "manifest", href: "/storyforge.webmanifest" }, injectTo: "head" },
          { tag: "meta", attrs: { name: "theme-color", content: hosted ? "#100f19" : "#f9f7f2" }, injectTo: "head" },
          { tag: "link", attrs: { rel: "icon", href: "/phone-192.png" }, injectTo: "head" },
        ],
      };
    },
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle).filter((file) => file.startsWith("assets/")).sort();
      const template = readFileSync(path.join(__dirname, "phone-sw.js"), "utf8");
      const version = createHash("sha256").update(template).update(assets.join("\n")).digest("hex").slice(0, 16);
      this.emitFile({
        type: "asset",
        fileName: "phone-sw.js",
        source: template
          .replace('"__CACHE_VERSION__"', JSON.stringify(version))
          .replace('["__BUNDLE_FILES__"]', JSON.stringify(assets.map((asset) => `/${asset}`))),
      });
    },
    writeBundle(options) {
      if (!options.dir) throw new Error("The phone app requires an output directory.");
      const shell = ["storyforge.webmanifest", "phone-192.png", "phone-512.png", "phone-maskable.png"];
      for (const asset of hosted ? shell : [...shell, "audio", "cinematic"]) {
        cpSync(path.join(__dirname, "public", asset), path.join(options.dir, asset), { recursive: true });
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: mode === "phone" || mode === "hosted" ? [react(), phoneApp(mode === "hosted")] : [react()],
  publicDir: mode === "phone" || mode === "hosted" ? false : undefined,
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: "127.0.0.1",
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
  build: {
    target: "es2022",
    minify: !process.env.TAURI_DEBUG ? "esbuild" : false,
    sourcemap: !!process.env.TAURI_DEBUG,
  },
}));
