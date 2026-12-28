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
import { KIT_FIELD_WIDTH, KIT_GAP, KIT_PAD, KIT_TARGET, type KitTheme } from "./tokens";

type FieldState = "default" | "focus" | "error" | "disabled" | "read-only";

function fieldStroke(theme: KitTheme, state: FieldState): string {
  if (state === "error") {
    return theme.fail;
  }
  if (state === "focus") {
    return theme.focus;
  }
  return theme.border;
}

function fieldFill(theme: KitTheme, state: FieldState): string {
  if (state === "disabled" || state === "read-only") {
    return theme.raised;
  }
  return theme.surface;
}

function labelledField(options: {
  prefix: string;
  theme: KitTheme;
  y: number;
  label: string;
  hint?: string;
  value: string;
  error?: string;
  state: FieldState;
  height?: number;
  notes?: string;
}): { nodes: DesignNode[]; nextY: number } {
  const nodes: DesignNode[] = [];
  let y = options.y;
  nodes.push(labelText(`${options.prefix}-label`, options.label, options.theme, y));
  y += 26;
  if (options.hint) {
    nodes.push(hintText(`${options.prefix}-hint`, options.hint, options.theme, y));
    y += 26;
  }
  if (options.error) {
    nodes.push(errorText(`${options.prefix}-error`, options.error, options.theme, y));
    y += 26;
  }
  const height = options.height ?? KIT_TARGET;
  const disabled = options.state === "disabled";
  nodes.push(
    textControl({
      id: `${options.prefix}-field`,
      name: `${options.label} field`,
      x: KIT_PAD,
      y,
      width: KIT_FIELD_WIDTH,
      height,
      theme: options.theme,
      value: options.value,
      fill: fieldFill(options.theme, options.state),
      stroke: fieldStroke(options.theme, options.state),
      interactive: !disabled,
      focusable: !disabled,
      notes:
        options.notes ??
        (disabled
          ? "Disabled field. Not in the Tab order."
          : options.state === "read-only"
            ? "Read-only field. Focusable, not editable."
            : "Visible label, hint, and 44 px target."),
    }),
  );
  y += height + KIT_GAP;
  return { nodes, nextY: y };
}

function finish(id: string, title: string, theme: KitTheme, children: DesignNode[], notes?: string): DesignNode {
  const height = Math.max(maxBottom(children) + KIT_PAD, 160);
  return wrapComponent(id, title, theme, height, children, notes);
}

export function generateTextInput(theme: KitTheme, variant: string): DesignNode {
  const state = (["default", "focus", "error", "disabled", "read-only"].includes(variant) ? variant : "default") as FieldState;
  const children: DesignNode[] = [heading1("text-input-h1", "Text input", theme)];
  const field = labelledField({
    prefix: "text-input",
    theme,
    y: 72,
    label: "Account identifier",
    hint: "Use the identifier you check most often.",
    value: state === "default" ? "" : "alex@examplecorp.com",
    state,
    ...(state === "error" ? { error: "Enter an account identifier in the correct format, such as name@examplecorp.com." } : {}),
  });
  children.push(...field.nodes);
  return finish("kit-text-input", `Practa11y / Text input / ${state}`, theme, children);
}

export function generateTextarea(theme: KitTheme, variant: string): DesignNode {
  const state = (["default", "focus", "error", "disabled"].includes(variant) ? variant : "default") as FieldState;
  const children: DesignNode[] = [heading1("textarea-h1", "Textarea", theme)];
  const field = labelledField({
    prefix: "textarea",
    theme,
    y: 72,
    label: "Project notes",
    hint: "You can enter up to 200 characters.",
    value: "Kickoff notes for the accessibility review.",
    state,
    height: 120,
    ...(state === "error" ? { error: "Enter project notes before continuing." } : {}),
  });
  children.push(...field.nodes);
  return finish("kit-textarea", `Practa11y / Textarea / ${state}`, theme, children);
}

