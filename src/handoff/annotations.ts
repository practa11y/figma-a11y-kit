import { headingLevelFromNode, headingText, isFocusable, walkNodes } from "../checks/tree";
import type { DesignCheckReport, DesignDocument, DesignNode } from "../checks/types";
import { CHECKER_HOME, getCodeConnectMapping, inferKitComponentId } from "../code-connect/mapping";
import { keyboardFor } from "./keyboard";
import { accessibleNameFor, inferLandmarkRole, inferRole, statesFor } from "./landmarks";
import type {
  AnnotationCategoryChoice,
  ExistingAnnotation,
  NativeAnnotationDraft,
  WritableAnnotation,
} from "./types";

export const PRACTA11Y_ANNOTATION_PREFIX = "Practa11y";
export const ACCESSIBILITY_CATEGORY_LABEL = "Accessibility";
export const PRACTA11Y_CATEGORY_LABEL = "Practa11y Accessibility";

export const ANNOTATABLE_TYPES = new Set([
  "COMPONENT",
  "COMPONENT_SET",
  "ELLIPSE",
  "FRAME",
  "INSTANCE",
  "LINE",
  "POLYGON",
  "RECTANGLE",
  "STAR",
  "TEXT",
  "VECTOR",
]);

export function isPracta11yAnnotation(annotation: ExistingAnnotation): boolean {
  const text = `${annotation.label ?? ""}\n${annotation.labelMarkdown ?? ""}`.trim();
  return text.startsWith(PRACTA11Y_ANNOTATION_PREFIX);
}

export function rebuildAnnotation(annotation: ExistingAnnotation): WritableAnnotation {
  const next: WritableAnnotation = {};
  const markdown = annotation.labelMarkdown?.trim();
  const label = annotation.label?.trim();
  if (markdown) {
    next.labelMarkdown = markdown;
  } else if (label) {
    next.label = label;
  }
  if (annotation.categoryId) {
    next.categoryId = annotation.categoryId;
  }
  if (annotation.properties && annotation.properties.length > 0) {
    next.properties = annotation.properties.map((property) => ({ type: property.type }));
  }
  return next;
}

export function mergeAnnotations(
  existing: readonly ExistingAnnotation[],
  nextLabelMarkdown: string | undefined,
  categoryId?: string,
): WritableAnnotation[] {
  const kept = existing.filter((annotation) => !isPracta11yAnnotation(annotation)).map(rebuildAnnotation);
  if (nextLabelMarkdown) {
    const owned: WritableAnnotation = { labelMarkdown: nextLabelMarkdown };
    if (categoryId) {
      owned.categoryId = categoryId;
    }
    kept.push(owned);
  }
  return kept;
}

export function chooseAccessibilityCategory(
  categories: Array<{ id: string; label: string; isPreset?: boolean }>,
): AnnotationCategoryChoice {
  const preset = categories.find((category) => category.label.toLowerCase() === ACCESSIBILITY_CATEGORY_LABEL.toLowerCase());
  if (preset) {
    return { id: preset.id, label: preset.label, source: "preset-accessibility" };
  }
  const custom = categories.find((category) => category.label === PRACTA11Y_CATEGORY_LABEL);
  if (custom) {
    return { id: custom.id, label: custom.label, source: "existing-practa11y" };
  }
  return { label: PRACTA11Y_CATEGORY_LABEL, source: "none" };
}

function issuesForNode(report: DesignCheckReport | undefined, nodeId: string): string[] {
  if (!report) {
    return [];
  }
  return report.findings
    .filter((finding) => finding.nodeId === nodeId && finding.outcome !== "pass")
    .map((finding) => `${finding.criterionIds.join(", ")} ${finding.title}: ${finding.guidance}`);
}

