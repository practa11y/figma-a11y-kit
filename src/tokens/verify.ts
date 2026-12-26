import { contrastRatio } from "../rules/contrast";
import { PALETTE, type ThemeName } from "./palette";

export type ContrastCheck = {
  theme: ThemeName;
  pair: string;
  foreground: string;
  background: string;
  ratio: number;
  required: number;
  pass: boolean;
};

const TEXT_PAIRS: Array<[keyof typeof PALETTE.light, keyof typeof PALETTE.light, number]> = [
  ["ink", "surface", 4.5],
  ["ink", "canvas", 4.5],
  ["inkMuted", "surface", 4.5],
  ["inkMuted", "canvas", 4.5],
  ["primary", "surface", 4.5],
  ["primaryOn", "primary", 4.5],
  ["accent", "surface", 4.5],
  ["accentOn", "accent", 4.5],
  ["pass", "surface", 4.5],
  ["passOn", "pass", 4.5],
  ["warning", "surface", 4.5],
  ["warningOn", "warning", 4.5],
  ["fail", "surface", 4.5],
  ["failOn", "fail", 4.5],
];

const UI_PAIRS: Array<[keyof typeof PALETTE.light, keyof typeof PALETTE.light, number]> = [
  ["border", "surface", 3],
  ["focus", "surface", 3],
  ["focus", "canvas", 3],
  ["primary", "canvas", 3],
];

export function verifyThemeContrast(theme: ThemeName): ContrastCheck[] {
  const tokens = PALETTE[theme];
  const checks: ContrastCheck[] = [];

  for (const [fg, bg, required] of [...TEXT_PAIRS, ...UI_PAIRS]) {
    const foreground = tokens[fg];
    const background = tokens[bg];
    const ratio = contrastRatio(foreground, background);
    checks.push({
      theme,
      pair: `${fg} on ${bg}`,
      foreground,
      background,
      ratio,
      required,
      pass: ratio + Number.EPSILON >= required,
    });
  }

  if (theme === "high-contrast") {
    const ratio = contrastRatio(tokens.ink, tokens.focusHalo);
    checks.push({
      theme,
      pair: "ink on focusHalo",
      foreground: tokens.ink,
      background: tokens.focusHalo,
      ratio,
      required: 4.5,
      pass: ratio + Number.EPSILON >= 4.5,
    });
  }

  return checks;
}

export function verifyAllThemes(): ContrastCheck[] {
  return (["light", "dark", "high-contrast"] as const).flatMap(verifyThemeContrast);
}
