# Practa11y Figma Accessibility Annotation Kit

Original Practa11y kit for design-time accessibility annotation and WCAG 2.2 lookup. Designers stamp landmarks, headings, focus order, screen reader speech, media notes, target size, and contrast onto a dedicated **Practa11y Annotations** layer. Source frames stay untouched.

This repository is Phase 1 of a six-phase roadmap. The plugin runs locally, with no network access.

## Phase roadmap

| Phase | Focus |
| --- | --- |
| **1. Foundation** | Plugin shell, tokens, WCAG 2.2 catalog, stamp engine, accessible UI, tests |
| 2. Kit library | Reusable Figma components, variants, and annotation styles |
| 3. Design-time checks | Deeper selection audits, focus appearance, and obscured-focus helpers |
| 4. Pattern recipes | Accessible component recipes for common product flows |
| 5. Developer handoff | Spec export for engineering tickets and implementation notes |
| 6. Team workflow | Shared review states, documentation, and release packaging |

## What Phase 1 includes

- Figma plugin manifest for Design Mode and Dev Mode
- Vite + TypeScript build that emits `dist/plugin.js` and a single-file `dist/ui.html`
- Browser preview with a mock canvas bridge (`npm run dev`)
- Original Practa11y tokens for Light, Dark, and High Contrast
- WCAG 2.2 catalog covering Levels A, AA, and AAA, with extra designer notes for the nine new 2.2 criteria
- Contrast, APCA advisory, target size, and heading-order engines
- Annotation stamps for regions, headings, focus order, speech, media, target size, and contrast

## Load the plugin in Figma Desktop

1. Install dependencies and build:

   ```bash
   npm ci
   npm run build
   ```

2. In Figma Desktop, open **Plugins → Development → Import plugin from manifest…**
3. Choose this repository’s `manifest.json`.
4. Run **Practa11y A11y Kit**.

The plugin writes only to the `Practa11y Annotations` layer. Dev Mode can inspect and run Quick Check. Stamp insertion needs Design Mode.

## Browser preview

```bash
npm ci
npm run dev
```

Open the local Vite URL. Preview mode uses sample checkout layers and a mock annotation canvas, so every tab, stamp family, theme, and Quick Check flow can be reviewed without Figma.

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

Please include tests for contrast math, target size, heading order, catalog data, messages, or stamp specs when those areas change.

## License

[MIT](./LICENSE) © 2026 Practa11y
