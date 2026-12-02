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
