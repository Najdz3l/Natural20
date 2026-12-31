import type { VitePWAOptions } from "vite-plugin-pwa";
import { APP } from "./app.config.ts";

export const pwaOptions = {
  registerType: "autoUpdate",
  manifest: {
    name: APP.name,
    short_name: APP.name,
    description: APP.description,
    lang: "pl",
    display: "standalone",
    background_color: APP.background,
    theme_color: APP.background,
    icons: [
      { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
      { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
      { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  },
  workbox: {
    globPatterns: ["**/*.{js,css,html,svg,png,mp3}", "**/{manrope,cinzel}-latin*.woff2"],
  },
} satisfies Partial<VitePWAOptions>;
