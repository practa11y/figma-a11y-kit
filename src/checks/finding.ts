import type { CheckCategory, CheckOutcome, DesignCheckFinding } from "./types";
import type { StampRequest } from "../shared/messages";

export function makeFinding(input: {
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
}): DesignCheckFinding {
  const finding: DesignCheckFinding = {
    id: input.id,
    category: input.category,
    criterionIds: input.criterionIds,
    title: input.title,
    outcome: input.outcome,
    detail: input.detail,
    guidance: input.guidance,
  };
  if (input.nodeId) {
    finding.nodeId = input.nodeId;
  }
  if (input.nodeName) {
    finding.nodeName = input.nodeName;
  }
  if (input.stamp) {
    finding.stamp = input.stamp;
  }
  return finding;
}

export function outcomeFromAa(pass: boolean, measurable: boolean): CheckOutcome {
  if (!measurable) {
    return "needs-review";
  }
  return pass ? "pass" : "fail";
}
