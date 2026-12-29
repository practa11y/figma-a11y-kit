import { solidPaint } from "../checks/paint";
import type { DesignNode } from "../checks/types";
import {
  actionButton,
  bodyText,
  controlFrame,
  errorText,
  heading1,
  heading2,
  hintText,
  kitNode,
  kitText,
  labelText,
  maxBottom,
  textControl,
  wrapComponent,
} from "./primitives";
import { getPatternSpec, patternSpecText } from "./specs";
import {
  KIT_FIELD_WIDTH,
  KIT_PAD,
  KIT_TARGET,
  KIT_WIDE,
  KIT_WIDE_FIELD,
  KIT_WIDTH,
  type KitTheme,
} from "./tokens";
import type { KitComponentId } from "./types";

function finish(
  id: string,
  title: string,
  theme: KitTheme,
  children: DesignNode[],
  notes?: string,
  width: number = KIT_WIDTH,
): DesignNode {
  const height = Math.max(maxBottom(children) + KIT_PAD, 160);
  return wrapComponent(id, title, theme, height, children, notes, width);
}

function specNotes(id: KitComponentId, extra?: string): string {
  const spec = getPatternSpec(id);
  const base = spec ? patternSpecText(spec) : "";
  return extra ? `${extra} ${base}` : base;
}

function handoffBlock(id: string, componentId: KitComponentId, theme: KitTheme, y: number, width = KIT_FIELD_WIDTH): DesignNode[] {
  const spec = getPatternSpec(componentId);
  if (!spec) {
    return [];
  }
  return [
    heading2(`${id}-handoff-h2`, "Keyboard and ARIA", theme, y),
    bodyText(
      `${id}-handoff-role`,
      "Handoff role",
      `Role: ${spec.role}. ${spec.focus}`,
      theme,
      { x: KIT_PAD, y: y + 32, width, height: 72 },
      { notes: spec.aria.join(" ") },
    ),
    bodyText(
      `${id}-handoff-keys`,
      "Handoff keyboard",
      spec.keyboard.join(" "),
      theme,
      { x: KIT_PAD, y: y + 112, width, height: 132 },
      { notes: spec.keyboard.join(" ") },
    ),
  ];
}

function scrim(id: string, theme: KitTheme, y: number, height: number, width = KIT_FIELD_WIDTH): DesignNode {
  return kitNode({
    id,
    name: "Dialog scrim",
    type: "RECTANGLE",
    x: KIT_PAD,
    y,
    width,
    height,
    fills: [solidPaint(theme.raised)],
    interactive: false,
    focusable: false,
    notes: "Modal scrim. Clicking it does not replace the named close action.",
  });
}

export function generateDialog(theme: KitTheme, variant: string): DesignNode {
  const state = ["trigger", "open", "alert", "confirm"].includes(variant) ? variant : "open";
  const children: DesignNode[] = [heading1("dialog-h1", "Dialog", theme)];
  children.push(
    bodyText(
      "dialog-page",
      "Page copy",
      "Review the delivery window before you continue.",
      theme,
      { x: KIT_PAD, y: 72, width: KIT_FIELD_WIDTH, height: 44 },
    ),
  );
  children.push(
    actionButton({
      id: "dialog-trigger",
      name: "Open dialog button",
      x: KIT_PAD,
      y: 124,
      width: 168,
      height: KIT_TARGET,
      theme,
      label: "Open dialog",
      fill: theme.primary,
      labelFill: theme.primaryOn,
      notes: "Trigger. Enter or Space opens the dialog. Focus returns here on close.",
    }),
  );

  if (state === "trigger") {
    children.push(...handoffBlock("dialog", "dialog", theme, 188));
    return finish("kit-dialog", "Practa11y / Dialog / trigger", theme, children, specNotes("dialog"));
  }

  const alert = state === "alert";
  const confirm = state === "confirm";
  children.push(scrim("dialog-scrim", theme, 184, 316));
  const panel = kitNode({
    id: "dialog-panel",
    name: alert ? "Alert dialog" : "Modal dialog",
    type: "FRAME",
    x: KIT_PAD + 8,
    y: 200,
    width: KIT_FIELD_WIDTH - 16,
    height: 284,
    fills: [solidPaint(theme.surface)],
    strokes: [solidPaint(theme.border)],
    strokeWeight: 2,
    interactive: false,
    focusable: false,
    notes: alert
      ? 'role="alertdialog" aria-modal="true". Focus starts on Keep editing.'
      : 'role="dialog" aria-modal="true". Focus is trapped until the dialog closes.',
    children: [],
  });
  children.push(panel);
  children.push(
    heading2(
      "dialog-h2",
      alert ? "Leave without saving?" : confirm ? "Confirm this change" : "Delivery window",
      theme,
      212,
      KIT_PAD + 20,
    ),
  );
  const dialogTitle = children[children.length - 1];
  if (dialogTitle) {
    dialogTitle.width = KIT_FIELD_WIDTH - 48;
    dialogTitle.height = 56;
  }
  children.push(
    bodyText(
      "dialog-copy",
      "Dialog description",
      alert
        ? "Your edits will be lost if you leave this page."
        : confirm
          ? "This updates the delivery window for everyone on the order."
          : "Choose a weekday slot. You can change this later.",
      theme,
      { x: KIT_PAD + 20, y: 276, width: KIT_FIELD_WIDTH - 48, height: 44 },
      { notes: "aria-describedby target for the dialog." },
    ),
  );
  children.push(
    actionButton({
      id: "dialog-secondary",
      name: alert ? "Keep editing button" : "Cancel button",
      x: KIT_PAD + 20,
      y: 332,
      width: 132,
      height: KIT_TARGET,
      theme,
      label: alert ? "Keep editing" : "Cancel",
      fill: theme.surface,
      labelFill: theme.ink,
      stroke: theme.border,
      notes: alert ? "Safer action. Receives initial focus." : "Cancel closes the dialog and restores focus.",
    }),
  );
  children.push(
    actionButton({
      id: "dialog-primary",
      name: alert ? "Leave page button" : confirm ? "Confirm change button" : "Save slot button",
      x: KIT_PAD + 164,
      y: 332,
      width: 132,
      height: KIT_TARGET,
      theme,
      label: alert ? "Leave page" : confirm ? "Confirm" : "Save slot",
      fill: alert ? theme.fail : theme.primary,
      labelFill: alert ? theme.failOn : theme.primaryOn,
      notes: "Primary dialog action. 44 px target.",
    }),
  );
  children.push(...handoffBlock("dialog", "dialog", theme, 520));
  return finish("kit-dialog", `Practa11y / Dialog / ${state}`, theme, children, specNotes("dialog"));
}

