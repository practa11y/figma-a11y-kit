import type { DesignNode } from "../checks/types";
import { nodeText } from "../checks/tree";

const LANDMARK_PATTERNS: Array<{ role: string; pattern: RegExp }> = [
  { role: "banner", pattern: /\b(header|banner|masthead)\b/i },
  { role: "navigation", pattern: /\b(nav|navigation|breadcrumb|pagination|menu)\b/i },
  { role: "main", pattern: /\b(main|main content)\b/i },
  { role: "complementary", pattern: /\b(aside|sidebar|complementary)\b/i },
  { role: "contentinfo", pattern: /\b(footer|contentinfo)\b/i },
  { role: "search", pattern: /\bsearch\b/i },
  { role: "form", pattern: /\bform\b/i },
  { role: "region", pattern: /\b(region|section)\b/i },
];

export function inferLandmarkRole(node: DesignNode): string | undefined {
  const haystack = nodeText(node);
  for (const entry of LANDMARK_PATTERNS) {
    if (entry.pattern.test(haystack)) {
      return entry.role;
    }
  }
  return undefined;
}

export function inferRole(node: DesignNode): string {
  const landmark = inferLandmarkRole(node);
  if (landmark) {
    return landmark;
  }
  if (node.headingLevel || /(?:^|\b)(?:H|heading\s*)[1-6]\b/i.test(node.name)) {
    return "heading";
  }
  const text = nodeText(node).toLowerCase();
  if (/\bbutton\b/.test(text)) return "button";
  if (/\blink\b/.test(text)) return "link";
  if (/\b(checkbox)\b/.test(text)) return "checkbox";
  if (/\bradio\b/.test(text)) return "radio";
  if (/\b(combobox|select)\b/.test(text)) return "combobox";
  if (/\b(textbox|input|textarea|field)\b/.test(text)) return "textbox";
  if (/\btab\b/.test(text)) return "tab";
  if (/\bdialog\b/.test(text)) return "dialog";
  if (node.type === "TEXT") return "text";
  return node.type.toLowerCase();
}

export function accessibleNameFor(node: DesignNode): string {
  const fromText = node.characters?.trim();
  if (fromText) {
    return fromText;
  }
  return node.name.replace(/^(H[1-6]|heading\s*[1-6])\s*[:·|-]?\s*/i, "").trim() || node.name;
}

export function statesFor(node: DesignNode): string[] {
  const states = new Set<string>();
  if (node.variantProperties) {
    for (const [key, value] of Object.entries(node.variantProperties)) {
      states.add(`${key}=${value}`);
    }
  }
  const haystack = `${node.name} ${node.notes ?? ""} ${node.characters ?? ""}`;
  const flags = [
    "disabled",
    "error",
    "invalid",
    "expanded",
    "collapsed",
    "selected",
    "checked",
    "pressed",
    "current",
    "required",
    "readonly",
    "read-only",
    "busy",
    "loading",
  ];
  for (const flag of flags) {
    if (new RegExp(`\\b${flag}\\b`, "i").test(haystack)) {
      states.add(flag);
    }
  }
  const aria = haystack.match(/aria-[a-z]+="[^"]+"/gi) ?? [];
  for (const item of aria) {
    states.add(item);
  }
  return [...states];
}