export function generateSelect(theme: KitTheme, variant: string): DesignNode {
  const state = (["default", "focus", "error", "disabled"].includes(variant) ? variant : "default") as FieldState;
  const children: DesignNode[] = [heading1("select-h1", "Select", theme)];
  let y = 72;
  children.push(labelText("select-label", "Country", theme, y));
  y += 26;
  children.push(hintText("select-hint", "Choose the country for this postal region.", theme, y));
  y += 26;
  if (state === "error") {
    children.push(errorText("select-error", "Select a country.", theme, y));
    y += 26;
  }
  const disabled = state === "disabled";
  const select = textControl({
    id: "select-field",
    name: "Country select",
    x: KIT_PAD,
    y,
    width: KIT_FIELD_WIDTH,
    height: KIT_TARGET,
    theme,
    value: "United Kingdom",
    fill: fieldFill(theme, state),
    stroke: fieldStroke(theme, state),
    interactive: !disabled,
    focusable: !disabled,
    notes: "Native-style select. Keyboard users can open the list with Enter or Arrow keys.",
  });
  select.children.push(
    kitText({
      id: "select-chevron",
      name: "Select chevron",
      x: KIT_PAD + KIT_FIELD_WIDTH - 32,
      y: y + 11,
      width: 20,
      height: 22,
      characters: "▾",
      fill: theme.ink,
      fontSize: 16,
      notes: "Decorative indicator. The accessible name comes from the Country label.",
    }),
  );
  children.push(select);
  return finish("kit-select", `Practa11y / Select / ${state}`, theme, children);
}

function optionRow(
  prefix: string,
  theme: KitTheme,
  y: number,
  label: string,
  kind: "checkbox" | "radio",
  checked: boolean,
  disabled: boolean,
): DesignNode {
  const mark = kind === "checkbox" ? (checked ? "[x]" : "[ ]") : checked ? "(x)" : "( )";
  const glyph = kitText({
    id: `${prefix}-glyph`,
    name: `${label} ${kind} mark`,
    x: KIT_PAD + 10,
    y: y + 11,
    width: 24,
    height: 22,
    characters: mark,
    fill: theme.ink,
    fontSize: 16,
    notes: "Visual state is also exposed in the accessible name.",
  });
  const text = kitText({
    id: `${prefix}-text`,
    name: `${label} option text`,
    x: KIT_PAD + 40,
    y: y + 11,
    width: KIT_FIELD_WIDTH - 52,
    height: 22,
    characters: label,
    fill: theme.ink,
    fontSize: 16,
  });
  return controlFrame({
    id: prefix,
    name: `${label} ${kind}`,
    x: KIT_PAD,
    y,
    width: KIT_FIELD_WIDTH,
    height: KIT_TARGET,
    theme,
    fill: disabled ? theme.raised : theme.surface,
    interactive: !disabled,
    focusable: !disabled,
    notes: `${kind} option. 44 px hit area. ${checked ? "Checked." : "Not checked."}`,
    children: [glyph, text],
  });
}

export function generateCheckboxGroup(theme: KitTheme, variant: string): DesignNode {
  const state = variant === "error" || variant === "disabled" ? variant : "default";
  const disabled = state === "disabled";
  const children: DesignNode[] = [heading1("checkbox-h1", "Checkbox group", theme)];
  const group = kitNode({
    id: "checkbox-fieldset",
    name: "Contact preferences fieldset",
    type: "FRAME",
    x: KIT_PAD,
    y: 72,
    width: KIT_FIELD_WIDTH,
    height: 248,
    fills: [],
    interactive: false,
    focusable: false,
    notes: "Fieldset groups the checkboxes. The legend is the group name.",
    children: [],
  });
  children.push(group);
  children.push(
    kitText({
      id: "checkbox-legend",
      name: "Contact preferences legend",
      x: KIT_PAD,
      y: 72,
      width: KIT_FIELD_WIDTH,
      height: 24,
      characters: "Contact preferences",
      fill: theme.ink,
      fontSize: 16,
      fontWeight: 700,
      notes: "Legend for the checkbox fieldset.",
    }),
  );
  children.push(hintText("checkbox-hint", "Select all that apply.", theme, 100));
  let y = 128;
  if (state === "error") {
    children.push(errorText("checkbox-error", "Select at least one contact preference.", theme, y));
    y += 26;
  }
  children.push(optionRow("checkbox-inbox", theme, y, "Inbox", "checkbox", true, disabled));
  y += KIT_TARGET + 8;
  children.push(optionRow("checkbox-voice", theme, y, "Voice call", "checkbox", false, disabled));
  y += KIT_TARGET + 8;
  children.push(optionRow("checkbox-post", theme, y, "Post", "checkbox", false, disabled));
  group.height = y + KIT_TARGET - 72;
  return finish("kit-checkbox-group", `Practa11y / Checkbox group / ${state}`, theme, children);
}

