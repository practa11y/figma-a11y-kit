import { describe, expect, it } from "vitest";
import { nextFocusIndex, placeWithoutOverlap } from "../src/annotations/layout";
import { buildStampSpec } from "../src/annotations/specs";

describe("stamp spec generation", () => {
  it("builds a landmark region pin", () => {
    const spec = buildStampSpec({ kind: "landmark", role: "nav", label: "Primary" });
    expect(spec.kind).toBe("landmark");
    expect(spec.rows.some((row) => row.value === "nav")).toBe(true);
    expect(spec.name).toContain("Region");
  });

  it("flags a heading skip in the stamp body", () => {
    const spec = buildStampSpec({
      kind: "heading",
      level: "H3",
      text: "Payment",
      outline: ["H1", "H3"],
    });
    expect(spec.pill?.text).toMatch(/review/i);
    expect(spec.body).toMatch(/skips/i);
  });

  it("auto-increments focus numbers from existing stamp names", () => {
    expect(nextFocusIndex(["Practa11y / Focus 1", "Practa11y / Focus 2"])).toBe(3);
    const spec = buildStampSpec(
      { kind: "focus", keyNote: "Enter", note: "Submit" },
      { nextFocusIndex: 1, existingFocusNames: ["Practa11y / Focus 4"] },
    );
    expect(spec.title).toBe("Focus 5");
  });

  it("records speech, media, target, and contrast details", () => {
    expect(
      buildStampSpec({
        kind: "speech",
        accessibleName: "Pay now",
        role: "button",
        state: "enabled",
        live: "off",
      }).rows,
    ).toHaveLength(4);

    expect(
      buildStampSpec({
        kind: "media",
        mediaKind: "decorative",
        altText: "",
      }).body,
    ).toMatch(/decorative/i);

    const target = buildStampSpec({
      kind: "target",
      width: 20,
      height: 20,
      draggingAlternative: "Use the Move up button",
    });
    expect(target.pill?.text).toBe("AA fail");

    const contrast = buildStampSpec({
      kind: "contrast",
      foreground: "#10202B",
      background: "#FFFFFF",
      sampleLabel: "Body",
    });
    expect(contrast.pill?.text).toBe("AA pass");
    expect(contrast.title).toMatch(/:1$/);
  });
});

describe("non-overlapping placement", () => {
  it("moves a stamp below an occupied box", () => {
    const placed = placeWithoutOverlap(
      { x: 0, y: 0, width: 100, height: 40 },
      [{ x: 0, y: 0, width: 100, height: 40 }],
    );
    expect(placed.y).toBeGreaterThan(40);
  });
});
