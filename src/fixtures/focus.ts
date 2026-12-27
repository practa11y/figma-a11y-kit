import { solidPaint } from "../checks/paint";
import type { DesignDocument } from "../checks/types";
import { frameDocument, node } from "./build";

function focusRing(id: string, thickness: number, color: string) {
  return node({
    id,
    name: "Focus ring",
    type: "RECTANGLE",
    x: 0,
    y: 0,
    width: 128,
    height: 44,
    strokes: [solidPaint(color)],
    strokeWeight: thickness,
  });
}

export const focusPassFixture: DesignDocument = frameDocument({
  id: "focus-pass",
  name: "Form · Focus pass",
  height: 640,
  children: [
    node({
      id: "focus-pass-header",
      name: "Sticky header",
      type: "FRAME",
      x: 0,
      y: 0,
      width: 390,
      height: 56,
      sticky: true,
      fills: [solidPaint("#F3F6F7")],
    }),
    node({
      id: "focus-pass-button",
      name: "Continue button",
      type: "COMPONENT",
      x: 24,
      y: 120,
      width: 160,
      height: 44,
      interactive: true,
      componentName: "Continue",
      variantProperties: { State: "Focus" },
      fills: [solidPaint("#0C5F5A")],
      children: [focusRing("focus-pass-ring", 3, "#0C5F5A")],
    }),
  ],
});

export const focusFailFixture: DesignDocument = frameDocument({
  id: "focus-fail",
  name: "Form · Focus fail",
  height: 640,
  children: [
    node({
      id: "focus-fail-header",
      name: "Sticky header",
      type: "FRAME",
      x: 0,
      y: 0,
      width: 390,
      height: 80,
      sticky: true,
      fills: [solidPaint("#F3F6F7")],
    }),
    node({
      id: "focus-fail-field",
      name: "Email input",
      type: "FRAME",
      x: 24,
      y: 20,
      width: 240,
      height: 40,
      interactive: true,
      fills: [solidPaint("#FFFFFF")],
      strokes: [solidPaint("#5A6E7A")],
      strokeWeight: 2,
    }),
    node({
      id: "focus-fail-button",
      name: "Submit button",
      type: "FRAME",
      x: 24,
      y: 200,
      width: 140,
      height: 44,
      interactive: true,
      fills: [solidPaint("#0C5F5A")],
    }),
  ],
});

export const focusReviewFixture: DesignDocument = frameDocument({
  id: "focus-review",
  name: "Form · Focus review",
  height: 640,
  children: [
    node({
      id: "focus-review-footer",
      name: "Sticky footer",
      type: "FRAME",
      x: 0,
      y: 580,
      width: 390,
      height: 60,
      sticky: true,
      fills: [solidPaint("#E7EEEF")],
    }),
    node({
      id: "focus-review-button",
      name: "Pay now button",
      type: "COMPONENT",
      x: 24,
      y: 560,
      width: 160,
      height: 44,
      interactive: true,
      componentName: "Pay now",
      fills: [solidPaint("#0C5F5A")],
      children: [focusRing("focus-review-ring", 2, "#0C5F5A")],
    }),
  ],
});
