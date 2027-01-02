import type { DesignNode } from "../checks/types";
import { getPatternSpec } from "../kit/specs";
import { inferKitComponentId } from "../code-connect/mapping";
import { inferRole } from "./landmarks";
import { isFocusable } from "../checks/tree";

export function keyboardFor(node: DesignNode): string[] {
  const kitId = inferKitComponentId(node.name, node.kitComponentId);
  if (kitId) {
    const spec = getPatternSpec(kitId);
    if (spec) {
      return spec.keyboard;
    }
  }
  if (!isFocusable(node) && inferRole(node) !== "heading") {
    return [];
  }
  const role = inferRole(node);
  if (role === "button" || role === "tab") {
    return ["Tab moves to the control.", "Enter or Space activates it."];
  }
  if (role === "link") {
    return ["Tab moves to the link.", "Enter follows the link."];
  }
  if (role === "textbox" || role === "combobox") {
    return ["Tab moves to the field.", "Type to enter a value."];
  }
  if (role === "checkbox" || role === "radio") {
    return ["Tab moves to the control.", "Space toggles or selects it."];
  }
  if (isFocusable(node)) {
    return ["Tab moves to this control."];
  }
  return [];
}
