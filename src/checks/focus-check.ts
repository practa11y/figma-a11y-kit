import { evaluateUiContrast, formatRatio } from "../rules/contrast";
import { makeFinding } from "./finding";
import { flattenOn, paintWithNodeOpacity, resolveBackdrop, rgbToHex, visibleSolid } from "./paint";
import { boxesOverlap, fullyCovered, isFocusable, isStickyChrome, walkNodes } from "./tree";
import type { DesignCheckFinding, DesignDocument, DesignNode } from "./types";

const FOCUS_NAME = /\b(focus|focused|focus[- ]visible|focus ring|focus outline)\b/i;

function variantLooksFocused(node: DesignNode): boolean {
  const values = Object.values(node.variantProperties ?? {}).join(" ");
  return FOCUS_NAME.test(`${node.name} ${values} ${node.componentName ?? ""}`);
}

function findFocusRing(node: DesignNode): DesignNode | undefined {
  if (FOCUS_NAME.test(node.name) && (node.strokeWeight > 0 || node.strokes.length > 0)) {
    return node;
  }
  for (const child of node.children) {
    const nested = findFocusRing(child);
    if (nested) {
      return nested;
    }
  }
  return undefined;
}

function collectFocusTreatments(document: DesignDocument): DesignNode[] {
  return walkNodes(document.children)
    .map((visit) => visit.node)
    .filter((node) => variantLooksFocused(node) || Boolean(findFocusRing(node)));
}

export function checkFocus(document: DesignDocument): DesignCheckFinding[] {
  const findings: DesignCheckFinding[] = [];
  const visits = walkNodes(document.children);
  const focusable = visits.map((visit) => visit.node).filter((node) => isFocusable(node));
  const treatments = collectFocusTreatments(document);
  const sticky = visits.map((visit) => visit.node).filter((node) => isStickyChrome(node, document));

  if (focusable.length === 0) {
    findings.push(
      makeFinding({
        id: `${document.id}-focus-none`,
        category: "focus",
        criterionIds: ["2.4.7", "2.4.13", "2.4.11", "2.4.12"],
        title: "Focus appearance",
        outcome: "pass",
        detail: "No focusable controls were found in this frame.",
        guidance: "Name buttons and fields so focus rings and sticky chrome can be checked.",
      }),
    );
    return findings;
  }

  for (const node of focusable) {
    findings.push(evaluateFocusAppearance(document, node, treatments));
  }

  findings.push(...evaluateObscuredFocus(document, focusable, sticky));
  return findings;
}

