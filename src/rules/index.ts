export {
  contrastRatio,
  evaluateContrast,
  formatRatio,
  parseHex,
  relativeLuminance,
} from "./contrast";
export type { ContrastResult, ContrastVerdict, Rgb255 } from "./contrast";
export { apcaLc, formatApca } from "./apca";
export { TARGET_SIZE_AA, TARGET_SIZE_AAA, checkTargetSize } from "./target-size";
export type { TargetSizeLevel, TargetSizeResult } from "./target-size";
export { parseHeadingLevel, validateHeadingOrder } from "./headings";
export type { HeadingIssue, HeadingIssueKind, HeadingLevel, HeadingValidation } from "./headings";
export {
  DEEP_DESIGN_IDS,
  NEW_WCAG_22_IDS,
  WCAG_22_CATALOG,
  catalogStats,
  getCriterion,
  searchCatalog,
  understandingUrl,
} from "./catalog";
export type { StampKind, WcagCriterion, WcagLevel, WcagPrinciple } from "./catalog";