export function generateRadioGroup(theme: KitTheme, variant: string): DesignNode {
  const state = variant === "error" || variant === "disabled" ? variant : "default";
  const disabled = state === "disabled";
  const children: DesignNode[] = [heading1("radio-h1", "Radio group", theme)];
  children.push(
    kitText({
      id: "radio-legend",
      name: "Delivery speed legend",
      x: KIT_PAD,
      y: 72,
      width: KIT_FIELD_WIDTH,
      height: 24,
      characters: "Delivery speed",
      fill: theme.ink,
      fontSize: 16,
      fontWeight: 700,
      notes: "Legend for the radio fieldset.",
    }),
  );
  children.push(hintText("radio-hint", "Choose one option.", theme, 100));
  let y = 128;
  if (state === "error") {
    children.push(errorText("radio-error", "Select a delivery speed.", theme, y));
    y += 26;
  }
  children.push(optionRow("radio-standard", theme, y, "Standard", "radio", true, disabled));
  y += KIT_TARGET + 8;
  children.push(optionRow("radio-express", theme, y, "Express", "radio", false, disabled));
  y += KIT_TARGET + 8;
  children.push(optionRow("radio-collect", theme, y, "Collect", "radio", false, disabled));
  return finish("kit-radio-group", `Practa11y / Radio group / ${state}`, theme, children);
}

export function generateDateInput(theme: KitTheme, variant: string): DesignNode {
  const error = variant === "error";
  const children: DesignNode[] = [heading1("date-h1", "Date input", theme)];
  children.push(
    kitText({
      id: "date-legend",
      name: "Start date legend",
      x: KIT_PAD,
      y: 72,
      width: KIT_FIELD_WIDTH,
      height: 24,
      characters: "Start date",
      fill: theme.ink,
      fontSize: 16,
      fontWeight: 700,
      notes: "Fieldset legend for day, month, and year.",
    }),
  );
  children.push(hintText("date-hint", "For example, 27 3 2026.", theme, 100));
  let y = 128;
  if (error) {
    children.push(errorText("date-error", "Enter a start date.", theme, y));
    y += 26;
  }
  const parts: Array<{ id: string; label: string; value: string; width: number }> = [
    { id: "day", label: "Day", value: "27", width: 72 },
    { id: "month", label: "Month", value: "3", width: 88 },
    { id: "year", label: "Year", value: "2026", width: 112 },
  ];
  let x = KIT_PAD;
  for (const part of parts) {
    children.push(labelText(`date-${part.id}-label`, part.label, theme, y, x));
    children.push(
      textControl({
        id: `date-${part.id}-field`,
        name: `${part.label} field`,
        x,
        y: y + 26,
        width: part.width,
        height: KIT_TARGET,
        theme,
        value: part.value,
        stroke: error ? theme.fail : theme.border,
        notes: `${part.label} part of the start date.`,
      }),
    );
    x += part.width + 12;
  }
  return finish("kit-date-input", `Practa11y / Date input / ${error ? "error" : "default"}`, theme, children);
}

