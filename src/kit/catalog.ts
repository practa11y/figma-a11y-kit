import type { KitCatalogItem, KitCategory, KitComponentId } from "./types";

export const KIT_CATALOG: KitCatalogItem[] = [
  {
    id: "text-input",
    category: "forms",
    name: "Text input",
    summary: "Labelled single-line field with hint, error, disabled, and read-only states.",
    keywords: ["input", "textbox", "email", "form"],
    variants: [
      { id: "default", label: "Default" },
      { id: "focus", label: "Focus" },
      { id: "error", label: "Error" },
      { id: "disabled", label: "Disabled" },
      { id: "read-only", label: "Read-only" },
    ],
    defaultVariant: "default",
  },
  {
    id: "textarea",
    category: "forms",
    name: "Textarea",
    summary: "Multi-line field with a visible label, hint, and 44 px minimum height.",
    keywords: ["textarea", "multiline", "notes"],
    variants: [
      { id: "default", label: "Default" },
      { id: "focus", label: "Focus" },
      { id: "error", label: "Error" },
      { id: "disabled", label: "Disabled" },
    ],
    defaultVariant: "default",
  },
  {
    id: "select",
    category: "forms",
    name: "Select",
    summary: "Native-style dropdown with a persistent label and keyboard notes.",
    keywords: ["select", "dropdown", "combobox"],
    variants: [
      { id: "default", label: "Default" },
      { id: "focus", label: "Focus" },
      { id: "error", label: "Error" },
      { id: "disabled", label: "Disabled" },
    ],
    defaultVariant: "default",
  },
  {
    id: "checkbox-group",
    category: "forms",
    name: "Checkbox group",
    summary: "Fieldset and legend grouping with 44 px option rows.",
    keywords: ["checkbox", "fieldset", "legend"],
    variants: [
      { id: "default", label: "Default" },
      { id: "error", label: "Error" },
      { id: "disabled", label: "Disabled" },
    ],
    defaultVariant: "default",
  },
  {
    id: "radio-group",
    category: "forms",
    name: "Radio group",
    summary: "Fieldset and legend with exclusive choices and arrow-key notes.",
    keywords: ["radio", "fieldset", "legend"],
    variants: [
      { id: "default", label: "Default" },
      { id: "error", label: "Error" },
      { id: "disabled", label: "Disabled" },
    ],
    defaultVariant: "default",
  },
  {
    id: "date-input",
    category: "forms",
    name: "Date input",
    summary: "Day, month, and year fields with legend, hint, and error.",
    keywords: ["date", "day", "month", "year"],
    variants: [
      { id: "default", label: "Default" },
      { id: "error", label: "Error" },
    ],
    defaultVariant: "default",
  },
  {
    id: "character-count",
    category: "forms",
    name: "Character count",
    summary: "Textarea with a live remaining or over-limit indicator.",
    keywords: ["count", "limit", "live"],
    variants: [
      { id: "default", label: "Default" },
      { id: "over-limit", label: "Over limit" },
    ],
    defaultVariant: "default",
  },
  {
    id: "error-summary",
    category: "forms",
    name: "Error summary",
    summary: "Top-of-form alert linking to fields, plus inline field errors.",
    keywords: ["error", "alert", "summary"],
    variants: [{ id: "default", label: "Default" }],
    defaultVariant: "default",
  },
  {
    id: "hint-text",
    category: "forms",
    name: "Hint text",
    summary: "Programmatically associated guidance under a visible label.",
    keywords: ["hint", "help", "describedby"],
    variants: [{ id: "default", label: "Default" }],
    defaultVariant: "default",
  },
  {
    id: "password-input",
    category: "forms",
    name: "Password input",
    summary: "Password field with show/hide toggle, paste support, and password-manager notes.",
    keywords: ["password", "show", "hide", "paste"],
    variants: [
      { id: "hidden", label: "Hidden" },
      { id: "visible", label: "Visible" },
      { id: "error", label: "Error" },
    ],
    defaultVariant: "hidden",
  },
  {
    id: "file-upload",
    category: "forms",
    name: "File upload",
    summary: "Dropzone plus Choose file button, file list, remove control, and error state.",
    keywords: ["file", "upload", "dropzone"],
    variants: [
      { id: "default", label: "Default" },
      { id: "with-files", label: "With files" },
      { id: "error", label: "Error" },
    ],
    defaultVariant: "default",
  },
  {
    id: "button",
    category: "forms",
    name: "Button",
    summary: "Primary, secondary, destructive, ghost, disabled, loading, and icon buttons.",
    keywords: ["button", "cta", "submit", "icon"],
    variants: [
      { id: "primary", label: "Primary" },
      { id: "secondary", label: "Secondary" },
      { id: "destructive", label: "Destructive" },
      { id: "ghost", label: "Ghost" },
      { id: "disabled", label: "Disabled" },
      { id: "loading", label: "Loading" },
      { id: "icon", label: "Icon" },
    ],
    defaultVariant: "primary",
  },
  {
    id: "skip-link",
    category: "navigation",
    name: "Skip link",
    summary: "Skip to main content, visible on focus, with a 44 px target.",
    keywords: ["skip", "bypass", "main"],
    variants: [{ id: "focus", label: "Visible on focus" }],
    defaultVariant: "focus",
  },
  {
    id: "header-nav",
    category: "navigation",
    name: "Primary navigation",
    summary: "Header and navigation landmarks, current page, and a responsive menu trigger.",
    keywords: ["header", "nav", "menu", "banner"],
    variants: [
      { id: "desktop", label: "Desktop" },
      { id: "mobile", label: "Mobile" },
    ],
    defaultVariant: "desktop",
  },
  {
    id: "breadcrumbs",
    category: "navigation",
    name: "Breadcrumbs",
    summary: "Navigation landmark with decorative separators and aria-current on the last item.",
    keywords: ["breadcrumb", "trail", "current"],
    variants: [{ id: "default", label: "Default" }],
    defaultVariant: "default",
  },
  {
    id: "pagination",
    category: "navigation",
    name: "Pagination",
    summary: "Previous, next, and numbered pages with 44 px targets and current-page state.",
    keywords: ["pagination", "previous", "next", "page"],
    variants: [{ id: "default", label: "Default" }],
    defaultVariant: "default",
  },
  {
    id: "side-nav",
    category: "navigation",
    name: "Side navigation",
    summary: "Grouped section links with nested hierarchy and an active state.",
    keywords: ["sidebar", "section", "nested"],
    variants: [{ id: "default", label: "Default" }],
    defaultVariant: "default",
  },
  {
    id: "footer",
    category: "navigation",
    name: "Footer",
    summary: "Footer landmark with grouped links and high-contrast legal and accessibility links.",
    keywords: ["footer", "legal", "accessibility"],
    variants: [{ id: "default", label: "Default" }],
    defaultVariant: "default",
  },
  {
    id: "back-link",
    category: "navigation",
    name: "Back link",
    summary: "Concise back link with a 44 px target and a visible focus indicator.",
    keywords: ["back", "return", "previous"],
    variants: [{ id: "default", label: "Default" }],
    defaultVariant: "default",
  },
  {
    id: "dialog",
    category: "interactive",
    name: "Dialog",
    summary: "Modal dialog with a named title, focus trap notes, Escape to close, and alert or confirm variants.",
    keywords: ["modal", "dialog", "alertdialog", "overlay", "confirm"],
    variants: [
      { id: "trigger", label: "Trigger" },
      { id: "open", label: "Open" },
      { id: "alert", label: "Alert" },
      { id: "confirm", label: "Confirm" },
    ],
    defaultVariant: "open",
  },
  {
    id: "combobox",
    category: "interactive",
    name: "Combobox",
    summary: "Editable combobox with a listbox popup, filtering, empty results, and arrow-key notes.",
    keywords: ["combobox", "autocomplete", "listbox", "typeahead"],
    variants: [
      { id: "collapsed", label: "Collapsed" },
      { id: "expanded", label: "Expanded" },
      { id: "filtered", label: "Filtered" },
      { id: "no-results", label: "No results" },
      { id: "error", label: "Error" },
    ],
    defaultVariant: "expanded",
  },
  {
    id: "tabs",
    category: "interactive",
    name: "Tabs",
    summary: "Tab list with a selected tab, labelled panel, and arrow-key movement.",
    keywords: ["tabs", "tablist", "tabpanel"],
    variants: [
      { id: "overview", label: "Overview" },
      { id: "history", label: "History" },
      { id: "disabled", label: "Disabled tab" },
    ],
    defaultVariant: "overview",
  },
  {
    id: "tooltip",
    category: "interactive",
    name: "Tooltip",
    summary: "Supplementary tooltip shown on focus or hover, dismissible with Escape.",
    keywords: ["tooltip", "describedby", "hover", "focus"],
    variants: [
      { id: "rest", label: "Rest" },
      { id: "visible", label: "Visible" },
    ],
    defaultVariant: "visible",
  },
  {
    id: "popover",
    category: "interactive",
    name: "Popover",
    summary: "Non-modal popover with a named title, Escape to close, and focus returned to the trigger.",
    keywords: ["popover", "non-modal", "popup"],
    variants: [
      { id: "closed", label: "Closed" },
      { id: "open", label: "Open" },
    ],
    defaultVariant: "open",
  },
  {
    id: "live-announcement",
    category: "interactive",
    name: "Toast and live announcement",
    summary: "Polite and assertive live announcements that do not steal focus, with a dismiss control.",
    keywords: ["toast", "live", "status", "alert", "announcement"],
    variants: [
      { id: "polite", label: "Polite" },
      { id: "assertive", label: "Assertive" },
      { id: "with-action", label: "With action" },
    ],
    defaultVariant: "polite",
  },
  {
    id: "page-notice",
    category: "interactive",
    name: "Notification banner",
    summary: "In-page notice for information, success, warning, and error, with a dismiss control.",
    keywords: ["notification", "banner", "notice", "alert", "status"],
    variants: [
      { id: "info", label: "Information" },
      { id: "success", label: "Success" },
      { id: "warning", label: "Warning" },
      { id: "error", label: "Error" },
    ],
    defaultVariant: "info",
  },
  {
    id: "sortable-table",
    category: "interactive",
    name: "Sortable table",
    summary: "Table with sortable headers, aria-sort, and Move up / Move down instead of drag-only reordering.",
    keywords: ["table", "sort", "sortable", "reorder", "grid"],
    variants: [
      { id: "unsorted", label: "Unsorted" },
      { id: "sorted", label: "Sorted" },
      { id: "reorder", label: "Reorder" },
    ],
    defaultVariant: "sorted",
  },
  {
    id: "accordion",
    category: "disclosure",
    name: "Accordion",
    summary: "Stacked disclosures with header buttons, aria-expanded, and labelled panels.",
    keywords: ["accordion", "expand", "collapse", "sections"],
    variants: [
      { id: "collapsed", label: "Collapsed" },
      { id: "expanded", label: "Expanded" },
      { id: "multi", label: "Multiple open" },
    ],
    defaultVariant: "expanded",
  },
  {
    id: "disclosure",
    category: "disclosure",
    name: "Details and disclosure",
    summary: "Single disclosure with a summary control, aria-expanded, and content in reading order.",
    keywords: ["details", "summary", "disclosure", "show", "hide"],
    variants: [
      { id: "closed", label: "Closed" },
      { id: "open", label: "Open" },
    ],
    defaultVariant: "open",
  },
  {
    id: "task-list",
    category: "content",
    name: "Task list",
    summary: "List of tasks with visible status text and named links.",
    keywords: ["task", "list", "status", "progress"],
    variants: [
      { id: "default", label: "Default" },
      { id: "mixed", label: "Mixed status" },
    ],
    defaultVariant: "default",
  },
  {
    id: "summary-list",
    category: "content",
    name: "Summary list",
    summary: "Key and value pairs with optional Change actions named for each row.",
    keywords: ["summary", "review", "answers", "change"],
    variants: [
      { id: "default", label: "Default" },
      { id: "with-actions", label: "With actions" },
    ],
    defaultVariant: "with-actions",
  },
  {
    id: "exit-safety",
    category: "safety",
    name: "Exit and safety",
    summary: "Unsaved-changes, timeout, and leave-page dialogs that warn before data loss.",
    keywords: ["exit", "unsaved", "timeout", "leave", "safety", "session"],
    variants: [
      { id: "unsaved", label: "Unsaved changes" },
      { id: "timeout", label: "Timeout warning" },
      { id: "confirm-leave", label: "Confirm leave" },
    ],
    defaultVariant: "unsaved",
  },
];

export function getKitItem(id: string): KitCatalogItem | undefined {
  return KIT_CATALOG.find((item) => item.id === id);
}

export function isKitComponentId(value: string): value is KitComponentId {
  return KIT_CATALOG.some((item) => item.id === value);
}

export function searchKit(query: string, category: KitCategory | "all" = "all"): KitCatalogItem[] {
  const needle = query.trim().toLowerCase();
  return KIT_CATALOG.filter((item) => {
    if (category !== "all" && item.category !== category) {
      return false;
    }
    if (!needle) {
      return true;
    }
    const haystack = [item.id, item.name, item.summary, item.category, ...item.keywords, ...item.variants.map((variant) => variant.label)]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function resolveVariant(item: KitCatalogItem, variant?: string): string {
  if (variant && item.variants.some((entry) => entry.id === variant)) {
    return variant;
  }
  return item.defaultVariant;
}
