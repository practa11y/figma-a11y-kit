import { parseHex, type Rgb255 } from "../rules/contrast";
import type { DesignNode, DesignPaint, Rgba255 } from "./types";

export const PAGE_WHITE: Rgb255 = { r: 255, g: 255, b: 255 };

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 1;
  }
  return Math.min(1, Math.max(0, value));
}

export function hexToRgba(hex: string, alpha = 1): Rgba255 {
  const rgb = parseHex(hex);
  return { r: rgb.r, g: rgb.g, b: rgb.b, a: clamp01(alpha) };
}

export function rgbToHex(color: Rgb255): string {
  const toByte = (value: number) =>
    Math.round(Math.min(255, Math.max(0, value)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(color.r)}${toByte(color.g)}${toByte(color.b)}`;
}

export function solidPaint(hex: string, alpha = 1): DesignPaint {
  return { kind: "solid", color: hexToRgba(hex, alpha), visible: true };
}

export function compositeRgba(foreground: Rgba255, background: Rgba255): Rgba255 {
  const fgA = clamp01(foreground.a);
  const bgA = clamp01(background.a);
  const outA = fgA + bgA * (1 - fgA);
  if (outA <= 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const blend = (fg: number, bg: number) => (fg * fgA + bg * bgA * (1 - fgA)) / outA;
  return {
    r: blend(foreground.r, background.r),
    g: blend(foreground.g, background.g),
    b: blend(foreground.b, background.b),
    a: outA,
  };
}

export function flattenOn(color: Rgba255, backdrop: Rgb255): Rgb255 {
  const composed = compositeRgba(color, { r: backdrop.r, g: backdrop.g, b: backdrop.b, a: 1 });
  return { r: composed.r, g: composed.g, b: composed.b };
}

export function visibleSolid(paints: DesignPaint[]): DesignPaint | undefined {
  return [...paints].reverse().find((paint) => paint.visible !== false && paint.kind === "solid" && paint.color);
}

export function hasUnmeasurablePaint(paints: DesignPaint[]): boolean {
  return paints.some(
    (paint) => paint.visible !== false && (paint.kind === "gradient" || paint.kind === "image" || paint.kind === "unknown"),
  );
}

export function paintWithNodeOpacity(paint: DesignPaint, opacity: number): Rgba255 | undefined {
  if (!paint.color) {
    return undefined;
  }
  return {
    r: paint.color.r,
    g: paint.color.g,
    b: paint.color.b,
    a: clamp01(paint.color.a) * clamp01(opacity),
  };
}

export type ResolvedBackdrop = {
  color: Rgb255;
  measurable: boolean;
  reason?: string;
};

export function resolveBackdrop(
  ancestors: DesignNode[],
  documentFills: DesignPaint[],
  fallback: Rgb255 = PAGE_WHITE,
): ResolvedBackdrop {
  let current: Rgba255 = { r: fallback.r, g: fallback.g, b: fallback.b, a: 1 };
  let measurable = true;
  let reason: string | undefined;

  const stack: Array<{ fills: DesignPaint[]; opacity: number; name: string }> = [
    { fills: documentFills, opacity: 1, name: "document" },
    ...ancestors.map((node) => ({ fills: node.fills, opacity: node.opacity, name: node.name })),
  ];

  for (const layer of stack) {
    if (hasUnmeasurablePaint(layer.fills)) {
      measurable = false;
      reason = `${layer.name} uses a gradient, image, or mixed fill.`;
    }
    const solid = visibleSolid(layer.fills);
    if (!solid) {
      continue;
    }
    const rgba = paintWithNodeOpacity(solid, layer.opacity);
    if (!rgba) {
      continue;
    }
    current = compositeRgba(rgba, current);
  }

  return {
    color: { r: current.r, g: current.g, b: current.b },
    measurable,
    ...(reason ? { reason } : {}),
  };
}

export function isLargeText(fontSizePx: number, fontWeight = 400): boolean {
  if (fontSizePx >= 24) {
    return true;
  }
  return fontSizePx >= 18.66 && fontWeight >= 700;
}