function comboOption(
  theme: KitTheme,
  id: string,
  y: number,
  label: string,
  active: boolean,
): DesignNode {
  return controlFrame({
    id,
    name: `${label} option`,
    x: KIT_PAD,
    y,
    width: KIT_FIELD_WIDTH,
    height: KIT_TARGET,
    theme,
    fill: active ? theme.raised : theme.surface,
    stroke: active ? theme.primary : theme.border,
    notes: active ? `Highlighted option. aria-selected="true". ${label}` : `role="option". ${label}`,
    children: [
      kitText({
        id: `${id}-label`,
        name: `${label} option label`,
        x: KIT_PAD + 12,
        y: y + 11,
        width: KIT_FIELD_WIDTH - 24,
        height: 22,
        characters: label,
        fill: theme.ink,
        fontSize: 16,
        fontWeight: active ? 700 : 400,
      }),
    ],
  });
}

export function generateCombobox(theme: KitTheme, variant: string): DesignNode {
  const state = ["collapsed", "expanded", "filtered", "no-results", "error"].includes(variant) ? variant : "expanded";
  const children: DesignNode[] = [heading1("combo-h1", "Combobox", theme)];
  let y = 72;
  children.push(labelText("combo-label", "Office location", theme, y));
  y += 26;
  children.push(hintText("combo-hint", "Start typing to filter the list of offices.", theme, y));
  y += 26;
  if (state === "error") {
    children.push(errorText("combo-error", "Select an office from the list.", theme, y));
    y += 26;
  }
  const value =
    state === "filtered" || state === "no-results"
      ? "Nor"
      : state === "collapsed"
        ? "North Quay"
        : "Type an office name";
  children.push(
    textControl({
      id: "combo-field",
      name: "Office location combobox",
      x: KIT_PAD,
      y,
      width: KIT_FIELD_WIDTH,
      height: KIT_TARGET,
      theme,
      value,
      stroke: state === "error" ? theme.fail : state === "collapsed" ? theme.border : theme.focus,
      notes:
        'role="combobox" aria-autocomplete="list" aria-controls="office-listbox". Focus stays in the field. aria-activedescendant names the highlighted option.',
    }),
  );
  y += KIT_TARGET + 8;

  if (state !== "collapsed" && state !== "error") {
    const list = kitNode({
      id: "combo-list",
      name: "Office listbox",
      type: "FRAME",
      x: KIT_PAD,
      y,
      width: KIT_FIELD_WIDTH,
      height: state === "no-results" ? 72 : state === "filtered" ? 108 : 156,
      fills: [solidPaint(theme.surface)],
      strokes: [solidPaint(theme.border)],
      strokeWeight: 2,
      interactive: false,
      focusable: false,
      notes: 'role="listbox" id="office-listbox". Popup is expanded.',
      children: [],
    });
    children.push(list);
    if (state === "no-results") {
      children.push(
        bodyText(
          "combo-empty",
          "No results status",
          "No offices match Nor. Try a different spelling.",
          theme,
          { x: KIT_PAD + 12, y: y + 16, width: KIT_FIELD_WIDTH - 24, height: 44 },
          { notes: "Polite live status for empty results." },
        ),
      );
      y += 80;
    } else if (state === "filtered") {
      children.push(comboOption(theme, "combo-north", y + 8, "North Quay", true));
      children.push(comboOption(theme, "combo-norton", y + 56, "Norton Hill", false));
      y += 120;
    } else {
      children.push(comboOption(theme, "combo-north", y + 8, "North Quay", true));
      children.push(comboOption(theme, "combo-east", y + 56, "East Wharf", false));
      children.push(comboOption(theme, "combo-west", y + 104, "West Gate", false));
      y += 164;
    }
  } else {
    y += 8;
  }

  children.push(...handoffBlock("combo", "combobox", theme, y + 8));
  return finish("kit-combobox", `Practa11y / Combobox / ${state}`, theme, children, specNotes("combobox"));
}

