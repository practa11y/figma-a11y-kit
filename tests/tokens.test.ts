import { describe, expect, it } from "vitest";
import { allThemeCss } from "../src/tokens/css";
import { hexToRgb01, themeToFigmaTokens } from "../src/tokens/palette";

describe("token exports", () => {
  it("converts hex colours to Figma 0..1 RGB", () => {
    expect(hexToRgb01("#FFFFFF")).toEqual({ r: 1, g: 1, b: 1 });
    expect(hexToRgb01("#000000")).toEqual({ r: 0, g: 0, b: 0 });
  });

  it("exports every theme token as Figma RGB", () => {
    const tokens = themeToFigmaTokens("light");
    expect(tokens.primary.r).toBeGreaterThan(0);
    expect(tokens.primary.r).toBeLessThan(1);
  });

  it("emits CSS custom properties for all three themes", () => {
    const css = allThemeCss();
    expect(css).toContain("--p11y-primary");
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain('[data-theme="high-contrast"]');
  });
});
