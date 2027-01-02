import { describe, expect, it } from "vitest";
import { PREVIEW_DOCUMENT } from "../src/fixtures/preview";
import { generateKitComponent } from "../src/kit/generate";
import { escapeCsvField, JIRA_CSV_HEADERS, renderJiraCsv } from "../src/handoff/csv";
import { renderJson } from "../src/handoff/json";
import { renderMarkdown } from "../src/handoff/markdown";
import { HANDOFF_JSON_SCHEMA } from "../src/handoff/schema";
import { buildHandoffBundle, buildFrameSpec } from "../src/handoff/spec";
import { HANDOFF_SCHEMA_VERSION } from "../src/handoff/types";

describe("developer handoff export", () => {
  const bundle = buildHandoffBundle([PREVIEW_DOCUMENT]);
  const frame = bundle.frames[0];

  it("builds one spec per frame with headings, names, and open issues", () => {
    expect(bundle.schemaVersion).toBe(HANDOFF_SCHEMA_VERSION);
    expect(bundle.frames).toHaveLength(1);
    expect(frame?.name).toBe("Checkout · Desktop");
    expect(frame?.headings.some((item) => item.level === 1 && item.text.includes("Order summary"))).toBe(true);
    expect(frame?.headings.some((item) => item.level === 3)).toBe(true);
    expect(frame?.accessibleNames.some((item) => item.accessibleName === "Pay now button" || item.name.includes("Pay now"))).toBe(
      true,
    );
    expect(frame?.focusOrder.length).toBeGreaterThan(0);
    expect(frame?.readingOrder.length).toBeGreaterThan(0);
    expect(frame?.issues.length).toBeGreaterThan(0);
    expect(frame?.issues.every((issue) => issue.outcome === "fail" || issue.outcome === "needs-review")).toBe(true);
  });

  it("keys JSON records by node id and WCAG 2.2 criterion", () => {
    expect(frame).toBeDefined();
    if (!frame) {
      return;
    }
    expect(frame.nodes["preview-title"]?.headingLevel).toBe(1);
    expect(frame.nodes["preview-pay"]?.id).toBe("preview-pay");
    const criterionIds = Object.keys(frame.criteria);
    expect(criterionIds.length).toBeGreaterThan(0);
    expect(criterionIds.every((id) => /^\d+\.\d+\.\d+$/.test(id))).toBe(true);
    const parsed = JSON.parse(renderJson(bundle)) as {
      schemaVersion: string;
      frames: Array<{ nodes: Record<string, unknown>; criteria: Record<string, unknown> }>;
      schemaDocument: { $id: string };
    };
    expect(parsed.schemaVersion).toBe("1.0.0");
    expect(parsed.frames[0]?.nodes["preview-title"]).toBeTruthy();
    expect(parsed.schemaDocument.$id).toBe(HANDOFF_JSON_SCHEMA.$id);
  });

  it("renders Markdown with the required handoff sections", () => {
    const markdown = renderMarkdown(bundle);
    expect(markdown).toContain("# Checkout · Desktop");
    expect(markdown).toContain("## Headings");
    expect(markdown).toContain("## Landmarks");
    expect(markdown).toContain("## Reading order");
    expect(markdown).toContain("## Focus order");
    expect(markdown).toContain("## Accessible names");
    expect(markdown).toContain("## States");
    expect(markdown).toContain("## Keyboard map");
    expect(markdown).toContain("## Open issues");
    expect(markdown).toMatch(/H1/);
  });

  it("exports one Jira CSV row per unresolved issue with escaped fields", () => {
    const csv = renderJiraCsv(bundle);
    const lines = csv.trim().split("\r\n");
    expect(lines[0]).toBe(JIRA_CSV_HEADERS.join(","));
    expect(lines.length).toBe((frame?.issues.length ?? 0) + 1);
    expect(csv).toContain("Suggested Fix");
    expect(csv).toContain("Checkout · Desktop");
  });

  it("escapes commas, quotes, and newlines for Jira import", () => {
    expect(escapeCsvField("plain")).toBe("plain");
    expect(escapeCsvField('Pay, "now"')).toBe('"Pay, ""now"""');
    expect(escapeCsvField("line\nbreak")).toBe('"line\nbreak"');
  });

  it("includes kit component identity when a generated frame is exported", () => {
    const generated = generateKitComponent("dialog", { variant: "open", theme: "light" });
    const spec = buildFrameSpec(generated.document);
    expect(spec.nodes[generated.node.id]?.kitComponentId).toBe("dialog");
    expect(spec.keyboard.length).toBeGreaterThan(0);
  });
});
