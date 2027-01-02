import { buildHandoffBundle } from "../handoff/spec";
import { renderJiraCsv } from "../handoff/csv";
import { renderJson } from "../handoff/json";
import { renderMarkdown } from "../handoff/markdown";
import { readDesignSelection } from "./serialize";

export type HandoffExportFormat = "markdown" | "json" | "csv";

export type HandoffExportResult = {
  format: HandoffExportFormat;
  filename: string;
  mimeType: string;
  content: string;
  frameCount: number;
  issueCount: number;
};

export function exportHandoff(format: HandoffExportFormat): HandoffExportResult {
  const bundle = buildHandoffBundle(readDesignSelection());
  const issueCount = bundle.frames.reduce((count, frame) => count + frame.issues.length, 0);
  const stamp = "practa11y-handoff";

  if (format === "markdown") {
    return {
      format,
      filename: `${stamp}.md`,
      mimeType: "text/markdown;charset=utf-8",
      content: renderMarkdown(bundle),
      frameCount: bundle.frames.length,
      issueCount,
    };
  }
  if (format === "json") {
    return {
      format,
      filename: `${stamp}.json`,
      mimeType: "application/json;charset=utf-8",
      content: renderJson(bundle),
      frameCount: bundle.frames.length,
      issueCount,
    };
  }
  return {
    format: "csv",
    filename: `${stamp}-jira.csv`,
    mimeType: "text/csv;charset=utf-8",
    content: renderJiraCsv(bundle),
    frameCount: bundle.frames.length,
    issueCount,
  };
}
