/**
 * Text boxes PDF-XChange turned on a turned page (fixture
 * `freetext-turned-pdfxchange.pdf`, see its generator): PDF-XChange turns the
 * text a quarter inside the appearance by `/Rotate` and the appearance as a
 * whole by its `/Matrix`, which it repeats, negated, as `/Rotation`. The
 * drawn turn is the two together; the box runs along the text.
 *
 * Changed by Roesberg Engineering (not in upstream embedpdf).
 */
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeAll, describe, expect, test } from 'vitest';

import type { PageRef } from '@embedpdf/engine-core/runtime';
import { createLocalEngine, type LocalEngine } from '../src/index';

const here = dirname(fileURLToPath(import.meta.url));
const fixturePath = resolve(here, 'fixtures', 'freetext-turned-pdfxchange.pdf');


let fixture: Uint8Array;
let engine: LocalEngine;
let opened = 0;

beforeAll(async () => {
  fixture = new Uint8Array(await readFile(fixturePath));
});

afterEach(async () => {
  await engine.destroy();
});

async function open(bytes: Uint8Array) {
  return engine.open({ kind: 'bytes', id: `pdfxchange-turn-${++opened}`, bytes });
}

type Doc = Awaited<ReturnType<typeof open>>;

/** The fixture's one page; its object number may change when a save rewrites the file. */
async function firstPage(doc: Doc): Promise<PageRef> {
  return (await doc.pages.list()).pages[0]!.ref;
}

async function textBox(doc: Doc, contents: string) {
  const list = await doc.page(await firstPage(doc)).annotations.list();
  const found = list.annotations.find(
    (annotation) => annotation.subtype === 'free-text' && annotation.contents === contents,
  );
  if (!found || found.subtype !== 'free-text') throw new Error(`no text box "${contents}"`);
  return found;
}

function expectTurn(
  box: { rotation: number | null; box: { width: number; height: number } },
  rotation: number,
  width: number,
  height: number,
) {
  expect(box.rotation).not.toBeNull();
  expect(box.rotation!).toBeCloseTo(rotation, 1);
  expect(box.box.width).toBeCloseTo(width, 0);
  expect(box.box.height).toBeCloseTo(height, 0);
}

function objectText(bytes: Uint8Array, objectNumber: number): string {
  const text = new TextDecoder('latin1').decode(bytes);
  const matches = [
    ...text.matchAll(new RegExp(`(?:^|\\s)${objectNumber} 0 obj([\\s\\S]*?)endobj`, 'g')),
  ];
  const last = matches.at(-1);
  if (!last) throw new Error(`no object ${objectNumber}`);
  return last[1]!;
}

function objectNumberOf(ref: { kind: string }): number {
  if (ref.kind !== 'objectNumber') throw new Error('expected an object-number ref');
  return (ref as { kind: 'objectNumber'; objectNumber: number }).objectNumber;
}

describe('text boxes PDF-XChange turned (local engine)', () => {
  test('read with the inner quarter added and the box along the text', async () => {
    engine = await createLocalEngine({ runtime: { prefer: 'wasm' } });
    const doc = await open(fixture);
    // Counterclockwise 91.67 + 90 = 181.67 is 178.33 clockwise.
    expectTurn(await textBox(doc, 'Schreibmaschine'), 178.33, 107.37, 15.64);
    // Counterclockwise 90 + 90.
    expectTurn(await textBox(doc, 'Leinwand'), 180, 93, 31.5);
    // Acrobat's /Rotate 90 without /Rotation reads as before: 270 clockwise.
    expectTurn(await textBox(doc, 'Acrobat'), 270, 100, 30);
    await doc.close();
  });

  test('move, change, save, turn left, save: the turn holds at every step', async () => {
    engine = await createLocalEngine({ runtime: { prefer: 'wasm' } });

    let bytes: Uint8Array;
    {
      const doc = await open(fixture);
      const page = doc.page(await firstPage(doc));
      const before = await textBox(doc, 'Schreibmaschine');
      const moved = { ...before.box, x: before.box.x + 20 };
      const { annotation: afterMove } = await page.annotations.update(before.ref, {
        subtype: 'free-text',
        box: moved,
        rotation: before.rotation,
      });
      expectTurn(afterMove as typeof before, 178.33, 107.37, 15.64);
      const { annotation: afterChange } = await page.annotations.update(before.ref, {
        subtype: 'free-text',
        contents: 'Schreibmaschine 2',
      });
      expectTurn(afterChange as typeof before, 178.33, 107.37, 15.64);
      bytes = await doc.download({ mode: 'rewrite' });
      // Taken over: PDF-XChange's /Rotation is gone; a turn that is not a quarter carries no /Rotate.
      const saved = objectText(bytes, objectNumberOf(before.ref));
      expect(saved).not.toMatch(/\/Rotation -91\.6/);
      expect(saved).not.toMatch(/\/Rotate 90\b/);
      await doc.close();
    }

    {
      const doc = await open(bytes);
      const page = doc.page(await firstPage(doc));
      const reopened = await textBox(doc, 'Schreibmaschine 2');
      expectTurn(reopened, 178.33, 107.37, 15.64);
      const { annotation: turned } = await page.annotations.update(reopened.ref, {
        subtype: 'free-text',
        box: reopened.box,
        rotation: 88.33,
      });
      expectTurn(turned as typeof reopened, 88.33, 107.37, 15.64);
      bytes = await doc.download({ mode: 'rewrite' });
      await doc.close();
    }

    const doc = await open(bytes);
    expectTurn(await textBox(doc, 'Schreibmaschine 2'), 88.33, 107.37, 15.64);
    await doc.close();
  });

  test('a change to a quarter-turned box keeps its turn and its /Rotate', async () => {
    engine = await createLocalEngine({ runtime: { prefer: 'wasm' } });
    const doc = await open(fixture);
    const page = doc.page(await firstPage(doc));
    const before = await textBox(doc, 'Leinwand');
    const { annotation } = await page.annotations.update(before.ref, {
      subtype: 'free-text',
      color: '#c8e6ff',
    });
    expectTurn(annotation as typeof before, 180, 93, 31.5);
    const bytes = await doc.download({ mode: 'rewrite' });
    const saved = objectText(bytes, objectNumberOf(before.ref));
    expect(saved).not.toMatch(/\/Rotation -90\b/);
    // 180 clockwise is 180 in the file.
    expect(saved).toMatch(/\/Rotate 180\b/);
    await doc.close();
  });
});
