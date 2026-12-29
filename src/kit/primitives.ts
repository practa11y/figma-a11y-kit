import { solidPaint } from "../checks/paint";
import type { DesignNode } from "../checks/types";
import {
  KIT_BORDER_STROKE,
  KIT_FOCUS_STROKE,
  KIT_PAD,
  KIT_TARGET,
  KIT_WIDTH,
  type KitTheme,
} from "./tokens";

export type NodeBox = {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export function kitNode(
  partial: Partial<DesignNode> & Pick<DesignNode, "id" | "name" | "type" | "x" | "y" | "width" | "height">,
): DesignNode {
  return {
    visible: true,
    opacity: 1,
    fills: [],
    strokes: [],
    strokeWeight: 0,
    children: [],
    ...partial,
  };
}

export function decorative(node: DesignNode): DesignNode {
  return { ...node, interactive: false, focusable: false };
}

export function kitText(
  partial: NodeBox & {
    characters: string;
    fill: string;
    fontSize?: number;
    fontWeight?: number;
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    notes?: string;
  },
): DesignNode {
  const node = kitNode({
    id: partial.id,
    name: partial.name,
    type: "TEXT",
    x: partial.x,
    y: partial.y,
    width: partial.width,
    height: partial.height,
    fills: [solidPaint(partial.fill)],
    characters: partial.characters,
    fontSize: partial.fontSize ?? 16,
    fontWeight: partial.fontWeight ?? 400,
    interactive: false,
    focusable: false,
  });
  if (partial.headingLevel) {
    node.headingLevel = partial.headingLevel;
  }
  if (partial.notes) {
    node.notes = partial.notes;
  }
  return node;
}

export function heading1(id: string, text: string, theme: KitTheme, y = KIT_PAD): DesignNode {
  return kitText({
    id,
    name: `H1 ${text}`,
    x: KIT_PAD,
    y,
    width: KIT_WIDTH - KIT_PAD * 2,
    height: 36,
    characters: text,
    fill: theme.ink,
    fontSize: 28,
    fontWeight: 700,
    headingLevel: 1,
  });
}

export function heading2(id: string, text: string, theme: KitTheme, y: number, x = KIT_PAD): DesignNode {
  return kitText({
    id,
    name: `H2 ${text}`,
    x,
    y,
    width: KIT_WIDTH - KIT_PAD * 2,
    height: 28,
    characters: text,
    fill: theme.ink,
    fontSize: 20,
    fontWeight: 700,
    headingLevel: 2,
  });
}

export function focusRing(id: string, box: { x: number; y: number; width: number; height: number }, theme: KitTheme): DesignNode {
  return decorative(
    kitNode({
      id,
      name: "Focus ring",
      type: "RECTANGLE",
      x: box.x - 3,
      y: box.y - 3,
      width: box.width + 6,
      height: box.height + 6,
      strokes: [solidPaint(theme.focus)],
      strokeWeight: KIT_FOCUS_STROKE,
    }),
  );
}

export function labelText(id: string, text: string, theme: KitTheme, y: number, x = KIT_PAD): DesignNode {
  return kitText({
    id,
    name: `${text} label`,
    x,
    y,
    width: KIT_WIDTH - KIT_PAD * 2,
    height: 22,
    characters: text,
    fill: theme.ink,
    fontSize: 16,
    fontWeight: 700,
  });
}

export function hintText(id: string, text: string, theme: KitTheme, y: number, x = KIT_PAD): DesignNode {
  return kitText({
    id,
    name: "Hint text",
    x,
    y,
    width: KIT_WIDTH - KIT_PAD * 2,
    height: 22,
    characters: text,
    fill: theme.muted,
    fontSize: 16,
    notes: "Programmatically associated with the field through aria-describedby.",
  });
}

export function errorText(id: string, text: string, theme: KitTheme, y: number, x = KIT_PAD): DesignNode {
  return kitText({
    id,
    name: "Inline field error",
    x,
    y,
    width: KIT_WIDTH - KIT_PAD * 2,
    height: 22,
    characters: text,
    fill: theme.fail,
    fontSize: 16,
    fontWeight: 700,
    notes: "Inline error associated with the field. Also listed in the error summary.",
  });
}

export function bodyText(
  id: string,
  name: string,
  text: string,
  theme: KitTheme,
  box: { x: number; y: number; width: number; height: number },
  options: { muted?: boolean; weight?: number; notes?: string } = {},
): DesignNode {
  return kitText({
    id,
    name,
    ...box,
    characters: text,
    fill: options.muted ? theme.muted : theme.ink,
    fontSize: 16,
    fontWeight: options.weight ?? 400,
    ...(options.notes ? { notes: options.notes } : {}),
  });
}

export function controlFrame(
  partial: NodeBox & {
    theme: KitTheme;
    fill?: string;
    stroke?: string;
    notes?: string;
    interactive?: boolean;
    focusable?: boolean;
    children?: DesignNode[];
    componentName?: string;
    variantProperties?: Record<string, string>;
  },
): DesignNode {
  const interactive = partial.interactive ?? true;
  const focusable = partial.focusable ?? interactive;
  const node = kitNode({
    id: partial.id,
    name: partial.name,
    type: "FRAME",
    x: partial.x,
    y: partial.y,
    width: partial.width,
    height: partial.height,
    fills: [solidPaint(partial.fill ?? partial.theme.surface)],
    strokes: [solidPaint(partial.stroke ?? partial.theme.border)],
    strokeWeight: KIT_BORDER_STROKE,
    interactive,
    focusable,
    children: partial.children ?? [],
  });
  if (partial.notes) {
    node.notes = partial.notes;
  }
  if (partial.componentName) {
    node.componentName = partial.componentName;
  }
  if (partial.variantProperties) {
    node.variantProperties = partial.variantProperties;
  }
  if (focusable) {
    node.children = [...node.children, focusRing(`${partial.id}-focus`, partial, partial.theme)];
  }
  return node;
}

export function textControl(
  partial: NodeBox & {
    theme: KitTheme;
    value: string;
    notes?: string;
    fill?: string;
    stroke?: string;
    interactive?: boolean;
    focusable?: boolean;
    valueFill?: string;
  },
): DesignNode {
  const value = kitText({
    id: `${partial.id}-value`,
    name: `${partial.name} value`,
    x: partial.x + 12,
    y: partial.y + 11,
    width: partial.width - 24,
    height: 22,
    characters: partial.value,
    fill: partial.valueFill ?? partial.theme.ink,
    fontSize: 16,
  });
  return controlFrame({
    ...partial,
    children: [value],
  });
}

export function actionButton(
  partial: NodeBox & {
    theme: KitTheme;
    label: string;
    fill: string;
    labelFill: string;
    stroke?: string;
    notes?: string;
    interactive?: boolean;
    focusable?: boolean;
    name?: string;
  },
): DesignNode {
  const width = Math.max(partial.width, KIT_TARGET);
  const height = Math.max(partial.height, KIT_TARGET);
  const label = kitText({
    id: `${partial.id}-label`,
    name: `${partial.label} label`,
    x: partial.x + 12,
    y: partial.y + 11,
    width: width - 24,
    height: 22,
    characters: partial.label,
    fill: partial.labelFill,
    fontSize: 16,
    fontWeight: 700,
  });
  return controlFrame({
    id: partial.id,
    name: partial.name ?? `${partial.label} button`,
    x: partial.x,
    y: partial.y,
    width,
    height,
    theme: partial.theme,
    fill: partial.fill,
    stroke: partial.stroke ?? partial.fill,
    children: [label],
    ...(partial.notes ? { notes: partial.notes } : {}),
    ...(partial.interactive !== undefined ? { interactive: partial.interactive } : {}),
    ...(partial.focusable !== undefined ? { focusable: partial.focusable } : {}),
  });
}

export function linkControl(
  partial: Omit<NodeBox, "name"> & {
    name?: string;
    theme: KitTheme;
    label: string;
    notes?: string;
    current?: boolean;
  },
): DesignNode {
  const width = Math.max(partial.width, KIT_TARGET);
  const height = Math.max(partial.height, KIT_TARGET);
  const name = partial.name ?? `${partial.label} link`;
  const label = kitText({
    id: `${partial.id}-label`,
    name: `${partial.label} link label`,
    x: partial.x + 8,
    y: partial.y + 11,
    width: width - 16,
    height: 22,
    characters: partial.label,
    fill: partial.theme.primary,
    fontSize: 16,
    fontWeight: partial.current ? 700 : 400,
    notes: partial.current ? 'aria-current="page"' : "Underline the link so colour is not the only cue.",
  });
  return controlFrame({
    id: partial.id,
    name,
    x: partial.x,
    y: partial.y,
    width,
    height,
    theme: partial.theme,
    fill: partial.theme.surface,
    stroke: partial.current ? partial.theme.primary : partial.theme.border,
    children: [label],
    notes: partial.notes ?? (partial.current ? 'Current page. aria-current="page".' : "Standalone navigation link."),
  });
}

export function wrapComponent(
  id: string,
  name: string,
  theme: KitTheme,
  height: number,
  children: DesignNode[],
  notes?: string,
  width: number = KIT_WIDTH,
): DesignNode {
  const node = kitNode({
    id,
    name,
    type: "COMPONENT",
    x: 0,
    y: 0,
    width,
    height,
    fills: [solidPaint(theme.canvas)],
    interactive: false,
    focusable: false,
    componentName: name,
    children,
  });
  if (notes) {
    node.notes = notes;
  }
  return node;
}

export function maxBottom(nodes: DesignNode[]): number {
  return nodes.reduce((bottom, node) => Math.max(bottom, node.y + node.height), 0);
}
