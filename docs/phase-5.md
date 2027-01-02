# Phase 5: Developer handoff

Phase 5 adds native Dev Mode annotations, a one-click handoff export, Code Connect mappings, and the Practa11y open-P mark in the plugin header.

## Native Dev Mode annotations

**Write Dev Mode annotations** on the Handoff tab writes notes onto the layers themselves. Developers can read those notes in Dev Mode without opening the plugin.

- The plugin uses the file’s Accessibility annotation category when one exists
- If the file has no Accessibility category, the plugin creates **Practa11y Accessibility** when Figma allows it
- If category creation is blocked, notes are still written without a category
- Re-running updates the Practa11y note on each layer and leaves other annotations in place
- Notes include role, accessible name, heading or landmark, states, keyboard notes, open issues, and a Code Connect snippet when the layer is a kit component

Writing annotations needs Design Mode. Dev Mode can read the notes.

## Spec export

One click exports the current selection or page frames:

- **Markdown**: one specification per frame with headings, landmarks, reading order, focus order, accessible names, states, keyboard map, and open issues
- **JSON**: machine-readable, keyed by node id and WCAG 2.2 criterion, with the schema in [export-schema.md](./export-schema.md)
- **Jira CSV**: one row per unresolved issue, escaped for import

## Code Connect

See [code-connect.md](./code-connect.md). Mappings are source files. They are not published to Figma Dev Mode by this repository.

## Practa11y Checker

The Handoff tab lists Practa11y and Practa11y Checker links so teams can verify the built page. The plugin copies those links. It does not call the network.

## Brand mark

The plugin header uses the Practa11y open-P logo: two white stems and an open teal bowl on navy. The earlier check-mark icon is gone.

## Limits of the Figma plugin API

- Annotations can be written only on supported node types such as frames, components, instances, text, and shapes. Groups are skipped.
- Annotation category ids differ from file to file, so the plugin looks categories up on every run.
- Reading an annotation returns both `label` and an empty `labelMarkdown`. The plugin rebuilds annotation objects before writing them back.
- Creating a category can fail if the file or plan does not allow it.
- Dev Mode plugins cannot write annotations or insert kit components.
- Code Connect snippets appear in Figma’s native Dev Mode panel only after a separate publish step that this local-only plugin does not perform.