function tabControl(
  theme: KitTheme,
  id: string,
  x: number,
  y: number,
  label: string,
  selected: boolean,
  disabled: boolean,
): DesignNode {
  return controlFrame({
    id,
    name: `${label} tab`,
    x,
    y,
    width: 96,
    height: KIT_TARGET,
    theme,
    fill: selected ? theme.primary : disabled ? theme.raised : theme.surface,
    stroke: selected ? theme.primary : theme.border,
    interactive: !disabled,
    focusable: !disabled,
    notes: disabled
      ? `${label} tab is disabled. Skipped by arrow keys.`
      : selected
        ? `${label} tab. aria-selected="true". Only this tab is in the Tab order.`
        : `${label} tab. aria-selected="false".`,
    children: [
      kitText({
        id: `${id}-label`,
        name: `${label} tab label`,
        x: x + 8,
        y: y + 11,
        width: 80,
        height: 22,
        characters: label,
        fill: selected ? theme.primaryOn : theme.ink,
        fontSize: 16,
        fontWeight: 700,
      }),
    ],
  });
}

export function generateTabs(theme: KitTheme, variant: string): DesignNode {
  const state = ["overview", "history", "disabled"].includes(variant) ? variant : "overview";
  const selected = state === "history" ? "History" : "Overview";
  const children: DesignNode[] = [heading1("tabs-h1", "Tabs", theme)];
  const list = kitNode({
    id: "tabs-list",
    name: "Section tablist",
    type: "FRAME",
    x: KIT_PAD,
    y: 72,
    width: KIT_FIELD_WIDTH,
    height: 52,
    fills: [],
    interactive: false,
    focusable: false,
    notes: 'role="tablist" named Section. Arrow keys move between tabs.',
    children: [],
  });
  children.push(list);
  children.push(tabControl(theme, "tab-overview", KIT_PAD, 76, "Overview", selected === "Overview", false));
  children.push(tabControl(theme, "tab-history", KIT_PAD + 104, 76, "History", selected === "History", false));
  children.push(tabControl(theme, "tab-settings", KIT_PAD + 208, 76, "Settings", false, state === "disabled"));
  const panel = kitNode({
    id: "tabs-panel",
    name: `${selected} tabpanel`,
    type: "FRAME",
    x: KIT_PAD,
    y: 140,
    width: KIT_FIELD_WIDTH,
    height: 120,
    fills: [solidPaint(theme.surface)],
    strokes: [solidPaint(theme.border)],
    strokeWeight: 2,
    interactive: false,
    focusable: false,
    notes: `role="tabpanel" labelled by the ${selected} tab.`,
    children: [],
  });
  children.push(panel);
  children.push(heading2("tabs-h2", selected, theme, 152));
  children.push(
    bodyText(
      "tabs-copy",
      "Tab panel copy",
      selected === "History" ? "Earlier submissions stay available here." : "Current details for this request.",
      theme,
      { x: KIT_PAD + 12, y: 188, width: KIT_FIELD_WIDTH - 24, height: 44 },
    ),
  );
  children.push(...handoffBlock("tabs", "tabs", theme, 280));
  return finish("kit-tabs", `Practa11y / Tabs / ${state}`, theme, children, specNotes("tabs"));
}

export function generateTooltip(theme: KitTheme, variant: string): DesignNode {
  const visible = variant !== "rest";
  const children: DesignNode[] = [heading1("tip-h1", "Tooltip", theme)];
  children.push(
    actionButton({
      id: "tip-trigger",
      name: "Reference help button",
      x: KIT_PAD,
      y: 80,
      width: 168,
      height: KIT_TARGET,
      theme,
      label: "What is this?",
      fill: theme.surface,
      labelFill: theme.ink,
      stroke: theme.border,
      notes: "Trigger. aria-describedby points at the tooltip. Accessible name stays What is this?",
    }),
  );
  if (visible) {
    const tip = kitNode({
      id: "tip-bubble",
      name: "Reference tooltip",
      type: "FRAME",
      x: KIT_PAD,
      y: 140,
      width: KIT_FIELD_WIDTH,
      height: 88,
      fills: [solidPaint(theme.surface)],
      strokes: [solidPaint(theme.ink)],
      strokeWeight: 2,
      interactive: false,
      focusable: false,
      notes: 'role="tooltip". Shown on focus or hover. Escape dismisses it. Does not take focus.',
      children: [],
    });
    children.push(tip);
    children.push(
      bodyText(
        "tip-copy",
        "Tooltip text",
        "The reference is printed on the top of your welcome letter.",
        theme,
        { x: KIT_PAD + 12, y: 156, width: KIT_FIELD_WIDTH - 24, height: 56 },
      ),
    );
  }
  children.push(...handoffBlock("tip", "tooltip", theme, visible ? 248 : 148));
  return finish("kit-tooltip", `Practa11y / Tooltip / ${visible ? "visible" : "rest"}`, theme, children, specNotes("tooltip"));
}

