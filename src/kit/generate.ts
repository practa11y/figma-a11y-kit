import { documentFromNode } from "../checks/tree";
import type { ThemeName } from "../tokens/palette";
import { getKitItem, isKitComponentId, resolveVariant } from "./catalog";
import { generateFormComponent } from "./forms";
import { generateNavigationComponent } from "./navigation";
import { stampsFor } from "./stamps";
import { kitTheme } from "./tokens";
import type { KitGenerated, KitGenerateOptions, KitComponentId } from "./types";

const FORM_IDS = new Set<KitComponentId>([
  "text-input",
  "textarea",
  "select",
  "checkbox-group",
  "radio-group",
  "date-input",
  "character-count",
  "error-summary",
  "hint-text",
  "password-input",
  "file-upload",
  "button",
]);

export function generateKitComponent(componentId: string, options: KitGenerateOptions = {}): KitGenerated {
  if (!isKitComponentId(componentId)) {
    throw new Error(`Unknown Practa11y kit component: ${componentId}`);
  }
  const item = getKitItem(componentId);
  if (!item) {
    throw new Error(`Unknown Practa11y kit component: ${componentId}`);
  }
  const themeName: ThemeName = options.theme ?? "light";
  const variant = resolveVariant(item, options.variant);
  const theme = kitTheme(themeName);
  const node = FORM_IDS.has(item.id)
    ? generateFormComponent(item.id, theme, variant)
    : generateNavigationComponent(item.id, theme, variant);
  const document = documentFromNode(node, "Practa11y Kit");
  document.pageName = "Practa11y Kit";
  const stamps = options.includeStamps === false ? [] : stampsFor(item.id, variant);
  return {
    id: item.id,
    category: item.category,
    name: item.name,
    variant,
    theme: themeName,
    node,
    document,
    stamps,
  };
}

export function generateAllKitVariants(theme: ThemeName = "light"): KitGenerated[] {
  return KIT_IDS.flatMap((id) => {
    const item = getKitItem(id);
    if (!item) {
      return [];
    }
    return item.variants.map((variant) => generateKitComponent(id, { variant: variant.id, theme, includeStamps: true }));
  });
}

const KIT_IDS: KitComponentId[] = [
  "text-input",
  "textarea",
  "select",
  "checkbox-group",
  "radio-group",
  "date-input",
  "character-count",
  "error-summary",
  "hint-text",
  "password-input",
  "file-upload",
  "button",
  "skip-link",
  "header-nav",
  "breadcrumbs",
  "pagination",
  "side-nav",
  "footer",
  "back-link",
];
