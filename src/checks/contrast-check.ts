import { evaluateTextContrast, evaluateUiContrast, formatRatio } from "../rules/contrast";
import { makeFinding } from "./finding";
import {
  flattenOn,
  hasUnmeasurablePaint,
  paintWithNodeOpacity,
  resolveBackdrop,
  rgbToHex,
  visibleSolid,
} from "./paint";
import { isInteractive, walkNodes } from "./tree";
import type { DesignCheckFinding, DesignDocument, DesignNode } from "./types";

function textFill(node: DesignNode) {
  return visibleSolid(node.fills);
}

export function checkContrast(document: DesignDocument): DesignCheckFinding[] {
  const findings: DesignCheckFinding[] = [];
  const visits = walkNodes(document.children);

  for (const visit of visits) {
    const { node, ancestors } = visit;
    if (node.type === "TEXT" || node.characters) {
      findings.push(evaluateTextNode(document, node, ancestors));
    } else if ((isInteractive(node) || node.strokes.length > 0) && !/\bfocus ring\b/i.test(node.name)) {
      const ui = evaluateUiNode(document, node, ancestors);
      if (ui) {
        findings.push(ui);
      }
    }
  }

  if (findings.length === 0) {
    findings.push(
      makeFinding({
        id: `${document.id}-contrast-none`,
        category: "contrast",
        criterionIds: ["1.4.3", "1.4.6", "1.4.11"],
        title: "Contrast",
        outcome: "pass",
        detail: "No text or UI surfaces in this frame needed a contrast measurement.",
        guidance: "Add text or controls, then run the check again.",
      }),
    );
  }

  return findings;
}

function evaluateTextNode(
  document: DesignDocument,
  node: DesignNode,
  ancestors: DesignNode[],
): DesignCheckFinding {
  const fill = textFill(node);
  const backdrop = resolveBackdrop(ancestors, document.fills);
  const measurable =
    Boolean(fill?.color) &&
    backdrop.measurable &&
    !hasUnmeasurablePaint(node.fills) &&
    node.fontSize !== undefined;

  if (!fill?.color || !measurable) {
    return makeFinding({
      id: `${node.id}-contrast-text`,
      category: "contrast",
      criterionIds: ["1.4.3", "1.4.6"],
      title: `${node.name} text contrast`,
      outcome: "needs-review",
      detail:
        backdrop.reason ??
        "The text colour, size, or background could not be measured from solid fills.",
      guidance: "Sample the real foreground and background, including any translucent overlay, then stamp the ratio.",
      nodeId: node.id,
      nodeName: node.name,
      stamp: {
        kind: "contrast",
        foreground: fill?.color ? rgbToHex(fill.color) : "#10202B",
        background: rgbToHex(backdrop.color),
        sampleLabel: node.characters ?? node.name,
      },
    });
  }

  const rgba = paintWithNodeOpacity(fill, node.opacity);
  if (!rgba) {
    return makeFinding({
      id: `${node.id}-contrast-text`,
      category: "contrast",
      criterionIds: ["1.4.3", "1.4.6"],
      title: `${node.name} text contrast`,
      outcome: "needs-review",
      detail: "The text fill has no measurable colour.",
      guidance: "Use a solid text fill or stamp a sampled contrast pair.",
      nodeId: node.id,
      nodeName: node.name,
    });
  }

  const foreground = flattenOn(rgba, backdrop.color);
  const evaluation = evaluateTextContrast(foreground, backdrop.color, {
    fontSizePx: node.fontSize ?? 16,
    fontWeight: node.fontWeight ?? 400,
  });
  const sizeLabel = evaluation.largeText ? "large text" : "normal text";
  const fgHex = rgbToHex(foreground);
  const bgHex = rgbToHex(backdrop.color);

  let outcome: DesignCheckFinding["outcome"] = "pass";
  if (evaluation.aa === "fail") {
    outcome = "fail";
  } else if (evaluation.aaa === "fail") {
    outcome = "needs-review";
  }

  return makeFinding({
    id: `${node.id}-contrast-text`,
    category: "contrast",
    criterionIds: ["1.4.3", "1.4.6"],
    title: `${node.name} text contrast`,
    outcome,
    detail: `${formatRatio(evaluation.ratio)} · ${sizeLabel} · AA ${evaluation.aa} (needs ${evaluation.requiredAa}:1) · AAA ${evaluation.aaa} (needs ${evaluation.requiredAaa}:1) · ${fgHex} on ${bgHex}`,
    guidance:
      evaluation.aa === "fail"
        ? "Darken the text or lighten the background until the ratio meets 4.5:1, or 3:1 for large text."
        : evaluation.aaa === "fail"
          ? "AA is met. Raise the ratio to 7:1 for normal text, or 4.5:1 for large text, if this surface is aiming for AAA."
          : "This pair meets AA and AAA text contrast.",
    nodeId: node.id,
    nodeName: node.name,
    stamp: {
      kind: "contrast",
      foreground: fgHex,
      background: bgHex,
      sampleLabel: node.characters ?? node.name,
    },
  });
}

function evaluateUiNode(
  document: DesignDocument,
  node: DesignNode,
  ancestors: DesignNode[],
): DesignCheckFinding | null {
  const stroke = visibleSolid(node.strokes);
  const fill = visibleSolid(node.fills);
  const sample = stroke ?? fill;
  if (!sample?.color && !hasUnmeasurablePaint([...node.fills, ...node.strokes])) {
    return null;
  }

  const backdrop = resolveBackdrop(ancestors, document.fills);
  if (!sample?.color || hasUnmeasurablePaint([...node.fills, ...node.strokes]) || !backdrop.measurable) {
    return makeFinding({
      id: `${node.id}-contrast-ui`,
      category: "contrast",
      criterionIds: ["1.4.11"],
      title: `${node.name} UI contrast`,
      outcome: "needs-review",
      detail: backdrop.reason ?? "The control boundary uses a fill that cannot be measured automatically.",
      guidance: "Measure the control edge or icon against adjacent colours. Non-text UI needs at least 3:1.",
      nodeId: node.id,
      nodeName: node.name,
    });
  }

  const rgba = paintWithNodeOpacity(sample, node.opacity);
  if (!rgba) {
    return null;
  }
  const foreground = flattenOn(rgba, backdrop.color);
  const evaluation = evaluateUiContrast(foreground, backdrop.color);
  return makeFinding({
    id: `${node.id}-contrast-ui`,
    category: "contrast",
    criterionIds: ["1.4.11"],
    title: `${node.name} UI contrast`,
    outcome: evaluation.uiComponent === "pass" ? "pass" : "fail",
    detail: `${formatRatio(evaluation.ratio)} · UI / graphical object · needs 3:1 · ${rgbToHex(foreground)} on ${rgbToHex(backdrop.color)}`,
    guidance:
      evaluation.uiComponent === "pass"
        ? "The control boundary meets 3:1 against the adjacent background."
        : "Strengthen the border, icon, or fill so the control reaches 3:1 against nearby colours.",
    nodeId: node.id,
    nodeName: node.name,
    stamp: {
      kind: "contrast",
      foreground: rgbToHex(foreground),
      background: rgbToHex(backdrop.color),
      sampleLabel: `${node.name} boundary`,
    },
  });
}
