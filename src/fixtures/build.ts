import { solidPaint } from "../checks/paint";
import type { DesignDocument, DesignNode, DesignPaint } from "../checks/types";

export function node(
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

export function textNode(
  partial: Partial<DesignNode> &
    Pick<DesignNode, "id" | "name" | "x" | "y" | "width" | "height" | "characters"> & {
      fill: string;
      fontSize: number;
      fontWeight?: number;
    },
): DesignNode {
  return node({
    type: "TEXT",
    fills: [solidPaint(partial.fill)],
    fontWeight: partial.fontWeight ?? 400,
    ...partial,
  });
}

export function frameDocument(
  partial: Partial<DesignDocument> & Pick<DesignDocument, "id" | "name" | "children"> & { fill?: string },
): DesignDocument {
  const fills: DesignPaint[] = partial.fills ?? [solidPaint(partial.fill ?? "#FFFFFF")];
  return {
    pageName: partial.pageName ?? "Fixtures",
    width: partial.width ?? 390,
    height: partial.height ?? 844,
    fills,
    ...partial,
  };
}
