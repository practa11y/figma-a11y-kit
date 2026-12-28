import type { DesignDocument, DesignNode } from "../checks/types";
import type { StampRequest } from "../shared/messages";
import type { ThemeName } from "../tokens/palette";

export type KitCategory = "forms" | "navigation";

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
  | "back-link";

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
};
