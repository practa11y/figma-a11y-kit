import { describe, expect, it } from "vitest";
import { checkTargetSize, evaluateSpacingException } from "../src/rules/target-size";

describe("target size checker", () => {
  it("passes AA and AAA at 44×44", () => {
    const result = checkTargetSize(44, 44);
    expect(result.aa).toBe("pass");
    expect(result.aaa).toBe("pass");
  });

  it("passes AA and fails AAA at 24×24", () => {
    const result = checkTargetSize(24, 24);
    expect(result.aa).toBe("pass");
    expect(result.aaa).toBe("fail");
  });

  it("fails AA when either side is under 24", () => {
    expect(checkTargetSize(23, 40).aa).toBe("fail");
    expect(checkTargetSize(40, 20).aa).toBe("fail");
  });

  it("rejects negative sizes", () => {
    expect(() => checkTargetSize(-1, 24)).toThrow(/non-negative/);
  });

  it("allows the 24 px spacing exception when undersized targets sit far apart", () => {
    const spaced = evaluateSpacingException(
      { id: "a", x: 0, y: 0, width: 16, height: 16 },
      [
        { id: "a", x: 0, y: 0, width: 16, height: 16 },
        { id: "b", x: 48, y: 0, width: 16, height: 16 },
      ],
    );
    expect(spaced.applies).toBe(true);
  });

  it("rejects the spacing exception when 24 px circles collide", () => {
    const crowded = evaluateSpacingException(
      { id: "a", x: 0, y: 0, width: 16, height: 16 },
      [
        { id: "a", x: 0, y: 0, width: 16, height: 16 },
        { id: "b", x: 18, y: 0, width: 16, height: 16 },
      ],
    );
    expect(crowded.applies).toBe(false);
    expect(crowded.blockedBy).toContain("b");
  });
});
