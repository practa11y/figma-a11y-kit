import { describe, expect, it } from "vitest";
import { compositeRgba, flattenOn, hexToRgba, resolveBackdrop } from "../src/checks/paint";
import { runDesignChecks } from "../src/checks/runner";
import { PREVIEW_DOCUMENT } from "../src/fixtures/preview";
import {
  authFailFixture,
  authPassFixture,
  authReviewFixture,
  contrastFailFixture,
  contrastPassFixture,
  contrastReviewFixture,
  contrastTranslucentPassFixture,
  draggingFailFixture,
  draggingPassFixture,
  draggingReviewFixture,
  focusFailFixture,
  focusPassFixture,
  focusReviewFixture,
  headingFailFixture,
  headingPassFixture,
  headingReviewFixture,
  targetFailFixture,
  targetPassFixture,
  targetReviewFixture,
} from "../src/fixtures";
import type { CheckCategory, CheckOutcome, DesignCheckReport } from "../src/checks/types";

function categoryOutcomes(report: DesignCheckReport, category: CheckCategory): CheckOutcome[] {
  return report.findings.filter((finding) => finding.category === category).map((finding) => finding.outcome);
}

function hasOutcome(report: DesignCheckReport, category: CheckCategory, outcome: CheckOutcome): boolean {
  return categoryOutcomes(report, category).includes(outcome);
}

describe("paint compositing", () => {
  it("composites a translucent black scrim over white", () => {
    const composed = compositeRgba(hexToRgba("#000000", 0.5), hexToRgba("#FFFFFF", 1));
    expect(composed.r).toBeCloseTo(127.5, 0);
    expect(composed.a).toBeCloseTo(1, 5);
  });

  it("flattens translucent text onto a solid backdrop", () => {
    const flat = flattenOn(hexToRgba("#000000", 0.5), { r: 255, g: 255, b: 255 });
    expect(flat.r).toBeGreaterThan(100);
    expect(flat.r).toBeLessThan(160);
  });

  it("marks image backdrops as unmeasurable", () => {
    const resolved = resolveBackdrop(
      [
        {
          id: "photo",
          name: "Hero photo",
          type: "RECTANGLE",
          x: 0,
          y: 0,
          width: 100,
          height: 100,
          visible: true,
          opacity: 1,
          fills: [{ kind: "image", visible: true }],
          strokes: [],
          strokeWeight: 0,
          children: [],
        },
      ],
      [],
    );
    expect(resolved.measurable).toBe(false);
  });
});

describe("live design checks · contrast", () => {
  it("passes AA and AAA text plus UI contrast on the passing fixture", () => {
    const report = runDesignChecks(contrastPassFixture);
    expect(hasOutcome(report, "contrast", "fail")).toBe(false);
    expect(hasOutcome(report, "contrast", "pass")).toBe(true);
    expect(report.findings.some((finding) => finding.detail.includes(":1"))).toBe(true);
  });

  it("fails low text and UI contrast", () => {
    const report = runDesignChecks(contrastFailFixture);
    expect(hasOutcome(report, "contrast", "fail")).toBe(true);
  });

  it("asks for review when AAA is missed or the backdrop is a photo", () => {
    const report = runDesignChecks(contrastReviewFixture);
    expect(hasOutcome(report, "contrast", "needs-review")).toBe(true);
  });

  it("composites translucent overlays before measuring text", () => {
    const report = runDesignChecks(contrastTranslucentPassFixture);
    const text = report.findings.find((finding) => finding.nodeId === "contrast-translucent-text");
    expect(text?.outcome).toBe("pass");
    expect(text?.detail).toMatch(/:1/);
  });
});

describe("live design checks · target size", () => {
  it("passes 44×44 targets", () => {
    const report = runDesignChecks(targetPassFixture);
    expect(categoryOutcomes(report, "target-size").every((outcome) => outcome === "pass")).toBe(true);
  });

  it("fails undersized targets that sit too close together", () => {
    const report = runDesignChecks(targetFailFixture);
    expect(hasOutcome(report, "target-size", "fail")).toBe(true);
  });

  it("flags AAA size, spacing, and inline exceptions as needs-review", () => {
    const report = runDesignChecks(targetReviewFixture);
    expect(hasOutcome(report, "target-size", "needs-review")).toBe(true);
  });
});

