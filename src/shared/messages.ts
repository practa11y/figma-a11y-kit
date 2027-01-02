import type { StampKind } from "../rules/catalog";
import type { DesignCheckReport } from "../checks/types";
import type { SelectionSnapshot } from "./selection";
import type { ThemeName } from "../tokens/palette";
import type { KitInsertRequest } from "../kit/types";

export type LandmarkRole =
  | "header"
  | "nav"
  | "main"
  | "aside"
  | "footer"
  | "search"
  | "section"
  | "form";

export type HeadingStampLevel = "H1" | "H2" | "H3" | "H4" | "H5" | "H6";

export type FocusKeyNote = "Tab" | "Shift+Tab" | "Arrow" | "Escape" | "Enter";

export type LivePoliteness = "off" | "polite" | "assertive";

export type MediaKind = "informative" | "decorative" | "complex" | "captions";

export type StampRequest =
  | {
      kind: "landmark";
      role: LandmarkRole;
      label: string;
    }
  | {
      kind: "heading";
      level: HeadingStampLevel;
      text: string;
      outline: string[];
    }
  | {
      kind: "focus";
      index?: number;
      keyNote: FocusKeyNote;
      note: string;
    }
  | {
      kind: "speech";
      accessibleName: string;
      role: string;
      state: string;
      live: LivePoliteness;
    }
  | {
      kind: "media";
      mediaKind: MediaKind;
      altText: string;
    }
  | {
      kind: "target";
      width: number;
      height: number;
      draggingAlternative: string;
    }
  | {
      kind: "contrast";
      foreground: string;
      background: string;
      sampleLabel: string;
    };

export type UiToPluginMessage =
  | { type: "ui-ready" }
  | { type: "request-selection" }
  | { type: "insert-stamp"; payload: StampRequest }
  | { type: "insert-kit-component"; payload: KitInsertRequest }
  | { type: "run-quick-check" }
  | { type: "run-design-checks" }
  | { type: "write-native-annotations" }
  | { type: "export-handoff"; format: "markdown" | "json" | "csv" }
  | { type: "focus-node"; nodeId: string }
  | { type: "set-theme"; theme: ThemeName }
  | { type: "resize"; width: number; height: number }
  | { type: "close" };

export type QuickCheckFinding = {
  id: string;
  title: string;
  status: "pass" | "fail" | "info";
  detail: string;
};

export type PluginToUiMessage =
  | {
      type: "plugin-ready";
      selection: SelectionSnapshot;
      theme: ThemeName;
    }
  | { type: "selection-changed"; selection: SelectionSnapshot }
  | {
      type: "stamp-inserted";
      kind: StampKind;
      name: string;
      nextFocusIndex: number;
    }
  | { type: "quick-check-result"; findings: QuickCheckFinding[] }
  | { type: "design-check-result"; report: DesignCheckReport }
  | { type: "kit-inserted"; componentId: string; name: string; variant: string }
  | {
      type: "native-annotations-written";
      written: number;
      skipped: number;
      categoryLabel: string;
      categorySource: string;
    }
  | {
      type: "handoff-exported";
      format: "markdown" | "json" | "csv";
      filename: string;
      mimeType: string;
      content: string;
      frameCount: number;
      issueCount: number;
    }
  | { type: "status"; message: string }
  | { type: "error"; message: string };

export type BridgeMessage = UiToPluginMessage | PluginToUiMessage;

const UI_TYPES = new Set([
  "ui-ready",
  "request-selection",
  "insert-stamp",
  "insert-kit-component",
  "run-quick-check",
  "run-design-checks",
  "write-native-annotations",
  "export-handoff",
  "focus-node",
  "set-theme",
  "resize",
  "close",
]);

const PLUGIN_TYPES = new Set([
  "plugin-ready",
  "selection-changed",
  "stamp-inserted",
  "quick-check-result",
  "design-check-result",
  "kit-inserted",
  "native-annotations-written",
  "handoff-exported",
  "status",
  "error",
]);

export function isUiToPluginMessage(value: unknown): value is UiToPluginMessage {
  if (!value || typeof value !== "object" || !("type" in value)) {
    return false;
  }
  return UI_TYPES.has(String((value as { type: unknown }).type));
}

export function isPluginToUiMessage(value: unknown): value is PluginToUiMessage {
  if (!value || typeof value !== "object" || !("type" in value)) {
    return false;
  }
  return PLUGIN_TYPES.has(String((value as { type: unknown }).type));
}

export function serializeMessage(message: BridgeMessage): string {
  return JSON.stringify(message);
}

export function deserializeMessage(raw: string): BridgeMessage {
  const parsed: unknown = JSON.parse(raw);
  if (isUiToPluginMessage(parsed) || isPluginToUiMessage(parsed)) {
    return parsed;
  }
  throw new Error("Unknown Practa11y message");
}

export function wrapForFigma(message: UiToPluginMessage): { pluginMessage: UiToPluginMessage } {
  return { pluginMessage: message };
}
