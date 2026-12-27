import { auditHeadingOutline } from "../rules/headings";
import { makeFinding } from "./finding";
import { headingLevelFromNode, headingText, walkNodes } from "./tree";
import type { DesignCheckFinding, DesignDocument, HeadingOutlineItem } from "./types";

export function collectHeadingOutline(document: DesignDocument): HeadingOutlineItem[] {
  return walkNodes(document.children)
    .map((visit) => visit.node)
    .flatMap((node) => {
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
}

export function checkHeadings(document: DesignDocument): {
  findings: DesignCheckFinding[];
  outline: HeadingOutlineItem[];
} {
  const outline = collectHeadingOutline(document);
  if (outline.length === 0) {
    return {
      outline,
      findings: [
        makeFinding({
          id: `${document.id}-headings-missing`,
          category: "headings",
          criterionIds: ["1.3.1", "2.4.6", "2.4.10"],
          title: "Heading hierarchy",
          outcome: "fail",
          detail: "No H1–H6 headings were found in this frame.",
          guidance: "Mark the page title as H1 and stamp section headings in order.",
        }),
      ],
    };
  }

  const audit = auditHeadingOutline(outline.map((item) => ({ level: item.level, text: item.text })));
  const findings: DesignCheckFinding[] = [];

  if (audit.issues.length === 0) {
    const passFinding = makeFinding({
      id: `${document.id}-headings`,
      category: "headings",
      criterionIds: ["1.3.1", "2.4.6", "2.4.10"],
      title: "Heading hierarchy",
      outcome: "pass",
      detail: `Outline ${outline.map((item) => `H${item.level} ${item.text}`).join(" → ")} is sequential.`,
      guidance: "Keep heading levels tied to structure, not visual size.",
    });
    if (outline[0]) {
      passFinding.nodeId = outline[0].nodeId;
      passFinding.nodeName = outline[0].nodeName;
    }
    findings.push(passFinding);
    return { findings, outline };
  }

  for (const issue of audit.issues) {
    const item = outline[issue.index];
    const advisory = issue.kind === "multiple-h1" || issue.kind === "duplicate-heading";
    const fix = audit.fixes.find((entry) => entry.kind === issue.kind && entry.index === issue.index);
    const findingInput: Parameters<typeof makeFinding>[0] = {
      id: `${document.id}-headings-${issue.kind}-${issue.index}`,
      category: "headings",
      criterionIds: ["1.3.1", "2.4.6", "2.4.10"],
      title: `Heading ${issue.kind.replace(/-/g, " ")}`,
      outcome: advisory ? "needs-review" : "fail",
      detail: issue.message,
      guidance: fix?.suggestion ?? "Repair the heading outline so it starts at H1 and never skips a level.",
    };
    if (item) {
      findingInput.nodeId = item.nodeId;
      findingInput.nodeName = item.nodeName;
      findingInput.stamp = {
        kind: "heading",
        level: `H${item.level}` as "H1" | "H2" | "H3" | "H4" | "H5" | "H6",
        text: item.text || item.nodeName,
        outline: outline.map((entry) => `H${entry.level}`),
      };
    }
    findings.push(makeFinding(findingInput));
  }

  return { findings, outline };
}
