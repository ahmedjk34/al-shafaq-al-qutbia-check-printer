# AJIB cheque printer

A bilingual, client-side tool for filling one AJIB JOD cheque on a Brother MFC-L2700DW. The scan-based field map starts at **165 × 80 mm**. The client must measure their stock and complete the physical acceptance procedure before issuing cheques. See the [printing and calibration guide](GUIDE.md).

## Development

Use the Node version in `.nvmrc` and npm. Run `npm ci`, then `npm run dev`. Arabic is the initial interface language. The current cheque is kept in React memory. The browser stores only the interface language and versioned calibration.

| Command                                      | Purpose                                                            |
| -------------------------------------------- | ------------------------------------------------------------------ |
| `npm test`                                   | Vitest watch mode                                                  |
| `npm run test:run` / `npm run test:coverage` | Domain, geometry, settings and React tests                         |
| `npm run lint` / `npm run typecheck`         | ESLint and strict TypeScript                                       |
| `npx playwright install chromium firefox`    | Install the two browser engines                                    |
| `npm run test:e2e`                           | Build, serve on loopback, test both engines and inspect PDF output |
| `npm run build` / `npm run preview`          | Create and serve the production build                              |

For installed Chrome and Edge, run `BRANDED_BROWSERS=chrome,msedge npm run test:e2e`. The Chromium PDF regression fixture uses a fixed date, a fictional mixed-language name, and 005 fils. The browser tests compare preview strokes against the rasterized PDF and reject ink outside the five measured field regions.

For new behavior, first run a failing example in the layer that can observe it. Implement until green, refactor, then run the suite. Use fictional beneficiaries for tests. Review changes to Arabic wording fixtures with an Arabic-speaking issuer.

## How output is constructed

- `src/domain.ts` parses decimal strings into integer fils, formats local calendar dates, and generates Arabic words. The supported range extends through 999,999,999.999 JOD, subject to field fit.
- `src/layout.ts` holds the five field maps traced on the upright 950 × 476 scan derivative. It scales those measurements to the configured dimensions in millimetres and measures both wording lines independently. Local field offsets use natural cheque axes. Global offsets use output-page axes. At 90° a positive page-X offset moves text up in the landscape preview.
- The preview guide is a flattened allowlist of field labels and rules from the scan. The raw PDF, cheque photographs, account identifiers, MICR, and background security artwork are excluded from distribution.
- The preview and PDF share fitted text runs and the browser's local-font text shaping. The print layer is rasterized at **600 dpi** in a separate canvas and placed at exact millimetre dimensions in jsPDF. Text in the resulting PDF is raster ink. Calibration marks exist only in the test document. The PDF module loads on demand.
- Rotations are clockwise in output-page coordinates. Custom 90° and 270° produce an 80 × 165 mm page at default dimensions. In A5 mode the rotated cheque is initially centered on a 148 × 210 mm sheet. When positioning or font adjustments move ink outside a safe region, output is disabled.
- Keep local font license notices with distributed assets. No runtime APIs or remote fonts are used.

## Vercel handoff

Select the **Vite** preset, `npm run build`, and output folder `dist`. The user handles the Vercel upload. For a filesystem upload, `.vercelignore` allowlists build inputs. For Git deployment, the four private originals are ignored by Git. Inspect the upload and production output before publishing.

On the deployed origin, use fictional data to verify fonts, live preview, PDF download, settings export/import, and print confirmation in the client's browser. Calibration is origin- and browser-specific. Import the verified JSON on the final origin. Physical alignment, stock suitability, and repeatability require the actual printer. No hardware-verified profile is bundled.
