import type { DesignDocument, DesignNode } from "./types";

export type WalkVisit = {
  node: DesignNode;
  ancestors: DesignNode[];
  depth: number;
};

const INTERACTIVE_NAME =
  /\b(button|btn|link|checkbox|radio|switch|toggle|tab|input|select|combobox|slider|icon[- ]?button|close|menu item|cta|submit|hit[- ]?area)\b/i;

const FOCUSABLE_NAME =
  /\b(button|btn|link|checkbox|radio|switch|toggle|tab|input|select|combobox|slider|textbox|field|icon[- ]?button|close|menu)\b/i;

const STICKY_NAME = /\b(sticky|fixed|pinned|cookie|consent|banner|toast|chat launcher|snackbar)\b/i;
const CHROME_NAME = /\b(header|footer|masthead|top bar|bottom bar|app bar)\b/i;
const INLINE_NAME = /\b(inline|in[- ]sentence|text link)\b/i;
const ESSENTIAL_NAME = /\b(essential|required by law|map pin)\b/i;
const HEADING_NAME = /(?:^|\b)(?:H|heading\s*)([1-6])\b/i;

export function isDesignDocument(value: unknown): value is DesignDocument {
  return Boolean(
    value &&
      typeof value === "object" &&
      "children" in value &&
      "fills" in value &&
      "pageName" in value &&
      !("type" in value && "opacity" in value),
  );
}

export function documentFromNode(node: DesignNode, pageName = "Page"): DesignDocument {
  const document: DesignDocument = {
    id: node.id,
    name: node.name,
    pageName,
    width: node.width,
    height: node.height,
    fills: node.fills,
    children: node.children,
  };
  if (node.notes) {
    document.notes = node.notes;
  }
  if (node.kitComponentId) {
    document.kitComponentId = node.kitComponentId;
  }
  if (node.kitVariant) {
    document.kitVariant = node.kitVariant;
  }
  return document;
}

export function normalizeDocuments(input: DesignDocument | DesignNode | DesignDocument[] | DesignNode[]): DesignDocument[] {
  const list = Array.isArray(input) ? input : [input];
  return list.map((item, index) => {
    if (isDesignDocument(item)) {
      return item;
    }
    if (item.type === "FRAME" || item.type === "COMPONENT" || item.type === "INSTANCE" || item.children.length > 0) {
      return documentFromNode(item);
    }
    return {
      id: `selection-${index + 1}`,
      name: item.name,
      pageName: "Selection",
      width: item.width,
      height: item.height,
      fills: item.fills,
      children: [item],
    };
  });
}

export function walkNodes(nodes: DesignNode[], ancestors: DesignNode[] = []): WalkVisit[] {
  const visits: WalkVisit[] = [];
  for (const node of nodes) {
    if (!node.visible) {
      continue;
    }
    visits.push({ node, ancestors, depth: ancestors.length });
    visits.push(...walkNodes(node.children, [...ancestors, node]));
  }
  return visits;
}

export function nodeText(node: DesignNode): string {
  return `${node.name} ${node.characters ?? ""} ${node.notes ?? ""} ${node.componentName ?? ""}`.trim();
}

export function matchesName(node: DesignNode, pattern: RegExp): boolean {
  return pattern.test(nodeText(node));
}

export function isInteractive(node: DesignNode): boolean {
  if (node.interactive === true) {
    return true;
  }
  if (node.interactive === false) {
    return false;
  }
  if (node.type === "INSTANCE" || node.type === "COMPONENT") {
    return INTERACTIVE_NAME.test(nodeText(node)) || FOCUSABLE_NAME.test(node.componentName ?? "");
  }
  return INTERACTIVE_NAME.test(nodeText(node));
}

export function isFocusable(node: DesignNode): boolean {
  if (node.focusable === true) {
    return true;
  }
  if (node.focusable === false) {
    return false;
  }
  return isInteractive(node) || FOCUSABLE_NAME.test(nodeText(node));
}

export function isStickyChrome(node: DesignNode, document: DesignDocument): boolean {
  if (node.sticky === true) {
    return true;
  }
  if (STICKY_NAME.test(nodeText(node))) {
    return true;
  }
  if (!CHROME_NAME.test(node.name)) {
    return false;
  }
  const nearTop = node.y <= document.height * 0.08;
  const nearBottom = node.y + node.height >= document.height * 0.92;
  return nearTop || nearBottom;
}

export function isInlineTarget(node: DesignNode): boolean {
  return node.inline === true || INLINE_NAME.test(nodeText(node));
}

export function isEssentialTarget(node: DesignNode): boolean {
  return node.essential === true || ESSENTIAL_NAME.test(nodeText(node));
}

export function headingLevelFromNode(node: DesignNode): number | null {
  if (node.headingLevel) {
    return node.headingLevel;
  }
  const fromName = node.name.match(HEADING_NAME);
  if (fromName?.[1]) {
    return Number.parseInt(fromName[1], 10);
  }
  const fromText = node.characters?.match(HEADING_NAME);
  if (fromText?.[1]) {
    return Number.parseInt(fromText[1], 10);
  }
  return null;
}

export function headingText(node: DesignNode): string {
  const raw = (node.characters ?? node.name).replace(HEADING_NAME, "").replace(/^[\s:·|-]+/, "").trim();
  return raw;
}

export function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function fullyCovered(
  inner: { x: number; y: number; width: number; height: number },
  outer: { x: number; y: number; width: number; height: number },
): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

export function centerOf(node: { x: number; y: number; width: number; height: number }): { x: number; y: number } {
  return { x: node.x + node.width / 2, y: node.y + node.height / 2 };
}

export function circleIntersectsRect(
  cx: number,
  cy: number,
  radius: number,
  rect: { x: number; y: number; width: number; height: number },
): boolean {
  const nearestX = Math.min(Math.max(cx, rect.x), rect.x + rect.width);
  const nearestY = Math.min(Math.max(cy, rect.y), rect.y + rect.height);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

export function circlesIntersect(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const limit = ar + br;
  return dx * dx + dy * dy < limit * limit;
}

export function annotationHaystack(document: DesignDocument): string {
  return walkNodes(document.children)
    .map((visit) => nodeText(visit.node))
    .join(" \n ")
    .toLowerCase();
}
