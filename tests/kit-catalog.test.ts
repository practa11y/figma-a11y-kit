import { describe, expect, it } from "vitest";
import { KIT_CATALOG, getKitItem, searchKit } from "../src/kit/catalog";
import { generateAllKitVariants, generateKitComponent } from "../src/kit/generate";
import { walkNodes } from "../src/checks/tree";
import { stampsFor } from "../src/kit/stamps";
import { KIT_TARGET } from "../src/kit/tokens";

const REQUIRED_FORMS = [
  "text-input",
  "textarea",
  "select",
  "checkbox-group",
  "radio-group",
  "date-input",
  "character-count",
  "error-summary",
  "hint-text",
  "password-input",
  "file-upload",
  "button",
];

const REQUIRED_NAV = ["skip-link", "header-nav", "breadcrumbs", "pagination", "side-nav", "footer", "back-link"];

const REQUIRED_PATTERNS = [
  "dialog",
  "combobox",
  "tabs",
  "tooltip",
  "popover",
  "live-announcement",
  "page-notice",
  "sortable-table",
  "accordion",
  "disclosure",
  "task-list",
  "summary-list",
  "exit-safety",
];

describe("Practa11y kit catalog", () => {
  it("lists every Phase 3 form and navigation component", () => {
    const ids = KIT_CATALOG.map((item) => item.id);
    for (const id of [...REQUIRED_FORMS, ...REQUIRED_NAV]) {
      expect(ids).toContain(id);
    }
    expect(KIT_CATALOG.filter((item) => item.category === "forms")).toHaveLength(REQUIRED_FORMS.length);
    expect(KIT_CATALOG.filter((item) => item.category === "navigation")).toHaveLength(REQUIRED_NAV.length);
  });

  it("lists every Phase 4 interactive and disclosure pattern", () => {
    const ids = KIT_CATALOG.map((item) => item.id);
    for (const id of REQUIRED_PATTERNS) {
      expect(ids).toContain(id);
    }
    expect(KIT_CATALOG.filter((item) => item.category === "interactive")).toHaveLength(8);
    expect(KIT_CATALOG.filter((item) => item.category === "disclosure")).toHaveLength(2);
    expect(KIT_CATALOG.filter((item) => item.category === "content")).toHaveLength(2);
    expect(KIT_CATALOG.filter((item) => item.category === "safety")).toHaveLength(1);
  });

  it("filters by category and search text", () => {
    expect(searchKit("", "forms").every((item) => item.category === "forms")).toBe(true);
    expect(searchKit("pagination", "all").map((item) => item.id)).toEqual(["pagination"]);
    expect(searchKit("fieldset", "forms").map((item) => item.id)).toEqual(["checkbox-group", "radio-group"]);
    expect(searchKit("dialog", "interactive").map((item) => item.id)).toEqual(["dialog"]);
    expect(searchKit("accordion", "disclosure").map((item) => item.id)).toEqual(["accordion"]);
    expect(searchKit("no-such-component", "all")).toHaveLength(0);
  });

  it("exposes text input states and button variants", () => {
    expect(getKitItem("text-input")?.variants.map((variant) => variant.id)).toEqual([
      "default",
      "focus",
      "error",
      "disabled",
      "read-only",
    ]);
    expect(getKitItem("button")?.variants.map((variant) => variant.id)).toEqual([
      "primary",
      "secondary",
      "destructive",
      "ghost",
      "disabled",
      "loading",
      "icon",
    ]);
  });
});

describe("Practa11y kit generation", () => {
  it("builds a named component frame with an H1 and kit tokens", () => {
    const generated = generateKitComponent("text-input", { variant: "error" });
    expect(generated.node.name).toContain("Text input");
    expect(generated.node.children.some((child) => child.headingLevel === 1)).toBe(true);
    expect(generated.variant).toBe("error");
    expect(generated.document.children.length).toBeGreaterThan(0);
  });

  it("falls back to the default variant when the requested state is unknown", () => {
    expect(generateKitComponent("password-input", { variant: "missing" }).variant).toBe("hidden");
  });

  it("creates annotation stamps for landmarks, speech, and target size", () => {
    const stamps = stampsFor("password-input", "hidden");
    expect(stamps.some((stamp) => stamp.kind === "landmark")).toBe(true);
    expect(stamps.some((stamp) => stamp.kind === "speech")).toBe(true);
    const generated = generateKitComponent("skip-link", { includeStamps: true });
    expect(generated.stamps.length).toBeGreaterThan(0);
    expect(generateKitComponent("skip-link", { includeStamps: false }).stamps).toHaveLength(0);
  });

  it("uses 44 px enhanced targets as the kit default", () => {
    expect(KIT_TARGET).toBe(44);
    const generated = generateKitComponent("button", { variant: "icon" });
    const icon = generated.node.children.find((child) => /icon button/i.test(child.name));
    expect(icon?.width).toBeGreaterThanOrEqual(44);
    expect(icon?.height).toBeGreaterThanOrEqual(44);
  });

  it("generates every catalog variant", () => {
    const all = generateAllKitVariants();
    const expected = KIT_CATALOG.reduce((count, item) => count + item.variants.length, 0);
    expect(all).toHaveLength(expected);
  });

  it("keeps required form and navigation semantics in the generated trees", () => {
    const textOf = (id: string, variant?: string) => {
      const generated = generateKitComponent(id, variant ? { variant } : {});
      return walkNodes(generated.node.children)
        .map((visit) => `${visit.node.name} ${visit.node.characters ?? ""} ${visit.node.notes ?? ""}`)
        .join("\n");
    };

    expect(textOf("checkbox-group")).toMatch(/fieldset/i);
    expect(textOf("checkbox-group")).toMatch(/legend/i);
    expect(textOf("radio-group")).toMatch(/legend/i);
    expect(textOf("date-input", "error")).toMatch(/Day/);
    expect(textOf("date-input", "error")).toMatch(/Month/);
    expect(textOf("date-input", "error")).toMatch(/Year/);
    expect(textOf("date-input", "error")).toMatch(/Enter a start date/);
    expect(textOf("character-count", "over-limit")).toMatch(/over the limit/);
    expect(textOf("error-summary")).toMatch(/Error summary alert/);
    expect(textOf("password-input", "visible")).toMatch(/Hide/);
    expect(textOf("password-input")).toMatch(/Paste allowed/);
    expect(textOf("file-upload", "with-files")).toMatch(/Choose file/);
    expect(textOf("file-upload", "with-files")).toMatch(/Remove/);
    expect(textOf("button", "destructive")).toMatch(/Delete item/);
    expect(textOf("skip-link")).toMatch(/Skip to main content/);
    expect(textOf("header-nav", "mobile")).toMatch(/Menu/);
    expect(textOf("breadcrumbs")).toMatch(/aria-current="page"/);
    expect(textOf("pagination")).toMatch(/Previous/);
    expect(textOf("pagination")).toMatch(/Next/);
    expect(textOf("side-nav")).toMatch(/Nested section link/);
    expect(textOf("footer")).toMatch(/Accessibility/);
    expect(textOf("back-link")).toMatch(/Back/);
  });
});
