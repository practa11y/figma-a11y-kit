import { describe, expect, it } from "vitest";
import { walkNodes } from "../src/checks/tree";
import { KIT_CATALOG, searchKit } from "../src/kit/catalog";
import { generateKitComponent } from "../src/kit/generate";
import { PATTERN_IDS } from "../src/kit/patterns";
import { getPatternSpec } from "../src/kit/specs";
import { stampsFor } from "../src/kit/stamps";
import {
  deserializeMessage,
  isUiToPluginMessage,
  serializeMessage,
} from "../src/shared/messages";

function treeText(id: string, variant?: string): string {
  const generated = generateKitComponent(id, variant ? { variant } : {});
  return walkNodes(generated.node.children)
    .map((visit) => `${visit.node.name} ${visit.node.characters ?? ""} ${visit.node.notes ?? ""}`)
    .join("\n");
}

describe("Phase 4 pattern kit", () => {
  it("gives every pattern a handoff spec with role, focus, keyboard, and ARIA notes", () => {
    for (const id of PATTERN_IDS) {
      const spec = getPatternSpec(id);
      expect(spec, id).toBeDefined();
      expect(spec?.role.length).toBeGreaterThan(0);
      expect(spec?.focus.length).toBeGreaterThan(0);
      expect(spec?.keyboard.length).toBeGreaterThan(0);
      expect(spec?.aria.length).toBeGreaterThan(0);
      const generated = generateKitComponent(id);
      expect(generated.spec?.role).toBe(spec?.role);
      expect(generated.node.notes).toMatch(/Role:/);
    }
  });

  it("documents dialog, tabs, accordion, combobox, live region, and notice behaviour", () => {
    expect(treeText("dialog", "open")).toMatch(/aria-modal="true"/);
    expect(treeText("dialog", "open")).toMatch(/Escape/);
    expect(treeText("dialog", "alert")).toMatch(/alertdialog/);
    expect(treeText("combobox", "expanded")).toMatch(/role="combobox"/);
    expect(treeText("combobox", "expanded")).toMatch(/listbox/);
    expect(treeText("combobox", "no-results")).toMatch(/No offices match/);
    expect(treeText("tabs", "overview")).toMatch(/role="tablist"/);
    expect(treeText("tabs", "history")).toMatch(/aria-selected="true"/);
    expect(treeText("accordion", "expanded")).toMatch(/aria-expanded="true"/);
    expect(treeText("disclosure", "closed")).toMatch(/aria-expanded="false"/);
    expect(treeText("tooltip", "visible")).toMatch(/role="tooltip"/);
    expect(treeText("popover", "open")).toMatch(/Non-modal popover/);
    expect(treeText("live-announcement", "polite")).toMatch(/aria-live="polite"/);
    expect(treeText("live-announcement", "assertive")).toMatch(/aria-live="assertive"/);
    expect(treeText("page-notice", "error")).toMatch(/role="alert"/);
    expect(treeText("sortable-table", "sorted")).toMatch(/aria-sort="ascending"/);
    expect(treeText("sortable-table", "reorder")).toMatch(/Move up/);
    expect(treeText("sortable-table", "reorder")).toMatch(/Move down/);
    expect(treeText("task-list", "mixed")).toMatch(/In progress/);
    expect(treeText("summary-list", "with-actions")).toMatch(/Change name/);
    expect(treeText("exit-safety", "timeout")).toMatch(/session ends soon/i);
  });

  it("keeps live announcements and page notices free of sticky chrome names", () => {
    for (const id of ["live-announcement", "page-notice"] as const) {
      const generated = generateKitComponent(id);
      const names = [
        generated.node.name,
        generated.node.notes ?? "",
        ...walkNodes(generated.node.children).map(
          (visit) => `${visit.node.name} ${visit.node.notes ?? ""} ${visit.node.characters ?? ""}`,
        ),
      ].join(" ");
      expect(names).not.toMatch(/\b(toast|banner|snackbar|sticky)\b/i);
    }
  });

  it("creates annotation stamps for every pattern", () => {
    for (const item of KIT_CATALOG.filter((entry) => PATTERN_IDS.includes(entry.id))) {
      const stamps = stampsFor(item.id, item.defaultVariant);
      expect(stamps.length, item.id).toBeGreaterThan(0);
      expect(generateKitComponent(item.id, { includeStamps: true }).stamps.length).toBeGreaterThan(0);
    }
  });

  it("finds patterns by keyword and category", () => {
    expect(searchKit("toast", "all").map((item) => item.id)).toEqual(["live-announcement"]);
    expect(searchKit("timeout", "safety").map((item) => item.id)).toEqual(["exit-safety"]);
    expect(searchKit("", "content").map((item) => item.id)).toEqual(["task-list", "summary-list"]);
  });

  it("round-trips a pattern insertion message", () => {
    const message = {
      type: "insert-kit-component" as const,
      payload: {
        componentId: "dialog" as const,
        variant: "alert",
        includeStamps: true,
        theme: "dark" as const,
      },
    };
    expect(isUiToPluginMessage(message)).toBe(true);
    expect(deserializeMessage(serializeMessage(message))).toEqual(message);
  });
});
