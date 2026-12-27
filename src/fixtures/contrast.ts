import { solidPaint } from "../checks/paint";
import type { DesignDocument } from "../checks/types";
import { frameDocument, node, textNode } from "./build";

export const contrastPassFixture: DesignDocument = frameDocument({
  id: "contrast-pass",
  name: "Account · Contrast pass",
  fill: "#FFFFFF",
  children: [
    textNode({
      id: "contrast-pass-body",
      name: "Body copy",
      x: 24,
      y: 24,
      width: 320,
      height: 48,
      characters: "Your statement is ready to download.",
      fill: "#10202B",
      fontSize: 16,
    }),
    textNode({
      id: "contrast-pass-title",
      name: "H1 Statements",
      x: 24,
      y: 80,
      width: 280,
      height: 36,
      characters: "Statements",
      fill: "#10202B",
      fontSize: 28,
      fontWeight: 700,
      headingLevel: 1,
    }),
    node({
      id: "contrast-pass-button",
      name: "Download button",
      type: "FRAME",
      x: 24,
      y: 140,
      width: 160,
      height: 44,
      interactive: true,
      fills: [solidPaint("#0C5F5A")],
      strokes: [solidPaint("#0C5F5A")],
      strokeWeight: 2,
    }),
  ],
});

export const contrastFailFixture: DesignDocument = frameDocument({
  id: "contrast-fail",
  name: "Account · Contrast fail",
  fill: "#FFFFFF",
  children: [
    textNode({
      id: "contrast-fail-body",
      name: "Muted helper",
      x: 24,
      y: 24,
      width: 320,
      height: 40,
      characters: "Optional nickname",
      fill: "#B7C4CE",
      fontSize: 16,
    }),
    node({
      id: "contrast-fail-input",
      name: "Nickname input",
      type: "FRAME",
      x: 24,
      y: 80,
      width: 240,
      height: 44,
      interactive: true,
      fills: [solidPaint("#FFFFFF")],
      strokes: [solidPaint("#E7EEEF")],
      strokeWeight: 1,
    }),
  ],
});

export const contrastReviewFixture: DesignDocument = frameDocument({
  id: "contrast-review",
  name: "Account · Contrast review",
  fill: "#FFFFFF",
  children: [
    textNode({
      id: "contrast-review-aaa",
      name: "Secondary label",
      x: 24,
      y: 24,
      width: 280,
      height: 24,
      characters: "Last updated yesterday",
      fill: "#5A6E7A",
      fontSize: 16,
    }),
    node({
      id: "contrast-review-photo",
      name: "Hero photo",
      type: "RECTANGLE",
      x: 0,
      y: 64,
      width: 390,
      height: 200,
      fills: [{ kind: "image", visible: true }],
      children: [
        textNode({
          id: "contrast-review-glass",
          name: "Glass caption",
          x: 24,
          y: 80,
          width: 280,
          height: 24,
          characters: "Shown over a photo",
          fill: "#10202B",
          fontSize: 16,
          opacity: 0.72,
        }),
      ],
    }),
  ],
});

export const contrastTranslucentPassFixture: DesignDocument = frameDocument({
  id: "contrast-translucent",
  name: "Overlay · Translucent pass",
  fill: "#10202B",
  children: [
    node({
      id: "contrast-translucent-scrim",
      name: "Scrim",
      type: "FRAME",
      x: 0,
      y: 0,
      width: 390,
      height: 200,
      fills: [solidPaint("#10202B", 0.72)],
      children: [
        textNode({
          id: "contrast-translucent-text",
          name: "Overlay title",
          x: 24,
          y: 24,
          width: 280,
          height: 32,
          characters: "Saved to your library",
          fill: "#FFFFFF",
          fontSize: 20,
          fontWeight: 700,
        }),
      ],
    }),
  ],
});
