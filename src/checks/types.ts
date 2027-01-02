import type { StampRequest } from "../shared/messages";

export type CheckOutcome = "pass" | "fail" | "needs-review";

export type CheckCategory =
  | "contrast"
  | "target-size"
  | "focus"
  | "headings"
  | "dragging"
  | "auth";

export type PaintKind = "solid" | "gradient" | "image" | "unknown";

export type Rgba255 = {
  r: number;
  g: number;
  b: number;
  a: number;
};

export type DesignPaint = {
  kind: PaintKind;
  color?: Rgba255;
  visible?: boolean;
};

export type DesignNode = {
  id: string;
  name: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  opacity: number;
  fills: DesignPaint[];
  strokes: DesignPaint[];
  strokeWeight: number;
  children: DesignNode[];
  characters?: string;
  fontSize?: number;
  fontWeight?: number;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  interactive?: boolean;
  focusable?: boolean;
  sticky?: boolean;
  inline?: boolean;
  essential?: boolean;
  notes?: string;
  variantProperties?: Record<string, string>;
  componentName?: string;
  kitComponentId?: string;
  kitVariant?: string;
};

export type DesignDocument = {
  id: string;
  name: string;
  pageName: string;
  width: number;
  height: number;
  fills: DesignPaint[];
  children: DesignNode[];
  notes?: string;
  kitComponentId?: string;
  kitVariant?: string;
};

export type DesignCheckFinding = {
  id: string;
  category: CheckCategory;
  criterionIds: string[];
  title: string;
  outcome: CheckOutcome;
  detail: string;
  guidance: string;
  nodeId?: string;
  nodeName?: string;
  stamp?: StampRequest;
};

export type HeadingOutlineItem = {
  nodeId: string;
  nodeName: string;
  level: number;
  text: string;
};

export type DesignCheckReport = {
  documentId: string;
  documentName: string;
  pageName: string;
  findings: DesignCheckFinding[];
  counts: {
    pass: number;
    fail: number;
    needsReview: number;
  };
  groups: {
    pass: DesignCheckFinding[];
    fail: DesignCheckFinding[];
    needsReview: DesignCheckFinding[];
  };
  headingOutline: HeadingOutlineItem[];
};

export type DesignCheckInput = DesignDocument | DesignNode | DesignDocument[] | DesignNode[];