describe("live design checks · focus", () => {
  it("passes a 3 px focus ring that stays clear of sticky chrome", () => {
    const report = runDesignChecks(focusPassFixture);
    expect(hasOutcome(report, "focus", "fail")).toBe(false);
    expect(hasOutcome(report, "focus", "pass")).toBe(true);
  });

  it("fails missing focus rings and fully obscured fields", () => {
    const report = runDesignChecks(focusFailFixture);
    expect(hasOutcome(report, "focus", "fail")).toBe(true);
  });

  it("asks for review when a ring is thin or sticky chrome partly covers a control", () => {
    const report = runDesignChecks(focusReviewFixture);
    expect(hasOutcome(report, "focus", "needs-review")).toBe(true);
  });
});

describe("live design checks · headings", () => {
  it("passes a sequential outline that starts at H1", () => {
    const report = runDesignChecks(headingPassFixture);
    expect(hasOutcome(report, "headings", "pass")).toBe(true);
    expect(report.headingOutline.map((item) => item.level)).toEqual([1, 2, 3]);
  });

  it("fails missing H1, skipped levels, and empty headings", () => {
    const report = runDesignChecks(headingFailFixture);
    expect(hasOutcome(report, "headings", "fail")).toBe(true);
    expect(report.findings.some((finding) => /skip|H1|no readable text/i.test(finding.detail))).toBe(true);
  });

  it("treats extra H1s and duplicate titles as needs-review", () => {
    const report = runDesignChecks(headingReviewFixture);
    expect(hasOutcome(report, "headings", "needs-review")).toBe(true);
  });
});

describe("live design checks · dragging", () => {
  it("passes when move buttons sit beside a drag handle", () => {
    const report = runDesignChecks(draggingPassFixture);
    expect(hasOutcome(report, "dragging", "pass")).toBe(true);
    expect(hasOutcome(report, "dragging", "fail")).toBe(false);
  });

  it("fails sliders and kanban handles with no single-pointer alternative", () => {
    const report = runDesignChecks(draggingFailFixture);
    expect(hasOutcome(report, "dragging", "fail")).toBe(true);
  });

  it("asks for review on map panning without an explicit alternative", () => {
    const report = runDesignChecks(draggingReviewFixture);
    expect(hasOutcome(report, "dragging", "needs-review")).toBe(true);
  });
});

describe("live design checks · authentication and redundant entry", () => {
  it("passes a password field that notes paste and password-manager support", () => {
    const report = runDesignChecks(authPassFixture);
    expect(hasOutcome(report, "auth", "pass")).toBe(true);
    expect(hasOutcome(report, "auth", "fail")).toBe(false);
  });

  it("fails CAPTCHA puzzles and repeated email fields", () => {
    const report = runDesignChecks(authFailFixture);
    expect(hasOutcome(report, "auth", "fail")).toBe(true);
    expect(report.findings.some((finding) => finding.criterionIds.includes("3.3.8"))).toBe(true);
    expect(report.findings.some((finding) => finding.criterionIds.includes("3.3.7"))).toBe(true);
  });

  it("asks for review when paste support or picture matching is unconfirmed", () => {
    const report = runDesignChecks(authReviewFixture);
    expect(hasOutcome(report, "auth", "needs-review")).toBe(true);
  });
});

describe("unified runner", () => {
  it("groups findings and counts pass, fail, and needs-review", () => {
    const report = runDesignChecks(contrastFailFixture);
    expect(report.counts.fail).toBe(report.groups.fail.length);
    expect(report.counts.pass).toBe(report.groups.pass.length);
    expect(report.counts.needsReview).toBe(report.groups.needsReview.length);
    expect(report.findings.length).toBeGreaterThan(0);
    expect(new Set(report.findings.map((finding) => finding.category)).size).toBe(6);
  });

  it("does not treat a nested focus ring as a 1:1 UI contrast failure against its parent button", () => {
    const report = runDesignChecks(PREVIEW_DOCUMENT);
    expect(report.findings.some((finding) => finding.nodeName === "Focus ring" && finding.category === "contrast")).toBe(
      false,
    );
  });
});