export function generatePopover(theme: KitTheme, variant: string): DesignNode {
  const open = variant !== "closed";
  const children: DesignNode[] = [heading1("pop-h1", "Popover", theme)];
  children.push(
    actionButton({
      id: "pop-trigger",
      name: "Filters button",
      x: KIT_PAD,
      y: 80,
      width: 132,
      height: KIT_TARGET,
      theme,
      label: "Filters",
      fill: theme.primary,
      labelFill: theme.primaryOn,
      notes: 'Trigger. aria-expanded="' + (open ? "true" : "false") + '" aria-controls="filter-popover".',
    }),
  );
  if (open) {
    const panel = kitNode({
      id: "pop-panel",
      name: "Filter popover",
      type: "FRAME",
      x: KIT_PAD,
      y: 140,
      width: KIT_FIELD_WIDTH,
      height: 196,
      fills: [solidPaint(theme.surface)],
      strokes: [solidPaint(theme.border)],
      strokeWeight: 2,
      interactive: false,
      focusable: false,
      notes: 'role="dialog" without aria-modal. Non-modal popover. Escape closes and restores focus.',
      children: [],
    });
    children.push(panel);
    children.push(heading2("pop-h2", "Filter results", theme, 152));
    children.push(
      bodyText(
        "pop-copy",
        "Popover description",
        "Show only items that still need a review.",
        theme,
        { x: KIT_PAD + 12, y: 188, width: KIT_FIELD_WIDTH - 24, height: 44 },
      ),
    );
    children.push(
      actionButton({
        id: "pop-apply",
        name: "Apply filters button",
        x: KIT_PAD + 12,
        y: 244,
        width: 148,
        height: KIT_TARGET,
        theme,
        label: "Apply filters",
        fill: theme.primary,
        labelFill: theme.primaryOn,
      }),
    );
    children.push(
      actionButton({
        id: "pop-close",
        name: "Close popover button",
        x: KIT_PAD + 172,
        y: 244,
        width: 116,
        height: KIT_TARGET,
        theme,
        label: "Close",
        fill: theme.surface,
        labelFill: theme.ink,
        stroke: theme.border,
        notes: "Closes the popover and returns focus to Filters.",
      }),
    );
  }
  children.push(...handoffBlock("pop", "popover", theme, open ? 356 : 148));
  return finish("kit-popover", `Practa11y / Popover / ${open ? "open" : "closed"}`, theme, children, specNotes("popover"));
}

export function generateLiveAnnouncement(theme: KitTheme, variant: string): DesignNode {
  const state = ["polite", "assertive", "with-action"].includes(variant) ? variant : "polite";
  const assertive = state === "assertive";
  const children: DesignNode[] = [heading1("live-h1", "Live announcement", theme)];
  const card = kitNode({
    id: "live-card",
    name: assertive ? "Assertive live region" : "Polite live region",
    type: "FRAME",
    x: KIT_PAD,
    y: 72,
    width: KIT_FIELD_WIDTH,
    height: state === "with-action" ? 196 : 148,
    fills: [solidPaint(theme.surface)],
    strokes: [solidPaint(assertive ? theme.fail : theme.primary)],
    strokeWeight: 3,
    interactive: false,
    focusable: false,
    notes: assertive
      ? 'role="alert" aria-live="assertive". Does not steal focus.'
      : 'role="status" aria-live="polite". Does not steal focus.',
    children: [],
  });
  children.push(card);
  children.push(heading2("live-h2", assertive ? "Could not save" : "Changes saved", theme, 84, KIT_PAD + 12));
  const liveTitle = children[children.length - 1];
  if (liveTitle) {
    liveTitle.width = KIT_FIELD_WIDTH - 24;
  }
  children.push(
    bodyText(
      "live-copy",
      "Announcement copy",
      assertive ? "The draft is still on this device. Try again." : "Your draft is stored and ready to continue.",
      theme,
      { x: KIT_PAD + 12, y: 120, width: KIT_FIELD_WIDTH - 24, height: 44 },
    ),
  );
  children.push(
    actionButton({
      id: "live-dismiss",
      name: "Dismiss announcement button",
      x: KIT_PAD + 12,
      y: 168,
      width: 120,
      height: KIT_TARGET,
      theme,
      label: "Dismiss",
      fill: theme.surface,
      labelFill: theme.ink,
      stroke: theme.border,
      notes: "Dismisses the announcement. Escape also dismisses it.",
    }),
  );
  if (state === "with-action") {
    children.push(
      actionButton({
        id: "live-undo",
        name: "Undo save button",
        x: KIT_PAD + 144,
        y: 168,
        width: 120,
        height: KIT_TARGET,
        theme,
        label: "Undo",
        fill: theme.primary,
        labelFill: theme.primaryOn,
        notes: "Optional action. Remains in the Tab order.",
      }),
    );
  }
  children.push(...handoffBlock("live", "live-announcement", theme, state === "with-action" ? 288 : 240));
  return finish(
    "kit-live-announcement",
    `Practa11y / Live announcement / ${state}`,
    theme,
    children,
    specNotes("live-announcement"),
  );
}

