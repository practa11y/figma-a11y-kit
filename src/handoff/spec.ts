import { runDesignChecks } from "../checks/runner";
import { headingLevelFromNode, headingText, isFocusable, walkNodes } from "../checks/tree";
import type { DesignCheckFinding, DesignCheckReport, DesignDocument, DesignNode } from "../checks/types";
import { inferKitComponentId } from "../code-connect/mapping";
import { getCriterion } from "../rules/catalog";
import type { WcagLevel } from "../rules/catalog";
import type { KitComponentId } from "../kit/types";
import { getKitItem } from "../kit/catalog";
import { keyboardFor } from "./keyboard";
import { accessibleNameFor, inferLandmarkRole, inferRole, statesFor } from "./landmarks";
import {
  HANDOFF_SCHEMA_ID,
  HANDOFF_SCHEMA_VERSION,
  type HandoffBundle,
  type HandoffCriterionRecord,
  type HandoffFrameSpec,
  type HandoffIssue,
  type HandoffNodeRecord,
} from "./types";

function highestLevel(ids: string[]): WcagLevel | "unknown" {
  const rank = { A: 1, AA: 2, AAA: 3 } as const;
  let best: WcagLevel | "unknown" = "unknown";
  for (const id of ids) {
    const criterion = getCriterion(id);
    if (!criterion) {
      continue;
    }
    if (best === "unknown" || rank[criterion.level] < rank[best]) {
      best = criterion.level;
    }
  }
  return best;
}

function issueFromFinding(finding: DesignCheckFinding, document: DesignDocument): HandoffIssue | undefined {
  if (finding.outcome === "pass") {
    return undefined;
  }
  const issue: HandoffIssue = {
    id: finding.id,
    frameId: document.id,
    frameName: document.name,
    criterionIds: finding.criterionIds,
    level: highestLevel(finding.criterionIds),
    outcome: finding.outcome,
    title: finding.title,
    detail: finding.detail,
    suggestedFix: finding.guidance,
  };
  if (finding.nodeId) {
    issue.nodeId = finding.nodeId;
  }
  if (finding.nodeName) {
    issue.nodeName = finding.nodeName;
  }
  return issue;
}

function collectNodes(document: DesignDocument): DesignNode[] {
  return walkNodes(document.children).map((visit) => visit.node);
}

