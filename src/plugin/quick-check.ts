import { evaluateContrast, formatRatio } from "../rules/contrast";
import { validateHeadingOrder } from "../rules/headings";
import { checkTargetSize } from "../rules/target-size";
import type { QuickCheckFinding } from "../shared/messages";
import type { SelectionSnapshot } from "../shared/selection";

export function runQuickCheck(selection: SelectionSnapshot): QuickCheckFinding[] {
  const findings: QuickCheckFinding[] = [];

  if (selection.nodes.length === 0) {
    findings.push({
      id: "selection",
      title: "Selection",
      status: "info",
      detail: "Select a frame, control, or text layer to measure size, contrast, and heading hints.",
    });
    return findings;
  }

  for (const node of selection.nodes) {
    const size = checkTargetSize(node.width, node.height);
    findings.push({
      id: `${node.id}-target`,
      title: `${node.name} target size`,
      status: size.aa === "pass" ? "pass" : "fail",
      detail: `${Math.round(node.width)}×${Math.round(node.height)} px · AA ${size.aa} · AAA ${size.aaa}`,
    });

    if (node.fill && node.background) {
      const contrast = evaluateContrast(node.fill, node.background);
      findings.push({
        id: `${node.id}-contrast`,
        title: `${node.name} contrast`,
        status: contrast.aaNormal === "pass" ? "pass" : "fail",
        detail: `${formatRatio(contrast.ratio)} · AA normal ${contrast.aaNormal} · AAA ${contrast.aaaNormal}`,
      });
    }
  }

  const headingHints = selection.nodes
    .map((node) => node.name.match(/\bH([1-6])\b/i)?.[0] ?? node.characters?.match(/^H([1-6])\b/i)?.[0])
    .filter((value): value is string => Boolean(value));

  if (headingHints.length > 0) {
    const validation = validateHeadingOrder(headingHints);
    findings.push({
      id: "headings",
      title: "Heading sequence",
      status: validation.valid ? "pass" : "fail",
      detail: validation.valid
        ? `Outline ${headingHints.join(" → ")} is sequential.`
        : validation.issues.map((issue) => issue.message).join(" "),
    });
  }

  return findings;
}
