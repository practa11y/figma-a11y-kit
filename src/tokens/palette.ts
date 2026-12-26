export type ThemeName = "light" | "dark" | "high-contrast";

export type Rgb01 = {
  r: number;
  g: number;
  b: number;
};

export type HexColor = `#${string}`;

export type ThemeTokens = {
  ink: HexColor;
  inkMuted: HexColor;
  canvas: HexColor;
  surface: HexColor;
  surfaceRaised: HexColor;
  border: HexColor;
  primary: HexColor;
  primaryOn: HexColor;
  accent: HexColor;
  accentOn: HexColor;
  pass: HexColor;
  passOn: HexColor;
  warning: HexColor;
  warningOn: HexColor;
  fail: HexColor;
  failOn: HexColor;
  focus: HexColor;
  focusHalo: HexColor;
};

export const PALETTE: Record<ThemeName, ThemeTokens> = {
  light: {
    ink: "#10202B",
    inkMuted: "#3D4F5C",
    canvas: "#F3F6F7",
    surface: "#FFFFFF",
    surfaceRaised: "#E7EEEF",
    border: "#5A6E7A",
    primary: "#0C5F5A",
    primaryOn: "#FFFFFF",
    accent: "#3A3480",
    accentOn: "#FFFFFF",
    pass: "#0B6A42",
    passOn: "#FFFFFF",
    warning: "#7A4E00",
    warningOn: "#FFFFFF",
    fail: "#9A1830",
    failOn: "#FFFFFF",
    focus: "#0C5F5A",
    focusHalo: "#FFFFFF",
  },
  dark: {
    ink: "#E7EEF2",
    inkMuted: "#B7C4CE",
    canvas: "#0C141C",
    surface: "#15202B",
    surfaceRaised: "#1D2B38",
    border: "#8AA0AE",
    primary: "#5ED4C8",
    primaryOn: "#0C141C",
    accent: "#B7B2F0",
    accentOn: "#0C141C",
    pass: "#5DDBA0",
    passOn: "#0C141C",
    warning: "#F0C14A",
    warningOn: "#0C141C",
    fail: "#FF8A9A",
    failOn: "#0C141C",
    focus: "#5ED4C8",
    focusHalo: "#0C141C",
  },
  "high-contrast": {
    ink: "#000000",
    inkMuted: "#000000",
    canvas: "#FFFFFF",
    surface: "#FFFFFF",
    surfaceRaised: "#FFFFFF",
    border: "#000000",
    primary: "#004D48",
    primaryOn: "#FFFFFF",
    accent: "#1A1466",
    accentOn: "#FFFFFF",
    pass: "#004D2A",
    passOn: "#FFFFFF",
    warning: "#5C3B00",
    warningOn: "#FFFFFF",
    fail: "#7A0018",
    failOn: "#FFFFFF",
    focus: "#000000",
    focusHalo: "#FFE500",
  },
};

export function hexToRgb01(hex: HexColor): Rgb01 {
  const value = hex.replace("#", "");
  return {
    r: Number.parseInt(value.slice(0, 2), 16) / 255,
    g: Number.parseInt(value.slice(2, 4), 16) / 255,
    b: Number.parseInt(value.slice(4, 6), 16) / 255,
  };
}

export function themeToFigmaTokens(theme: ThemeName): Record<keyof ThemeTokens, Rgb01> {
  const tokens = PALETTE[theme];
  const entries = Object.entries(tokens) as Array<[keyof ThemeTokens, HexColor]>;
  return Object.fromEntries(entries.map(([key, hex]) => [key, hexToRgb01(hex)])) as Record<
    keyof ThemeTokens,
    Rgb01
  >;
}