function evaluateFocusAppearance(
  document: DesignDocument,
  node: DesignNode,
  treatments: DesignNode[],
): DesignCheckFinding {
  const ownRing = findFocusRing(node);
  const related = treatments.find(
    (item) =>
      item.id !== node.id &&
      (item.componentName === node.componentName ||
        item.name.toLowerCase().includes(node.name.toLowerCase()) ||
        node.name.toLowerCase().includes(item.name.replace(FOCUS_NAME, "").trim().toLowerCase())),
  );
  const ring = ownRing ?? (related ? findFocusRing(related) ?? related : undefined);

  if (!ring) {
    return makeFinding({
      id: `${node.id}-focus-visible`,
      category: "focus",
      criterionIds: ["2.4.7", "2.4.13"],
      title: `${node.name} focus appearance`,
      outcome: "fail",
      detail: "No focus variant or focus ring was found for this control.",
      guidance: "Add a visible focus state with a ring at least 2 px thick and 3:1 contrast against adjacent colours.",
      nodeId: node.id,
      nodeName: node.name,
      stamp: { kind: "focus", keyNote: "Tab", note: `Add a visible focus ring for ${node.name}.` },
    });
  }

  const thickness = ring.strokeWeight || (ring.width > 0 && ring.height > 0 ? Math.min(ring.width, ring.height) : 0);
  const stroke = visibleSolid(ring.strokes) ?? visibleSolid(ring.fills);
  const backdrop = resolveBackdrop([], document.fills);
  let contrastDetail = "contrast not measured";
  let contrastOutcome: DesignCheckFinding["outcome"] = "needs-review";

  if (stroke?.color) {
    const rgba = paintWithNodeOpacity(stroke, ring.opacity);
    if (rgba) {
      const foreground = flattenOn(rgba, backdrop.color);
      const evaluation = evaluateUiContrast(foreground, backdrop.color);
      contrastDetail = `${formatRatio(evaluation.ratio)} against ${rgbToHex(backdrop.color)}`;
      contrastOutcome = evaluation.uiComponent === "pass" ? "pass" : "fail";
    }
  }

  let outcome: DesignCheckFinding["outcome"] = "pass";
  if (thickness < 2 || contrastOutcome === "fail") {
    outcome = "fail";
  } else if (thickness < 3 || contrastOutcome === "needs-review") {
    outcome = thickness >= 2 && contrastOutcome === "pass" ? "needs-review" : contrastOutcome;
  }

  if (thickness >= 2 && contrastOutcome === "pass" && thickness < 3) {
    outcome = "needs-review";
  }
  if (thickness >= 3 && contrastOutcome === "pass") {
    outcome = "pass";
  }

  return makeFinding({
    id: `${node.id}-focus-visible`,
    category: "focus",
    criterionIds: ["2.4.7", "2.4.13"],
    title: `${node.name} focus appearance`,
    outcome,
    detail: `Focus ring ${thickness.toFixed(1)} px · ${contrastDetail}`,
    guidance:
      outcome === "pass"
        ? "The focus indicator is visible, at least 2 px thick, and meets 3:1 adjacent contrast."
        : "Draw a focus ring of at least 2 CSS pixels, preferably 3 px, with 3:1 contrast against neighbouring colours.",
    nodeId: node.id,
    nodeName: node.name,
    stamp: {
      kind: "focus",
      keyNote: "Tab",
      note: `${node.name} focus ring ${thickness.toFixed(1)} px`,
    },
  });
}

function evaluateObscuredFocus(
  document: DesignDocument,
  focusable: DesignNode[],
  sticky: DesignNode[],
): DesignCheckFinding[] {
  if (sticky.length === 0) {
    return [
      makeFinding({
        id: `${document.id}-focus-obscured`,
        category: "focus",
        criterionIds: ["2.4.11", "2.4.12"],
        title: "Focus not obscured",
        outcome: "pass",
        detail: "No sticky header, footer, or banner was found in this frame.",
        guidance: "If chrome becomes sticky at runtime, leave scroll padding so focused controls stay visible.",
      }),
    ];
  }

  const findings: DesignCheckFinding[] = [];
  for (const control of focusable) {
    const covering = sticky.filter((chrome) => chrome.id !== control.id && boxesOverlap(control, chrome));
    if (covering.length === 0) {
      continue;
    }
    const fullyHidden = covering.some((chrome) => fullyCovered(control, chrome));
    const names = covering.map((chrome) => chrome.name).join(", ");
    findings.push(
      makeFinding({
        id: `${control.id}-focus-obscured`,
        category: "focus",
        criterionIds: fullyHidden ? ["2.4.11", "2.4.12"] : ["2.4.11", "2.4.12"],
        title: `${control.name} focus not obscured`,
        outcome: fullyHidden ? "fail" : "needs-review",
        detail: fullyHidden
          ? `${control.name} sits completely under ${names}.`
          : `${control.name} is partly covered by ${names}. AA allows partial visibility; AAA asks for the whole control to remain visible.`,
        guidance: fullyHidden
          ? "Move the control out from under sticky chrome, or add scroll padding so keyboard focus is never fully hidden."
          : "Increase scroll padding or shrink the sticky region so the focused control stays fully visible.",
        nodeId: control.id,
        nodeName: control.name,
        stamp: {
          kind: "focus",
          keyNote: "Tab",
          note: `${control.name} must remain visible above ${names}.`,
        },
      }),
    );
  }

  if (findings.length === 0) {
    findings.push(
      makeFinding({
        id: `${document.id}-focus-obscured`,
        category: "focus",
        criterionIds: ["2.4.11", "2.4.12"],
        title: "Focus not obscured",
        outcome: "pass",
        detail: `Sticky chrome (${sticky.map((node) => node.name).join(", ")}) does not overlap focusable controls.`,
        guidance: "Keep this clearance when the frame scrolls or when banners appear.",
      }),
    );
  }

  return findings;
}
