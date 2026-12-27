import { checkTargetSize, evaluateSpacingException, type TargetBox } from "../rules/target-size";
import { makeFinding } from "./finding";
import { isEssentialTarget, isInlineTarget, isInteractive, walkNodes } from "./tree";
import type { DesignCheckFinding, DesignDocument } from "./types";

export function checkTargetSizes(document: DesignDocument): DesignCheckFinding[] {
  const targets = walkNodes(document.children)
    .map((visit) => visit.node)
    .filter((node) => isInteractive(node));

  if (targets.length === 0) {
    return [
      makeFinding({
        id: `${document.id}-target-none`,
        category: "target-size",
        criterionIds: ["2.5.8", "2.5.5"],
        title: "Target size",
        outcome: "pass",
        detail: "No interactive targets were found in this frame.",
        guidance: "Name buttons, links, and inputs clearly so the checker can measure hit areas.",
      }),
    ];
  }

  const boxes: TargetBox[] = targets.map((node) => ({
    id: node.id,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
  }));

  return targets.map((node) => {
    const size = checkTargetSize(node.width, node.height);
    const spacing = evaluateSpacingException(
      { id: node.id, x: node.x, y: node.y, width: node.width, height: node.height },
      boxes,
    );
    const inline = isInlineTarget(node);
    const essential = isEssentialTarget(node);
    const measured = `${Math.round(node.width)}×${Math.round(node.height)} px`;

    let outcome: DesignCheckFinding["outcome"] = "pass";
    let detail = `${measured} · AA ${size.aa} · AAA ${size.aaa}`;
    let guidance = "This target meets the 24×24 AA minimum.";

    if (inline || essential) {
      outcome = "needs-review";
      detail = `${measured} · ${inline ? "inline" : "essential"} exception may apply`;
      guidance = inline
        ? "Inline targets in a sentence can be exempt. Confirm the link sits in running text and is not a standalone control."
        : "Essential targets can be exempt. Record why the size cannot change.";
    } else if (size.aa === "fail") {
      if (spacing.applies) {
        outcome = size.aaa === "pass" ? "pass" : "needs-review";
        detail = `${measured} · AA spacing exception applies · nearest centre gap ${spacing.nearestGap?.toFixed(1) ?? "n/a"} px · AAA ${size.aaa}`;
        guidance =
          "The target is under 24×24, but a 24 px circle around it does not collide with another target. Enlarge it to 44×44 if this flow is aiming for AAA.";
      } else {
        outcome = "fail";
        detail = `${measured} · AA fail · spacing blocked by ${spacing.blockedBy.join(", ") || "a neighbour"}`;
        guidance = "Enlarge the hit area to at least 24×24 CSS pixels, or leave 24 px of clear space around the undersized target.";
      }
    } else if (size.aaa === "fail") {
      outcome = "needs-review";
      detail = `${measured} · AA pass · AAA fail (needs 44×44)`;
      guidance = "AA is met. Grow icon buttons and compact controls to 44×44 CSS pixels for AAA target size.";
    }

    return makeFinding({
      id: `${node.id}-target`,
      category: "target-size",
      criterionIds: ["2.5.8", "2.5.5"],
      title: `${node.name} target size`,
      outcome,
      detail,
      guidance,
      nodeId: node.id,
      nodeName: node.name,
      stamp: {
        kind: "target",
        width: node.width,
        height: node.height,
        draggingAlternative: node.notes ?? "",
      },
    });
  });
}
