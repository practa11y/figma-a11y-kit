import { hexToRgb01, type HexColor } from "../tokens/palette";
import { generateKitComponent } from "../kit/generate";
import type { KitInsertRequest } from "../kit/types";
import type { DesignNode } from "../checks/types";
import { rgbToHex } from "../checks/paint";
import { insertStamp } from "./stamps";

const FONT_REGULAR: FontName = { family: "Inter", style: "Regular" };
const FONT_BOLD: FontName = { family: "Inter", style: "Bold" };

async function loadFonts(): Promise<void> {
  await Promise.all([figma.loadFontAsync(FONT_REGULAR), figma.loadFontAsync(FONT_BOLD)]);
}

function paintHex(node: DesignNode, kind: "fills" | "strokes"): HexColor | undefined {
  const paints = kind === "fills" ? node.fills : node.strokes;
  const solid = [...paints].reverse().find((paint) => paint.visible !== false && paint.kind === "solid" && paint.color);
  if (!solid?.color) {
    return undefined;
  }
  return rgbToHex(solid.color) as HexColor;
}

function applyBox(target: SceneNode, node: DesignNode, originX: number, originY: number): void {
  target.name = node.name;
  target.x = node.x - originX;
  target.y = node.y - originY;
  if ("resize" in target) {
    target.resize(Math.max(node.width, 1), Math.max(node.height, 1));
  }
  if ("opacity" in target) {
    target.opacity = node.opacity;
  }
  target.visible = node.visible;
}

function storeKitData(target: SceneNode, node: DesignNode, request?: KitInsertRequest): void {
  if (node.notes) {
    target.setPluginData("practa11y-notes", node.notes);
  }
  if (request) {
    target.setPluginData("practa11y-kit-id", request.componentId);
    target.setPluginData("practa11y-kit-variant", request.variant);
  }
}

async function renderNode(
  node: DesignNode,
  parent: FrameNode | ComponentNode,
  originX: number,
  originY: number,
  request?: KitInsertRequest,
): Promise<SceneNode> {
  if (node.type === "TEXT") {
    const text = figma.createText();
    text.fontName = (node.fontWeight ?? 400) >= 700 ? FONT_BOLD : FONT_REGULAR;
    text.fontSize = node.fontSize ?? 16;
    text.characters = node.characters ?? node.name;
    const fill = paintHex(node, "fills");
    text.fills = fill ? [{ type: "SOLID", color: hexToRgb01(fill) }] : [];
    text.textAutoResize = "NONE";
    applyBox(text, node, originX, originY);
    storeKitData(text, node);
    parent.appendChild(text);
    return text;
  }

  const frame = node.type === "COMPONENT" && parent.type !== "COMPONENT" ? figma.createComponent() : figma.createFrame();
  applyBox(frame, node, originX, originY);
  const fill = paintHex(node, "fills");
  frame.fills = fill ? [{ type: "SOLID", color: hexToRgb01(fill) }] : [];
  const stroke = paintHex(node, "strokes");
  frame.strokes = stroke ? [{ type: "SOLID", color: hexToRgb01(stroke) }] : [];
  frame.strokeWeight = node.strokeWeight;
  frame.clipsContent = false;
  storeKitData(frame, node, request);
  parent.appendChild(frame);

  for (const child of node.children) {
    await renderNode(child, frame, node.x, node.y);
  }
  return frame;
}

function placementOrigin(): { x: number; y: number } {
  const selection = figma.currentPage.selection[0];
  if (selection && "x" in selection && "width" in selection) {
    return { x: selection.x + selection.width + 48, y: selection.y };
  }
  return { x: 80, y: 80 };
}

export async function insertKitComponent(request: KitInsertRequest): Promise<{ name: string; variant: string }> {
  if (figma.editorType === "dev") {
    throw new Error("Dev Mode can inspect the kit. Switch to Design Mode to insert components.");
  }

  await loadFonts();
  const generated = generateKitComponent(request.componentId, {
    variant: request.variant,
    theme: request.theme,
    includeStamps: request.includeStamps,
  });

  const origin = placementOrigin();
  const host = figma.createFrame();
  host.name = generated.node.name;
  host.fills = [];
  host.x = origin.x;
  host.y = origin.y;
  host.resize(generated.node.width, generated.node.height);
  figma.currentPage.appendChild(host);

  storeKitData(host, generated.node, request);
  const rendered = await renderNode(generated.node, host, 0, 0, request);
  rendered.x = 0;
  rendered.y = 0;
  host.resize(generated.node.width, generated.node.height);
  host.name = generated.node.name;
  figma.currentPage.selection = [host];
  figma.viewport.scrollAndZoomIntoView([host]);

  if (request.includeStamps) {
    for (const stamp of generated.stamps) {
      await insertStamp(stamp);
    }
    figma.currentPage.selection = [host];
  }

  return { name: generated.node.name, variant: generated.variant };
}
