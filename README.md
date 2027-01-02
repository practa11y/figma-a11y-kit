# Practa11y Figma Accessibility Annotation Kit

Original Practa11y kit for design-time accessibility annotation and WCAG 2.2 lookup. Designers stamp landmarks, headings, focus order, screen reader speech, media notes, target size, and contrast onto a dedicated **Practa11y Annotations** layer. Source frames stay untouched.

This repository now includes Phase 1 foundation work, Phase 2 live design-time checks, the Phase 3 accessible form and navigation kit, the Phase 4 interactive and disclosure pattern kit, and Phase 5 developer handoff. The plugin runs locally, with no network access.

## Phase roadmap

| Phase | Focus |
| --- | --- |
| 1. Foundation | Plugin shell, tokens, WCAG 2.2 catalog, stamp engine, accessible UI, tests |
| **2. Design-time checks** | Live WCAG 2.2 audits for contrast, target size, focus, headings, dragging, and authentication |
| **3. Kit library** | Insertable form and navigation components, variants, and annotation stamps |
| **4. Pattern recipes** | Insertable interactive and disclosure patterns with ARIA and keyboard handoff specs |
| **5. Developer handoff** | Native Dev Mode annotations, Markdown / JSON / Jira CSV export, and Code Connect mappings |
| 6. Team workflow | Shared review states, documentation, and release packaging |

## What Phase 1 includes

- Figma plugin manifest for Design Mode and Dev Mode
- Vite + TypeScript build that emits `dist/plugin.js` and a single-file `dist/ui.html`
- Browser preview with a mock canvas bridge (`npm run dev`)
- Original Practa11y tokens for Light, Dark, and High Contrast
- WCAG 2.2 catalog covering Levels A, AA, and AAA, with extra designer notes for the nine new 2.2 criteria
- Contrast, APCA advisory, target size, and heading-order engines
- Annotation stamps for regions, headings, focus order, speech, media, target size, and contrast

## What Phase 2 includes

- Unified `runDesignChecks(frameOrSelection)` runner for the current Figma selection, frame, or page
- AA/AAA text contrast and 3:1 non-text contrast, with translucent fill compositing
- Target size checks for 24×24 AA, the 2.5.8 spacing exception, and 44×44 AAA guidance
- Focus appearance and sticky-header obscured-focus checks
- Heading outline audit with missing H1, skipped levels, empty titles, and advisory duplicates
- Dragging-alternative detection for sliders, reorder handles, kanban cards, and map panning
- Authentication and redundant-entry flags for passwords, OTP, CAPTCHA, and multi-step forms
- Plugin Checks tab with grouped Pass / Fail / Needs review results, layer selection, and one-click stamps
- Paired pass, fail, and needs-review fixtures for every check category

## What Phase 3 includes

- Insertable Practa11y form components: text input, textarea, select, checkbox group, radio group, date input, character count, error summary, hint text, password input with show/hide, file upload, and buttons
- Insertable Practa11y navigation components: skip link, primary navigation, breadcrumbs, pagination, side navigation, footer, and back link
- Accessible variants and states, 44×44 default targets, 3 px focus rings, and WCAG 2.2 AA contrast, with AAA text contrast where the Practa11y palette allows it
- Kit tab with search, Forms / Navigation filters, variant choice, live status announcements, and optional annotation stamps
- Automated tests that run the Phase 2 checker over every generated Phase 3 component tree

## What Phase 4 includes

- Insertable Practa11y patterns: dialog, combobox, tabs, tooltip, popover, toast and live announcement, notification banner, sortable table, accordion, details/disclosure, task list, summary list, and exit/safety dialogs
- Variants and states for each pattern, generated in Light, Dark, and High Contrast
- Built-in ARIA and keyboard handoff specs covering roles, states, focus management, Escape, and arrow-key behaviour
- Kit tab filters for Interactive, Disclosure, Content, and Safety, plus a live browser preview of the selected component
- Optional Practa11y annotation stamps for landmarks, speech, focus, and target size
- Automated tests that run the Phase 2 checker over every generated Phase 4 pattern tree

Phase 4 documents runtime behaviour in the generated frames and Kit tab. Figma cannot execute focus traps, live regions, or typeahead, so those requirements stay as handoff notes for engineering.

## What Phase 5 includes

- Native Dev Mode annotations written on the layers themselves, using the file Accessibility category when one exists
- Re-running annotation updates the Practa11y note on each layer instead of adding a second copy
- One-click export of Markdown, JSON, and Jira CSV handoff specs
- Code Connect mappings from kit components to `@practa11y/accessible-components`, shown in the Handoff tab and in the layer annotations
- Practa11y Checker links for verifying the built page
- Practa11y open-P logo in the plugin header

`@practa11y/accessible-components` is not on the public npm registry. Code Connect mappings in this repository are source files. They are not published to Figma Dev Mode until a team publishes them. See [docs/phase-5.md](./docs/phase-5.md), [docs/export-schema.md](./docs/export-schema.md), and [docs/code-connect.md](./docs/code-connect.md).

## Load the plugin in Figma Desktop

1. Install dependencies and build:

   ```bash
   npm ci
   npm run build
   ```

2. In Figma Desktop, open **Plugins → Development → Import plugin from manifest…**
3. Choose this repository’s `manifest.json`.
4. Run **Practa11y A11y Kit**.

Annotation stamps are written to the `Practa11y Annotations` layer. Kit components are inserted as separate frames on the current page. Source frames stay unchanged except when you choose **Write Dev Mode annotations**, which writes notes onto the selected layers. Dev Mode can inspect, run checks, and read those notes. Stamp insertion, kit insertion, and annotation writing need Design Mode.

## Browser preview

```bash
npm ci
npm run dev
```

Open the local Vite URL. Preview mode uses a sample checkout frame and a mock annotation canvas, so every tab, stamp family, theme, and live check flow can be reviewed without Figma.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Browser preview of the plugin UI |
| `npm run build` | Emit `dist/plugin.js` and `dist/ui.html` |
| `npm run typecheck` | Strict TypeScript checks |
| `npm test` | Vitest unit tests |
| `npm run lint` | ESLint with zero warnings allowed |

## Privacy

`manifest.json` sets `networkAccess.allowedDomains` to `["none"]`. The plugin does not call external services.

## Contributing

1. Create a branch from `main`.
2. Keep wording, colour, and component names original to Practa11y.
3. Run `npm run typecheck`, `npm test`, `npm run lint`, and `npm run build`.
4. Open a pull request that explains the designer or developer outcome.

Please include tests for contrast math, target size, heading order, catalog data, messages, stamp specs, live design-check fixtures, kit component generators, annotation merge logic, or handoff exporters when those areas change.

## License

[MIT](./LICENSE) © 2026 Practa11y
