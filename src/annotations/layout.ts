import type { PlacementBox, PlacementResult } from "./types";

const GAP = 16;

export function boxesOverlap(a: PlacementBox, b: PlacementBox): boolean {
  return !(
    a.x + a.width + GAP <= b.x ||
    b.x + b.width + GAP <= a.x ||
    a.y + a.height + GAP <= b.y ||
    b.y + b.height + GAP <= a.y
  );
}

export function placeWithoutOverlap(
  desired: PlacementBox,
  occupied: PlacementBox[],
): PlacementResult {
  const x = desired.x;
  let y = desired.y;
  let guard = 0;

  while (guard < 200) {
    const candidate = { ...desired, x, y };
    const hit = occupied.find((box) => boxesOverlap(candidate, box));
    if (!hit) {
      return { x, y };
    }
    y = hit.y + hit.height + GAP;
    guard += 1;
  }

  return { x, y };
}

export function nextFocusIndex(existingNames: string[]): number {
  const numbers = existingNames
    .map((name) => {
      const match = name.match(/Focus\s+(\d+)/i);
      return match?.[1] ? Number.parseInt(match[1], 10) : 0;
    })
    .filter((value) => value > 0);
  return numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
}
