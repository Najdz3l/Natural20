import type { Sides } from "./dice.ts";

export const THEME_IDS = ["forest", "dungeon", "arcane", "grimoire"] as const;

export type ThemeId = (typeof THEME_IDS)[number];
export type Rgb = [number, number, number];

/** Kolory, których nie da się ustawić z CSS, bo rysuje je canvas. Reszta jest w tokens.css. */
export type Theme = {
  background: string;
  edge: string;
  label: string;
  crit: Rgb;
  fail: Rgb;
  iconBrightness: number;
  dice: Record<Sides, Rgb>;
};

export const THEMES: Record<ThemeId, Theme> = {
  forest: {
    background: "#0b1610",
    edge: "rgba(217,242,166,0.7)",
    label: "#fffbe0",
    crit: [255, 226, 122],
    fail: [255, 107, 87],
    iconBrightness: 1.6,
    dice: {
      2: [164, 138, 62],
      3: [134, 88, 48],
      4: [158, 62, 44],
      6: [62, 124, 56],
      8: [38, 112, 92],
      10: [104, 118, 44],
      12: [112, 66, 104],
      20: [46, 108, 52],
      100: [104, 118, 44],
    },
  },
  dungeon: {
    background: "#0f1012",
    edge: "rgba(255,170,100,0.65)",
    label: "#fff4e8",
    crit: [255, 194, 77],
    fail: [255, 84, 104],
    iconBrightness: 1.75,
    dice: {
      2: [158, 128, 82],
      3: [122, 62, 58],
      4: [150, 28, 44],
      6: [92, 98, 110],
      8: [168, 76, 30],
      10: [78, 86, 98],
      12: [112, 34, 52],
      20: [160, 40, 34],
      100: [78, 86, 98],
    },
  },
  arcane: {
    background: "#0a0b1f",
    edge: "rgba(226,220,255,0.55)",
    label: "#ffffff",
    crit: [45, 212, 191],
    fail: [251, 113, 133],
    iconBrightness: 1.45,
    dice: {
      2: [202, 164, 74],
      3: [190, 80, 150],
      4: [200, 66, 100],
      6: [112, 82, 214],
      8: [38, 142, 168],
      10: [52, 98, 204],
      12: [146, 70, 196],
      20: [88, 66, 180],
      100: [52, 98, 204],
    },
  },
  grimoire: {
    background: "#140f0a",
    edge: "rgba(240,205,125,0.75)",
    label: "#fff3d6",
    crit: [156, 207, 120],
    fail: [239, 106, 85],
    iconBrightness: 1.75,
    dice: {
      2: [178, 138, 52],
      3: [132, 74, 44],
      4: [138, 40, 34],
      6: [116, 78, 40],
      8: [62, 96, 58],
      10: [44, 82, 100],
      12: [104, 46, 70],
      20: [128, 92, 28],
      100: [44, 82, 100],
    },
  },
};

export const shade = (color: Rgb, factor: number): string =>
  `rgb(${color.map((channel) => Math.min(255, Math.round(channel * factor))).join(",")})`;
