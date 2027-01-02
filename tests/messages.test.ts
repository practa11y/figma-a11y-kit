import { describe, expect, it } from "vitest";
import {
  deserializeMessage,
  isPluginToUiMessage,
  isUiToPluginMessage,
  serializeMessage,
  wrapForFigma,
} from "../src/shared/messages";

describe("message protocol", () => {
  it("round-trips a stamp insertion message", () => {
    const message = {
      type: "insert-stamp" as const,
      payload: {
        kind: "landmark" as const,
        role: "main" as const,
        label: "Main content",
      },
    };
    const restored = deserializeMessage(serializeMessage(message));
    expect(restored).toEqual(message);
    expect(isUiToPluginMessage(restored)).toBe(true);
  });

  it("recognises plugin-to-UI status messages", () => {
    const message = { type: "status" as const, message: "Inserted stamp" };
    expect(isPluginToUiMessage(message)).toBe(true);
    expect(deserializeMessage(serializeMessage(message))).toEqual(message);
  });

  it("wraps UI messages for the Figma iframe bridge", () => {
    expect(wrapForFigma({ type: "ui-ready" })).toEqual({
      pluginMessage: { type: "ui-ready" },
    });
  });

  it("rejects unknown payloads", () => {
    expect(() => deserializeMessage(JSON.stringify({ type: "nope" }))).toThrow(/Unknown/);
  });

  it("round-trips kit insertion messages", () => {
    const message = {
      type: "insert-kit-component" as const,
      payload: {
        componentId: "text-input" as const,
        variant: "error",
        includeStamps: true,
        theme: "light" as const,
      },
    };
    expect(isUiToPluginMessage(message)).toBe(true);
    expect(deserializeMessage(serializeMessage(message))).toEqual(message);
    expect(isPluginToUiMessage({ type: "kit-inserted", componentId: "text-input", name: "Text input", variant: "error" })).toBe(
      true,
    );
  });

  it("round-trips handoff annotation and export messages", () => {
    expect(isUiToPluginMessage({ type: "write-native-annotations" })).toBe(true);
    expect(isUiToPluginMessage({ type: "export-handoff", format: "csv" })).toBe(true);
    expect(
      isPluginToUiMessage({
        type: "native-annotations-written",
        written: 3,
        skipped: 0,
        categoryLabel: "Accessibility",
        categorySource: "preset-accessibility",
      }),
    ).toBe(true);
    const exported = {
      type: "handoff-exported" as const,
      format: "markdown" as const,
      filename: "practa11y-handoff.md",
      mimeType: "text/markdown;charset=utf-8",
      content: "# Spec",
      frameCount: 1,
      issueCount: 2,
    };
    expect(isPluginToUiMessage(exported)).toBe(true);
    expect(deserializeMessage(serializeMessage(exported))).toEqual(exported);
  });

  it("round-trips design-check and focus-node messages", () => {
    expect(isUiToPluginMessage({ type: "run-design-checks" })).toBe(true);
    expect(isUiToPluginMessage({ type: "focus-node", nodeId: "12:4" })).toBe(true);
    const reportMessage = {
      type: "design-check-result" as const,
      report: {
        documentId: "frame",
        documentName: "Checkout",
        pageName: "Page",
        findings: [],
        counts: { pass: 0, fail: 0, needsReview: 0 },
        groups: { pass: [], fail: [], needsReview: [] },
        headingOutline: [],
      },
    };
    expect(isPluginToUiMessage(reportMessage)).toBe(true);
    expect(deserializeMessage(serializeMessage(reportMessage))).toEqual(reportMessage);
  });
});
