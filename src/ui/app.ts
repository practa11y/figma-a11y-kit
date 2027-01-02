import { evaluateContrast, formatRatio } from "../rules/contrast";
import { apcaLc, formatApca } from "../rules/apca";
import { searchCatalog, type WcagLevel } from "../rules/catalog";
import { checkTargetSize } from "../rules/target-size";
import { validateHeadingOrder } from "../rules/headings";
import type {
  FocusKeyNote,
  HeadingStampLevel,
  LandmarkRole,
  LivePoliteness,
  MediaKind,
  PluginToUiMessage,
  StampRequest,
} from "../shared/messages";
import type { SelectionSnapshot } from "../shared/selection";
import type { StampKind } from "../rules/catalog";
import type { StampSpec } from "../annotations/types";
import type { ThemeName } from "../tokens/palette";
import type { DesignCheckFinding, DesignCheckReport, DesignNode } from "../checks/types";
import { rgbToHex } from "../checks/paint";
import { searchKit, getKitItem } from "../kit/catalog";
import { generateKitComponent } from "../kit/generate";
import { getPatternSpec } from "../kit/specs";
import type { KitCatalogItem, KitCategory, KitComponentId, KitGenerated } from "../kit/types";
import { createBridge } from "./bridge";
import { OPEN_P_SVG } from "../brand/open-p";
import {
  CHECKER_HOME,
  CHECKER_STORE,
  CODE_CONNECT_MAPPINGS,
  getCodeConnectMapping,
  inferKitComponentId,
} from "../code-connect/mapping";

type TabId = "annotate" | "kit" | "rules" | "check" | "handoff";
type ExportFormat = "markdown" | "json" | "csv";

const FAMILIES: Array<{ kind: StampKind; label: string; hint: string }> = [
  { kind: "landmark", label: "Region pins", hint: "Landmarks and page regions" },
  { kind: "heading", label: "Outline marks", hint: "H1–H6 with sequence checks" },
  { kind: "focus", label: "Path numbers", hint: "Focus order and key notes" },
  { kind: "speech", label: "Voice cards", hint: "Name, role, state, live regions" },
  { kind: "media", label: "Media notes", hint: "Alt text, decorative, captions" },
  { kind: "target", label: "Hit areas", hint: "24×24 AA and 44×44 AAA" },
  { kind: "contrast", label: "Contrast seals", hint: "Measured ratio and pass/fail" },
];

const LANDMARKS: LandmarkRole[] = ["header", "nav", "main", "aside", "footer", "search", "section", "form"];
const HEADINGS: HeadingStampLevel[] = ["H1", "H2", "H3", "H4", "H5", "H6"];
const KEYS: FocusKeyNote[] = ["Tab", "Shift+Tab", "Arrow", "Escape", "Enter"];
const LIVES: LivePoliteness[] = ["off", "polite", "assertive"];
const MEDIA: MediaKind[] = ["informative", "decorative", "complex", "captions"];

const KIT_CATEGORIES: Array<[KitCategory | "all", string]> = [
  ["all", "All"],
  ["forms", "Forms"],
  ["navigation", "Navigation"],
  ["interactive", "Interactive"],
  ["disclosure", "Disclosure"],
  ["content", "Content"],
  ["safety", "Safety"],
];

function categoryLabel(category: KitCategory): string {
  return KIT_CATEGORIES.find(([id]) => id === category)?.[1] ?? category;
}

function paintHex(node: DesignNode, kind: "fills" | "strokes"): string | undefined {
  const paints = kind === "fills" ? node.fills : node.strokes;
  const solid = [...paints].reverse().find((paint) => paint.visible !== false && paint.kind === "solid" && paint.color);
  if (!solid?.color) {
    return undefined;
  }
  return rgbToHex(solid.color);
}

function renderKitNode(node: DesignNode, originX: number, originY: number): HTMLElement {
  const box = el("div", {
    class: node.type === "TEXT" ? "kit-preview-text" : "kit-preview-box",
    title: node.name,
  });
  box.style.left = `${node.x - originX}px`;
  box.style.top = `${node.y - originY}px`;
  box.style.width = `${Math.max(node.width, 1)}px`;
  box.style.height = `${Math.max(node.height, 1)}px`;
  const fill = paintHex(node, "fills");
  const stroke = paintHex(node, "strokes");
  if (fill) {
    if (node.type === "TEXT") {
      box.style.color = fill;
    } else {
      box.style.background = fill;
    }
  }
  if (stroke && node.strokeWeight > 0) {
    box.style.border = `${node.strokeWeight}px solid ${stroke}`;
  }
  if (node.type === "TEXT") {
    box.style.fontSize = `${node.fontSize ?? 16}px`;
    box.style.fontWeight = String(node.fontWeight ?? 400);
    box.textContent = node.characters ?? node.name;
  }
  for (const child of node.children) {
    box.append(renderKitNode(child, node.x, node.y));
  }
  return box;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string> = {},
  children: Array<Node | string> = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") {
      node.className = value;
    } else if (key === "text") {
      node.textContent = value;
    } else {
      node.setAttribute(key, value);
    }
  }
  for (const child of children) {
    node.append(child);
  }
  return node;
}

function optionList(values: string[], selected?: string): HTMLOptionElement[] {
  return values.map((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    option.selected = value === selected;
    return option;
  });
}