export function buildFrameSpec(document: DesignDocument, report: DesignCheckReport = runDesignChecks(document)): HandoffFrameSpec {
  const nodes = collectNodes(document);
  const issues = report.findings.flatMap((finding) => {
    const issue = issueFromFinding(finding, document);
    return issue ? [issue] : [];
  });

  const findingsByNode = new Map<string, DesignCheckFinding[]>();
  for (const finding of report.findings) {
    if (!finding.nodeId) {
      continue;
    }
    const list = findingsByNode.get(finding.nodeId) ?? [];
    list.push(finding);
    findingsByNode.set(finding.nodeId, list);
  }

  const readingOrder = nodes.map((node, index) => ({
    index: index + 1,
    nodeId: node.id,
    name: node.name,
    role: inferRole(node),
  }));

  const focusable = nodes.filter((node) => isFocusable(node));
  const focusOrder = focusable.map((node, index) => ({
    index: index + 1,
    nodeId: node.id,
    name: accessibleNameFor(node),
    role: inferRole(node),
  }));
  const focusIndexById = new Map(focusOrder.map((item) => [item.nodeId, item.index]));

  const headings = nodes.flatMap((node) => {
    const level = headingLevelFromNode(node);
    if (!level) {
      return [];
    }
    return [
      {
        nodeId: node.id,
        nodeName: node.name,
        level,
        text: headingText(node),
      },
    ];
  });

  const landmarks = nodes.flatMap((node) => {
    const role = inferLandmarkRole(node);
    if (!role) {
      return [];
    }
    return [{ nodeId: node.id, name: node.name, role, label: accessibleNameFor(node) }];
  });

  const accessibleNames = nodes
    .filter((node) => isFocusable(node) || inferRole(node) === "heading" || Boolean(inferLandmarkRole(node)))
    .map((node) => ({
      nodeId: node.id,
      name: node.name,
      accessibleName: accessibleNameFor(node),
      role: inferRole(node),
    }));

  const states = nodes.flatMap((node) =>
    statesFor(node).map((state) => ({
      nodeId: node.id,
      name: node.name,
      state,
    })),
  );

  const keyboard = nodes.flatMap((node) => {
    const keys = keyboardFor(node);
    if (keys.length === 0) {
      return [];
    }
    return [{ nodeId: node.id, name: node.name, keys }];
  });

  const nodeRecords: Record<string, HandoffNodeRecord> = {};
  const rootRecord: HandoffNodeRecord = {
    id: document.id,
    name: document.name,
    type: "FRAME",
    role: inferRole({
      id: document.id,
      name: document.name,
      type: "FRAME",
      x: 0,
      y: 0,
      width: document.width,
      height: document.height,
      visible: true,
      opacity: 1,
      fills: document.fills,
      strokes: [],
      strokeWeight: 0,
      children: document.children,
      ...(document.notes ? { notes: document.notes } : {}),
      ...(document.kitComponentId ? { kitComponentId: document.kitComponentId } : {}),
    }),
    accessibleName: document.name,
    readingIndex: 0,
    states: [],
    keyboard: [],
    criterionIds: [],
  };
  if (document.kitComponentId && getKitItem(document.kitComponentId)) {
    rootRecord.kitComponentId = document.kitComponentId as KitComponentId;
  }
  if (document.kitVariant) {
    rootRecord.kitVariant = document.kitVariant;
  }
  if (document.notes) {
    rootRecord.notes = document.notes;
  }
  nodeRecords[document.id] = rootRecord;

  nodes.forEach((node, index) => {
    const record: HandoffNodeRecord = {
      id: node.id,
      name: node.name,
      type: node.type,
      role: inferRole(node),
      accessibleName: accessibleNameFor(node),
      readingIndex: index + 1,
      states: statesFor(node),
      keyboard: keyboardFor(node),
      criterionIds: [...new Set((findingsByNode.get(node.id) ?? []).flatMap((finding) => finding.criterionIds))],
    };
    const headingLevel = headingLevelFromNode(node);
    if (headingLevel) {
      record.headingLevel = headingLevel;
    }
    const landmarkRole = inferLandmarkRole(node);
    if (landmarkRole) {
      record.landmarkRole = landmarkRole;
    }
    const focusIndex = focusIndexById.get(node.id);
    if (focusIndex) {
      record.focusIndex = focusIndex;
    }
    const kitId = inferKitComponentId(node.componentName ?? node.name, node.kitComponentId);
    if (kitId) {
      record.kitComponentId = kitId;
    }
    if (node.kitVariant) {
      record.kitVariant = node.kitVariant;
    }
    if (node.notes) {
      record.notes = node.notes;
    }
    nodeRecords[node.id] = record;
  });

  const criteria: Record<string, HandoffCriterionRecord> = {};
  for (const finding of report.findings) {
    for (const id of finding.criterionIds) {
      const existing = criteria[id] ?? {
        id,
        title: getCriterion(id)?.title ?? id,
        level: getCriterion(id)?.level ?? "unknown",
        nodeIds: [],
        issueIds: [],
        outcomes: [],
      };
      if (finding.nodeId && !existing.nodeIds.includes(finding.nodeId)) {
        existing.nodeIds.push(finding.nodeId);
      }
      if (finding.outcome !== "pass" && !existing.issueIds.includes(finding.id)) {
        existing.issueIds.push(finding.id);
      }
      if (!existing.outcomes.includes(finding.outcome)) {
        existing.outcomes.push(finding.outcome);
      }
      criteria[id] = existing;
    }
  }

  return {
    id: document.id,
    name: document.name,
    pageName: document.pageName,
    headings,
    landmarks,
    readingOrder,
    focusOrder,
    accessibleNames,
    states,
    keyboard,
    issues,
    nodes: nodeRecords,
    criteria,
  };
}

export function buildHandoffBundle(documents: DesignDocument[]): HandoffBundle {
  const frames = documents.map((document) => buildFrameSpec(document, runDesignChecks(document)));
  return {
    schemaVersion: HANDOFF_SCHEMA_VERSION,
    schema: HANDOFF_SCHEMA_ID,
    generator: "Practa11y Figma A11y Kit",
    wcagVersion: "2.2",
    pageName: documents[0]?.pageName ?? "Page",
    frames,
  };
}
