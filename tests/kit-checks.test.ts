import { describe, expect, it } from "vitest";
import { runDesignChecks } from "../src/checks/runner";
import { walkNodes } from "../src/checks/tree";
import { KIT_CATALOG } from "../src/kit/catalog";
import { generateAllKitVariants, generateKitComponent } from "../src/kit/generate";
import { contrastRatio } from "../src/rules/contrast";
import type { ThemeName } from "../src/tokens/palette";

describe("Kit library · Phase 2 live checks", () => {
  it("reports zero errors for every form, navigation, and pattern variant", () => {
    const themes: ThemeName[] = ["light", "dark", "high-contrast"];
    for (const theme of themes) {
      const generated = generateAllKitVariants(theme);
      expect(generated.length).toBeGreaterThan(50);
      for (const item of generated) {
        const report = runDesignChecks(item.document);
        const problems = [...report.groups.fail, ...report.groups.needsReview].map(
          (finding) => `${finding.outcome} ${finding.category}: ${finding.title} · ${finding.detail}`,
        );
        expect(problems, `${theme} ${item.id} / ${item.variant}`).toEqual([]);
      }
    }
  });

  it("keeps AAA text contrast and 44 px targets on the default text input", () => {
    const generated = generateKitComponent("text-input");
    const report = runDesignChecks(generated.document);
    expect(report.counts.fail).toBe(0);
    expect(report.findings.filter((finding) => finding.category === "contrast" && finding.outcome === "needs-review")).toEqual(
      [],
    );

    const field = walkNodes(generated.node.children)
      .map((visit) => visit.node)
      .find((node) => node.name === "Account identifier field");
    expect(field?.height).toBeGreaterThanOrEqual(44);
    expect(field?.children.some((child) => child.name === "Focus ring" && child.strokeWeight >= 3)).toBe(true);
  });

  it("documents paste support on the password component so authentication checks pass", () => {
    const report = runDesignChecks(generateKitComponent("password-input").document);
    expect(report.groups.fail).toEqual([]);
    expect(report.findings.some((finding) => finding.category === "auth" && finding.outcome === "pass")).toBe(true);
  });

  it("keeps primary button label contrast at AAA", () => {
    expect(contrastRatio("#FFFFFF", "#0C5F5A")).toBeGreaterThanOrEqual(7);
    const report = runDesignChecks(generateKitComponent("button", { variant: "primary" }).document);
    expect(report.counts.fail).toBe(0);
  });

  it("covers every catalog id in the generated set", () => {
    const ids = new Set(generateAllKitVariants().map((item) => item.id));
    for (const item of KIT_CATALOG) {
      expect(ids.has(item.id)).toBe(true);
    }
  });
});
