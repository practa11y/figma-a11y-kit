import { PALETTE, type ThemeName, type ThemeTokens } from "./palette";

const CSS_KEYS: Array<[keyof ThemeTokens, string]> = [
  ["ink", "--p11y-ink"],
  ["inkMuted", "--p11y-ink-muted"],
  ["canvas", "--p11y-canvas"],
  ["surface", "--p11y-surface"],
  ["surfaceRaised", "--p11y-surface-raised"],
  ["border", "--p11y-border"],
  ["primary", "--p11y-primary"],
  ["primaryOn", "--p11y-primary-on"],
  ["accent", "--p11y-accent"],
  ["accentOn", "--p11y-accent-on"],
  ["pass", "--p11y-pass"],
  ["passOn", "--p11y-pass-on"],
  ["warning", "--p11y-warning"],
  ["warningOn", "--p11y-warning-on"],
  ["fail", "--p11y-fail"],
  ["failOn", "--p11y-fail-on"],
  ["focus", "--p11y-focus"],
  ["focusHalo", "--p11y-focus-halo"],
];

export function themeCssBlock(theme: ThemeName, selector: string): string {
  const tokens = PALETTE[theme];
  const lines = CSS_KEYS.map(([key, cssVar]) => `  ${cssVar}: ${tokens[key]};`);
  return `${selector} {\n${lines.join("\n")}\n}`;
}

export function allThemeCss(): string {
  return [
    themeCssBlock("light", ':root, [data-theme="light"]'),
    themeCssBlock("dark", '[data-theme="dark"]'),
    themeCssBlock("high-contrast", '[data-theme="high-contrast"]'),
  ].join("\n\n");
}
