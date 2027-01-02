import { HANDOFF_JSON_SCHEMA } from "./schema";
import type { HandoffBundle } from "./types";

export function renderJson(bundle: HandoffBundle): string {
  return `${JSON.stringify(
    {
      ...bundle,
      schemaDocument: HANDOFF_JSON_SCHEMA,
    },
    null,
    2,
  )}\n`;
}
