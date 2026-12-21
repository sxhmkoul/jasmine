// Generated from DESIGN.md by scripts/gen-palette.mjs. Do not edit by hand.

export type Palette = {
  bg: string; card: string; tile: string; ink: string; ink2: string;
  cta: string; onCta: string; chip: string; bleed: string; signal: string; danger: string;
};

export const palettes = {
  "renew": {
    "light": {
      "bg": "#EAF4EE",
      "card": "#FFFFFF",
      "tile": "#F4F2F1",
      "ink": "#1F3A2C",
      "ink2": "#4A6556",
      "cta": "#2F6B4A",
      "onCta": "#FFFFFF",
      "chip": "#D3EADB",
      "bleed": "#B5432F",
      "signal": "#8A4100",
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
      "bleed": "#F08A78",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  },
  "glow": {
    "light": {
      "bg": "#FFF2E2",
      "card": "#FFFFFF",
      "tile": "#F4F2F1",
      "ink": "#3A2614",
      "ink2": "#6B513D",
      "cta": "#8A4E12",
      "onCta": "#FFFFFF",
      "chip": "#FADDB9",
      "bleed": "#B5432F",
      "signal": "#8A4100",
      "danger": "#A3221A"
    },
    "dark": {
      "bg": "#1D1610",
      "card": "#2A2018",
      "tile": "#1D1610",
      "ink": "#F7EEE4",
      "ink2": "#CDBBA9",
      "cta": "#F4B26C",
      "onCta": "#1D1208",
      "chip": "#3A2A1C",
      "bleed": "#F08A78",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  },
  "settle": {
    "light": {
      "bg": "#F0ECFA",
      "card": "#FFFFFF",
      "tile": "#F4F2F1",
      "ink": "#29234A",
      "ink2": "#575078",
      "cta": "#4E3F95",
      "onCta": "#FFFFFF",
      "chip": "#DED7F5",
      "bleed": "#B5432F",
      "signal": "#8A4100",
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
      "bleed": "#F08A78",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  },
  "rest": {
    "light": {
      "bg": "#FBECE8",
      "card": "#FFFFFF",
      "tile": "#F4F2F1",
      "ink": "#3B2420",
      "ink2": "#6B4A43",
      "cta": "#8E3B2C",
      "onCta": "#FFFFFF",
      "chip": "#F5D3CB",
      "bleed": "#B5432F",
      "signal": "#8A4100",
      "danger": "#A3221A"
    },
    "dark": {
      "bg": "#1C1110",
      "card": "#281918",
      "tile": "#1C1110",
      "ink": "#FBECE8",
      "ink2": "#D6BAB3",
      "cta": "#F0A898",
      "onCta": "#160B0A",
      "chip": "#3A2421",
      "bleed": "#F08A78",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  },
  "still": {
    "light": {
      "bg": "#F2F1EF",
      "card": "#FFFFFF",
      "tile": "#F4F2F1",
      "ink": "#2E2C29",
      "ink2": "#5B5751",
      "cta": "#4A4640",
      "onCta": "#FFFFFF",
      "chip": "#E3E0DB",
      "bleed": "#B5432F",
      "signal": "#8A4100",
      "danger": "#A3221A"
    },
    "dark": {
      "bg": "#151515",
      "card": "#1F1E1D",
      "tile": "#151515",
      "ink": "#F2F1EF",
      "ink2": "#C2BEB8",
      "cta": "#D8D4CE",
      "onCta": "#0E0E0E",
      "chip": "#2A2927",
      "bleed": "#F08A78",
      "signal": "#FFC38A",
      "danger": "#FF9A8F"
    }
  }
} as const satisfies Record<string, { light: Palette; dark: Palette }>;
