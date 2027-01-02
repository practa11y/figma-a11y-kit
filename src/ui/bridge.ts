import { buildStampSpec } from "../annotations/specs";
import { nextFocusIndex } from "../annotations/layout";
import { runDesignChecks } from "../checks/runner";
import { runQuickCheck } from "../plugin/quick-check";
import {
  isPluginToUiMessage,
  isUiToPluginMessage,
  wrapForFigma,
  type PluginToUiMessage,
  type UiToPluginMessage,
} from "../shared/messages";
import type { SelectionSnapshot } from "../shared/selection";
import type { ThemeName } from "../tokens/palette";
import type { DesignNode } from "../checks/types";
import { MOCK_SELECTION, PREVIEW_DOCUMENT } from "./mock";
import { generateKitComponent } from "../kit/generate";
import { buildHandoffBundle } from "../handoff/spec";
import { renderJiraCsv } from "../handoff/csv";
import { renderJson } from "../handoff/json";
import { renderMarkdown } from "../handoff/markdown";
import { planNativeAnnotations } from "../handoff/annotations";

function findPreviewNode(nodes: DesignNode[], nodeId: string): DesignNode | undefined {
  for (const node of nodes) {
    if (node.id === nodeId) {
      return node;
    }
    const nested = findPreviewNode(node.children, nodeId);
    if (nested) {
      return nested;
    }
  }
  return undefined;
}

export type BridgeListener = (message: PluginToUiMessage) => void;

export type CanvasBridge = {
  mode: "figma" | "preview";
  post: (message: UiToPluginMessage) => void;
  subscribe: (listener: BridgeListener) => () => void;
};

function isFigmaRuntime(): boolean {
  try {
    return window.parent !== window;
  } catch {
    return false;
  }
}

function createFigmaBridge(): CanvasBridge {
  const listeners = new Set<BridgeListener>();

  window.addEventListener("message", (event: MessageEvent) => {
    const payload = event.data?.pluginMessage ?? event.data;
    if (isPluginToUiMessage(payload)) {
      listeners.forEach((listener) => listener(payload));
    }
  });

  return {
    mode: "figma",
    post(message) {
      parent.postMessage(wrapForFigma(message), "*");
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function createPreviewBridge(): CanvasBridge {
  const listeners = new Set<BridgeListener>();
  let theme: ThemeName = "light";
  let selection: SelectionSnapshot = structuredClone(MOCK_SELECTION);
  const inserted: string[] = [];

  const emit = (message: PluginToUiMessage) => {
    listeners.forEach((listener) => listener(message));
  };

  return {
    mode: "preview",
    post(message) {
      if (!isUiToPluginMessage(message)) {
        emit({ type: "error", message: "Preview bridge received an unknown message." });
        return;
      }

      switch (message.type) {
        case "ui-ready": {
          emit({ type: "plugin-ready", selection, theme });
          break;
        }
        case "request-selection": {
          emit({ type: "selection-changed", selection });
          break;
        }
        case "insert-kit-component": {
          const generated = generateKitComponent(message.payload.componentId, {
            variant: message.payload.variant,
            theme: message.payload.theme,
            includeStamps: message.payload.includeStamps,
          });
          emit({
            type: "kit-inserted",
            componentId: generated.id,
            name: generated.node.name,
            variant: generated.variant,
          });
          emit({
            type: "status",
            message: `Preview inserted ${generated.node.name}. In Figma this lands on the canvas.`,
          });
          window.dispatchEvent(
            new CustomEvent("practa11y-preview-kit", {
              detail: generated,
            }),
          );
          if (message.payload.includeStamps) {
            for (const stamp of generated.stamps) {
              const spec = buildStampSpec(stamp, {
                nextFocusIndex: selection.nextFocusIndex,
                existingFocusNames: inserted,
              });
              inserted.push(spec.name);
              window.dispatchEvent(
                new CustomEvent("practa11y-preview-stamp", {
                  detail: spec,
                }),
              );
            }
          }
          break;
        }
        case "insert-stamp": {
          const spec = buildStampSpec(message.payload, {
            nextFocusIndex: selection.nextFocusIndex,
            existingFocusNames: inserted,
          });
          inserted.push(spec.name);
          selection = {
            ...selection,
            nextFocusIndex: nextFocusIndex(inserted),
          };
          emit({
            type: "stamp-inserted",
            kind: spec.kind,
            name: spec.name,
            nextFocusIndex: selection.nextFocusIndex,
          });
          emit({
            type: "status",
            message: `Preview inserted ${spec.name}. In Figma this lands on the Practa11y Annotations layer.`,
          });
          window.dispatchEvent(
            new CustomEvent("practa11y-preview-stamp", {
              detail: spec,
            }),
          );
          break;
        }
        case "run-quick-check": {
          const findings = runQuickCheck(selection);
          emit({ type: "quick-check-result", findings });
          emit({
            type: "status",
            message: `Quick Check finished with ${findings.length} finding${findings.length === 1 ? "" : "s"}.`,
          });
          break;
        }
        case "run-design-checks": {
          const report = runDesignChecks(PREVIEW_DOCUMENT);
          emit({ type: "design-check-result", report });
          emit({
            type: "status",
            message: `Design checks finished: ${report.counts.fail} fail, ${report.counts.needsReview} needs review, ${report.counts.pass} pass.`,
          });
          break;
        }
        case "write-native-annotations": {
          const drafts = planNativeAnnotations(PREVIEW_DOCUMENT, runDesignChecks(PREVIEW_DOCUMENT));
          emit({
            type: "native-annotations-written",
            written: drafts.length,
            skipped: 0,
            categoryLabel: "Accessibility",
            categorySource: "preset-accessibility",
          });
          emit({
            type: "status",
            message: `Preview prepared ${drafts.length} Dev Mode annotations. In Figma these are written on the layers themselves.`,
          });
          break;
        }
        case "export-handoff": {
          const bundle = buildHandoffBundle([PREVIEW_DOCUMENT]);
          const issueCount = bundle.frames.reduce((count, frame) => count + frame.issues.length, 0);
          const format = message.format;
          const content =
            format === "json" ? renderJson(bundle) : format === "csv" ? renderJiraCsv(bundle) : renderMarkdown(bundle);
          const filename =
            format === "json" ? "practa11y-handoff.json" : format === "csv" ? "practa11y-handoff-jira.csv" : "practa11y-handoff.md";
          const mimeType =
            format === "json"
              ? "application/json;charset=utf-8"
              : format === "csv"
                ? "text/csv;charset=utf-8"
                : "text/markdown;charset=utf-8";
          emit({
            type: "handoff-exported",
            format,
            filename,
            mimeType,
            content,
            frameCount: bundle.frames.length,
            issueCount,
          });
          emit({
            type: "status",
            message: `Preview exported ${bundle.frames.length} frame spec as ${format}.`,
          });
          break;
        }
        case "focus-node": {
          const node = findPreviewNode(PREVIEW_DOCUMENT.children, message.nodeId);
          emit({
            type: node ? "status" : "error",
            message: node
              ? `Preview focused ${node.name}. In Figma this selects the matching layer.`
              : "That preview layer is not on the sample frame.",
          });
          break;
        }
        case "set-theme": {
          theme = message.theme;
          break;
        }
        case "resize":
        case "close":
          break;
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function createBridge(): CanvasBridge {
  return isFigmaRuntime() ? createFigmaBridge() : createPreviewBridge();
}