export function generatePageNotice(theme: KitTheme, variant: string): DesignNode {
  const state = ["info", "success", "warning", "error"].includes(variant) ? variant : "info";
  const titles: Record<string, string> = {
    info: "Check the delivery window",
    success: "Application submitted",
    warning: "Session ends soon",
    error: "There is a problem",
  };
  const copy: Record<string, string> = {
    info: "Weekday slots can still be changed until Friday.",
    success: "We have received your answers. Keep the reference for your records.",
    warning: "You will be asked to continue in 2 minutes.",
    error: "The reference could not be matched. Check the digits and try again.",
  };
  const stroke = state === "error" ? theme.fail : state === "warning" ? theme.warning : theme.primary;
  const children: DesignNode[] = [heading1("notice-h1", "Page notice", theme)];
  const card = kitNode({
    id: "notice-card",
    name: "Page notice region",
    type: "FRAME",
    x: KIT_PAD,
    y: 72,
    width: KIT_FIELD_WIDTH,
    height: 196,
    fills: [solidPaint(theme.surface)],
    strokes: [solidPaint(stroke)],
    strokeWeight: 3,
    interactive: false,
    focusable: false,
    notes:
      state === "error" || state === "warning"
        ? 'role="alert". In-page notice. Title is the accessible name.'
        : 'role="status". In-page notice. Title is the accessible name.',
    children: [],
  });
  children.push(card);
  children.push(heading2("notice-h2", titles[state] ?? "Check the delivery window", theme, 84, KIT_PAD + 12));
  const noticeTitle = children[children.length - 1];
  if (noticeTitle) {
    noticeTitle.width = KIT_FIELD_WIDTH - 24;
  }
  children.push(
    bodyText(
      "notice-copy",
      "Notice copy",
      copy[state] ?? copy.info ?? "",
      theme,
      { x: KIT_PAD + 12, y: 120, width: KIT_FIELD_WIDTH - 24, height: 44 },
    ),
  );
  children.push(
    actionButton({
      id: "notice-dismiss",
      name: "Dismiss notice button",
      x: KIT_PAD + 12,
      y: 176,
      width: 120,
      height: KIT_TARGET,
      theme,
      label: "Dismiss",
      fill: theme.surface,
      labelFill: theme.ink,
      stroke: theme.border,
    }),
  );
  children.push(...handoffBlock("notice", "page-notice", theme, 288));
  return finish("kit-page-notice", `Practa11y / Page notice / ${state}`, theme, children, specNotes("page-notice"));
}

function headerButton(
  theme: KitTheme,
  id: string,
  x: number,
  y: number,
  width: number,
  label: string,
  sort?: "ascending" | "descending",
): DesignNode {
  return actionButton({
    id,
    name: `${label} column header button`,
    x,
    y,
    width,
    height: KIT_TARGET,
    theme,
    label: sort ? `${label} ${sort === "ascending" ? "↑" : "↓"}` : label,
    fill: theme.surface,
    labelFill: theme.ink,
    stroke: theme.border,
    notes: sort ? `Sorted ${sort}. aria-sort="${sort}".` : "Sortable column header. Enter or Space sorts this column.",
  });
}

