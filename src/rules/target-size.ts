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

export type TargetBox = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type SpacingExceptionResult = {
  applies: boolean;
  nearestGap: number | null;
  blockedBy: string[];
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

function center(box: TargetBox): { x: number; y: number } {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

function circleHitsRect(cx: number, cy: number, radius: number, box: TargetBox): boolean {
  const nearestX = Math.min(Math.max(cx, box.x), box.x + box.width);
  const nearestY = Math.min(Math.max(cy, box.y), box.y + box.height);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

function circlesHit(ax: number, ay: number, ar: number, bx: number, by: number, br: number): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const limit = ar + br;
  return dx * dx + dy * dy < limit * limit;
}

function isUndersized(box: TargetBox): boolean {
  return box.width < TARGET_SIZE_AA || box.height < TARGET_SIZE_AA;
}

export function evaluateSpacingException(target: TargetBox, neighbours: TargetBox[]): SpacingExceptionResult {
  if (!isUndersized(target)) {
    return { applies: false, nearestGap: null, blockedBy: [] };
  }

  const radius = TARGET_SIZE_AA / 2;
  const origin = center(target);
  const blockedBy: string[] = [];
  let nearestGap: number | null = null;

  for (const neighbour of neighbours) {
    if (neighbour.id === target.id) {
      continue;
    }
    const other = center(neighbour);
    const gap = Math.hypot(origin.x - other.x, origin.y - other.y);
    nearestGap = nearestGap === null ? gap : Math.min(nearestGap, gap);

    if (isUndersized(neighbour)) {
      if (circlesHit(origin.x, origin.y, radius, other.x, other.y, radius)) {
        blockedBy.push(neighbour.id);
      }
    } else if (circleHitsRect(origin.x, origin.y, radius, neighbour)) {
      blockedBy.push(neighbour.id);
    }
  }

  return {
    applies: blockedBy.length === 0,
    nearestGap,
    blockedBy,
  };
}
