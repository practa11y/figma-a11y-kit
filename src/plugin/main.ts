import { isUiToPluginMessage, type PluginToUiMessage, type UiToPluginMessage } from "../shared/messages";
import type { ThemeName } from "../tokens/palette";
import { runDesignChecks } from "../checks/runner";
import { runQuickCheck } from "./quick-check";
import { readSelection } from "./selection";
import { focusSceneNode, readDesignSelection } from "./serialize";
import { currentFocusIndex, insertStamp } from "./stamps";
import { insertKitComponent } from "./insert-kit";

const THEME_KEY = "practa11y-theme";

function post(message: PluginToUiMessage): void {
  figma.ui.postMessage(message);
}

function currentTheme(): ThemeName {
  const stored = figma.root.getPluginData(THEME_KEY);
  if (stored === "dark" || stored === "high-contrast" || stored === "light") {
    return stored;
  }
  return "light";
}

function publishSelection(): void {
  post({ type: "selection-changed", selection: readSelection(currentFocusIndex()) });
}

figma.showUI(__html__, {
  width: 460,
  height: 780,
  themeColors: true,
  title: "Practa11y A11y Kit",
});

figma.on("selectionchange", () => {
  publishSelection();
});

figma.ui.onmessage = async (raw: unknown) => {
  const message = (raw ?? {}) as UiToPluginMessage;
  if (!isUiToPluginMessage(message)) {
    post({ type: "error", message: "The plugin received an unknown message." });
    return;
  }

  try {
    switch (message.type) {
      case "ui-ready": {
        post({
          type: "plugin-ready",
          selection: readSelection(currentFocusIndex()),
          theme: currentTheme(),
        });
        break;
      }
      case "request-selection": {
        publishSelection();
        break;
      }
      case "insert-kit-component": {
        const result = await insertKitComponent(message.payload);
        post({
          type: "kit-inserted",
          componentId: message.payload.componentId,
          name: result.name,
          variant: result.variant,
        });
        post({
          type: "status",
          message: `Inserted ${result.name} on the canvas.`,
        });
        publishSelection();
        break;
      }
      case "insert-stamp": {
        const result = await insertStamp(message.payload);
        post({
          type: "stamp-inserted",
          kind: result.spec.kind,
          name: result.spec.name,
          nextFocusIndex: result.nextFocusIndex,
        });
        post({
          type: "status",
          message: `Inserted ${result.spec.name} on the Practa11y Annotations layer.`,
        });
        publishSelection();
        break;
      }
      case "run-quick-check": {
        const findings = runQuickCheck(readSelection(currentFocusIndex()));
        post({ type: "quick-check-result", findings });
        post({
          type: "status",
          message: `Quick Check finished with ${findings.length} finding${findings.length === 1 ? "" : "s"}.`,
        });
        break;
      }
      case "run-design-checks": {
        const report = runDesignChecks(readDesignSelection());
        post({ type: "design-check-result", report });
        post({
          type: "status",
          message: `Design checks finished: ${report.counts.fail} fail, ${report.counts.needsReview} needs review, ${report.counts.pass} pass.`,
        });
        break;
      }
      case "focus-node": {
        const focused = await focusSceneNode(message.nodeId);
        post({
          type: focused ? "status" : "error",
          message: focused ? "Selected the matching layer on the canvas." : "That layer is no longer on this page.",
        });
        if (focused) {
          publishSelection();
        }
        break;
      }
      case "set-theme": {
        figma.root.setPluginData(THEME_KEY, message.theme);
        break;
      }
      case "resize": {
        figma.ui.resize(Math.max(360, message.width), Math.max(480, message.height));
        break;
      }
      case "close": {
        figma.closePlugin();
        break;
      }
    }
  } catch (error) {
    const text = error instanceof Error ? error.message : "Something went wrong while updating the canvas.";
    post({ type: "error", message: text });
  }
};
