import type { HandoffBundle, HandoffIssue } from "./types";

export const JIRA_CSV_HEADERS = [
  "Summary",
  "Issue Type",
  "Criterion",
  "Level",
  "Frame",
  "Layer",
  "Outcome",
  "Suggested Fix",
  "Description",
] as const;

export function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function rowFor(issue: HandoffIssue): string[] {
  const criterion = issue.criterionIds.join(" ");
  const summary = `${criterion || "WCAG"} ${issue.title}`.trim();
  const description = [issue.detail, issue.nodeName ? `Layer: ${issue.nodeName}` : "", `Frame: ${issue.frameName}`]
    .filter(Boolean)
    .join("\n");
  return [
    summary,
    "Bug",
    criterion,
    issue.level,
    issue.frameName,
    issue.nodeName ?? "",
    issue.outcome,
    issue.suggestedFix,
    description,
  ];
}

export function renderJiraCsv(bundle: HandoffBundle): string {
  const rows = [JIRA_CSV_HEADERS.map((header) => escapeCsvField(header)).join(",")];
  for (const frame of bundle.frames) {
    for (const issue of frame.issues) {
      rows.push(rowFor(issue).map((field) => escapeCsvField(field)).join(","));
    }
  }
  return `${rows.join("\r\n")}\r\n`;
}
