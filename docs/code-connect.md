# Code Connect mapping

Phase 5 maps every Practa11y kit component to an implementation snippet.

## What is mapped

The mapping lives in `src/code-connect/mapping.ts`. Each kit id has:

- a React or HTML snippet
- the matching export from `@practa11y/accessible-components` when that library provides one
- an HTML fallback when the library has no dedicated export

Components with a direct library export include SkipLink, FormField, CheckboxGroup, RadioGroup, ErrorSummary, Dialog, Combobox, Tabs, Tooltip, Popover, ToastRegion, DataTable, Accordion, and Disclosure.

Components without a dedicated export, such as breadcrumbs, pagination, task list, and summary list, map to native HTML landmarks and controls.

## What is not published

- `@practa11y/accessible-components` is not on the public npm registry. Install it from [GitHub](https://github.com/practa11y/accessible-components) or a local clone.
- This kit does not publish Code Connect. Figma Dev Mode shows Code Connect snippets only after a team publishes mappings to a Figma library with a Dev or Full seat.
- The Figma A11y Kit plugin itself is loaded from this repository. It is not claimed as a Figma Community listing.

## How developers see snippets today

1. Open the plugin **Handoff** tab to read and copy the snippet for the selected kit frame.
2. Write Dev Mode annotations. The plugin stores the snippet on the layer so developers can read it in Dev Mode without opening the plugin.
3. After the page is built, verify it with Practa11y Checker. The plugin shows the Checker links and does not open the network.

## Publishing later

When a Figma library file exists, a team can publish Code Connect with the Figma CLI. That step needs network access and a Figma token, so it stays outside this local-only plugin.
