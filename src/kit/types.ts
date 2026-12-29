import type { DesignDocument, DesignNode } from "../checks/types";
import type { StampRequest } from "../shared/messages";
import type { ThemeName } from "../tokens/palette";

export type KitCategory = "forms" | "navigation" | "interactive" | "disclosure" | "content" | "safety";

export type KitComponentId =
  | "text-input"
  | "textarea"
  | "select"
  | "checkbox-group"
  | "radio-group"
  | "date-input"
  | "character-count"
  | "error-summary"
  | "hint-text"
  | "password-input"
  | "file-upload"
  | "button"
  | "skip-link"
  | "header-nav"
  | "breadcrumbs"
  | "pagination"
  | "side-nav"
  | "footer"
  | "back-link"
  | "dialog"
  | "combobox"
  | "tabs"
  | "tooltip"
  | "popover"
  | "live-announcement"
  | "page-notice"
  | "sortable-table"
  | "accordion"
  | "disclosure"
  | "task-list"
  | "summary-list"
  | "exit-safety";

export type KitPatternSpec = {
  role: string;
  states: string[];
  focus: string;
  keyboard: string[];
  aria: string[];
  handoff: string;
};

export type KitVariant = {
  id: string;
  label: string;
};

export type KitCatalogItem = {
  id: KitComponentId;
  category: KitCategory;
  name: string;
  summary: string;
  keywords: string[];
  variants: KitVariant[];
  defaultVariant: string;
};

export type KitGenerateOptions = {
  variant?: string;
  theme?: ThemeName;
  includeStamps?: boolean;
};

export type KitInsertRequest = {
  componentId: KitComponentId;
  variant: string;
  includeStamps: boolean;
  theme: ThemeName;
};

export type KitGenerated = {
  id: KitComponentId;
  category: KitCategory;
  name: string;
  variant: string;
  theme: ThemeName;
  node: DesignNode;
  document: DesignDocument;
  stamps: StampRequest[];
  spec?: KitPatternSpec;
};
