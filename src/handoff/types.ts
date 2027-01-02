import type { CheckOutcome } from "../checks/types";
import type { WcagLevel } from "../rules/catalog";
import type { KitComponentId } from "../kit/types";

export const HANDOFF_SCHEMA_VERSION = "1.0.0";
export const HANDOFF_SCHEMA_ID = "https://practa11y.com/schemas/figma-a11y-kit/handoff-1.0.0.json";

export type HandoffLandmark = {
  nodeId: string;
  name: string;
  role: string;
  label: string;
};

export type HandoffHeading = {
  nodeId: string;
  nodeName: string;
  level: number;
  text: string;
};

export type HandoffOrderItem = {
  index: number;
  nodeId: string;
  name: string;
  role: string;
};

export type HandoffNamedControl = {
  nodeId: string;
  name: string;
  accessibleName: string;
  role: string;
};

export type HandoffState = {
  nodeId: string;
  name: string;
  state: string;
};

export type HandoffKeyboardEntry = {
  nodeId: string;
  name: string;
  keys: string[];
};

export type HandoffIssue = {
  id: string;
  nodeId?: string;
  nodeName?: string;
  frameId: string;
  frameName: string;
  criterionIds: string[];
  level: WcagLevel | "unknown";
  outcome: Exclude<CheckOutcome, "pass">;
  title: string;
  detail: string;
  suggestedFix: string;
};

export type HandoffNodeRecord = {
  id: string;
  name: string;
  type: string;
  role: string;
  accessibleName: string;
  headingLevel?: number;
  landmarkRole?: string;
  focusIndex?: number;
  readingIndex: number;
  states: string[];
  keyboard: string[];
  kitComponentId?: KitComponentId;
  kitVariant?: string;
  criterionIds: string[];
  notes?: string;
};

export type HandoffCriterionRecord = {
  id: string;
  title: string;
  level: WcagLevel | "unknown";
  nodeIds: string[];
  issueIds: string[];
  outcomes: CheckOutcome[];
};

export type HandoffFrameSpec = {
  id: string;
  name: string;
  pageName: string;
  headings: HandoffHeading[];
  landmarks: HandoffLandmark[];
  readingOrder: HandoffOrderItem[];
  focusOrder: HandoffOrderItem[];
  accessibleNames: HandoffNamedControl[];
  states: HandoffState[];
  keyboard: HandoffKeyboardEntry[];
  issues: HandoffIssue[];
  nodes: Record<string, HandoffNodeRecord>;
  criteria: Record<string, HandoffCriterionRecord>;
};

export type HandoffBundle = {
  schemaVersion: typeof HANDOFF_SCHEMA_VERSION;
  schema: typeof HANDOFF_SCHEMA_ID;
  generator: "Practa11y Figma A11y Kit";
  wcagVersion: "2.2";
  pageName: string;
  frames: HandoffFrameSpec[];
};

export type NativeAnnotationDraft = {
  nodeId: string;
  nodeName: string;
  labelMarkdown: string;
};

export type AnnotationCategoryChoice = {
  id?: string;
  label: string;
  source: "preset-accessibility" | "existing-practa11y" | "created-practa11y" | "none";
};

export type ExistingAnnotation = {
  label?: string;
  labelMarkdown?: string;
  categoryId?: string;
  properties?: ReadonlyArray<{ type: string }>;
};

export type WritableAnnotation = {
  label?: string;
  labelMarkdown?: string;
  categoryId?: string;
  properties?: Array<{ type: string }>;
};
