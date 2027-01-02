import type { HandoffBundle, HandoffFrameSpec } from "./types";

function listOrNone(items: string[], empty: string): string {
  if (items.length === 0) {
    return `- ${empty}`;
  }
  return items.map((item) => `- ${item}`).join("\n");
}

export function renderFrameMarkdown(frame: HandoffFrameSpec): string {
  const headingLines = frame.headings.map((item) => `H${item.level} ${item.text || item.nodeName} (\`${item.nodeId}\`)`);
  const landmarkLines = frame.landmarks.map((item) => `${item.role}: ${item.label} (\`${item.nodeId}\`)`);
  const readingLines = frame.readingOrder.map((item) => `${item.index}. ${item.name} — ${item.role} (\`${item.nodeId}\`)`);
  const focusLines = frame.focusOrder.map((item) => `${item.index}. ${item.name} — ${item.role} (\`${item.nodeId}\`)`);
  const nameLines = frame.accessibleNames.map(
    (item) => `${item.accessibleName} — ${item.role} (\`${item.nodeId}\`)`,
  );
  const stateLines = frame.states.map((item) => `${item.name}: ${item.state} (\`${item.nodeId}\`)`);
  const keyboardLines = frame.keyboard.map((item) => `${item.name}: ${item.keys.join(" ")} (\`${item.nodeId}\`)`);
  const issueLines = frame.issues.map((item) => {
    const criteria = item.criterionIds.join(", ") || "unmapped";
    const layer = item.nodeName ? ` · ${item.nodeName}` : "";
    return `**${item.outcome}** ${item.title} (${criteria}, ${item.level})${layer}\n  ${item.detail}\n  Fix: ${item.suggestedFix}`;
  });

  return [
    `# ${frame.name}`,
    "",
    `Page: ${frame.pageName}`,
    `Frame id: \`${frame.id}\``,
    "",
    "## Headings",
    "",
    listOrNone(headingLines, "No headings found."),
    "",
    "## Landmarks",
    "",
    listOrNone(landmarkLines, "No landmarks inferred from layer names."),
    "",
    "## Reading order",
    "",
    readingLines.length > 0 ? readingLines.join("\n") : "No visible layers.",
    "",
    "## Focus order",
    "",
    focusLines.length > 0 ? focusLines.join("\n") : "No keyboard stops inferred.",
    "",
    "## Accessible names",
    "",
    listOrNone(nameLines, "No named controls inferred."),
    "",
    "## States",
    "",
    listOrNone(stateLines, "No control states inferred."),
    "",
    "## Keyboard map",
    "",
    listOrNone(keyboardLines, "No keyboard notes inferred."),
    "",
    "## Open issues",
    "",
    issueLines.length > 0 ? issueLines.join("\n\n") : "No unresolved issues.",
    "",
  ].join("\n");
}

export function renderMarkdown(bundle: HandoffBundle): string {
  const intro = [
    "# Practa11y developer handoff",
    "",
    `Schema ${bundle.schemaVersion} · WCAG ${bundle.wcagVersion} · ${bundle.pageName}`,
    "",
    "One specification per frame. Open issues are fail and needs-review findings from the local design checks.",
    "",
    "",
  ].join("\n");
  return `${intro}${bundle.frames.map(renderFrameMarkdown).join("\n---\n\n")}`;
}