export function generateSortableTable(theme: KitTheme, variant: string): DesignNode {
  const state = ["unsorted", "sorted", "reorder"].includes(variant) ? variant : "sorted";
  const children: DesignNode[] = [heading1("table-h1", "Sortable table", theme)];
  children.push(
    bodyText(
      "table-hint",
      "Hint text",
      "Sort a column, or use Move up and Move down to reorder a row.",
      theme,
      { x: KIT_PAD, y: 72, width: KIT_WIDE_FIELD, height: 44 },
      { muted: true },
    ),
  );
  const table = kitNode({
    id: "table-grid",
    name: "Requests table",
    type: "FRAME",
    x: KIT_PAD,
    y: 108,
    width: KIT_WIDE_FIELD,
    height: 280,
    fills: [solidPaint(theme.surface)],
    strokes: [solidPaint(theme.border)],
    strokeWeight: 2,
    interactive: false,
    focusable: false,
    notes: 'role="table". Drag handle optional. Single-pointer alternative: Move up and Move down.',
    children: [],
  });
  children.push(table);
  children.push(headerButton(theme, "table-name", KIT_PAD + 8, 124, 168, "Name", state === "sorted" ? "ascending" : undefined));
  children.push(headerButton(theme, "table-status", KIT_PAD + 184, 124, 112, "Status"));
  children.push(headerButton(theme, "table-order", KIT_PAD + 292, 124, 232, "Order"));

  const rows = [
    { id: "alpha", name: "Alpha desk", status: "Ready" },
    { id: "bravo", name: "Bravo desk", status: "Waiting" },
    { id: "charlie", name: "Charlie desk", status: "Ready" },
  ];
  rows.forEach((row, index) => {
    const y = 180 + index * 68;
    children.push(
      bodyText(`table-${row.id}-name`, `${row.name} cell`, row.name, theme, {
        x: KIT_PAD + 16,
        y: y + 11,
        width: 150,
        height: 22,
      }),
    );
    children.push(
      bodyText(`table-${row.id}-status`, `${row.name} status`, row.status, theme, {
        x: KIT_PAD + 192,
        y: y + 11,
        width: 100,
        height: 22,
      }),
    );
    children.push(
      actionButton({
        id: `table-${row.id}-up`,
        name: `Move ${row.name} up button`,
        x: KIT_PAD + 292,
        y,
        width: 100,
        height: KIT_TARGET,
        theme,
        label: "Move up",
        fill: theme.surface,
        labelFill: theme.ink,
        stroke: theme.border,
        notes: `Move up. Single-pointer alternative for reordering ${row.name}.`,
        interactive: index !== 0,
        focusable: index !== 0,
      }),
    );
    children.push(
      actionButton({
        id: `table-${row.id}-down`,
        name: `Move ${row.name} down button`,
        x: KIT_PAD + 404,
        y,
        width: 120,
        height: KIT_TARGET,
        theme,
        label: "Move down",
        fill: theme.surface,
        labelFill: theme.ink,
        stroke: theme.border,
        notes: `Move down. Single-pointer alternative for reordering ${row.name}.`,
        interactive: index !== rows.length - 1,
        focusable: index !== rows.length - 1,
      }),
    );
  });

  if (state === "reorder") {
    children.push(
      bodyText(
        "table-reorder-note",
        "Reorder guidance",
        "A drag handle may be added later. Move up and Move down stay available.",
        theme,
        { x: KIT_PAD, y: 408, width: KIT_WIDE_FIELD, height: 44 },
        { notes: "Dragging alternative: Move up and Move down buttons." },
      ),
    );
  }

  const handoffY = state === "reorder" ? 464 : 416;
  children.push(
    heading2("table-handoff-h2", "Keyboard and ARIA", theme, handoffY),
    bodyText(
      "table-handoff",
      "Handoff keyboard",
      getPatternSpec("sortable-table")?.keyboard.join(" ") ?? "",
      theme,
      { x: KIT_PAD, y: handoffY + 32, width: KIT_WIDE_FIELD, height: 88 },
    ),
  );
  return finish(
    "kit-sortable-table",
    `Practa11y / Sortable table / ${state}`,
    theme,
    children,
    specNotes("sortable-table"),
    KIT_WIDE,
  );
}

function accordionHeader(
  theme: KitTheme,
  id: string,
  y: number,
  label: string,
  expanded: boolean,
): DesignNode {
  return actionButton({
    id,
    name: `${label} accordion button`,
    x: KIT_PAD,
    y,
    width: KIT_FIELD_WIDTH,
    height: KIT_TARGET,
    theme,
    label: expanded ? `${label} −` : `${label} +`,
    fill: theme.surface,
    labelFill: theme.ink,
    stroke: theme.border,
    notes: `aria-expanded="${expanded ? "true" : "false"}". Enter or Space toggles this section.`,
  });
}

export function generateAccordion(theme: KitTheme, variant: string): DesignNode {
  const state = ["collapsed", "expanded", "multi"].includes(variant) ? variant : "expanded";
  const firstOpen = state !== "collapsed";
  const secondOpen = state === "multi";
  const children: DesignNode[] = [heading1("acc-h1", "Accordion", theme)];
  let y = 72;
  children.push(accordionHeader(theme, "acc-one", y, "Postage", firstOpen));
  y += KIT_TARGET + 8;
  if (firstOpen) {
    children.push(
      kitNode({
        id: "acc-one-panel",
        name: "Postage region",
        type: "FRAME",
        x: KIT_PAD,
        y,
        width: KIT_FIELD_WIDTH,
        height: 72,
        fills: [solidPaint(theme.surface)],
        strokes: [solidPaint(theme.border)],
        strokeWeight: 2,
        interactive: false,
        focusable: false,
        notes: "Labelled region for the Postage panel.",
        children: [],
      }),
    );
    children.push(
      bodyText("acc-one-copy", "Postage panel copy", "Tracked postage arrives in 2 working days.", theme, {
        x: KIT_PAD + 12,
        y: y + 16,
        width: KIT_FIELD_WIDTH - 24,
        height: 44,
      }),
    );
    y += 80;
  }
  children.push(accordionHeader(theme, "acc-two", y, "Collection", secondOpen));
  y += KIT_TARGET + 8;
  if (secondOpen) {
    children.push(
      kitNode({
        id: "acc-two-panel",
        name: "Collection region",
        type: "FRAME",
        x: KIT_PAD,
        y,
        width: KIT_FIELD_WIDTH,
        height: 72,
        fills: [solidPaint(theme.surface)],
        strokes: [solidPaint(theme.border)],
        strokeWeight: 2,
        interactive: false,
        focusable: false,
        notes: "Labelled region for the Collection panel.",
        children: [],
      }),
    );
    children.push(
      bodyText("acc-two-copy", "Collection panel copy", "Collect from the front desk with photo ID.", theme, {
        x: KIT_PAD + 12,
        y: y + 16,
        width: KIT_FIELD_WIDTH - 24,
        height: 44,
      }),
    );
    y += 80;
  }
  children.push(accordionHeader(theme, "acc-three", y, "Returns", false));
  y += KIT_TARGET + 16;
  children.push(...handoffBlock("acc", "accordion", theme, y));
  return finish("kit-accordion", `Practa11y / Accordion / ${state}`, theme, children, specNotes("accordion"));
}