export function generateCharacterCount(theme: KitTheme, variant: string): DesignNode {
  const over = variant === "over-limit";
  const children: DesignNode[] = [heading1("count-h1", "Character count", theme)];
  const field = labelledField({
    prefix: "count",
    theme,
    y: 72,
    label: "Short bio",
    hint: "You can enter up to 200 characters.",
    value: over
      ? "This biography is intentionally longer than the allowed limit so the live counter can show how many characters to remove."
      : "Designer working on public-service forms.",
    state: over ? "error" : "default",
    height: 120,
    ...(over ? { error: "Short bio must be 200 characters or fewer." } : {}),
  });
  children.push(...field.nodes);
  children.push(
    kitText({
      id: "count-live",
      name: "Character count live status",
      x: KIT_PAD,
      y: field.nextY,
      width: KIT_FIELD_WIDTH,
      height: 22,
      characters: over ? "18 characters over the limit" : "154 characters remaining",
      fill: over ? theme.fail : theme.muted,
      fontSize: 16,
      fontWeight: 700,
      notes: "Live remaining or over-limit indicator. Announced politely as the value changes.",
    }),
  );
  return finish("kit-character-count", `Practa11y / Character count / ${over ? "over-limit" : "default"}`, theme, children);
}

export function generateErrorSummary(theme: KitTheme, _variant: string): DesignNode {
  const children: DesignNode[] = [heading1("error-h1", "Error summary", theme)];
  const summary = kitNode({
    id: "error-summary-region",
    name: "Error summary alert",
    type: "FRAME",
    x: KIT_PAD,
    y: 72,
    width: KIT_FIELD_WIDTH,
    height: 168,
    fills: [solidPaintSurface(theme)],
    strokes: [{ kind: "solid", color: hex(theme.fail), visible: true }],
    strokeWeight: 3,
    interactive: false,
    focusable: false,
    notes: "Alert region at the top of the form. Focus moves here after a failed submit.",
    children: [],
  });
  children.push(summary);
  children.push(heading2("error-h2", "There is a problem", theme, 84));
  children.push(
    linkLike(theme, "error-link-account", 124, "Enter an account identifier"),
    linkLike(theme, "error-link-country", 172, "Select a country"),
  );
  const email = labelledField({
    prefix: "error-account",
    theme,
    y: 256,
    label: "Account identifier",
    value: "",
    state: "error",
    error: "Enter an account identifier.",
  });
  children.push(...email.nodes);
  return finish(
    "kit-error-summary",
    "Practa11y / Error summary / default",
    theme,
    children,
    "Top-of-form alert with links to fields, plus inline field errors.",
  );
}

function hex(color: string) {
  const value = color.replace("#", "");
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
    a: 1,
  };
}

function solidPaintSurface(theme: KitTheme) {
  return { kind: "solid" as const, color: hex(theme.surface), visible: true };
}

function linkLike(theme: KitTheme, id: string, y: number, label: string): DesignNode {
  return actionButton({
    id,
    name: `${label} link`,
    x: KIT_PAD + 12,
    y,
    width: KIT_FIELD_WIDTH - 24,
    height: KIT_TARGET,
    theme,
    label,
    fill: theme.surface,
    labelFill: theme.primary,
    stroke: theme.border,
    notes: "Error summary link moves focus to the matching field.",
  });
}

export function generateHintText(theme: KitTheme, _variant: string): DesignNode {
  const children: DesignNode[] = [heading1("hint-h1", "Hint text", theme)];
  const field = labelledField({
    prefix: "hint",
    theme,
    y: 72,
    label: "Account reference",
    hint: "This is printed on the front of your welcome letter. It is 10 characters long.",
    value: "",
    state: "default",
    notes: "Hint is programmatically associated with the field.",
  });
  children.push(...field.nodes);
  return finish("kit-hint-text", "Practa11y / Hint text / default", theme, children);
}

