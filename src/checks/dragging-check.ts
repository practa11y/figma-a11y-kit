import { makeFinding } from "./finding";
import { annotationHaystack, nodeText, walkNodes } from "./tree";
import type { DesignCheckFinding, DesignDocument, DesignNode } from "./types";

const DRAG_PATTERN =
  /\b(drag(?:[- ]?handle)?|slider|reorder(?:able)?|sortable|kanban|map[- ]?pan|grabber|swipe|scrubber)\b/i;
const ALTERNATIVE_PATTERN =
  /\b(move up|move down|move left|move right|increment|decrement|stepper|nudge|previous|next|single[- ]pointer|dragging alternative|use buttons|plus|minus|\+|−)\b/i;
const MAP_PATTERN = /\b(map[- ]?pan|map)\b/i;

function isDragNode(node: DesignNode): boolean {
  return DRAG_PATTERN.test(nodeText(node));
}

function hasLocalAlternative(node: DesignNode, document: DesignDocument): boolean {
  if (ALTERNATIVE_PATTERN.test(nodeText(node))) {
    return true;
  }
  const siblings = walkNodes(document.children).map((visit) => visit.node);
  return siblings.some((other) => other.id !== node.id && ALTERNATIVE_PATTERN.test(nodeText(other)));
}

export function checkDragging(document: DesignDocument): DesignCheckFinding[] {
  const dragNodes = walkNodes(document.children)
    .map((visit) => visit.node)
    .filter((node) => isDragNode(node));

  if (dragNodes.length === 0) {
    return [
      makeFinding({
        id: `${document.id}-drag-none`,
        category: "dragging",
        criterionIds: ["2.5.7"],
        title: "Dragging movements",
        outcome: "pass",
        detail: "No drag handles, sliders, or reorderable surfaces were found.",
        guidance: "If a later state adds dragging, pair it with a single-pointer control.",
      }),
    ];
  }

  const haystack = annotationHaystack(document);

  return dragNodes.map((node) => {
    const alternative = hasLocalAlternative(node, document) || ALTERNATIVE_PATTERN.test(haystack);
    const mapLike = MAP_PATTERN.test(nodeText(node));

    if (alternative) {
      return makeFinding({
        id: `${node.id}-drag`,
        category: "dragging",
        criterionIds: ["2.5.7"],
        title: `${node.name} dragging alternative`,
        outcome: "pass",
        detail: "A single-pointer alternative is present beside this dragging action.",
        guidance: "Keep the buttons or fields available in every state that supports dragging.",
        nodeId: node.id,
        nodeName: node.name,
        stamp: {
          kind: "target",
          width: node.width,
          height: node.height,
          draggingAlternative: node.notes || "Single-pointer alternative present",
        },
      });
    }

    if (mapLike) {
      return makeFinding({
        id: `${node.id}-drag`,
        category: "dragging",
        criterionIds: ["2.5.7"],
        title: `${node.name} dragging alternative`,
        outcome: "needs-review",
        detail: "Map panning often relies on dragging. Confirm a single-pointer way to reach the same place or complete the task.",
        guidance: "Add zoom, search, or directional controls, or stamp why dragging is essential for this map.",
        nodeId: node.id,
        nodeName: node.name,
        stamp: {
          kind: "target",
          width: node.width,
          height: node.height,
          draggingAlternative: "Add pan buttons or search as a single-pointer alternative.",
        },
      });
    }

    return makeFinding({
      id: `${node.id}-drag`,
      category: "dragging",
      criterionIds: ["2.5.7"],
      title: `${node.name} dragging alternative`,
      outcome: "fail",
      detail: "This layer looks draggable and no single-pointer alternative was found.",
      guidance: "Add move, increment, or reorder buttons, or stamp an explicit dragging-alternative note.",
      nodeId: node.id,
      nodeName: node.name,
      stamp: {
        kind: "target",
        width: node.width,
        height: node.height,
        draggingAlternative: "Add a single-pointer alternative for this drag action.",
      },
    });
  });
}
