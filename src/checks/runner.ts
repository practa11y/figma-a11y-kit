import { checkAuthAndRedundantEntry } from "./auth-check";
import { checkContrast } from "./contrast-check";
import { checkDragging } from "./dragging-check";
import { checkFocus } from "./focus-check";
import { checkHeadings } from "./heading-check";
import { checkTargetSizes } from "./target-size-check";
import { normalizeDocuments } from "./tree";
import type {
  DesignCheckFinding,
  DesignCheckInput,
  DesignCheckReport,
  DesignDocument,
  HeadingOutlineItem,
} from "./types";

function groupFindings(findings: DesignCheckFinding[]): DesignCheckReport["groups"] {
  return {
    pass: findings.filter((finding) => finding.outcome === "pass"),
    fail: findings.filter((finding) => finding.outcome === "fail"),
    needsReview: findings.filter((finding) => finding.outcome === "needs-review"),
  };
}

function reportFor(document: DesignDocument): DesignCheckReport {
  const headings = checkHeadings(document);
  const findings = [
    ...checkContrast(document),
    ...checkTargetSizes(document),
    ...checkFocus(document),
    ...headings.findings,
    ...checkDragging(document),
    ...checkAuthAndRedundantEntry(document),
  ];
  const groups = groupFindings(findings);
  return {
    documentId: document.id,
    documentName: document.name,
    pageName: document.pageName,
    findings,
    counts: {
      pass: groups.pass.length,
      fail: groups.fail.length,
      needsReview: groups.needsReview.length,
    },
    groups,
    headingOutline: headings.outline,
  };
}

export function runDesignChecks(frameOrSelection: DesignCheckInput): DesignCheckReport {
  const documents = normalizeDocuments(frameOrSelection);
  if (documents.length === 1 && documents[0]) {
    return reportFor(documents[0]);
  }

  const reports = documents.map(reportFor);
  const findings = reports.flatMap((report) => report.findings);
  const groups = groupFindings(findings);
  const headingOutline: HeadingOutlineItem[] = reports.flatMap((report) => report.headingOutline);
  return {
    documentId: documents.map((document) => document.id).join(","),
    documentName: documents.map((document) => document.name).join(", ") || "Selection",
    pageName: documents[0]?.pageName ?? "Selection",
    findings,
    counts: {
      pass: groups.pass.length,
      fail: groups.fail.length,
      needsReview: groups.needsReview.length,
    },
    groups,
    headingOutline,
  };
}

export function emptyDesignReport(pageName = "Page"): DesignCheckReport {
  return {
    documentId: "empty",
    documentName: "No frame selected",
    pageName,
    findings: [],
    counts: { pass: 0, fail: 0, needsReview: 0 },
    groups: { pass: [], fail: [], needsReview: [] },
    headingOutline: [],
  };
}
