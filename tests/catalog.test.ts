import { describe, expect, it } from "vitest";
import {
  DEEP_DESIGN_IDS,
  NEW_WCAG_22_IDS,
  WCAG_22_CATALOG,
  catalogStats,
  getCriterion,
  searchCatalog,
} from "../src/rules/catalog";

describe("WCAG 2.2 catalog integrity", () => {
  it("contains the complete active WCAG 2.2 set", () => {
    const stats = catalogStats();
    expect(stats.total).toBe(86);
    expect(stats.a).toBe(31);
    expect(stats.aa).toBe(24);
    expect(stats.aaa).toBe(31);
    expect(stats.newInWcag22).toBe(9);
  });

  it("uses unique ids and omits obsolete 4.1.1", () => {
    const ids = WCAG_22_CATALOG.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain("4.1.1");
  });

  it("gives extra designer depth to the nine new 2.2 criteria", () => {
    for (const id of NEW_WCAG_22_IDS) {
      const item = getCriterion(id);
      expect(item?.newInWcag22).toBe(true);
      expect(item?.designerChecks.length).toBeGreaterThanOrEqual(3);
      expect(item?.designerSummary.length).toBeGreaterThan(80);
    }
  });

  it("covers the core design-time criteria", () => {
    for (const id of DEEP_DESIGN_IDS) {
      expect(getCriterion(id)).toBeDefined();
    }
  });

  it("searches by id, title, and designer language", () => {
    expect(searchCatalog("2.5.8").map((item) => item.id)).toContain("2.5.8");
    expect(searchCatalog("dragging").some((item) => item.id === "2.5.7")).toBe(true);
    expect(searchCatalog("", "A").every((item) => item.level === "A")).toBe(true);
  });
});