export function generateDisclosure(theme: KitTheme, variant: string): DesignNode {
  const open = variant !== "closed";
  const children: DesignNode[] = [heading1("disc-h1", "Details and disclosure", theme)];
  children.push(
    actionButton({
      id: "disc-summary",
      name: "Help with reference disclosure button",
      x: KIT_PAD,
      y: 80,
      width: KIT_FIELD_WIDTH,
      height: KIT_TARGET,
      theme,
      label: open ? "Hide reference help" : "Help with reference",
      fill: theme.surface,
      labelFill: theme.ink,
      stroke: theme.border,
      notes: `aria-expanded="${open ? "true" : "false"}". Native details/summary is also acceptable.`,
    }),
  );
  if (open) {
    children.push(
      bodyText(
        "disc-copy",
        "Disclosure content",
        "The reference has 10 characters and is printed on the welcome letter.",
        theme,
        { x: KIT_PAD, y: 140, width: KIT_FIELD_WIDTH, height: 44 },
      ),
    );
  }
  children.push(...handoffBlock("disc", "disclosure", theme, open ? 200 : 148));
  return finish(
    "kit-disclosure",
    `Practa11y / Details and disclosure / ${open ? "open" : "closed"}`,
    theme,
    children,
    specNotes("disclosure"),
  );
}

export function generateTaskList(theme: KitTheme, variant: string): DesignNode {
  const mixed = variant === "mixed";
  const children: DesignNode[] = [heading1("task-h1", "Task list", theme)];
  const tasks = mixed
    ? [
        { id: "contact", title: "Contact details", status: "Completed" },
        { id: "office", title: "Office location", status: "In progress" },
        { id: "review", title: "Check answers", status: "Not started" },
      ]
    : [
        { id: "contact", title: "Contact details", status: "Not started" },
        { id: "office", title: "Office location", status: "Not started" },
        { id: "review", title: "Check answers", status: "Cannot start yet" },
      ];
  children.push(
    kitNode({
      id: "task-list",
      name: "Application task list",
      type: "FRAME",
      x: KIT_PAD,
      y: 72,
      width: KIT_FIELD_WIDTH,
      height: 196,
      fills: [],
      interactive: false,
      focusable: false,
      notes: "List of tasks. Status is text, not colour alone.",
      children: [],
    }),
  );
  tasks.forEach((task, index) => {
    const y = 80 + index * 60;
    children.push(
      actionButton({
        id: `task-${task.id}`,
        name: `${task.title} link`,
        x: KIT_PAD,
        y,
        width: 188,
        height: KIT_TARGET,
        theme,
        label: task.title,
        fill: theme.surface,
        labelFill: theme.primary,
        stroke: theme.border,
        notes: `Task link. Status: ${task.status}.`,
      }),
    );
    children.push(
      bodyText(`task-${task.id}-status`, `${task.title} status`, task.status, theme, {
        x: KIT_PAD + 200,
        y: y + 11,
        width: 112,
        height: 22,
      }),
    );
  });
  children.push(...handoffBlock("task", "task-list", theme, 272));
  return finish("kit-task-list", `Practa11y / Task list / ${mixed ? "mixed" : "default"}`, theme, children, specNotes("task-list"));
}

export function generateSummaryList(theme: KitTheme, variant: string): DesignNode {
  const actions = variant !== "default";
  const children: DesignNode[] = [heading1("sum-h1", "Summary list", theme)];
  const rows = [
    { id: "name", key: "Name", value: "Alex Rivera" },
    { id: "office", key: "Office", value: "North Quay" },
    { id: "slot", key: "Slot", value: "Tuesday morning" },
  ];
  rows.forEach((row, index) => {
    const y = 80 + index * 72;
    children.push(
      kitText({
        id: `sum-${row.id}-key`,
        name: `${row.key} key`,
        x: KIT_PAD,
        y,
        width: 120,
        height: 22,
        characters: row.key,
        fill: theme.ink,
        fontSize: 16,
        fontWeight: 700,
      }),
    );
    children.push(
      bodyText(`sum-${row.id}-value`, `${row.key} value`, row.value, theme, {
        x: KIT_PAD,
        y: y + 24,
        width: 180,
        height: 22,
      }),
    );
    if (actions) {
      children.push(
        actionButton({
          id: `sum-${row.id}-change`,
          name: `Change ${row.key} button`,
          x: KIT_PAD + 196,
          y,
          width: 116,
          height: KIT_TARGET,
          theme,
          label: "Change",
          fill: theme.surface,
          labelFill: theme.primary,
          stroke: theme.border,
          notes: `Accessible name: Change ${row.key}.`,
        }),
      );
    }
  });
  children.push(...handoffBlock("sum", "summary-list", theme, 304));
  return finish(
    "kit-summary-list",
    `Practa11y / Summary list / ${actions ? "with-actions" : "default"}`,
    theme,
    children,
    specNotes("summary-list"),
  );
}

