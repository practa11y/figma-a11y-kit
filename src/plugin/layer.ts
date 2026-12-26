import { PALETTE, hexToRgb01 } from "../tokens/palette";
import { placeWithoutOverlap } from "../annotations/layout";
import type { PlacementBox } from "../annotations/types";

export const ANNOTATION_LAYER_NAME = "Practa11y Annotations";

export async function ensureAnnotationLayer(): Promise<FrameNode> {
  const existing = figma.currentPage.findOne(
    (node) => node.type === "FRAME" && node.name === ANNOTATION_LAYER_NAME,
  );
  if (existing && existing.type === "FRAME") {
    return existing;
  }

  const layer = figma.createFrame();
  layer.name = ANNOTATION_LAYER_NAME;
  layer.layoutMode = "VERTICAL";
  layer.primaryAxisSizingMode = "AUTO";
  layer.counterAxisSizingMode = "AUTO";
  layer.itemSpacing = 16;
  layer.paddingTop = 24;
  layer.paddingRight = 24;
  layer.paddingBottom = 24;
  layer.paddingLeft = 24;
  layer.fills = [{ type: "SOLID", color: hexToRgb01(PALETTE.light.canvas) }];
  layer.cornerRadius = 16;
  layer.x = placementOrigin().x;
  layer.y = placementOrigin().y;
  figma.currentPage.appendChild(layer);
  return layer;
}

function placementOrigin(): { x: number; y: number } {
  const selection = figma.currentPage.selection[0];
  if (selection && "x" in selection && "width" in selection) {
    return {
      x: selection.x + selection.width + 48,
      y: selection.y,
    };
  }
  return { x: 80, y: 80 };
}

export function occupiedBoxes(layer: FrameNode): PlacementBox[] {
  return layer.children
    .filter((child): child is SceneNode => "x" in child && "width" in child)
    .map((child) => ({
      x: child.x,
      y: child.y,
      width: child.width,
      height: child.height,
    }));
}

export function placeCard(layer: FrameNode, width: number, height: number): { x: number; y: number } {
  const origin = {
    x: 24,
    y: 24,
    width,
    height,
  };
  return placeWithoutOverlap(origin, occupiedBoxes(layer));
}
