// Generated from DESIGN.md by scripts/gen-palette.mjs. Do not edit by hand.

export type Palette = {
  bg: string; card: string; tile: string; ink: string; ink2: string;
  cta: string; onCta: string; chip: string; line: string; bleed: string; signal: string; danger: string;
};

export const palettes = {
  "renew": {
    "light": {
      "bg": "#EAF4EE",
      "card": "#FFFFFF",
      "tile": "#F7F1EA",
      "ink": "#1F3A2C",
      "ink2": "#4A6556",
      "cta": "#2F6B4A",
      "onCta": "#FFFFFF",
      "chip": "#D3EADB",
      "line": "#778D81",
      "bleed": "#C2374A",
      "signal": "#AD4B00",
      "danger": "#A3221A"
    },
    "dark": {
      "bg": "#0F1A15",
      "card": "#17251E",
      "tile": "#0F1A15",
      "ink": "#EAF4EE",
      "ink2": "#B5CCBE",
      "cta": "#9BD3AE",
      "onCta": "#0B1410",
      "chip": "#1F3328",
      "line": "#627369",
      "bleed": "#F5899A",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  },
  "glow": {
    "light": {
      "bg": "#E7F2FA",
      "card": "#FFFFFF",
      "tile": "#F7F1EA",
      "ink": "#1B3243",
      "ink2": "#4A6172",
      "cta": "#256391",
      "onCta": "#FFFFFF",
      "chip": "#CFE4F3",
      "line": "#738795",
      "bleed": "#C2374A",
      "signal": "#AD4B00",
      "danger": "#A3221A"
    },
    "dark": {
      "bg": "#10171D",
      "card": "#18222A",
      "tile": "#10171D",
      "ink": "#EAF3F9",
      "ink2": "#B7C8D4",
      "cta": "#9CC9EA",
      "onCta": "#0A1319",
      "chip": "#20313D",
      "line": "#647480",
      "bleed": "#F5899A",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  },
  "settle": {
    "light": {
      "bg": "#F0ECFA",
      "card": "#FFFFFF",
      "tile": "#F7F1EA",
      "ink": "#29234A",
      "ink2": "#575078",
      "cta": "#4E3F95",
      "onCta": "#FFFFFF",
      "chip": "#DED7F5",
      "line": "#8680A0",
      "bleed": "#C2374A",
      "signal": "#AD4B00",
      "danger": "#A3221A"
    },
    "dark": {
      "bg": "#14111F",
      "card": "#1D1930",
      "tile": "#14111F",
      "ink": "#F0ECFA",
      "ink2": "#C3BCDD",
      "cta": "#C2B7F0",
      "onCta": "#0F0C1A",
      "chip": "#2A2442",
      "line": "#6D6880",
      "bleed": "#F5899A",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  },
  "rest": {
    "light": {
      "bg": "#FCEDEF",
      "card": "#FFFFFF",
      "tile": "#F7F1EA",
      "ink": "#3A1F2B",
      "ink2": "#6B4A57",
      "cta": "#A33A5B",
      "onCta": "#FFFFFF",
      "chip": "#F8D5DC",
      "line": "#99808A",
      "bleed": "#C2374A",
      "signal": "#AD4B00",
      "danger": "#A3221A"
    },
    "dark": {
      "bg": "#1B1115",
      "card": "#281A20",
      "tile": "#1B1115",
      "ink": "#FCEDEF",
      "ink2": "#D8BBC4",
      "cta": "#F2A5B8",
      "onCta": "#1A0A10",
      "chip": "#3C232C",
      "line": "#7C6770",
      "bleed": "#F5899A",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  },
  "still": {
    "light": {
      "bg": "#F9F3EA",
      "card": "#FFFFFF",
      "tile": "#F7F1EA",
      "ink": "#24302A",
      "ink2": "#54625A",
      "cta": "#2F6B4A",
      "onCta": "#FFFFFF",
      "chip": "#DFEBDD",
      "line": "#7F8C84",
      "bleed": "#C2374A",
      "signal": "#AD4B00",
      "danger": "#A3221A"
    },
    "dark": {
      "bg": "#121613",
      "card": "#1C221E",
      "tile": "#121613",
      "ink": "#F1F4EC",
      "ink2": "#BFCABF",
      "cta": "#9BD3AE",
      "onCta": "#0B1410",
      "chip": "#28332B",
      "line": "#68746C",
      "bleed": "#F5899A",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  }
} as const satisfies Record<string, { light: Palette; dark: Palette }>;
