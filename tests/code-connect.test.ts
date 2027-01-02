import { describe, expect, it } from "vitest";
import { KIT_CATALOG } from "../src/kit/catalog";
import {
  ACCESSIBLE_COMPONENTS_PACKAGE,
  CODE_CONNECT_MAPPINGS,
  getCodeConnectMapping,
  inferKitComponentId,
  mappingCoverage,
} from "../src/code-connect/mapping";
import { OPEN_P_SVG } from "../src/brand/open-p";

describe("Code Connect mapping", () => {
  it("maps every kit component and does not claim an npm publish", () => {
    const coverage = mappingCoverage();
    expect(coverage.missing).toEqual([]);
    expect(coverage.mapped).toBe(KIT_CATALOG.length);
    expect(CODE_CONNECT_MAPPINGS.every((item) => item.publishedOnNpm === false)).toBe(true);
    expect(CODE_CONNECT_MAPPINGS.every((item) => item.importPath === ACCESSIBLE_COMPONENTS_PACKAGE)).toBe(true);
    expect(getCodeConnectMapping("dialog")?.exportName).toBe("Dialog");
    expect(getCodeConnectMapping("skip-link")?.snippet).toContain("SkipLink");
    expect(getCodeConnectMapping("button")?.notes).toMatch(/does not export a Button/);
  });

  it("infers a kit component from a generated frame name", () => {
    expect(inferKitComponentId("Text input")).toBe("text-input");
    expect(inferKitComponentId("Practa11y / Text input / default")).toBe("text-input");
    expect(inferKitComponentId("Dialog", "dialog")).toBe("dialog");
  });
});

describe("Practa11y open-P mark", () => {
  it("uses the open-P geometry and not a check mark", () => {
    expect(OPEN_P_SVG).toContain("#011D44");
    expect(OPEN_P_SVG).toContain("#00CDC2");
    expect(OPEN_P_SVG).toContain("M83 26.5 H124");
    expect(OPEN_P_SVG).not.toMatch(/L15 19\.5 L21 12\.5/);
    expect(OPEN_P_SVG).not.toMatch(/check/i);
  });
});
