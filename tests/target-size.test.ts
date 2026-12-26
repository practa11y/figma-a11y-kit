import { describe, expect, it } from "vitest";
import { checkTargetSize } from "../src/rules/target-size";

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
});