export function generateExitSafety(theme: KitTheme, variant: string): DesignNode {
  const state = ["unsaved", "timeout", "confirm-leave"].includes(variant) ? variant : "unsaved";
  const titles: Record<string, string> = {
    unsaved: "Leave without saving?",
    timeout: "Your session ends soon",
    "confirm-leave": "Leave this page?",
  };
  const copy: Record<string, string> = {
    unsaved: "Your edits will be lost if you leave now.",
    timeout: "You will be asked to continue in 2 minutes. Choose Continue to keep working.",
    "confirm-leave": "You can return later. Unsent answers stay on this device.",
  };
  const safer = state === "timeout" ? "Continue" : "Stay on page";
  const risk = state === "timeout" ? "End session" : "Leave page";
  const children: DesignNode[] = [heading1("exit-h1", "Exit and safety", theme)];
  children.push(scrim("exit-scrim", theme, 72, 324));
  children.push(
    kitNode({
      id: "exit-panel",
      name: "Safety alert dialog",
      type: "FRAME",
      x: KIT_PAD + 12,
      y: 88,
      width: KIT_FIELD_WIDTH - 24,
      height: 292,
      fills: [solidPaint(theme.surface)],
      strokes: [solidPaint(theme.fail)],
      strokeWeight: 3,
      interactive: false,
      focusable: false,
      notes: 'role="alertdialog" aria-modal="true". Initial focus is on the safer action.',
      children: [],
    }),
  );
  children.push(heading2("exit-h2", titles[state] ?? "Leave without saving?", theme, 104, KIT_PAD + 24));
  const exitTitle = children[children.length - 1];
  if (exitTitle) {
    exitTitle.width = KIT_FIELD_WIDTH - 48;
    exitTitle.height = 56;
  }
  children.push(
    bodyText(
      "exit-copy",
      "Safety description",
      copy[state] ?? copy.unsaved ?? "",
      theme,
      { x: KIT_PAD + 24, y: 168, width: KIT_FIELD_WIDTH - 48, height: 66 },
      { notes: "Warns before data loss or session end. Timing can be extended." },
    ),
  );
  children.push(
    actionButton({
      id: "exit-safer",
      name: `${safer} button`,
      x: KIT_PAD + 24,
      y: 248,
      width: 140,
      height: KIT_TARGET,
      theme,
      label: safer,
      fill: theme.primary,
      labelFill: theme.primaryOn,
      notes: "Safer action. Receives initial focus. Escape also chooses this path.",
    }),
  );
  children.push(
    actionButton({
      id: "exit-risk",
      name: `${risk} button`,
      x: KIT_PAD + 176,
      y: 248,
      width: 120,
      height: KIT_TARGET,
      theme,
      label: risk,
      fill: theme.surface,
      labelFill: theme.ink,
      stroke: theme.fail,
      notes: "Destructive or leaving action. Requires an explicit choice.",
    }),
  );
  children.push(...handoffBlock("exit", "exit-safety", theme, 416));
  return finish("kit-exit-safety", `Practa11y / Exit and safety / ${state}`, theme, children, specNotes("exit-safety"));
}

export function generatePatternComponent(id: string, theme: KitTheme, variant: string): DesignNode {
  switch (id) {
    case "dialog":
      return generateDialog(theme, variant);
    case "combobox":
      return generateCombobox(theme, variant);
    case "tabs":
      return generateTabs(theme, variant);
    case "tooltip":
      return generateTooltip(theme, variant);
    case "popover":
      return generatePopover(theme, variant);
    case "live-announcement":
      return generateLiveAnnouncement(theme, variant);
    case "page-notice":
      return generatePageNotice(theme, variant);
    case "sortable-table":
      return generateSortableTable(theme, variant);
    case "accordion":
      return generateAccordion(theme, variant);
    case "disclosure":
      return generateDisclosure(theme, variant);
    case "task-list":
      return generateTaskList(theme, variant);
    case "summary-list":
      return generateSummaryList(theme, variant);
    case "exit-safety":
      return generateExitSafety(theme, variant);
    default:
      throw new Error(`Unknown pattern component: ${id}`);
  }
}

export const PATTERN_IDS: KitComponentId[] = [
  "dialog",
  "combobox",
  "tabs",
  "tooltip",
  "popover",
  "live-announcement",
  "page-notice",
  "sortable-table",
  "accordion",
  "disclosure",
  "task-list",
  "summary-list",
  "exit-safety",
];
