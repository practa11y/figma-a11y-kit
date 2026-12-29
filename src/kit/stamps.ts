import type { StampRequest } from "../shared/messages";
import type { KitComponentId } from "./types";

const FORM_LANDMARK: StampRequest = { kind: "landmark", role: "form", label: "Form" };

export function stampsFor(componentId: KitComponentId, variant: string): StampRequest[] {
  switch (componentId) {
    case "text-input":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Account identifier",
          role: "textbox",
          state: variant,
          live: "off",
        },
        { kind: "target", width: 312, height: 44, draggingAlternative: "Not a dragging control." },
        { kind: "contrast", foreground: "#10202B", background: "#FFFFFF", sampleLabel: "Input value" },
        { kind: "focus", keyNote: "Tab", note: "Text input shows a 3 px focus ring." },
      ];
    case "textarea":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Project notes",
          role: "textbox",
          state: variant,
          live: "off",
        },
        { kind: "target", width: 312, height: 120, draggingAlternative: "Not a dragging control." },
      ];
    case "select":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Country",
          role: "combobox",
          state: variant,
          live: "off",
        },
        { kind: "focus", keyNote: "Arrow", note: "Native-style select opens with Arrow keys or Enter." },
      ];
    case "checkbox-group":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Contact preferences",
          role: "group",
          state: "fieldset with legend",
          live: "off",
        },
        { kind: "target", width: 312, height: 44, draggingAlternative: "Each option is a 44 px hit area." },
      ];
    case "radio-group":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Delivery speed",
          role: "radiogroup",
          state: "fieldset with legend",
          live: "off",
        },
        { kind: "focus", keyNote: "Arrow", note: "Arrow keys move between radio options." },
      ];
    case "date-input":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Start date",
          role: "group",
          state: variant,
          live: "off",
        },
        { kind: "heading", level: "H1", text: "Date input", outline: ["H1"] },
      ];
    case "character-count":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Short bio",
          role: "textbox",
          state: variant,
          live: "polite",
        },
      ];
    case "error-summary":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "There is a problem",
          role: "alert",
          state: "error summary",
          live: "assertive",
        },
        { kind: "focus", keyNote: "Tab", note: "Move focus to the error summary after submit." },
      ];
    case "hint-text":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Account reference",
          role: "textbox",
          state: "hint associated",
          live: "off",
        },
      ];
    case "password-input":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Password",
          role: "textbox",
          state: "paste allowed",
          live: "off",
        },
        { kind: "target", width: 88, height: 44, draggingAlternative: "Show and hide is a button, not a drag." },
      ];
    case "file-upload":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Choose file",
          role: "button",
          state: variant,
          live: "off",
        },
        {
          kind: "target",
          width: 312,
          height: 44,
          draggingAlternative: "Single-pointer alternative: Choose file button.",
        },
      ];
    case "button":
      return [
        {
          kind: "speech",
          accessibleName: variant === "icon" ? "Close dialog" : "Continue",
          role: "button",
          state: variant,
          live: variant === "loading" ? "polite" : "off",
        },
        { kind: "target", width: variant === "icon" ? 44 : 160, height: 44, draggingAlternative: "Not a dragging control." },
        { kind: "contrast", foreground: "#FFFFFF", background: "#0C5F5A", sampleLabel: "Primary button label" },
      ];
    case "skip-link":
      return [
        { kind: "landmark", role: "main", label: "Main content" },
        {
          kind: "speech",
          accessibleName: "Skip to main content",
          role: "link",
          state: "visible on focus",
          live: "off",
        },
        { kind: "focus", keyNote: "Tab", note: "Skip link is the first Tab stop and becomes visible on focus." },
      ];
    case "header-nav":
      return [
        { kind: "landmark", role: "header", label: "Primary navigation" },
        { kind: "landmark", role: "nav", label: "Primary" },
        { kind: "focus", keyNote: "Tab", note: "Current page link keeps a visible focus ring." },
      ];
    case "breadcrumbs":
      return [
        { kind: "landmark", role: "nav", label: "Breadcrumb" },
        {
          kind: "speech",
          accessibleName: "Text input",
          role: "link",
          state: 'aria-current="page"',
          live: "off",
        },
      ];
    case "pagination":
      return [
        { kind: "landmark", role: "nav", label: "Pagination" },
        { kind: "target", width: 44, height: 44, draggingAlternative: "Use Previous and Next links." },
      ];
    case "side-nav":
      return [
        { kind: "landmark", role: "nav", label: "Section" },
        { kind: "heading", level: "H2", text: "Forms", outline: ["H1", "H2"] },
      ];
    case "footer":
      return [
        { kind: "landmark", role: "footer", label: "Site information" },
        {
          kind: "contrast",
          foreground: "#10202B",
          background: "#FFFFFF",
          sampleLabel: "Accessibility statement link",
        },
      ];
    case "back-link":
      return [
        {
          kind: "speech",
          accessibleName: "Back",
          role: "link",
          state: "enabled",
          live: "off",
        },
        { kind: "target", width: 88, height: 44, draggingAlternative: "Not a dragging control." },
        { kind: "focus", keyNote: "Tab", note: "Back link uses a 3 px focus ring." },
      ];
    case "dialog":
      return [
        {
          kind: "speech",
          accessibleName: variant === "alert" ? "Leave without saving?" : "Delivery window",
          role: variant === "alert" ? "alertdialog" : "dialog",
          state: variant,
          live: "off",
        },
        { kind: "focus", keyNote: "Escape", note: "Escape closes the dialog and returns focus to the trigger." },
        { kind: "target", width: 44, height: 44, draggingAlternative: "Not a dragging control." },
      ];
    case "combobox":
      return [
        FORM_LANDMARK,
        {
          kind: "speech",
          accessibleName: "Office location",
          role: "combobox",
          state: variant,
          live: variant === "no-results" ? "polite" : "off",
        },
        { kind: "focus", keyNote: "Arrow", note: "Arrow keys move through options. Escape closes the list." },
      ];
    case "tabs":
      return [
        {
          kind: "speech",
          accessibleName: variant === "history" ? "History" : "Overview",
          role: "tab",
          state: "aria-selected",
          live: "off",
        },
        { kind: "focus", keyNote: "Arrow", note: "Arrow keys move between tabs. Tab enters the panel." },
      ];
    case "tooltip":
      return [
        {
          kind: "speech",
          accessibleName: "What is this?",
          role: "tooltip",
          state: variant,
          live: "off",
        },
        { kind: "focus", keyNote: "Escape", note: "Escape dismisses the tooltip without moving focus." },
      ];
    case "popover":
      return [
        {
          kind: "speech",
          accessibleName: "Filter results",
          role: "dialog",
          state: variant,
          live: "off",
        },
        { kind: "focus", keyNote: "Escape", note: "Escape closes the popover and restores focus to Filters." },
      ];
    case "live-announcement":
      return [
        {
          kind: "speech",
          accessibleName: variant === "assertive" ? "Could not save" : "Changes saved",
          role: variant === "assertive" ? "alert" : "status",
          state: variant,
          live: variant === "assertive" ? "assertive" : "polite",
        },
        { kind: "target", width: 120, height: 44, draggingAlternative: "Not a dragging control." },
      ];
    case "page-notice":
      return [
        {
          kind: "speech",
          accessibleName: variant === "error" ? "There is a problem" : "Page notice",
          role: variant === "error" || variant === "warning" ? "alert" : "status",
          state: variant,
          live: variant === "error" || variant === "warning" ? "assertive" : "polite",
        },
        { kind: "target", width: 120, height: 44, draggingAlternative: "Not a dragging control." },
      ];
    case "sortable-table":
      return [
        {
          kind: "speech",
          accessibleName: "Requests table",
          role: "table",
          state: variant,
          live: "polite",
        },
        {
          kind: "target",
          width: 76,
          height: 44,
          draggingAlternative: "Move up and Move down reorder a row without dragging.",
        },
        { kind: "focus", keyNote: "Enter", note: "Enter or Space on a column header sorts that column." },
      ];
    case "accordion":
      return [
        {
          kind: "speech",
          accessibleName: "Postage",
          role: "button",
          state: variant === "collapsed" ? "collapsed" : "expanded",
          live: "off",
        },
        { kind: "focus", keyNote: "Enter", note: "Enter or Space toggles the focused accordion section." },
      ];
    case "disclosure":
      return [
        {
          kind: "speech",
          accessibleName: "Help with reference",
          role: "button",
          state: variant === "closed" ? "collapsed" : "expanded",
          live: "off",
        },
        { kind: "focus", keyNote: "Enter", note: "Enter or Space toggles the disclosure." },
      ];
    case "task-list":
      return [
        {
          kind: "speech",
          accessibleName: "Contact details",
          role: "link",
          state: variant,
          live: "off",
        },
        { kind: "heading", level: "H1", text: "Task list", outline: ["H1"] },
      ];
    case "summary-list":
      return [
        {
          kind: "speech",
          accessibleName: "Change name",
          role: "button",
          state: variant,
          live: "off",
        },
        { kind: "target", width: 116, height: 44, draggingAlternative: "Not a dragging control." },
      ];
    case "exit-safety":
      return [
        {
          kind: "speech",
          accessibleName: variant === "timeout" ? "Your session ends soon" : "Leave without saving?",
          role: "alertdialog",
          state: variant,
          live: "assertive",
        },
        { kind: "focus", keyNote: "Escape", note: "Escape keeps the safer action and returns to the page." },
      ];
  }
}
