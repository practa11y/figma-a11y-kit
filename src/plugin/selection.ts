import type { SelectionNode, SelectionSnapshot } from "../shared/selection";

function rgbToHex(color: RGB): string {
  const toByte = (value: number) =>
    Math.round(Math.min(1, Math.max(0, value)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toByte(color.r)}${toByte(color.g)}${toByte(color.b)}`.toUpperCase();
}

function solidFill(node: SceneNode): string | undefined {
  if (!("fills" in node) || node.fills === figma.mixed || !Array.isArray(node.fills)) {
    return undefined;
  }
  const paint = node.fills.find((fill) => fill.type === "SOLID" && fill.visible !== false);
  if (!paint || paint.type !== "SOLID") {
    return undefined;
  }
  return rgbToHex(paint.color);
}

function parentBackground(node: SceneNode): string | undefined {
  let current: BaseNode | null = node.parent;
  while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
    if ("fills" in current) {
      const hex = solidFill(current as SceneNode);
      if (hex) {
        return hex;
      }
    }
    current = current.parent;
  }
  return "#FFFFFF";
}

export function serializeNode(node: SceneNode): SelectionNode {
  const snapshot: SelectionNode = {
    id: node.id,
    name: node.name,
    type: node.type,
    width: "width" in node ? node.width : 0,
    height: "height" in node ? node.height : 0,
    x: "x" in node ? node.x : 0,
    y: "y" in node ? node.y : 0,
  };

  if (node.type === "TEXT") {
    snapshot.characters = node.characters;
    const fill = solidFill(node);
    if (fill) {
      snapshot.fill = fill;
    }
    const background = parentBackground(node);
    if (background) {
      snapshot.background = background;
    }
  } else {
    const fill = solidFill(node);
    if (fill) {
      snapshot.fill = fill;
    }
  }

  return snapshot;
}

export function readSelection(nextFocusIndex: number): SelectionSnapshot {
  return {
    pageName: figma.currentPage.name,
    editorType: figma.editorType === "dev" ? "dev" : "figma",
    canMutateCanvas: figma.editorType !== "dev",
    nodes: figma.currentPage.selection.map(serializeNode),
    nextFocusIndex,
  };
}
