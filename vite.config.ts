import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";
import { APP } from "./app.config.ts";
import { pwaOptions } from "./pwa.config.ts";

const appHtml = (): Plugin => ({
  name: "app-html",
  transformIndexHtml: (html) => html.replaceAll("%APP_NAME%", APP.name).replaceAll("%APP_BACKGROUND%", APP.background),
});

export default defineConfig({
  base: `/${APP.slug}/`,
  plugins: [react(), appHtml(), VitePWA(pwaOptions)],
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    port: 8080,
    strictPort: true,
  },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: "./tests/setup.ts",
  },
});
