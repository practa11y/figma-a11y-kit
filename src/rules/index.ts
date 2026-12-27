export {
  contrastRatio,
  evaluateContrast,
  evaluateTextContrast,
  evaluateUiContrast,
  formatRatio,
  isLargeText,
  parseHex,
  relativeLuminance,
} from "./contrast";
export type {
  ContrastOutcome,
  ContrastResult,
  ContrastVerdict,
  Rgb255,
  TextContrastEvaluation,
  UiContrastEvaluation,
} from "./contrast";
export { apcaLc, formatApca } from "./apca";
export { TARGET_SIZE_AA, TARGET_SIZE_AAA, checkTargetSize, evaluateSpacingException } from "./target-size";
export type { SpacingExceptionResult, TargetBox, TargetSizeLevel, TargetSizeResult } from "./target-size";
export { auditHeadingOutline, parseHeadingLevel, validateHeadingOrder } from "./headings";
export type {
  HeadingAudit,
  HeadingFix,
  HeadingIssue,
  HeadingIssueKind,
  HeadingLevel,
  HeadingOutlineEntry,
  HeadingValidation,
} from "./headings";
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
