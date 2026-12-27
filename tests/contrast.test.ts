import { describe, expect, it } from "vitest";
import { apcaLc } from "../src/rules/apca";
import {
  contrastRatio,
  evaluateContrast,
  evaluateTextContrast,
  evaluateUiContrast,
  isLargeText,
  parseHex,
  relativeLuminance,
} from "../src/rules/contrast";
import { verifyAllThemes } from "../src/tokens/verify";

describe("WCAG contrast math", () => {
  it("computes the canonical black-on-white ratio", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
  });

  it("treats contrast as symmetric", () => {
    expect(contrastRatio("#0C5F5A", "#FFFFFF")).toBeCloseTo(contrastRatio("#FFFFFF", "#0C5F5A"), 8);
  });

  it("matches the WCAG AA threshold example around #767676", () => {
    expect(contrastRatio("#767676", "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeLessThan(4.54);
  });

  it("evaluates AA and AAA gates", () => {
    const result = evaluateContrast("#10202B", "#FFFFFF");
    expect(result.aaNormal).toBe("pass");
    expect(result.aaaNormal).toBe("pass");
    expect(evaluateContrast("#8AA0AE", "#FFFFFF").aaNormal).toBe("fail");
  });

  it("classifies large text and applies the matching AA/AAA gates", () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(18.66, 700)).toBe(true);
    expect(isLargeText(16, 700)).toBe(false);
    const large = evaluateTextContrast("#767676", "#FFFFFF", { fontSizePx: 24 });
    expect(large.largeText).toBe(true);
    expect(large.aa).toBe("pass");
    const ui = evaluateUiContrast("#0C5F5A", "#FFFFFF");
    expect(ui.uiComponent).toBe("pass");
  });

  it("parses hex and rejects invalid colours", () => {
    expect(parseHex("#0C5F5A")).toEqual({ r: 12, g: 95, b: 90 });
    expect(() => parseHex("teal")).toThrow(/hex/i);
  });

  it("returns 0 luminance for black and 1 for white", () => {
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 5);
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 5);
  });
});

describe("APCA advisory score", () => {
  it("returns a large positive Lc for dark text on white", () => {
    expect(apcaLc("#000000", "#FFFFFF")).toBeGreaterThan(90);
  });

  it("returns a negative Lc for light text on black", () => {
    expect(apcaLc("#FFFFFF", "#000000")).toBeLessThan(-90);
  });

  it("returns 0 when colours are identical", () => {
    expect(apcaLc("#0C5F5A", "#0C5F5A")).toBe(0);
  });
});

describe("Practa11y token contrast", () => {
  it("meets WCAG 2.2 AA text and UI contrast in every theme", () => {
    const failures = verifyAllThemes().filter((check) => !check.pass);
    expect(failures).toEqual([]);
  });
});
