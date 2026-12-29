import { PALETTE, type HexColor, type ThemeName, type ThemeTokens } from "../tokens/palette";

export const KIT_TARGET = 44;
export const KIT_FOCUS_STROKE = 3;
export const KIT_BORDER_STROKE = 2;
export const KIT_GAP = 12;
export const KIT_PAD = 24;
export const KIT_WIDTH = 360;
export const KIT_FIELD_WIDTH = 312;
export const KIT_WIDE = 584;
export const KIT_WIDE_FIELD = 536;

export type KitTheme = {
  name: ThemeName;
  tokens: ThemeTokens;
  canvas: HexColor;
  surface: HexColor;
  raised: HexColor;
  ink: HexColor;
  muted: HexColor;
  border: HexColor;
  primary: HexColor;
  primaryOn: HexColor;
  accent: HexColor;
  fail: HexColor;
  failOn: HexColor;
  warning: HexColor;
  warningOn: HexColor;
  focus: HexColor;
};

export function kitTheme(theme: ThemeName = "light"): KitTheme {
  const tokens = PALETTE[theme];
  return {
    name: theme,
    tokens,
    canvas: tokens.canvas,
    surface: tokens.surface,
    raised: tokens.surfaceRaised,
    ink: tokens.ink,
    muted: tokens.inkMuted,
    border: tokens.border,
    primary: tokens.primary,
    primaryOn: tokens.primaryOn,
    accent: tokens.accent,
    fail: tokens.fail,
    failOn: tokens.failOn,
    warning: tokens.warning,
    warningOn: tokens.warningOn,
    focus: tokens.accent,
  };
}