export function generatePasswordInput(theme: KitTheme, variant: string): DesignNode {
  const visible = variant === "visible";
  const error = variant === "error";
  const children: DesignNode[] = [heading1("password-h1", "Password input", theme)];
  let y = 72;
  children.push(labelText("password-label", "Password", theme, y));
  y += 26;
  children.push(
    hintText("password-hint", "Paste is allowed. Password managers can fill this field.", theme, y),
  );
  y += 26;
  if (error) {
    children.push(errorText("password-error", "Enter your password.", theme, y));
    y += 26;
  }
  children.push(
    textControl({
      id: "password-field",
      name: "Password field",
      x: KIT_PAD,
      y,
      width: 208,
      height: KIT_TARGET,
      theme,
      value: visible ? "correct-horse" : "••••••••••••",
      stroke: error ? theme.fail : theme.border,
      notes: "Paste allowed. Password manager supported. Autocomplete is on.",
    }),
  );
  children.push(
    actionButton({
      id: "password-toggle",
      name: visible ? "Hide password button" : "Show password button",
      x: KIT_PAD + 220,
      y,
      width: 92,
      height: KIT_TARGET,
      theme,
      label: visible ? "Hide" : "Show",
      fill: theme.surface,
      labelFill: theme.ink,
      stroke: theme.border,
      notes: "Accessible toggle. Does not block paste. WCAG 3.3.8 friendly.",
    }),
  );
  return finish(
    "kit-password-input",
    `Practa11y / Password input / ${error ? "error" : visible ? "visible" : "hidden"}`,
    theme,
    children,
    "Paste allowed. Password manager supported.",
  );
}

export function generateFileUpload(theme: KitTheme, variant: string): DesignNode {
  const error = variant === "error";
  const withFiles = variant === "with-files" || error;
  const children: DesignNode[] = [heading1("file-h1", "File upload", theme)];
  let y = 72;
  children.push(labelText("file-label", "Supporting documents", theme, y));
  y += 26;
  children.push(hintText("file-hint", "PDF or PNG, up to 10 MB. Use Choose file or drop files onto the target.", theme, y));
  y += 26;
  if (error) {
    children.push(errorText("file-error", "The selected file is larger than 10 MB.", theme, y));
    y += 26;
  }
  const drop = kitNode({
    id: "file-dropzone",
    name: "File upload dropzone",
    type: "FRAME",
    x: KIT_PAD,
    y,
    width: KIT_FIELD_WIDTH,
    height: 120,
    fills: [{ kind: "solid", color: hex(theme.surface), visible: true }],
    strokes: [{ kind: "solid", color: hex(error ? theme.fail : theme.border), visible: true }],
    strokeWeight: 2,
    interactive: false,
    focusable: false,
    notes: "Drop target. Single-pointer alternative: Choose file button.",
    children: [
      bodyText("file-drop-copy", "Dropzone instructions", "Drop files here or use Choose file.", theme, {
        x: KIT_PAD + 16,
        y: y + 48,
        width: KIT_FIELD_WIDTH - 32,
        height: 22,
      }),
    ],
  });
  children.push(drop);
  y += 132;
  children.push(
    actionButton({
      id: "file-choose",
      name: "Choose file button",
      x: KIT_PAD,
      y,
      width: 148,
      height: KIT_TARGET,
      theme,
      label: "Choose file",
      fill: theme.primary,
      labelFill: theme.primaryOn,
      notes: "Single-pointer alternative for adding a file.",
    }),
  );
  y += KIT_TARGET + KIT_GAP;
  if (withFiles) {
    children.push(
      bodyText("file-name", "Uploaded file name", "review-notes.pdf", theme, {
        x: KIT_PAD,
        y: y + 11,
        width: 180,
        height: 22,
      }),
    );
    children.push(
      actionButton({
        id: "file-remove",
        name: "Remove file button",
        x: KIT_PAD + 196,
        y,
        width: 116,
        height: KIT_TARGET,
        theme,
        label: "Remove",
        fill: theme.surface,
        labelFill: theme.ink,
        stroke: theme.border,
        notes: "Removes review-notes.pdf from the upload list.",
      }),
    );
  }
  return finish("kit-file-upload", `Practa11y / File upload / ${error ? "error" : withFiles ? "with-files" : "default"}`, theme, children);
}

