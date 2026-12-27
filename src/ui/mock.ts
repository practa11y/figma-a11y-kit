import { PREVIEW_DOCUMENT } from "../fixtures/preview";
import type { SelectionSnapshot } from "../shared/selection";

export { PREVIEW_DOCUMENT };

export const MOCK_SELECTION: SelectionSnapshot = {
  pageName: PREVIEW_DOCUMENT.pageName,
  editorType: "preview",
  canMutateCanvas: true,
  nextFocusIndex: 1,
  nodes: PREVIEW_DOCUMENT.children
    .filter((node) => node.name !== "Sticky header")
    .slice(0, 6)
    .map((node) => {
      const snapshot: SelectionSnapshot["nodes"][number] = {
        id: node.id,
        name: node.name,
        type: node.type,
        width: node.width,
        height: node.height,
        x: node.x,
        y: node.y,
      };
      if (node.characters) {
        snapshot.characters = node.characters;
      }
      const fill = node.fills.find((paint) => paint.kind === "solid" && paint.color);
      if (fill?.color) {
        const toHex = (value: number) => Math.round(value).toString(16).padStart(2, "0").toUpperCase();
        snapshot.fill = `#${toHex(fill.color.r)}${toHex(fill.color.g)}${toHex(fill.color.b)}`;
      }
      snapshot.background = "#F3F6F7";
      return snapshot;
    }),
};
