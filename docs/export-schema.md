# Developer handoff JSON schema

Schema version: `1.0.0`

Schema id: `https://practa11y.com/schemas/figma-a11y-kit/handoff-1.0.0.json`

The JSON export is for CI and documentation. The plugin writes the file locally. It does not upload the schema or the export.

## Top level

| Field | Meaning |
| --- | --- |
| `schemaVersion` | `1.0.0` |
| `schema` | Schema id above |
| `generator` | `Practa11y Figma A11y Kit` |
| `wcagVersion` | `2.2` |
| `pageName` | Current Figma page |
| `frames` | One specification per selected frame |
| `schemaDocument` | The JSON Schema embedded for CI consumers |

## Frame object

Each frame contains headings, landmarks, reading order, focus order, accessible names, states, keyboard map, and open issues.

- `nodes` is an object keyed by Figma node id
- `criteria` is an object keyed by WCAG 2.2 criterion id, for example `1.4.3`

## Node record

| Field | Meaning |
| --- | --- |
| `id` | Figma node id |
| `role` | Inferred role or landmark |
| `accessibleName` | Visible text or layer name |
| `readingIndex` | Order in the layer tree |
| `focusIndex` | Keyboard order when the layer is focusable |
| `criterionIds` | WCAG 2.2 ids from local design checks |
| `kitComponentId` | Kit id when the layer was inserted from the kit |

## Criterion record

| Field | Meaning |
| --- | --- |
| `id` | WCAG 2.2 criterion id |
| `level` | A, AA, AAA, or unknown |
| `nodeIds` | Layers tied to findings for that criterion |
| `issueIds` | Unresolved finding ids |
| `outcomes` | pass, fail, and needs-review values seen for that criterion |

## Markdown and CSV

Markdown writes one specification per frame with the same sections.

Jira CSV writes one row per unresolved issue (`fail` or `needs-review`) with criterion, level, frame, layer, and suggested fix. Fields that contain commas, quotes, or line breaks are escaped per RFC 4180.
