# Changes by Roesberg Engineering

This branch (`roesberg/3.5.0`) is embedpdf `v3.5.0` with the changes below. The changed packages are published
under `@roesbergengineering/embedpdf-*` with versions `3.5.0-roes.N`. The original licences (Apache-2.0 for the
engine and plugin packages, see `LICENSE` and `NOTICE`) apply unchanged; every changed file is marked
"Changed by Roesberg Engineering" where it changes.

## Text boxes PDF-XChange turned

PDF-XChange stores a text box's turn twice: `/Rotate` (a quarter) turns the text inside the appearance, and the
appearance's `/Matrix` adds the free turn, which it also writes, negated, as `/Rotation`. The engine read only the
matrix angle and took the box with its sides not swapped, so such a box opened narrow and turned wrongly, and the
text wrapped letter by letter after an edit.

- `packages/engine/services/src/features/annotations/internal/read/readAnnotationTurn.ts`: while PDF-XChange's
  drawing is in place (`/Rotation` = minus the matrix angle, `/Rotate` a quarter), the turn is the matrix angle plus
  `/Rotate`, and the box has its sides swapped for 90 / 270.
- `packages/engine/services/src/features/annotations/internal/write/writeAnnotationTransformMetadata.ts`: at its
  first change such a box is taken over: turn recorded in embedpdf's keys, `/Rotate` written as embedpdf writes it,
  `/Rotation` removed, appearance drawn anew.
- Tests: `packages/engine/main/test/annotations-pdfxchange-turn.test.ts` with the generated fixture
  `packages/engine/main/test/fixtures/freetext-turned-pdfxchange.pdf`
  (`generate-freetext-turned-pdfxchange-fixture.mjs`).

## Faces drawn in a font that can't be chosen

`fontForFace` picked the closest weight and italic among all of a family's fonts, including document fonts that
can't be chosen (subsets, fonts whose licence forbids editing). The engine writes such a face in the standard font,
so the browser's live drawing disagreed with the file: a document that embeds Arial only as a bold italic subset
drew "Arial, regular" in bold italic at regular's spacing, the letters overlapping.

- `packages/plugin/fonts/src/model.ts`: `fontForFace` skips fonts with `canChoose: false`.
- `packages/plugin/fonts/src/contract.ts`: `getFaceCss`'s doc says so.
- Test: `packages/plugin/fonts/test/fonts.test.ts`.

## Annotations outside the page (optional, meant for upstream)

An annotation stored outside its page's box (an old editor's coordinates, a page cropped later) was drawn in the
grey area next to the page: the layer draws each annotation as an element of its own, which nothing cut, while a
viewer that paints annotations into the page (Chrome, Acrobat, PDF-XChange) shows only what is on the page. The new
setting `outsidePage: 'show' | 'clip'` of the annotation plugin, default `'show'` (embedpdf's behaviour unchanged),
cuts the drawings at the page's edge with `'clip'`; the selection's outline, handles and rotation handle are never
cut, and the pointer outside a page reaches no page (`getPageAt`), so nothing hidden can be hovered or selected.
The annotation stays in the document as it is.

- `packages/plugin/annotation/src/contract.ts`: type `OutsidePage`, setting `outsidePage` in `AnnotationSettings`,
  `'show'` in `ANNOTATION_DEFAULTS`.
- `packages/framework/angular/annotation/src/settings.ts`: `injectOutsidePage()`.
- `packages/framework/angular/annotation/src/annotation-layer.ts`: the drawings, the text boxes and a stamp's ghost
  in one wrapper (`data-epdf-annotation-drawings`, `position: absolute; inset: 0`), `overflow: clip` while the
  setting is `'clip'`; the chrome stays outside it. No `z-index` and no `clip-path`, so the wrapper makes no stacking
  context and the order against the form's fields stays.
- `docs/content/headless/annotations/index.mdx`: the setting in the settings table.
- Tests: `packages/plugin/annotation/test/outside-page.test.ts` (default, registered, live change);
  `packages/framework/angular/test/annotation.test.ts` ("outsidePage: clip cuts the drawings …").
- **Angular only so far**: React (`packages/framework/react/src/annotation.tsx`), Vue and Svelte have annotation
  layers of their own and ignore the setting; a pull request upstream needs the same wrapper there.
- Published with the others: `@roesbergengineering/embedpdf-plugin-annotation` and
  `@roesbergengineering/embedpdf-angular` (`scripts/roesberg-prepare-publish.mjs`, `.github/workflows/roesberg-publish.yml`:
  build, the two tests above, publish).

## Repository

- `.gitattributes` (`* -text`): every file is checked out exactly as stored. With Git for Windows' default
  `core.autocrlf=true`, PDF fixtures were written with CRLF and broke many engine tests.
- `packages/framework/angular/scripts/check-declarations.mjs`: the build's declaration check found its in-memory
  file `declarations-check.ts` by comparing paths as text; on Windows TypeScript asks with forward slashes, so the
  file was "not found" and the Angular build failed after ng-packagr had built it. Compared as resolved paths now.
- `packages/framework/angular/vitest.config.mts`: the JIT transform (signal inputs, outputs, queries) applied only
  to files whose id starts with the package folder; Vite's ids have forward slashes, the folder backslashes on
  Windows, so no file was transformed and every test that draws a component failed (`NG0303`, `NG0950`). Compared
  with forward slashes now.
- `packages/framework/angular/scripts/check-methods.mjs`: the test's docs check kept only source files whose path
  contains `/src/`; with Windows' backslashes none was left, and every service looked missing. Either slash now.
- `.gitignore`: `test-annotation.log`, the file test output is written to on the desktop for review.
