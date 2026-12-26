import type { SelectionSnapshot } from "../shared/selection";

export const MOCK_SELECTION: SelectionSnapshot = {
  pageName: "Checkout · Desktop",
  editorType: "preview",
  canMutateCanvas: true,
  nextFocusIndex: 1,
  nodes: [
    {
      id: "preview-pay",
      name: "Pay now",
      type: "FRAME",
      width: 128,
      height: 40,
      x: 64,
      y: 220,
      fill: "#0C5F5A",
      background: "#FFFFFF",
    },
    {
      id: "preview-title",
      name: "H1 Order summary",
      type: "TEXT",
      width: 240,
      height: 32,
      x: 64,
      y: 48,
      characters: "Order summary",
      fill: "#10202B",
      background: "#F3F6F7",
    },
    {
      id: "preview-icon",
      name: "Close",
      type: "FRAME",
      width: 20,
      height: 20,
      x: 360,
      y: 24,
      fill: "#3D4F5C",
      background: "#FFFFFF",
    },
  ],
};
