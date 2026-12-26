export type TargetSizeLevel = "aa" | "aaa";

export type TargetSizeResult = {
  width: number;
  height: number;
  aaMinimum: 24;
  aaaMinimum: 44;
  aa: "pass" | "fail";
  aaa: "pass" | "fail";
  shortestSide: number;
};

export const TARGET_SIZE_AA = 24;
export const TARGET_SIZE_AAA = 44;

export function checkTargetSize(width: number, height: number): TargetSizeResult {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 0 || height < 0) {
    throw new Error("Target size requires non-negative finite width and height");
  }

  const shortestSide = Math.min(width, height);
  return {
    width,
    height,
    aaMinimum: TARGET_SIZE_AA,
    aaaMinimum: TARGET_SIZE_AAA,
    aa: width >= TARGET_SIZE_AA && height >= TARGET_SIZE_AA ? "pass" : "fail",
    aaa: width >= TARGET_SIZE_AAA && height >= TARGET_SIZE_AAA ? "pass" : "fail",
    shortestSide,
  };
}
