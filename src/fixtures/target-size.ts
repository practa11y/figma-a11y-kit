import { solidPaint } from "../checks/paint";
import type { DesignDocument } from "../checks/types";
import { frameDocument, node } from "./build";

export const targetPassFixture: DesignDocument = frameDocument({
  id: "target-pass",
  name: "Toolbar · Target pass",
  children: [
    node({
      id: "target-pass-save",
      name: "Save button",
      type: "FRAME",
      x: 24,
      y: 24,
      width: 120,
      height: 44,
      interactive: true,
      fills: [solidPaint("#0C5F5A")],
    }),
    node({
      id: "target-pass-cancel",
      name: "Cancel button",
      type: "FRAME",
      x: 160,
      y: 24,
      width: 120,
      height: 44,
      interactive: true,
      fills: [solidPaint("#FFFFFF")],
      strokes: [solidPaint("#5A6E7A")],
      strokeWeight: 2,
    }),
  ],
});

export const targetFailFixture: DesignDocument = frameDocument({
  id: "target-fail",
  name: "Toolbar · Target fail",
  children: [
    node({
      id: "target-fail-close",
      name: "Close icon button",
      type: "FRAME",
      x: 340,
      y: 12,
      width: 16,
      height: 16,
      interactive: true,
      fills: [solidPaint("#3D4F5C")],
    }),
    node({
      id: "target-fail-more",
      name: "More icon button",
      type: "FRAME",
      x: 360,
      y: 12,
      width: 16,
      height: 16,
      interactive: true,
      fills: [solidPaint("#3D4F5C")],
    }),
  ],
});

export const targetReviewFixture: DesignDocument = frameDocument({
  id: "target-review",
  name: "Toolbar · Target review",
  children: [
    node({
      id: "target-review-compact",
      name: "Filter chip button",
      type: "FRAME",
      x: 24,
      y: 24,
      width: 24,
      height: 24,
      interactive: true,
      fills: [solidPaint("#0C5F5A")],
    }),
    node({
      id: "target-review-spaced",
      name: "Tiny pin button",
      type: "FRAME",
      x: 200,
      y: 24,
      width: 18,
      height: 18,
      interactive: true,
      fills: [solidPaint("#0C5F5A")],
    }),
    node({
      id: "target-review-inline",
      name: "Inline text link",
      type: "TEXT",
      x: 24,
      y: 80,
      width: 80,
      height: 16,
      interactive: true,
      inline: true,
      characters: "privacy",
      fills: [solidPaint("#0C5F5A")],
    }),
  ],
});
