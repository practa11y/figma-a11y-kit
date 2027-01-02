import { runDesignChecks } from "../checks/runner";
import {
  chooseAccessibilityCategory,
  mergeAnnotations,
  planNativeAnnotations,
  PRACTA11Y_CATEGORY_LABEL,
  stalePracta11yNodeIds,
} from "../handoff/annotations";
import type { AnnotationCategoryChoice, NativeAnnotationDraft } from "../handoff/types";
import { readDesignSelection } from "./serialize";

const ANNOTATED_KEY = "practa11y-annotated-ids";

function supportsAnnotations(node: BaseNode): node is SceneNode & { annotations: ReadonlyArray<Annotation> } {
  return "annotations" in node;
}

async function resolveCategory(): Promise<AnnotationCategoryChoice> {
  if (!figma.annotations) {
    return { label: PRACTA11Y_CATEGORY_LABEL, source: "none" };
  }
  const categories = await figma.annotations.getAnnotationCategoriesAsync();
  const choice = chooseAccessibilityCategory(categories);
  if (choice.source !== "none") {
    return choice;
  }
  try {
    const created = await figma.annotations.addAnnotationCategoryAsync({
      label: PRACTA11Y_CATEGORY_LABEL,
      color: "teal",
    });
    return { id: created.id, label: created.label, source: "created-practa11y" };
  } catch {
    return { label: PRACTA11Y_CATEGORY_LABEL, source: "none" };
  }
}

function previouslyAnnotatedIds(): string[] {
  const raw = figma.currentPage.getPluginData(ANNOTATED_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

async function writeDraft(draft: NativeAnnotationDraft, categoryId?: string): Promise<boolean> {
  const node = await figma.getNodeByIdAsync(draft.nodeId);
  if (!node || !supportsAnnotations(node)) {
    return false;
  }
  node.annotations = mergeAnnotations(node.annotations, draft.labelMarkdown, categoryId) as Annotation[];
  return true;
}

async function clearOwned(nodeId: string): Promise<void> {
  const node = await figma.getNodeByIdAsync(nodeId);
  if (!node || !supportsAnnotations(node)) {
    return;
  }
  node.annotations = mergeAnnotations(node.annotations, undefined) as Annotation[];
}

export async function writeNativeAnnotations(): Promise<{
  written: number;
  skipped: number;
  category: AnnotationCategoryChoice;
}> {
  if (figma.editorType === "dev") {
    throw new Error("Dev Mode can read annotations. Switch to Design Mode to write them onto layers.");
  }

  const category = await resolveCategory();
  const documents = readDesignSelection();
  const drafts: NativeAnnotationDraft[] = [];

  for (const document of documents) {
    const report = runDesignChecks(document);
    drafts.push(...planNativeAnnotations(document, report));
  }

  let written = 0;
  let skipped = 0;
  for (const draft of drafts) {
    const ok = await writeDraft(draft, category.id);
    if (ok) {
      written += 1;
    } else {
      skipped += 1;
    }
  }

  for (const staleId of stalePracta11yNodeIds(previouslyAnnotatedIds(), drafts)) {
    await clearOwned(staleId);
  }

  figma.currentPage.setPluginData(
    ANNOTATED_KEY,
    JSON.stringify(drafts.map((draft) => draft.nodeId)),
  );

  return { written, skipped, category };
}