export function annotationMarkdownForNode(node: DesignNode, report?: DesignCheckReport): string | undefined {
  const headingLevel = headingLevelFromNode(node);
  const landmark = inferLandmarkRole(node);
  const kitId = inferKitComponentId(node.componentName ?? node.name, node.kitComponentId);
  const mapping = kitId ? getCodeConnectMapping(kitId) : undefined;
  const interesting =
    Boolean(headingLevel) ||
    Boolean(landmark) ||
    isFocusable(node) ||
    Boolean(kitId) ||
    Boolean(node.notes) ||
    issuesForNode(report, node.id).length > 0;

  if (!interesting) {
    return undefined;
  }

  const lines = [
    `${PRACTA11Y_ANNOTATION_PREFIX} accessibility handoff`,
    "",
    `**Role:** ${inferRole(node)}`,
    `**Accessible name:** ${accessibleNameFor(node)}`,
  ];
  if (headingLevel) {
    lines.push(`**Heading:** H${headingLevel} ${headingText(node)}`);
  }
  if (landmark) {
    lines.push(`**Landmark:** ${landmark}`);
  }
  const states = statesFor(node);
  if (states.length > 0) {
    lines.push(`**States:** ${states.join(", ")}`);
  }
  const keys = keyboardFor(node);
  if (keys.length > 0) {
    lines.push(`**Keyboard:** ${keys.join(" ")}`);
  }
  if (node.notes) {
    lines.push(`**Notes:** ${node.notes}`);
  }
  if (mapping) {
    lines.push("", `**Code Connect:** \`${mapping.exportName}\` from \`${mapping.importPath}\``);
    lines.push("```tsx", mapping.snippet, "```");
    lines.push("This mapping is source-only until a team publishes Code Connect. The package is not on the public npm registry.");
  }
  const issues = issuesForNode(report, node.id);
  if (issues.length > 0) {
    lines.push("", "**Open issues**");
    for (const issue of issues) {
      lines.push(`- ${issue}`);
    }
  }
  lines.push("", `Verify the built page with Practa11y Checker: ${CHECKER_HOME}`);
  return lines.join("\n");
}

export function planNativeAnnotations(document: DesignDocument, report?: DesignCheckReport): NativeAnnotationDraft[] {
  const drafts: NativeAnnotationDraft[] = [];
  const frameNode: DesignNode = {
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
  };
  if (document.notes) {
    frameNode.notes = document.notes;
  }
  if (document.kitComponentId) {
    frameNode.kitComponentId = document.kitComponentId;
  }
  if (document.kitVariant) {
    frameNode.kitVariant = document.kitVariant;
  }
  const frameMarkdown = annotationMarkdownForNode(frameNode, report);
  if (frameMarkdown) {
    drafts.push({ nodeId: document.id, nodeName: document.name, labelMarkdown: frameMarkdown });
  } else {
    drafts.push({
      nodeId: document.id,
      nodeName: document.name,
      labelMarkdown: [
        `${PRACTA11Y_ANNOTATION_PREFIX} accessibility handoff`,
        "",
        `Frame **${document.name}** on ${document.pageName}.`,
        "Inspect child layers for names, roles, keyboard notes, and open issues.",
        `Verify the built page with Practa11y Checker: ${CHECKER_HOME}`,
      ].join("\n"),
    });
  }

  for (const visit of walkNodes(document.children)) {
    if (!ANNOTATABLE_TYPES.has(visit.node.type)) {
      continue;
    }
    const markdown = annotationMarkdownForNode(visit.node, report);
    if (!markdown) {
      continue;
    }
    drafts.push({
      nodeId: visit.node.id,
      nodeName: visit.node.name,
      labelMarkdown: markdown,
    });
  }
  return drafts;
}

export function stalePracta11yNodeIds(
  previouslyAnnotatedIds: readonly string[],
  nextDrafts: readonly NativeAnnotationDraft[],
): string[] {
  const next = new Set(nextDrafts.map((draft) => draft.nodeId));
  return previouslyAnnotatedIds.filter((id) => !next.has(id));
}
