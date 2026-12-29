import type { KitComponentId, KitPatternSpec } from "./types";

const SPECS: Partial<Record<KitComponentId, KitPatternSpec>> = {
  dialog: {
    role: "dialog",
    states: ["closed", "open", "alert", "confirm"],
    focus: "Move focus into the dialog on open. Trap Tab inside. Return focus to the trigger on close.",
    keyboard: [
      "Enter or Space on the trigger opens the dialog.",
      "Tab and Shift+Tab cycle through controls inside the dialog.",
      "Escape closes a modal dialog and restores focus to the trigger.",
      "Alert dialogs keep focus on the least destructive action.",
    ],
    aria: [
      'role="dialog" with aria-modal="true" for modal dialogs.',
      'role="alertdialog" for interruptive confirmations.',
      "aria-labelledby points at the visible dialog title.",
      "aria-describedby points at the supporting copy.",
    ],
    handoff: "Modal dialog with a named title, 44 px actions, Escape to close, and focus returned to the trigger.",
  },
  combobox: {
    role: "combobox",
    states: ["collapsed", "expanded", "filtered", "no-results", "error"],
    focus: "Keep focus in the text field. Use aria-activedescendant for the highlighted option.",
    keyboard: [
      "Down Arrow opens the list and moves to the next option.",
      "Up Arrow moves to the previous option.",
      "Enter selects the highlighted option and closes the list.",
      "Escape closes the list and keeps the current field value.",
      "Home and End jump to the first and last matching options.",
    ],
    aria: [
      'role="combobox" on the text field, with aria-expanded and aria-controls.',
      'role="listbox" on the popup, and role="option" on each row.',
      "aria-autocomplete=\"list\" when typing filters the options.",
      "aria-activedescendant names the highlighted option.",
    ],
    handoff: "Editable combobox with a persistent label, listbox popup, empty-result copy, and arrow-key selection.",
  },
  tabs: {
    role: "tablist",
    states: ["overview", "history", "disabled"],
    focus: "Only the selected tab is in the Tab order. Arrow keys move between tabs.",
    keyboard: [
      "Left and Right Arrow move between tabs and select the focused tab.",
      "Home and End move to the first and last enabled tabs.",
      "Tab moves from the selected tab into the tab panel.",
      "Disabled tabs are skipped by arrow keys and are not focusable.",
    ],
    aria: [
      'role="tablist" on the tab row, named by the section title.',
      'role="tab" with aria-selected and aria-controls.',
      'role="tabpanel" with aria-labelledby pointing at the selected tab.',
      "aria-disabled on unavailable tabs.",
    ],
    handoff: "Automatic-activation tabs with a selected state, a labelled panel, and arrow-key movement.",
  },
  tooltip: {
    role: "tooltip",
    states: ["rest", "visible"],
    focus: "Show the tooltip on hover and keyboard focus. Do not move focus into the tooltip.",
    keyboard: [
      "Focus or hover on the trigger reveals the tooltip.",
      "Escape dismisses the tooltip without moving focus.",
      "The tooltip stays visible while the pointer or focus remains on the trigger or the tooltip.",
    ],
    aria: [
      'role="tooltip" on the supplementary text.',
      "aria-describedby on the trigger points at the tooltip.",
      "The trigger keeps its own accessible name; the tooltip is extra description.",
    ],
    handoff: "Focus-and-hover tooltip that can be dismissed with Escape and does not hide essential information.",
  },
  popover: {
    role: "dialog",
    states: ["closed", "open"],
    focus: "Move focus into the popover on open. Escape closes it and returns focus to the trigger.",
    keyboard: [
      "Enter or Space on the trigger opens the popover.",
      "Tab moves through controls inside the popover.",
      "Escape closes the popover and restores focus to the trigger.",
    ],
    aria: [
      'role="dialog" without aria-modal, because the rest of the page stays available.',
      "aria-expanded and aria-controls on the trigger.",
      "aria-labelledby points at the popover title.",
    ],
    handoff: "Non-modal popover with a named title, 44 px actions, Escape to close, and focus returned to the trigger.",
  },
  "live-announcement": {
    role: "status",
    states: ["polite", "assertive", "with-action"],
    focus: "Do not move focus when the announcement appears. Keep any action in the Tab order.",
    keyboard: [
      "The announcement itself is not a Tab stop.",
      "Tab reaches Dismiss or the optional action.",
      "Escape dismisses the announcement when a dismiss control is present.",
    ],
    aria: [
      'role="status" and aria-live="polite" for routine updates.',
      'role="alert" and aria-live="assertive" for time-sensitive failures.',
      "Keep the message in the accessibility tree until it is dismissed or replaced.",
    ],
    handoff: "Live announcement that does not steal focus, with polite and assertive variants and a 44 px dismiss control.",
  },
  "page-notice": {
    role: "status",
    states: ["info", "success", "warning", "error"],
    focus: "Place the notice in reading order. Move focus to an error notice only after a failed action.",
    keyboard: [
      "Tab reaches the dismiss control and any action link.",
      "Escape dismisses the notice when a dismiss control is present.",
    ],
    aria: [
      'role="status" for information and success.',
      'role="alert" for warnings and errors that need immediate attention.',
      "The visible title is the accessible name of the notice.",
    ],
    handoff: "In-page notice with a title, body copy, optional action, and a 44 px dismiss control.",
  },
  "sortable-table": {
    role: "table",
    states: ["unsorted", "sorted", "reorder"],
    focus: "Header buttons and row actions stay in the Tab order. Announce sort changes politely.",
    keyboard: [
      "Enter or Space on a column header sorts that column.",
      "Move up and Move down reorder a row without dragging.",
      "Tab moves through header buttons and row actions.",
    ],
    aria: [
      'role="table" with columnheader cells.',
      "aria-sort=\"ascending\" or \"descending\" on the active column.",
      "Each reorder control has an accessible name that includes the row title.",
    ],
    handoff: "Sortable table with header buttons, aria-sort, and Move up / Move down as the single-pointer alternative to dragging.",
  },
  accordion: {
    role: "region",
    states: ["collapsed", "expanded", "multi"],
    focus: "Each header button is a Tab stop. Expanding a section does not move focus into the panel.",
    keyboard: [
      "Enter or Space toggles the focused section.",
      "Tab moves to the next header or into the open panel content.",
      "Optional: Down Arrow moves to the next header.",
    ],
    aria: [
      "Each header is a button with aria-expanded.",
      "aria-controls points at the panel.",
      "The open panel is a labelled region.",
    ],
    handoff: "Accordion of header buttons with aria-expanded, 44 px targets, and labelled panels.",
  },
  disclosure: {
    role: "button",
    states: ["closed", "open"],
    focus: "The summary control is the Tab stop. Opening it reveals content without moving focus.",
    keyboard: [
      "Enter or Space toggles the disclosure.",
      "Tab moves into the revealed content when it is open.",
    ],
    aria: [
      "Use a button with aria-expanded, or a native details/summary pair.",
      "The revealed content follows the control in reading order.",
    ],
    handoff: "Single disclosure with a visible summary, aria-expanded, and content that appears in reading order.",
  },
  "task-list": {
    role: "list",
    states: ["default", "mixed"],
    focus: "Each task link is a Tab stop. Status text is not a separate control.",
    keyboard: ["Tab moves through task links.", "Enter opens the selected task."],
    aria: [
      "Use a list of tasks with a visible status for each item.",
      "The link name includes the task title.",
      "Status is text, not colour alone.",
    ],
    handoff: "Task list with named links, visible status text, and 44 px targets.",
  },
  "summary-list": {
    role: "list",
    states: ["default", "with-actions"],
    focus: "Change actions are Tab stops. Keys and values stay in reading order.",
    keyboard: ["Tab moves through Change actions.", "Enter opens the matching question."],
    aria: [
      "Pair each key with its value in reading order.",
      "Change actions include the key in the accessible name, such as Change name.",
    ],
    handoff: "Summary list of key and value pairs with optional Change actions named for each row.",
  },
  "exit-safety": {
    role: "alertdialog",
    states: ["unsaved", "timeout", "confirm-leave"],
    focus: "Move focus into the safety dialog. Place initial focus on the safer action.",
    keyboard: [
      "Escape returns to the page without discarding work, unless the copy says otherwise.",
      "Tab cycles between Stay and Leave, or Continue and End session.",
      "Timeout warnings appear before the session ends and offer a way to continue.",
    ],
    aria: [
      'role="alertdialog" with aria-modal="true".',
      "aria-labelledby points at the warning title.",
      "aria-describedby points at the consequence copy.",
    ],
    handoff: "Exit and timeout safety dialogs that warn before data loss, keep a safer default action, and restore focus.",
  },
};

export function getPatternSpec(id: KitComponentId): KitPatternSpec | undefined {
  return SPECS[id];
}

export function patternSpecText(spec: KitPatternSpec): string {
  return [spec.handoff, `Role: ${spec.role}.`, spec.focus, ...spec.keyboard, ...spec.aria].join(" ");
}
