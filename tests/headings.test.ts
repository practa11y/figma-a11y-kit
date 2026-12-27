import { describe, expect, it } from "vitest";
import { auditHeadingOutline, parseHeadingLevel, validateHeadingOrder } from "../src/rules/headings";

describe("heading order validator", () => {
  it("accepts a sequential outline that starts at H1", () => {
    const result = validateHeadingOrder(["H1", "H2", "H2", "H3"]);
    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("detects a missing H1", () => {
    const result = validateHeadingOrder(["H2", "H3"]);
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.kind === "missing-h1")).toBe(true);
  });

  it("detects a skipped level", () => {
    const result = validateHeadingOrder(["H1", "H3"]);
    expect(result.issues.some((issue) => issue.kind === "skipped-level")).toBe(true);
  });

  it("flags an empty outline", () => {
    expect(validateHeadingOrder([]).valid).toBe(false);
  });

  it("parses heading labels", () => {
    expect(parseHeadingLevel("h4")).toBe(4);
    expect(parseHeadingLevel(7)).toBeNull();
  });

  it("audits empty, duplicate, and extra H1 headings", () => {
    const audit = auditHeadingOutline([
      { level: "H1", text: "Appointments" },
      { level: "H1", text: "Appointments" },
      { level: "H2", text: "" },
    ]);
    expect(audit.issues.some((issue) => issue.kind === "multiple-h1")).toBe(true);
    expect(audit.issues.some((issue) => issue.kind === "duplicate-heading")).toBe(true);
    expect(audit.issues.some((issue) => issue.kind === "empty-heading")).toBe(true);
    expect(audit.fixes.length).toBeGreaterThan(0);
  });
});
