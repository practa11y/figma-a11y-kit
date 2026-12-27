export { runDesignChecks, emptyDesignReport } from "./runner";
export { checkContrast } from "./contrast-check";
export { checkTargetSizes } from "./target-size-check";
export { checkFocus } from "./focus-check";
export { checkHeadings, collectHeadingOutline } from "./heading-check";
export { checkDragging } from "./dragging-check";
export { checkAuthAndRedundantEntry } from "./auth-check";
export { compositeRgba, flattenOn, hexToRgba, isLargeText, resolveBackdrop, solidPaint } from "./paint";
export type {
  CheckCategory,
  CheckOutcome,
  DesignCheckFinding,
  DesignCheckInput,
  DesignCheckReport,
  DesignDocument,
  DesignNode,
  DesignPaint,
  HeadingOutlineItem,
  PaintKind,
  Rgba255,
} from "./types";
