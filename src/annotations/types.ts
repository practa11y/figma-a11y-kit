import type { StampKind } from "../rules/catalog";
import type { HexColor } from "../tokens/palette";

export type StampTone = "primary" | "accent" | "pass" | "warning" | "fail" | "ink";

export type StampRow = {
  label: string;
  value: string;
};

export type StampSpec = {
  kind: StampKind;
  name: string;
  eyebrow: string;
  title: string;
  body: string;
  rows: StampRow[];
  pill?: {
    text: string;
    tone: StampTone;
  };
  accent: HexColor;
  width: number;
};

export type PlacementBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PlacementResult = {
  x: number;
  y: number;
};
