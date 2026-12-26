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
});