export function generateButton(theme: KitTheme, variant: string): DesignNode {
  const children: DesignNode[] = [heading1("button-h1", "Button", theme)];
  const y = 80;
  if (variant === "icon") {
    children.push(
      actionButton({
        id: "button-icon",
        name: "Close dialog icon button",
        x: KIT_PAD,
        y,
        width: KIT_TARGET,
        height: KIT_TARGET,
        theme,
        label: "×",
        fill: theme.surface,
        labelFill: theme.ink,
        stroke: theme.border,
        notes: "Accessible name: Close dialog. 44×44 target.",
      }),
    );
    children.push(
      bodyText("button-icon-name", "Icon button accessible name", "Close dialog", theme, {
        x: KIT_PAD + 56,
        y: y + 11,
        width: 200,
        height: 22,
      }),
    );
    return finish("kit-button", "Practa11y / Button / icon", theme, children);
  }

  const styles: Record<string, { fill: string; labelFill: string; stroke: string; label: string; notes: string; interactive?: boolean; focusable?: boolean }> = {
    primary: {
      fill: theme.primary,
      labelFill: theme.primaryOn,
      stroke: theme.primary,
      label: "Continue",
      notes: "Primary action.",
    },
    secondary: {
      fill: theme.surface,
      labelFill: theme.ink,
      stroke: theme.border,
      label: "Save draft",
      notes: "Secondary action.",
    },
    destructive: {
      fill: theme.fail,
      labelFill: theme.failOn,
      stroke: theme.fail,
      label: "Delete item",
      notes: "Destructive action. Confirm before irreversible change.",
    },
    ghost: {
      fill: theme.surface,
      labelFill: theme.primary,
      stroke: theme.primary,
      label: "Learn more",
      notes: "Ghost action with a visible 3:1 border.",
    },
    disabled: {
      fill: theme.raised,
      labelFill: theme.ink,
      stroke: theme.border,
      label: "Continue",
      notes: "Disabled. Not in the Tab order. Contrast stays at AAA.",
      interactive: false,
      focusable: false,
    },
    loading: {
      fill: theme.primary,
      labelFill: theme.primaryOn,
      stroke: theme.primary,
      label: "Saving…",
      notes: "Loading state. Announce progress politely and keep the control named.",
    },
  };
  const style = styles[variant] ?? styles.primary;
  if (!style) {
    return finish("kit-button", "Practa11y / Button / primary", theme, children);
  }
  children.push(
    actionButton({
      id: `button-${variant}`,
      name: `${style.label} button`,
      x: KIT_PAD,
      y,
      width: 168,
      height: KIT_TARGET,
      theme,
      label: style.label,
      fill: style.fill,
      labelFill: style.labelFill,
      stroke: style.stroke,
      notes: style.notes,
      ...(style.interactive !== undefined ? { interactive: style.interactive } : {}),
      ...(style.focusable !== undefined ? { focusable: style.focusable } : {}),
    }),
  );
  return finish("kit-button", `Practa11y / Button / ${styles[variant] ? variant : "primary"}`, theme, children);
}

export function generateFormComponent(id: string, theme: KitTheme, variant: string): DesignNode {
  switch (id) {
    case "text-input":
      return generateTextInput(theme, variant);
    case "textarea":
      return generateTextarea(theme, variant);
    case "select":
      return generateSelect(theme, variant);
    case "checkbox-group":
      return generateCheckboxGroup(theme, variant);
    case "radio-group":
      return generateRadioGroup(theme, variant);
    case "date-input":
      return generateDateInput(theme, variant);
    case "character-count":
      return generateCharacterCount(theme, variant);
    case "error-summary":
      return generateErrorSummary(theme, variant);
    case "hint-text":
      return generateHintText(theme, variant);
    case "password-input":
      return generatePasswordInput(theme, variant);
    case "file-upload":
      return generateFileUpload(theme, variant);
    case "button":
      return generateButton(theme, variant);
    default:
      throw new Error(`Unknown form component: ${id}`);
  }
}