export function startApp(root: HTMLElement): void {
  const bridge = createBridge();
  let theme: ThemeName = "light";
  let tab: TabId = "annotate";
  let family: StampKind = "landmark";
  let selection: SelectionSnapshot | null = null;
  let status = "Ready. Choose a stamp family or look up a WCAG 2.2 criterion.";
  let findings: Array<{ id: string; title: string; status: "pass" | "fail" | "info"; detail: string }> = [];
  let designReport: DesignCheckReport | null = null;
  let previewStamps: StampSpec[] = [];
  let ruleQuery = "";
  let ruleLevel: WcagLevel | "all" = "all";
  let kitQuery = "";
  let kitCategory: KitCategory | "all" = "all";
  let kitSelected: KitComponentId = "text-input";
  let kitVariant = "default";
  let kitIncludeStamps = true;
  let previewKit: KitGenerated | null = null;
  let handoffPreview = "";
  let handoffFilename = "";
  let annotationSummary = "";

  const form = {
    landmarkRole: "main" as LandmarkRole,
    landmarkLabel: "Main content",
    headingLevel: "H1" as HeadingStampLevel,
    headingText: "Order summary",
    headingOutline: "H1",
    focusKey: "Tab" as FocusKeyNote,
    focusNote: "Primary action",
    speechName: "Pay now",
    speechRole: "button",
    speechState: "enabled",
    speechLive: "off" as LivePoliteness,
    mediaKind: "informative" as MediaKind,
    mediaAlt: "Checkout illustration showing a confirmed order",
    targetWidth: "128",
    targetHeight: "40",
    dragNote: "Use the Pay now button; no drag is required.",
    fg: "#10202B",
    bg: "#F3F6F7",
    sample: "Body text on paper",
    checkFg: "#10202B",
    checkBg: "#FFFFFF",
    checkW: "24",
    checkH: "24",
    checkHeadings: "H1, H2, H3",
  };

  document.documentElement.dataset.theme = theme;

  const setStatus = (message: string) => {
    status = message;
    const live = root.querySelector("#status");
    if (live) {
      live.textContent = message;
    }
  };

  const applyTheme = (next: ThemeName) => {
    theme = next;
    document.documentElement.dataset.theme = next;
    bridge.post({ type: "set-theme", theme: next });
  };

  const selectedNode = () => selection?.nodes[0];

  const hydrateFromSelection = () => {
    const node = selectedNode();
    if (!node) {
      return;
    }
    form.targetWidth = String(Math.round(node.width));
    form.targetHeight = String(Math.round(node.height));
    form.checkW = form.targetWidth;
    form.checkH = form.targetHeight;
    if (node.fill) {
      form.fg = node.fill;
      form.checkFg = node.fill;
    }
    if (node.background) {
      form.bg = node.background;
      form.checkBg = node.background;
    }
    if (node.characters) {
      form.headingText = node.characters;
      form.speechName = node.characters;
    } else {
      form.speechName = node.name;
    }
  };

  const buildRequest = (): StampRequest => {
    switch (family) {
      case "landmark":
        return { kind: "landmark", role: form.landmarkRole, label: form.landmarkLabel };
      case "heading":
        return {
          kind: "heading",
          level: form.headingLevel,
          text: form.headingText,
          outline: form.headingOutline.split(/[,\s→]+/).filter(Boolean),
        };
      case "focus":
        return { kind: "focus", keyNote: form.focusKey, note: form.focusNote };
      case "speech":
        return {
          kind: "speech",
          accessibleName: form.speechName,
          role: form.speechRole,
          state: form.speechState,
          live: form.speechLive,
        };
      case "media":
        return { kind: "media", mediaKind: form.mediaKind, altText: form.mediaAlt };
      case "target":
        return {
          kind: "target",
          width: Number(form.targetWidth),
          height: Number(form.targetHeight),
          draggingAlternative: form.dragNote,
        };
      case "contrast":
        return {
          kind: "contrast",
          foreground: form.fg,
          background: form.bg,
          sampleLabel: form.sample,
        };
    }
  };

  const renderAnnotate = (): HTMLElement => {
    const panel = el("section", { id: "panel-annotate", role: "tabpanel", "aria-labelledby": "tab-annotate" });
    panel.append(el("p", { class: "muted", text: "Stamps are created on a dedicated Practa11y Annotations layer. Source frames are never rewritten." }));

    const grid = el("div", { class: "family-grid", role: "group", "aria-label": "Stamp families" });
    for (const item of FAMILIES) {
      const button = el("button", {
        class: "family",
        type: "button",
        id: `family-${item.kind}`,
        "aria-pressed": item.kind === family ? "true" : "false",
      });
      button.append(el("strong", { text: item.label }), el("div", { class: "muted", text: item.hint }));
      button.addEventListener("click", () => {
        family = item.kind;
        render();
      });
      grid.append(button);
    }
    panel.append(grid);

    const fields = el("div");
    if (family === "landmark") {
      fields.append(
        fieldSelect("Region role", LANDMARKS, form.landmarkRole, (value) => {
          form.landmarkRole = value as LandmarkRole;
        }),
        fieldInput("Accessible name", form.landmarkLabel, (value) => {
          form.landmarkLabel = value;
        }),
      );
    } else if (family === "heading") {
      fields.append(
        fieldSelect("Heading level", HEADINGS, form.headingLevel, (value) => {
          form.headingLevel = value as HeadingStampLevel;
        }),
        fieldInput("Heading text", form.headingText, (value) => {
          form.headingText = value;
        }),
        fieldInput("Outline so far (H1 H2 H3)", form.headingOutline, (value) => {
          form.headingOutline = value;
        }),
      );
    } else if (family === "focus") {
      fields.append(
        fieldSelect("Key note", KEYS, form.focusKey, (value) => {
          form.focusKey = value as FocusKeyNote;
        }),
        fieldInput("What happens here", form.focusNote, (value) => {
          form.focusNote = value;
        }),
      );
    } else if (family === "speech") {
      fields.append(
        fieldInput("Accessible name", form.speechName, (value) => {
          form.speechName = value;
        }),
        fieldInput("Role", form.speechRole, (value) => {
          form.speechRole = value;
        }),
        fieldInput("State", form.speechState, (value) => {
          form.speechState = value;
        }),
        fieldSelect("aria-live", LIVES, form.speechLive, (value) => {
          form.speechLive = value as LivePoliteness;
        }),
      );
    } else if (family === "media") {
      fields.append(
        fieldSelect("Media kind", MEDIA, form.mediaKind, (value) => {
          form.mediaKind = value as MediaKind;
        }),
        fieldArea("Alt text or transcript note", form.mediaAlt, (value) => {
          form.mediaAlt = value;
        }),
      );
    } else if (family === "target") {
      fields.append(
        fieldInput("Width (px)", form.targetWidth, (value) => {
          form.targetWidth = value;
        }),
        fieldInput("Height (px)", form.targetHeight, (value) => {
          form.targetHeight = value;
        }),
        fieldArea("Dragging alternative", form.dragNote, (value) => {
          form.dragNote = value;
        }),
      );
    } else {
      fields.append(
        fieldInput("Foreground", form.fg, (value) => {
          form.fg = value;
        }),
        fieldInput("Background", form.bg, (value) => {
          form.bg = value;
        }),
        fieldInput("Sample label", form.sample, (value) => {
          form.sample = value;
        }),
      );
    }
    panel.append(fields);

    const insert = el("button", { class: "primary", type: "button", id: "insert-stamp", text: "Insert stamp" });
    insert.addEventListener("click", () => {
      if (selection && !selection.canMutateCanvas) {
        setStatus("Dev Mode can inspect. Switch to Design Mode to insert stamps.");
        return;
      }
      bridge.post({ type: "insert-stamp", payload: buildRequest() });
    });
    panel.append(el("div", { class: "actions" }, [insert]));
    return panel;
  };

  const renderRules = (): HTMLElement => {
    const panel = el("section", { id: "panel-rules", role: "tabpanel", "aria-labelledby": "tab-rules" });
    const filters = el("div", { class: "filters" });
    const search = el("input", {
      id: "rule-search",
      type: "search",
      value: ruleQuery,
      "aria-label": "Search WCAG 2.2 criteria",
    }) as HTMLInputElement;
    search.addEventListener("input", () => {
      ruleQuery = search.value;
      render();
      const again = root.querySelector("#rule-search");
      if (again instanceof HTMLInputElement) {
        again.focus();
        again.setSelectionRange(ruleQuery.length, ruleQuery.length);
      }
    });
    const level = el("select", { id: "rule-level", "aria-label": "Filter by WCAG level" }) as HTMLSelectElement;
    level.append(...optionList(["all", "A", "AA", "AAA"], ruleLevel));
    level.addEventListener("change", () => {
      ruleLevel = level.value as WcagLevel | "all";
      render();
    });
    filters.append(search, level);
    panel.append(filters);

    const results = searchCatalog(ruleQuery, ruleLevel);
    panel.append(el("p", { class: "muted", text: `${results.length} criteria` }));
    const list = el("div", { class: "rule-list" });
    for (const item of results) {
      const card = el("article", { class: "rule" });
      card.append(
        el("h3", { text: `${item.id} ${item.title}` }),
        el("p", { class: "muted", text: `${item.level} · ${item.principle}${item.newInWcag22 ? " · New in 2.2" : ""}` }),
        el("p", { text: item.designerSummary }),
      );
      const checks = el("ul");
      for (const check of item.designerChecks) {
        checks.append(el("li", { text: check }));
      }
      card.append(checks);
      list.append(card);
    }
    panel.append(list);
    return panel;
  };

  const outcomeClass = (outcome: DesignCheckFinding["outcome"] | "info"): string => {
    if (outcome === "needs-review") {
      return "warning";
    }
    return outcome;
  };

  const renderFindingCard = (finding: DesignCheckFinding): HTMLElement => {
    const card = el("article", { class: "finding", "aria-labelledby": `finding-${finding.id}` });
    card.append(
      el("h3", { id: `finding-${finding.id}`, text: finding.title }),
      el("span", { class: `pill ${outcomeClass(finding.outcome)}`, text: finding.outcome.replace("-", " ") }),
    );
    const tags = el("p", { class: "criterion-tags" });
    for (const id of finding.criterionIds) {
      tags.append(el("span", { class: "tag", text: id }));
    }
    card.append(tags);
    if (finding.nodeName) {
      card.append(el("p", { class: "muted", text: `Layer: ${finding.nodeName}` }));
    }
    card.append(el("p", { text: finding.detail }), el("p", { class: "muted", text: finding.guidance }));

    const actions = el("div", { class: "actions" });
    if (finding.nodeId) {
      const focus = el("button", {
        class: "secondary",
        type: "button",
        id: `focus-${finding.id}`,
        text: "Select layer",
      });
      focus.addEventListener("click", () => {
        if (finding.nodeId) {
          bridge.post({ type: "focus-node", nodeId: finding.nodeId });
        }
      });
      actions.append(focus);
    }
    if (finding.stamp && finding.outcome !== "pass") {
      const stamp = el("button", {
        class: "primary",
        type: "button",
        id: `stamp-${finding.id}`,
        text: "Stamp annotation",
      });
      stamp.addEventListener("click", () => {
        if (selection && !selection.canMutateCanvas) {
          setStatus("Dev Mode can inspect. Switch to Design Mode to insert stamps.");
          return;
        }
        if (finding.stamp) {
          bridge.post({ type: "insert-stamp", payload: finding.stamp });
        }
      });
      actions.append(stamp);
    }
    if (actions.childNodes.length > 0) {
      card.append(actions);
    }
    return card;
  };

  const renderGroup = (title: string, items: DesignCheckFinding[], groupId: string): HTMLElement => {
    const section = el("section", { class: "result-group", "aria-labelledby": groupId });
    section.append(el("h2", { id: groupId, text: `${title} (${items.length})` }));
    if (items.length === 0) {
      section.append(el("p", { class: "muted", text: `No ${title.toLowerCase()} findings.` }));
      return section;
    }
    const list = el("div", { class: "findings" });
    for (const finding of items) {
      list.append(renderFindingCard(finding));
    }
    section.append(list);
    return section;
  };

  const renderCheck = (): HTMLElement => {
    const panel = el("section", { id: "panel-check", role: "tabpanel", "aria-labelledby": "tab-check" });
    panel.append(
      el("p", {
        class: "muted",
        text: "Run live WCAG 2.2 checks on the current frame or selection. Results stay on this device.",
      }),
    );

    const runLive = el("button", {
      class: "primary",
      type: "button",
      id: "run-design-checks",
      text: "Run design checks",
    });
    runLive.addEventListener("click", () => {
      bridge.post({ type: "run-design-checks" });
    });
    panel.append(el("div", { class: "actions" }, [runLive]));

    const liveRegion = el("div", {
      id: "design-check-results",
      class: "design-results",
      "aria-live": "polite",
      "aria-atomic": "false",
    });

    if (designReport) {
      const summary = el("p", {
        class: "counts",
        text: `${designReport.counts.fail} fail · ${designReport.counts.needsReview} needs review · ${designReport.counts.pass} pass · ${designReport.documentName}`,
      });
      liveRegion.append(summary);
      if (designReport.headingOutline.length > 0) {
        liveRegion.append(
          el("p", {
            class: "muted",
            text: `Heading outline: ${designReport.headingOutline.map((item) => `H${item.level} ${item.text || item.nodeName}`).join(" → ")}`,
          }),
        );
      }
      liveRegion.append(
        renderGroup("Fail", designReport.groups.fail, "group-fail"),
        renderGroup("Needs review", designReport.groups.needsReview, "group-review"),
        renderGroup("Pass", designReport.groups.pass, "group-pass"),
      );
    } else {
      liveRegion.append(el("p", { class: "muted", text: "No live results yet. Select a frame, then run design checks." }));
    }
    panel.append(liveRegion);

    panel.append(el("h2", { class: "sample-heading", text: "Measure a sample pair" }));
    panel.append(
      fieldInput("Foreground", form.checkFg, (value) => {
        form.checkFg = value;
      }),
      fieldInput("Background", form.checkBg, (value) => {
        form.checkBg = value;
      }),
      fieldInput("Target width", form.checkW, (value) => {
        form.checkW = value;
      }),
      fieldInput("Target height", form.checkH, (value) => {
        form.checkH = value;
      }),
      fieldInput("Heading outline", form.checkHeadings, (value) => {
        form.checkHeadings = value;
      }),
    );

    const runLocal = el("button", { class: "primary", type: "button", id: "run-local-checks", text: "Run local checks" });
    runLocal.addEventListener("click", () => {
      try {
        const contrast = evaluateContrast(form.checkFg, form.checkBg);
        const size = checkTargetSize(Number(form.checkW), Number(form.checkH));
        const headings = validateHeadingOrder(form.checkHeadings.split(/[,\s→]+/).filter(Boolean));
        findings = [
          {
            id: "contrast",
            title: "Contrast",
            status: contrast.aaNormal === "pass" ? "pass" : "fail",
            detail: `${formatRatio(contrast.ratio)} · ${formatApca(apcaLc(form.checkFg, form.checkBg))} advisory · AA ${contrast.aaNormal} · AAA ${contrast.aaaNormal}`,
          },
          {
            id: "target",
            title: "Target size",
            status: size.aa === "pass" ? "pass" : "fail",
            detail: `${size.width}×${size.height} · AA ${size.aa} · AAA ${size.aaa}`,
          },
          {
            id: "headings",
            title: "Heading order",
            status: headings.valid ? "pass" : "fail",
            detail: headings.valid ? "Outline is sequential and starts with H1." : headings.issues.map((issue) => issue.message).join(" "),
          },
        ];
        setStatus("Local Quick Check complete.");
        render();
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Quick Check could not run.");
      }
    });

    const runSelection = el("button", {
      class: "secondary",
      type: "button",
      id: "check-selection",
      text: "Check current selection",
    });
    runSelection.addEventListener("click", () => {
      bridge.post({ type: "run-quick-check" });
    });

    panel.append(el("div", { class: "actions" }, [runLocal, runSelection]));

    const list = el("div", { class: "findings" });
    for (const finding of findings) {
      const card = el("article", { class: "finding" });
      card.append(
        el("h3", { text: finding.title }),
        el("span", { class: `pill ${finding.status}`, text: finding.status }),
        el("p", { text: finding.detail }),
      );
      list.append(card);
    }
    panel.append(list);
    return panel;
  };

  const fieldInput = (label: string, value: string, onChange: (value: string) => void): HTMLElement => {
    const wrap = el("div", { class: "field" });
    const id = `field-${label.replace(/\s+/g, "-").toLowerCase()}`;
    const input = el("input", { id, value }) as HTMLInputElement;
    input.addEventListener("input", () => onChange(input.value));
    wrap.append(el("label", { for: id, text: label }), input);
    return wrap;
  };

  const fieldArea = (label: string, value: string, onChange: (value: string) => void): HTMLElement => {
    const wrap = el("div", { class: "field" });
    const id = `field-${label.replace(/\s+/g, "-").toLowerCase()}`;
    const input = el("textarea", { id }) as HTMLTextAreaElement;
    input.value = value;
    input.addEventListener("input", () => onChange(input.value));
    wrap.append(el("label", { for: id, text: label }), input);
    return wrap;
  };

  const fieldSelect = (
    label: string,
    values: string[],
    selected: string,
    onChange: (value: string) => void,
  ): HTMLElement => {
    const wrap = el("div", { class: "field" });
    const id = `field-${label.replace(/\s+/g, "-").toLowerCase()}`;
    const input = el("select", { id }) as HTMLSelectElement;
    input.append(...optionList(values, selected));
    input.addEventListener("change", () => onChange(input.value));
    wrap.append(el("label", { for: id, text: label }), input);
    return wrap;
  };

  const renderKit = (): HTMLElement => {
    const panel = el("section", { id: "panel-kit", role: "tabpanel", "aria-labelledby": "tab-kit" });
    panel.append(
      el("p", {
        class: "muted",
        text: "Insert original Practa11y form, navigation, and pattern components. Each generated frame includes labels, 44 px targets, a 3 px focus ring, and handoff notes for ARIA and keyboard use.",
      }),
    );

    const filters = el("div", { class: "filters kit-filters" });
    const search = el("input", {
      id: "kit-search",
      type: "search",
      value: kitQuery,
      "aria-label": "Search kit components",
    }) as HTMLInputElement;
    search.addEventListener("input", () => {
      kitQuery = search.value;
      render();
      const again = root.querySelector("#kit-search");
      if (again instanceof HTMLInputElement) {
        again.focus();
        again.setSelectionRange(kitQuery.length, kitQuery.length);
      }
    });
    const category = el("select", { id: "kit-category", "aria-label": "Filter kit by category" }) as HTMLSelectElement;
    category.append(
      ...KIT_CATEGORIES.map(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        option.selected = option.value === kitCategory;
        return option;
      }),
    );
    category.addEventListener("change", () => {
      kitCategory = category.value as KitCategory | "all";
      render();
    });
    filters.append(search, category);
    panel.append(filters);

    const results = searchKit(kitQuery, kitCategory);
    panel.append(el("p", { class: "muted", id: "kit-count", text: `${results.length} component${results.length === 1 ? "" : "s"}` }));

    const list = el("div", { class: "kit-list", role: "listbox", "aria-label": "Kit components" });
    for (const item of results) {
      const option = el("button", {
        class: "kit-item",
        type: "button",
        role: "option",
        id: `kit-item-${item.id}`,
        "aria-selected": item.id === kitSelected ? "true" : "false",
      });
      option.append(
        el("strong", { text: item.name }),
        el("div", { class: "muted", text: `${categoryLabel(item.category)} · ${item.summary}` }),
      );
      option.addEventListener("click", () => {
        selectKitItem(item);
        render();
        root.querySelector<HTMLElement>(`#kit-item-${item.id}`)?.focus();
      });
      option.addEventListener("keydown", (event) => {
        const index = results.findIndex((entry) => entry.id === item.id);
        let nextIndex: number;
        if (event.key === "ArrowDown") {
          nextIndex = Math.min(results.length - 1, index + 1);
        } else if (event.key === "ArrowUp") {
          nextIndex = Math.max(0, index - 1);
        } else if (event.key === "Home") {
          nextIndex = 0;
        } else if (event.key === "End") {
          nextIndex = results.length - 1;
        } else {
          return;
        }
        event.preventDefault();
        const next = results[nextIndex];
        if (next) {
          selectKitItem(next);
          render();
          root.querySelector<HTMLElement>(`#kit-item-${next.id}`)?.focus();
        }
      });
      list.append(option);
    }
    panel.append(list);

    const selected = getKitItem(kitSelected) ?? results[0];
    if (selected) {
      if (!selected.variants.some((variant) => variant.id === kitVariant)) {
        kitVariant = selected.defaultVariant;
      }
      const detail = el("div", { class: "kit-detail" });
      detail.append(el("h2", { text: selected.name }), el("p", { class: "muted", text: selected.summary }));
      const spec = getPatternSpec(selected.id);
      if (spec) {
        const specBox = el("div", { class: "kit-spec", id: "kit-spec" });
        specBox.append(
          el("h3", { text: "Handoff spec" }),
          el("p", { text: spec.handoff }),
          el("p", { class: "muted", text: `Role: ${spec.role}` }),
          el("p", { text: spec.focus }),
        );
        const keys = el("ul");
        for (const line of spec.keyboard) {
          keys.append(el("li", { text: line }));
        }
        specBox.append(keys);
        const aria = el("ul");
        for (const line of spec.aria) {
          aria.append(el("li", { text: line }));
        }
        specBox.append(aria);
        detail.append(specBox);
      }
      const variant = el("select", { id: "kit-variant", "aria-label": `Variant for ${selected.name}` }) as HTMLSelectElement;
      variant.append(
        ...selected.variants.map((entry) => {
          const option = document.createElement("option");
          option.value = entry.id;
          option.textContent = entry.label;
          option.selected = entry.id === kitVariant;
          return option;
        }),
      );
      variant.addEventListener("change", () => {
        kitVariant = variant.value;
        render();
      });
      const variantWrap = el("div", { class: "field" });
      variantWrap.append(el("label", { for: "kit-variant", text: "Variant" }), variant);
      detail.append(variantWrap);

      const stampToggle = el("input", {
        id: "kit-stamps",
        type: "checkbox",
      }) as HTMLInputElement;
      stampToggle.checked = kitIncludeStamps;
      stampToggle.addEventListener("change", () => {
        kitIncludeStamps = stampToggle.checked;
      });
      const stampLabel = el("label", { for: "kit-stamps", text: "Include Practa11y annotation stamps" });
      const stampRow = el("div", { class: "kit-stamp-row" }, [stampToggle, stampLabel]);
      detail.append(stampRow);

      const insert = el("button", { class: "primary", type: "button", id: "insert-kit", text: "Insert component" });
      insert.addEventListener("click", () => {
        if (selection && !selection.canMutateCanvas) {
          setStatus("Dev Mode can inspect. Switch to Design Mode to insert kit components.");
          return;
        }
        bridge.post({
          type: "insert-kit-component",
          payload: {
            componentId: selected.id,
            variant: kitVariant,
            includeStamps: kitIncludeStamps,
            theme,
          },
        });
      });
      detail.append(el("div", { class: "actions" }, [insert]));
      panel.append(detail);
    } else {
      panel.append(el("p", { class: "muted", text: "No kit components match that search." }));
    }
    return panel;
  };

  const selectKitItem = (item: KitCatalogItem) => {
    kitSelected = item.id;
    kitVariant = item.defaultVariant;
    setStatus(`${item.name} selected. Choose a variant, then insert the component.`);
  };

  const downloadExport = (filename: string, mimeType: string, content: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyText = async (value: string, success: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(success);
    } catch {
      setStatus("Copy failed. Select the text and copy it with the keyboard.");
    }
  };

  const renderHandoff = (): HTMLElement => {
    const panel = el("section", { id: "panel-handoff", role: "tabpanel", "aria-labelledby": "tab-handoff" });
    panel.append(
      el("p", {
        class: "muted",
        text: "Write accessibility notes onto layers for Dev Mode, then export a developer handoff. Everything stays on this device.",
      }),
    );

    const write = el("button", {
      class: "primary",
      type: "button",
      id: "write-annotations",
      text: "Write Dev Mode annotations",
    });
    write.addEventListener("click", () => {
      if (selection && !selection.canMutateCanvas) {
        setStatus("Dev Mode can read annotations. Switch to Design Mode to write them onto layers.");
        return;
      }
      bridge.post({ type: "write-native-annotations" });
    });
    panel.append(el("div", { class: "actions" }, [write]));
    if (annotationSummary) {
      panel.append(el("p", { class: "muted", id: "annotation-summary", text: annotationSummary }));
    }

    panel.append(el("h2", { class: "sample-heading", text: "Developer handoff spec export" }));
    panel.append(
      el("p", {
        class: "muted",
        text: "One click exports Markdown, JSON, or a Jira-importable CSV for the current frame or selection.",
      }),
    );
    const exportRow = el("div", { class: "actions export-actions" });
    const formats: Array<[ExportFormat, string, string]> = [
      ["markdown", "export-markdown", "Export Markdown"],
      ["json", "export-json", "Export JSON"],
      ["csv", "export-csv", "Export Jira CSV"],
    ];
    for (const [format, id, label] of formats) {
      const button = el("button", { class: "secondary", type: "button", id, text: label });
      button.addEventListener("click", () => {
        bridge.post({ type: "export-handoff", format });
      });
      exportRow.append(button);
    }
    panel.append(exportRow);

    if (handoffPreview) {
      const previewWrap = el("div", { class: "field" });
      const preview = el("textarea", {
        id: "handoff-preview",
        readonly: "readonly",
        "aria-label": `Handoff export preview${handoffFilename ? `, ${handoffFilename}` : ""}`,
      }) as HTMLTextAreaElement;
      preview.value = handoffPreview;
      previewWrap.append(el("label", { for: "handoff-preview", text: "Export preview" }), preview);
      const copy = el("button", { class: "secondary", type: "button", id: "copy-export", text: "Copy export" });
      copy.addEventListener("click", () => {
        void copyText(handoffPreview, "Copied the handoff export.");
      });
      previewWrap.append(el("div", { class: "actions" }, [copy]));
      panel.append(previewWrap);
    }

    panel.append(el("h2", { class: "sample-heading", text: "Code Connect mapping" }));
    panel.append(
      el("p", {
        class: "muted",
        text: "Snippets map kit components to @practa11y/accessible-components. The package is not on the public npm registry, and these mappings are not published to Figma Dev Mode until a team publishes Code Connect.",
      }),
    );

    const selectedName = selection?.nodes[0]?.name ?? "";
    const inferred = inferKitComponentId(selectedName);
    const selectedMapping = inferred ? getCodeConnectMapping(inferred) : undefined;
    const mapping = selectedMapping ?? CODE_CONNECT_MAPPINGS[0];
    if (mapping) {
      const card = el("article", { class: "kit-spec", id: "code-connect-card" });
      card.append(
        el("h3", { text: `${mapping.kitName} → ${mapping.exportName}` }),
        el("p", { class: "muted", text: mapping.notes }),
      );
      const snippet = el("textarea", {
        id: "code-connect-snippet",
        readonly: "readonly",
        "aria-label": `Code Connect snippet for ${mapping.kitName}`,
      }) as HTMLTextAreaElement;
      snippet.value = mapping.snippet;
      card.append(snippet);
      const copySnippet = el("button", {
        class: "secondary",
        type: "button",
        id: "copy-snippet",
        text: "Copy snippet",
      });
      copySnippet.addEventListener("click", () => {
        void copyText(mapping.snippet, `Copied the ${mapping.kitName} snippet.`);
      });
      card.append(el("div", { class: "actions" }, [copySnippet]));
      panel.append(card);
    }

    const mappingList = el("ul", { class: "mapping-list", "aria-label": "Kit component mappings" });
    for (const item of CODE_CONNECT_MAPPINGS) {
      mappingList.append(el("li", { text: `${item.kitName}: ${item.exportName}` }));
    }
    panel.append(mappingList);

    panel.append(el("h2", { class: "sample-heading", text: "Verify the built page" }));
    panel.append(
      el("p", {
        class: "muted",
        text: "After engineering builds the page, check it with Practa11y Checker. The plugin does not open the network.",
      }),
    );
    const checkerHome = el("p", { id: "checker-home" });
    checkerHome.append(el("strong", { text: "Practa11y: " }), document.createTextNode(CHECKER_HOME));
    const checkerStore = el("p", { id: "checker-store" });
    checkerStore.append(el("strong", { text: "Practa11y Checker: " }), document.createTextNode(CHECKER_STORE));
    const copyChecker = el("button", {
      class: "secondary",
      type: "button",
      id: "copy-checker",
      text: "Copy Checker link",
    });
    copyChecker.addEventListener("click", () => {
      void copyText(CHECKER_STORE, "Copied the Practa11y Checker link.");
    });
    panel.append(checkerHome, checkerStore, el("div", { class: "actions" }, [copyChecker]));
    return panel;
  };

  const renderPreview = (): HTMLElement => {
    const canvas = el("aside", { class: "preview-canvas", "aria-label": "Browser preview canvas" });
    canvas.append(
      el("h2", { text: "Preview canvas" }),
      el("p", {
        class: "muted",
        text: "This mock canvas stands in for Figma. Inserted stamps appear here so every UI flow can be reviewed without the desktop app.",
      }),
    );
    const frame = el("div", { class: "mock-frame" });
    frame.append(el("strong", { text: selection?.pageName ?? "Sample file" }));
    for (const node of selection?.nodes ?? []) {
      frame.append(
        el("div", {
          class: "mock-node",
          text: `${node.name} · ${Math.round(node.width)}×${Math.round(node.height)}`,
        }),
      );
    }
    canvas.append(frame);
    if (previewKit) {
      const kitCard = el("article", { class: "stamp-card" });
      kitCard.append(
        el("h3", { text: previewKit.node.name }),
        el("p", { text: `${previewKit.name} · ${previewKit.variant} · ${previewKit.stamps.length} annotation stamp${previewKit.stamps.length === 1 ? "" : "s"}` }),
      );
      const stage = el("div", {
        class: "kit-preview-stage",
        "aria-label": `${previewKit.name} preview`,
      });
      stage.style.width = `${previewKit.node.width}px`;
      stage.style.height = `${previewKit.node.height}px`;
      const rootFill = paintHex(previewKit.node, "fills");
      if (rootFill) {
        stage.style.background = rootFill;
      }
      for (const child of previewKit.node.children) {
        stage.append(renderKitNode(child, previewKit.node.x, previewKit.node.y));
      }
      kitCard.append(stage);
      if (previewKit.spec) {
        kitCard.append(el("p", { class: "muted", text: previewKit.spec.handoff }));
      }
      canvas.append(kitCard);
    }
    const log = el("div", { class: "stamp-log" });
    log.append(el("h3", { text: "Practa11y Annotations" }));
    if (previewStamps.length === 0) {
      log.append(el("p", { class: "muted", text: "No stamps yet." }));
    }
    for (const stamp of previewStamps) {
      const card = el("article", { class: "stamp-card" });
      card.append(el("h3", { text: stamp.title }), el("p", { text: stamp.body }));
      log.append(card);
    }
    canvas.append(log);
    return canvas;
  };

  const captureFocus = (): { id: string; start?: number; end?: number } | null => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !active.id) {
      return null;
    }
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
      const snapshot: { id: string; start?: number; end?: number } = { id: active.id };
      if (active.selectionStart !== null) {
        snapshot.start = active.selectionStart;
      }
      if (active.selectionEnd !== null) {
        snapshot.end = active.selectionEnd;
      }
      return snapshot;
    }
    return { id: active.id };
  };

  const restoreFocus = (snapshot: { id: string; start?: number; end?: number } | null) => {
    if (!snapshot) {
      return;
    }
    const node = document.getElementById(snapshot.id);
    if (!(node instanceof HTMLElement)) {
      return;
    }
    node.focus();
    if (
      (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) &&
      snapshot.start !== undefined &&
      snapshot.end !== undefined
    ) {
      node.setSelectionRange(snapshot.start, snapshot.end);
    }
  };

  const render = () => {
    const focusSnapshot = captureFocus();
    const shell = el("div", { class: bridge.mode === "preview" ? "shell preview" : "shell" });
    const plugin = el("div", { class: "plugin" });
    const header = el("header", { class: "header", role: "banner" });
    const brand = el("div", { class: "brand" });
    brand.innerHTML = OPEN_P_SVG;
    const titles = el("div");
    titles.append(el("h1", { text: "Practa11y A11y Kit" }), el("p", { text: "WCAG 2.2 design-time checks" }));
    brand.append(titles);
    header.append(brand);

    const themeRow = el("div", { class: "theme-row" });
    const themeSelect = el("select", { id: "theme", "aria-label": "Colour theme" }) as HTMLSelectElement;
    themeSelect.append(
      ...optionList(["light", "dark", "high-contrast"], theme).map((option) => {
        option.textContent =
          option.value === "high-contrast" ? "High Contrast" : option.value === "dark" ? "Dark" : "Light";
        return option;
      }),
    );
    themeSelect.addEventListener("change", () => {
      applyTheme(themeSelect.value as ThemeName);
      render();
    });
    themeRow.append(el("label", { for: "theme", text: "Theme" }), themeSelect);

    const selectionBox = el("div", { class: "selection" });
    const count = selection?.nodes.length ?? 0;
    selectionBox.append(
      el("strong", { text: "Selection" }),
      el("p", {
        class: "muted",
        text:
          count === 0
            ? "Nothing selected. Preview mode uses sample checkout layers."
            : `${count} layer${count === 1 ? "" : "s"} on ${selection?.pageName ?? "this page"}`,
      }),
    );

    const tabs = el("div", { class: "tabs", role: "tablist", "aria-label": "Plugin sections" });
    const tabDefs: Array<[TabId, string]> = [
      ["annotate", "Annotate"],
      ["kit", "Kit"],
      ["rules", "Rules"],
      ["check", "Checks"],
      ["handoff", "Handoff"],
    ];
    for (const [id, label] of tabDefs) {
      const button = el("button", {
        class: "tab",
        type: "button",
        role: "tab",
        id: `tab-${id}`,
        "aria-controls": `panel-${id}`,
        "aria-selected": tab === id ? "true" : "false",
        tabindex: tab === id ? "0" : "-1",
        text: label,
      });
      button.addEventListener("click", () => {
        tab = id;
        render();
        root.querySelector<HTMLElement>(`#tab-${id}`)?.focus();
      });
      button.addEventListener("keydown", (event) => {
        const index = tabDefs.findIndex(([tabId]) => tabId === tab);
        let nextIndex: number;
        if (event.key === "ArrowRight") {
          nextIndex = (index + 1) % tabDefs.length;
        } else if (event.key === "ArrowLeft") {
          nextIndex = (index - 1 + tabDefs.length) % tabDefs.length;
        } else if (event.key === "Home") {
          nextIndex = 0;
        } else if (event.key === "End") {
          nextIndex = tabDefs.length - 1;
        } else {
          return;
        }
        event.preventDefault();
        const next = tabDefs[nextIndex];
        if (next) {
          tab = next[0];
          render();
          root.querySelector<HTMLElement>(`#tab-${next[0]}`)?.focus();
        }
      });
      tabs.append(button);
    }

    const main = el("main", { id: "main", class: "panel" });
    if (tab === "kit") {
      const selected = getKitItem(kitSelected);
      if (selected) {
        previewKit = generateKitComponent(selected.id, {
          variant: kitVariant,
          theme,
          includeStamps: kitIncludeStamps,
        });
      }
    }

    if (tab === "annotate") {
      main.append(renderAnnotate());
    } else if (tab === "kit") {
      main.append(renderKit());
    } else if (tab === "rules") {
      main.append(renderRules());
    } else if (tab === "check") {
      main.append(renderCheck());
    } else {
      main.append(renderHandoff());
    }

    const live = el("p", { id: "status", class: "status", "aria-live": "polite", text: status });

    plugin.append(header, themeRow, selectionBox, tabs, main, live);
    shell.append(plugin);
    if (bridge.mode === "preview") {
      shell.append(renderPreview());
    }
    root.replaceChildren(shell);
    restoreFocus(focusSnapshot);
  };

  bridge.subscribe((message: PluginToUiMessage) => {
    switch (message.type) {
      case "plugin-ready":
        selection = message.selection;
        applyTheme(message.theme);
        hydrateFromSelection();
        setStatus("Plugin ready.");
        render();
        break;
      case "selection-changed":
        selection = message.selection;
        hydrateFromSelection();
        render();
        break;
      case "stamp-inserted":
        setStatus(`Inserted ${message.name}.`);
        break;
      case "kit-inserted":
        tab = "kit";
        setStatus(`Inserted ${message.name}.`);
        render();
        break;
      case "quick-check-result":
        findings = message.findings;
        tab = "check";
        render();
        break;
      case "design-check-result":
        designReport = message.report;
        tab = "check";
        setStatus(
          `Design checks finished: ${message.report.counts.fail} fail, ${message.report.counts.needsReview} needs review, ${message.report.counts.pass} pass.`,
        );
        render();
        break;
      case "native-annotations-written":
        tab = "handoff";
        annotationSummary = `Wrote ${message.written} annotation${message.written === 1 ? "" : "s"} using ${message.categoryLabel}. Re-running updates the same notes.`;
        setStatus(annotationSummary);
        render();
        break;
      case "handoff-exported":
        tab = "handoff";
        handoffPreview = message.content;
        handoffFilename = message.filename;
        downloadExport(message.filename, message.mimeType, message.content);
        setStatus(
          `Exported ${message.frameCount} frame${message.frameCount === 1 ? "" : "s"} as ${message.format} with ${message.issueCount} open issue${message.issueCount === 1 ? "" : "s"}.`,
        );
        render();
        break;
      case "status":
        setStatus(message.message);
        break;
      case "error":
        setStatus(message.message);
        break;
    }
  });

  window.addEventListener("practa11y-preview-stamp", (event) => {
    const detail = (event as CustomEvent<StampSpec>).detail;
    previewStamps = [...previewStamps, detail];
    render();
  });

  window.addEventListener("practa11y-preview-kit", (event) => {
    previewKit = (event as CustomEvent<KitGenerated>).detail;
    render();
  });

  render();
  bridge.post({ type: "ui-ready" });
}
