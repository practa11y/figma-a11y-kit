import { ANNOTATION_LAYER_NAME } from "./layer";
import type { DesignDocument, DesignNode, DesignPaint, Rgba255 } from "../checks/types";

function rgbToBytes(color: RGB): { r: number; g: number; b: number } {
  return {
    r: Math.round(Math.min(1, Math.max(0, color.r)) * 255),
    g: Math.round(Math.min(1, Math.max(0, color.g)) * 255),
    b: Math.round(Math.min(1, Math.max(0, color.b)) * 255),
  };
}

function serializePaints(paints: readonly Paint[] | PluginAPI["mixed"]): DesignPaint[] {
  if (paints === figma.mixed || !Array.isArray(paints)) {
    return [{ kind: "unknown", visible: true }];
  }
  return paints.map((paint) => {
    if (paint.visible === false) {
      return { kind: "solid", visible: false };
    }
    if (paint.type === "SOLID") {
      const rgb = rgbToBytes(paint.color);
      const color: Rgba255 = { ...rgb, a: paint.opacity ?? 1 };
      return { kind: "solid", color, visible: true };
    }
    if (paint.type === "IMAGE") {
      return { kind: "image", visible: true };
    }
    if (paint.type.startsWith("GRADIENT")) {
      return { kind: "gradient", visible: true };
    }
    return { kind: "unknown", visible: true };
  });
}

function absoluteBox(node: SceneNode): { x: number; y: number; width: number; height: number } {
  const width = "width" in node ? node.width : 0;
  const height = "height" in node ? node.height : 0;
  if ("absoluteTransform" in node) {
    return {
      x: node.absoluteTransform[0][2],
      y: node.absoluteTransform[1][2],
      width,
      height,
    };
  }
  const positioned = node as SceneNode & { x?: number; y?: number };
  return {
    x: positioned.x ?? 0,
    y: positioned.y ?? 0,
    width,
    height,
  };
}

function readFontSize(node: TextNode): number | undefined {
  return typeof node.fontSize === "number" ? node.fontSize : undefined;
}

function readFontWeight(node: TextNode): number | undefined {
  if (typeof node.fontWeight === "number") {
    return node.fontWeight;
  }
  const style = typeof node.fontName === "object" ? node.fontName.style : "";
  if (/bold|black|heavy/i.test(style)) {
    return 700;
  }
  if (style) {
    return 400;
  }
  return undefined;
}

export function serializeDesignNode(node: SceneNode): DesignNode {
  const box = absoluteBox(node);
  const serialized: DesignNode = {
    id: node.id,
    name: node.name,
    type: node.type,
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    visible: node.visible,
    opacity: "opacity" in node ? node.opacity : 1,
    fills: "fills" in node ? serializePaints(node.fills) : [],
    strokes: "strokes" in node ? serializePaints(node.strokes) : [],
    strokeWeight: "strokeWeight" in node && typeof node.strokeWeight === "number" ? node.strokeWeight : 0,
    children: [],
  };

  if (node.type === "TEXT") {
    serialized.characters = node.characters;
    const fontSize = readFontSize(node);
    if (fontSize !== undefined) {
      serialized.fontSize = fontSize;
    }
    const fontWeight = readFontWeight(node);
    if (fontWeight !== undefined) {
      serialized.fontWeight = fontWeight;
    }
  }

  if (node.type === "INSTANCE") {
    serialized.componentName = node.name;
    try {
      if (node.mainComponent?.name) {
        serialized.componentName = node.mainComponent.name;
      }
    } catch {
      serialized.componentName = node.name;
    }
    if (node.variantProperties) {
      serialized.variantProperties = { ...node.variantProperties };
    }
  }

  if (node.type === "COMPONENT") {
    serialized.componentName = node.name;
    if (node.variantProperties) {
      serialized.variantProperties = { ...node.variantProperties };
    }
  }

  const notes = node.getPluginData("practa11y-notes");
  if (notes) {
    serialized.notes = notes;
  }
  const kitComponentId = node.getPluginData("practa11y-kit-id");
  if (kitComponentId) {
    serialized.kitComponentId = kitComponentId;
  }
  const kitVariant = node.getPluginData("practa11y-kit-variant");
  if (kitVariant) {
    serialized.kitVariant = kitVariant;
  }

  if ("children" in node) {
    serialized.children = node.children
      .filter((child) => child.name !== ANNOTATION_LAYER_NAME)
      .map((child) => serializeDesignNode(child));
  }

  return serialized;
}

function documentFromSceneNode(node: SceneNode): DesignDocument {
  const serialized = serializeDesignNode(node);
  const document: DesignDocument = {
    id: serialized.id,
    name: serialized.name,
    pageName: figma.currentPage.name,
    width: serialized.width,
    height: serialized.height,
    fills: serialized.fills,
    children: serialized.children.length > 0 ? serialized.children : [serialized],
  };
  if (serialized.notes) {
    document.notes = serialized.notes;
  }
  if (serialized.kitComponentId) {
    document.kitComponentId = serialized.kitComponentId;
  }
  if (serialized.kitVariant) {
    document.kitVariant = serialized.kitVariant;
  }
  return document;
}

export function readDesignSelection(): DesignDocument[] {
  const selection = figma.currentPage.selection.filter((node) => node.name !== ANNOTATION_LAYER_NAME);
  if (selection.length > 0) {
    return selection.map((node) => documentFromSceneNode(node));
  }

  const frames = figma.currentPage.children.filter(
    (node): node is SceneNode => node.name !== ANNOTATION_LAYER_NAME && "width" in node,
  );
  if (frames.length === 0) {
    return [
      {
        id: figma.currentPage.id,
        name: figma.currentPage.name,
        pageName: figma.currentPage.name,
        width: 0,
        height: 0,
        fills: [],
        children: [],
      },
    ];
  }
  return frames.map((node) => documentFromSceneNode(node));
}

export async function focusSceneNode(nodeId: string): Promise<boolean> {
  const node = await figma.getNodeByIdAsync(nodeId);
  if (!node || node.type === "DOCUMENT" || node.type === "PAGE") {
    return false;
  }
  const scene = node as SceneNode;
  figma.currentPage.selection = [scene];
  figma.viewport.scrollAndZoomIntoView([scene]);
  return true;
}
