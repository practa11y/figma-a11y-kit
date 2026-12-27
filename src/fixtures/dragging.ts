import { solidPaint } from "../checks/paint";
import type { DesignDocument } from "../checks/types";
import { frameDocument, node } from "./build";

export const draggingPassFixture: DesignDocument = frameDocument({
  id: "drag-pass",
  name: "Playlist · Drag pass",
  children: [
    node({
      id: "drag-pass-handle",
      name: "Drag handle",
      type: "FRAME",
      x: 24,
      y: 24,
      width: 24,
      height: 44,
      fills: [solidPaint("#5A6E7A")],
    }),
    node({
      id: "drag-pass-up",
      name: "Move up button",
      type: "FRAME",
      x: 64,
      y: 24,
      width: 88,
      height: 44,
      interactive: true,
      fills: [solidPaint("#0C5F5A")],
    }),
    node({
      id: "drag-pass-down",
      name: "Move down button",
      type: "FRAME",
      x: 160,
      y: 24,
      width: 104,
      height: 44,
      interactive: true,
      fills: [solidPaint("#0C5F5A")],
    }),
  ],
});

export const draggingFailFixture: DesignDocument = frameDocument({
  id: "drag-fail",
  name: "Board · Drag fail",
  children: [
    node({
      id: "drag-fail-kanban",
      name: "Kanban card drag handle",
      type: "FRAME",
      x: 24,
      y: 24,
      width: 200,
      height: 80,
      fills: [solidPaint("#E7EEEF")],
    }),
    node({
      id: "drag-fail-slider",
      name: "Volume slider",
      type: "FRAME",
      x: 24,
      y: 128,
      width: 240,
      height: 24,
      interactive: true,
      fills: [solidPaint("#0C5F5A")],
    }),
  ],
});

export const draggingReviewFixture: DesignDocument = frameDocument({
  id: "drag-review",
  name: "Locator · Drag review",
  children: [
    node({
      id: "drag-review-map",
      name: "Clinic map pan surface",
      type: "FRAME",
      x: 0,
      y: 80,
      width: 390,
      height: 320,
      fills: [solidPaint("#E7EEEF")],
    }),
  ],
});
