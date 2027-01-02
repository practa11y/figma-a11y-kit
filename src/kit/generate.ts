import { documentFromNode } from "../checks/tree";
import type { ThemeName } from "../tokens/palette";
import { getKitItem, isKitComponentId, resolveVariant } from "./catalog";
import { generateFormComponent } from "./forms";
import { generateNavigationComponent } from "./navigation";
import { generatePatternComponent, PATTERN_IDS } from "./patterns";
import { getPatternSpec } from "./specs";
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

const PATTERN_ID_SET = new Set<KitComponentId>(PATTERN_IDS);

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
    : PATTERN_ID_SET.has(item.id)
      ? generatePatternComponent(item.id, theme, variant)
      : generateNavigationComponent(item.id, theme, variant);
  node.kitComponentId = item.id;
  node.kitVariant = variant;
  const document = documentFromNode(node, "Practa11y Kit");
  document.pageName = "Practa11y Kit";
  const stamps = options.includeStamps === false ? [] : stampsFor(item.id, variant);
  const spec = getPatternSpec(item.id);
  const generated: KitGenerated = {
    id: item.id,
    category: item.category,
    name: item.name,
    variant,
    theme: themeName,
    node,
    document,
    stamps,
  };
  if (spec) {
    generated.spec = spec;
  }
  return generated;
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
  ...PATTERN_IDS,
];
