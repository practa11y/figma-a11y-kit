import { describe, expect, it } from "vitest";
import { PREVIEW_DOCUMENT } from "../src/fixtures/preview";
import { runDesignChecks } from "../src/checks/runner";
import {
  chooseAccessibilityCategory,
  isPracta11yAnnotation,
  mergeAnnotations,
  planNativeAnnotations,
  rebuildAnnotation,
  stalePracta11yNodeIds,
} from "../src/handoff/annotations";

describe("native Dev Mode annotation logic", () => {
  it("prefers an existing Accessibility category, then a Practa11y category", () => {
    expect(
      chooseAccessibilityCategory([
        { id: "dev", label: "Development" },
        { id: "a11y", label: "Accessibility", isPreset: true },
      ]),
    ).toEqual({ id: "a11y", label: "Accessibility", source: "preset-accessibility" });

    expect(chooseAccessibilityCategory([{ id: "custom", label: "Practa11y Accessibility" }])).toEqual({
      id: "custom",
      label: "Practa11y Accessibility",
      source: "existing-practa11y",
    });

    expect(chooseAccessibilityCategory([{ id: "dev", label: "Development" }]).source).toBe("none");
  });

  it("rebuilds annotations without the empty labelMarkdown read-back field", () => {
    expect(
      rebuildAnnotation({
        label: "Keep me",
        labelMarkdown: "",
        categoryId: "dev",
      }),
    ).toEqual({ label: "Keep me", categoryId: "dev" });
  });

  it("updates Practa11y notes in place and keeps other annotations", () => {
    const existing = [
      { label: "Keep this engineering note", labelMarkdown: "", categoryId: "dev" },
      { label: "Practa11y accessibility handoff\nOld copy", labelMarkdown: "", categoryId: "a11y" },
    ];
    const merged = mergeAnnotations(existing, "Practa11y accessibility handoff\n\n**Role:** heading", "a11y");
    expect(merged).toHaveLength(2);
    expect(merged[0]).toEqual({ label: "Keep this engineering note", categoryId: "dev" });
    expect(merged[1]?.labelMarkdown).toContain("Role:");
    expect(merged.filter((item) => isPracta11yAnnotation(item))).toHaveLength(1);

    const again = mergeAnnotations(
      merged.map((item) => {
        const rebuilt: { label?: string; labelMarkdown?: string; categoryId?: string } = {
          labelMarkdown: "",
        };
        const text = item.label ?? item.labelMarkdown;
        if (text) {
          rebuilt.label = text;
        }
        if (item.categoryId) {
          rebuilt.categoryId = item.categoryId;
        }
        return rebuilt;
      }),
      "Practa11y accessibility handoff\n\n**Role:** heading",
      "a11y",
    );
    expect(again.filter((item) => (item.labelMarkdown ?? item.label ?? "").startsWith("Practa11y"))).toHaveLength(1);
  });

  it("plans annotations for the frame, headings, and interactive controls", () => {
    const report = runDesignChecks(PREVIEW_DOCUMENT);
    const drafts = planNativeAnnotations(PREVIEW_DOCUMENT, report);
    expect(drafts[0]?.nodeId).toBe(PREVIEW_DOCUMENT.id);
    expect(drafts.some((draft) => draft.nodeId === "preview-title")).toBe(true);
    expect(drafts.some((draft) => draft.nodeId === "preview-pay")).toBe(true);
    expect(drafts.every((draft) => draft.labelMarkdown.startsWith("Practa11y"))).toBe(true);
    expect(drafts.find((draft) => draft.nodeId === "preview-title")?.labelMarkdown).toMatch(/Heading/);
    expect(drafts.some((draft) => draft.labelMarkdown.includes("Open issues") || draft.labelMarkdown.includes("1."))).toBe(
      true,
    );
  });

  it("clears stale Practa11y annotations that are no longer planned", () => {
    const drafts = planNativeAnnotations(PREVIEW_DOCUMENT);
    expect(stalePracta11yNodeIds(["preview-title", "gone-node"], drafts)).toEqual(["gone-node"]);
  });
});
