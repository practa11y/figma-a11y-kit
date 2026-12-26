import { buildStampSpec } from "../annotations/specs";
import { nextFocusIndex } from "../annotations/layout";
import type { StampSpec, StampTone } from "../annotations/types";
import type { StampRequest } from "../shared/messages";
import { PALETTE, hexToRgb01 } from "../tokens/palette";
import { ensureAnnotationLayer } from "./layer";

const FONT_REGULAR: FontName = { family: "Inter", style: "Regular" };
const FONT_MEDIUM: FontName = { family: "Inter", style: "Medium" };
const FONT_BOLD: FontName = { family: "Inter", style: "Bold" };

async function loadFonts(): Promise<void> {
  await Promise.all([
    figma.loadFontAsync(FONT_REGULAR),
    figma.loadFontAsync(FONT_MEDIUM),
    figma.loadFontAsync(FONT_BOLD),
  ]);
}

function toneColor(tone: StampTone): RGB {
  const map = {
    primary: PALETTE.light.primary,
    accent: PALETTE.light.accent,
    pass: PALETTE.light.pass,
    warning: PALETTE.light.warning,
    fail: PALETTE.light.fail,
    ink: PALETTE.light.ink,
  } as const;
  return hexToRgb01(map[tone]);
}

function toneOn(tone: StampTone): RGB {
  const map = {
    primary: PALETTE.light.primaryOn,
    accent: PALETTE.light.accentOn,
    pass: PALETTE.light.passOn,
    warning: PALETTE.light.warningOn,
    fail: PALETTE.light.failOn,
    ink: PALETTE.light.surface,
  } as const;
  return hexToRgb01(map[tone]);
}

function createText(characters: string, size: number, font: FontName, color: RGB): TextNode {
  const text = figma.createText();
  text.fontName = font;
  text.fontSize = size;
  text.characters = characters;
  text.fills = [{ type: "SOLID", color }];
  text.textAutoResize = "HEIGHT";
  return text;
}

function createPill(text: string, tone: StampTone): FrameNode {
  const pill = figma.createFrame();
  pill.name = "Pill";
  pill.layoutMode = "HORIZONTAL";
  pill.primaryAxisSizingMode = "AUTO";
  pill.counterAxisSizingMode = "AUTO";
  pill.paddingLeft = 8;
  pill.paddingRight = 8;
  pill.paddingTop = 4;
  pill.paddingBottom = 4;
  pill.cornerRadius = 999;
  pill.fills = [{ type: "SOLID", color: toneColor(tone) }];
  const label = createText(text, 11, FONT_MEDIUM, toneOn(tone));
  pill.appendChild(label);
  return pill;
}

function createRow(label: string, value: string, width: number): FrameNode {
  const row = figma.createFrame();
  row.name = label;
  row.layoutMode = "VERTICAL";
  row.primaryAxisSizingMode = "AUTO";
  row.counterAxisSizingMode = "FIXED";
  row.resize(width, 10);
  row.itemSpacing = 2;
  row.fills = [];
  const key = createText(label.toUpperCase(), 10, FONT_MEDIUM, hexToRgb01(PALETTE.light.inkMuted));
  key.resize(width, key.height);
  const val = createText(value, 12, FONT_REGULAR, hexToRgb01(PALETTE.light.ink));
  val.resize(width, val.height);
  row.appendChild(key);
  row.appendChild(val);
  return row;
}

export function renderStampCard(spec: StampSpec): FrameNode {
  const card = figma.createFrame();
  card.name = spec.name;
  card.layoutMode = "VERTICAL";
  card.primaryAxisSizingMode = "AUTO";
  card.counterAxisSizingMode = "FIXED";
  card.resize(spec.width, 10);
  card.paddingTop = 14;
  card.paddingRight = 14;
  card.paddingBottom = 14;
  card.paddingLeft = 14;
  card.itemSpacing = 8;
  card.cornerRadius = 12;
  card.fills = [{ type: "SOLID", color: hexToRgb01(PALETTE.light.surface) }];
  card.strokes = [{ type: "SOLID", color: hexToRgb01(spec.accent) }];
  card.strokeWeight = 2;

  const innerWidth = spec.width - 28;
  const eyebrow = createText(spec.eyebrow.toUpperCase(), 10, FONT_BOLD, hexToRgb01(spec.accent));
  eyebrow.resize(innerWidth, eyebrow.height);
  const title = createText(spec.title, 16, FONT_BOLD, hexToRgb01(PALETTE.light.ink));
  title.resize(innerWidth, title.height);
  const body = createText(spec.body, 12, FONT_REGULAR, hexToRgb01(PALETTE.light.inkMuted));
  body.resize(innerWidth, body.height);

  card.appendChild(eyebrow);
  card.appendChild(title);
  if (spec.pill) {
    card.appendChild(createPill(spec.pill.text, spec.pill.tone));
  }
  card.appendChild(body);
  for (const row of spec.rows) {
    card.appendChild(createRow(row.label, row.value, innerWidth));
  }
  return card;
}

export function currentFocusIndex(): number {
  const layer = figma.currentPage.findOne(
    (node) => node.type === "FRAME" && node.name === "Practa11y Annotations",
  );
  if (!layer || layer.type !== "FRAME") {
    return 1;
  }
  return nextFocusIndex(layer.children.map((child) => child.name));
}

export async function insertStamp(request: StampRequest): Promise<{ spec: StampSpec; nextFocusIndex: number }> {
  if (figma.editorType === "dev") {
    throw new Error("Dev Mode can inspect stamps. Switch to Design Mode to insert annotations.");
  }

  await loadFonts();
  const layer = await ensureAnnotationLayer();
  const spec = buildStampSpec(request, {
    nextFocusIndex: currentFocusIndex(),
    existingFocusNames: layer.children.map((child) => child.name),
  });
  const card = renderStampCard(spec);
  layer.appendChild(card);
  figma.currentPage.selection = [card];
  figma.viewport.scrollAndZoomIntoView([layer, card]);
  return { spec, nextFocusIndex: currentFocusIndex() };
}
