export type Rgb255 = {
  r: number;
  g: number;
  b: number;
};

export type ContrastVerdict = "pass" | "fail";

export type ContrastOutcome = "pass" | "fail" | "needs-review";

export type ContrastResult = {
  ratio: number;
  aaNormal: ContrastVerdict;
  aaLarge: ContrastVerdict;
  aaaNormal: ContrastVerdict;
  aaaLarge: ContrastVerdict;
  uiComponent: ContrastVerdict;
};

export type TextContrastEvaluation = ContrastResult & {
  largeText: boolean;
  aa: ContrastVerdict;
  aaa: ContrastVerdict;
  requiredAa: number;
  requiredAaa: number;
};

export type UiContrastEvaluation = {
  ratio: number;
  uiComponent: ContrastVerdict;
  required: 3;
};

const HEX_PATTERN = /^#?[0-9a-fA-F]{6}$/;

export function parseHex(color: string): Rgb255 {
  const trimmed = color.trim();
  if (!HEX_PATTERN.test(trimmed)) {
    throw new Error(`Expected a 6-digit hex color, received "${color}"`);
  }
  const hex = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: string | Rgb255): number {
  const rgb = typeof color === "string" ? parseHex(color) : color;
  return (
    0.2126 * channelLuminance(rgb.r) +
    0.7152 * channelLuminance(rgb.g) +
    0.0722 * channelLuminance(rgb.b)
  );
}

export function contrastRatio(foreground: string | Rgb255, background: string | Rgb255): number {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`;
}

export function evaluateContrast(
  foreground: string | Rgb255,
  background: string | Rgb255,
): ContrastResult {
  const ratio = contrastRatio(foreground, background);
  return {
    ratio,
    aaNormal: ratio >= 4.5 ? "pass" : "fail",
    aaLarge: ratio >= 3 ? "pass" : "fail",
    aaaNormal: ratio >= 7 ? "pass" : "fail",
    aaaLarge: ratio >= 4.5 ? "pass" : "fail",
    uiComponent: ratio >= 3 ? "pass" : "fail",
  };
}

export function isLargeText(fontSizePx: number, fontWeight = 400): boolean {
  if (fontSizePx >= 24) {
    return true;
  }
  return fontSizePx >= 18.66 && fontWeight >= 700;
}

export function evaluateTextContrast(
  foreground: string | Rgb255,
  background: string | Rgb255,
  options: { fontSizePx?: number; fontWeight?: number } = {},
): TextContrastEvaluation {
  const result = evaluateContrast(foreground, background);
  const largeText = isLargeText(options.fontSizePx ?? 16, options.fontWeight ?? 400);
  const requiredAa = largeText ? 3 : 4.5;
  const requiredAaa = largeText ? 4.5 : 7;
  return {
    ...result,
    largeText,
    requiredAa,
    requiredAaa,
    aa: result.ratio + Number.EPSILON >= requiredAa ? "pass" : "fail",
    aaa: result.ratio + Number.EPSILON >= requiredAaa ? "pass" : "fail",
  };
}

export function evaluateUiContrast(
  foreground: string | Rgb255,
  background: string | Rgb255,
): UiContrastEvaluation {
  const ratio = contrastRatio(foreground, background);
  return {
    ratio,
    required: 3,
    uiComponent: ratio + Number.EPSILON >= 3 ? "pass" : "fail",
  };
}
