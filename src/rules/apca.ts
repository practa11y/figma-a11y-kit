import { parseHex, type Rgb255 } from "./contrast";

/**
 * Advisory APCA (Accessible Perceptual Contrast Algorithm) Lc score.
 * WCAG 2.2 conformance still uses the 2.x contrast ratio. APCA is reported
 * as extra designer guidance and is not a WCAG pass/fail gate.
 *
 * Constants follow the public APCA-W3 0.1.9 / 0.0.98G model.
 */

const MAIN_TRC = 2.4;
const SRGB_R = 0.2126729;
const SRGB_G = 0.7151522;
const SRGB_B = 0.072175;
const NORM_BG = 0.56;
const NORM_TXT = 0.57;
const REV_TXT = 0.62;
const REV_BG = 0.65;
const BLK_THRS = 0.022;
const BLK_CLMP = 1.414;
const SCALE_BOW = 1.14;
const SCALE_WOB = 1.14;
const LO_BOW_OFFSET = 0.027;
const LO_WOB_OFFSET = 0.027;
const DELTA_Y_MIN = 0.0005;
const LO_CLIP = 0.1;

function srgbToY(color: string | Rgb255): number {
  const rgb = typeof color === "string" ? parseHex(color) : color;
  const r = (rgb.r / 255) ** MAIN_TRC;
  const g = (rgb.g / 255) ** MAIN_TRC;
  const b = (rgb.b / 255) ** MAIN_TRC;
  return SRGB_R * r + SRGB_G * g + SRGB_B * b;
}

function clampBlack(y: number): number {
  return y > BLK_THRS ? y : y + (BLK_THRS - y) ** BLK_CLMP;
}

export function apcaLc(text: string | Rgb255, background: string | Rgb255): number {
  const txtY = clampBlack(srgbToY(text));
  const bgY = clampBlack(srgbToY(background));

  if (Math.abs(bgY - txtY) < DELTA_Y_MIN) {
    return 0;
  }

  let sapc: number;
  let output: number;

  if (bgY > txtY) {
    sapc = (bgY ** NORM_BG - txtY ** NORM_TXT) * SCALE_BOW;
    output = sapc < LO_CLIP ? 0 : sapc - LO_BOW_OFFSET;
  } else {
    sapc = (bgY ** REV_BG - txtY ** REV_TXT) * SCALE_WOB;
    output = sapc > -LO_CLIP ? 0 : sapc + LO_WOB_OFFSET;
  }

  return output * 100;
}

export function formatApca(lc: number): string {
  const rounded = Math.round(lc * 10) / 10;
  return `Lc ${rounded.toFixed(1)}`;
}
