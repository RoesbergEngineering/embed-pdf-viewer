// Deterministic generator for fixtures/freetext-turned-pdfxchange.pdf (byte-stable: no dates, no
// randomness): text boxes as PDF-XChange writes them on a page turned by /Rotate 90.
// PDF-XChange stores a text box's turn twice: `/Rotate` (a quarter) turns the text inside the
// appearance (`0 1 -1 0 cm`, the BBox's sides swapped), and the appearance's `/Matrix` adds the
// free turn, which it also writes, negated, as its own `/Rotation`.
//   A: "Schreibmaschine": /Rotate 90, /Matrix 91.67 degrees, /Rotation -91.67 (numbers taken
//      from a PDF-XChange save): drawn 181.67 degrees counterclockwise, 107.37 x 15.64.
//   B: "Leinwand": /Rotate 90, /Matrix 90 degrees, /Rotation -90: drawn 180 degrees, 93 x 31.5.
//   C: "Acrobat": /Rotate 90 only, the appearance upright (Acrobat's way, the control):
//      drawn 90 degrees, 100 x 30.
// Changed by Roesberg Engineering (not in upstream embedpdf). Re-run after editing and commit
// both files:
//   node packages/engine/main/test/fixtures/generate-freetext-turned-pdfxchange-fixture.mjs
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outputPath = process.argv[2] ?? resolve(here, 'freetext-turned-pdfxchange.pdf');

const objects = [];
const add = (body) => objects.push(body) && objects.length;
const set = (n, body) => {
  objects[n - 1] = body;
};
const stream = (dict, data) => `<< ${dict} /Length ${data.length} >>\nstream\n${data}\nendstream`;
const form = (bbox, matrix, font, data) =>
  stream(
    `/Type /XObject /Subtype /Form /BBox [${bbox.join(' ')}] /Matrix [${matrix.join(' ')}] ` +
      `/Resources << /Font << /F0 ${font} 0 R >> >>`,
    data,
  );

const catalog = add('');
const pages = add('');
const page = add('');
const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
const content = add(stream('', ''));

const textBox = ({ name, rect, rotation, appearance, contents }) =>
  add(
    `<< /Type /Annot /Subtype /FreeText /Rect [${rect.join(' ')}] /F 4 /NM (${name}) ` +
      `/T (EmbedPDF test) /P ${page} 0 R /Contents (${contents}) /DA (0 0 0 rg /Helv 14 Tf) ` +
      `/DS (font-family:Helvetica;font-size:14pt;color:#000000;) /BS << /W 0 >> /Rotate 90 ` +
      `${rotation === undefined ? '' : `/Rotation ${rotation} `}/AP << /N ${appearance} 0 R >> >>`,
  );

// A: PDF-XChange's own numbers.
const aForm = add(
  form(
    [239.914871, 128.98671, 255.552872, 236.352722],
    [-0.029135, 0.999575, -0.999575, -0.029135, -239.914871, -128.98671],
    font,
    [
      '239.915 128.987 15.638 107.366 re n',
      '0 1 -1 0 0 0 cm 128.987 -255.553 107.366 15.638 re W n',
      'BT 0 g /F0 14 Tf 128.9867 -252.5849 Td (Schreibmaschine) Tj ET',
    ].join('\n'),
  ),
);
const aAnnot = textBox({
  name: 'pdfxchange-a',
  rect: [92.884857, 200.278351, 200.660904, 219.037781],
  rotation: -91.669525,
  appearance: aForm,
  contents: 'Schreibmaschine',
});

// B: a quarter in the matrix on top of the quarter in /Rotate.
const bForm = add(
  form(
    [0, 0, 31.5, 93],
    [0, 1, -1, 0, 0, 0],
    font,
    ['0 1 -1 0 0 0 cm 0 -31.5 93 31.5 re W n', 'BT 0 g /F0 14 Tf 4 -24 Td (Leinwand) Tj ET'].join(
      '\n',
    ),
  ),
);
const bAnnot = textBox({
  name: 'pdfxchange-b',
  rect: [300, 400, 393, 431.5],
  rotation: -90,
  appearance: bForm,
  contents: 'Leinwand',
});

// C: Acrobat's quarter-turned text box: /Rotate only, the frame upright.
const cForm = add(
  form(
    [0, 0, 30, 100],
    [1, 0, 0, 1, 0, 0],
    font,
    ['0 0 30 100 re W n', '0 1 -1 0 30 0 cm BT 0 g /F0 14 Tf 4 8 Td (Acrobat) Tj ET'].join('\n'),
  ),
);
const cAnnot = textBox({
  name: 'acrobat-c',
  rect: [100, 500, 130, 600],
  rotation: undefined,
  appearance: cForm,
  contents: 'Acrobat',
});

set(catalog, `<< /Type /Catalog /Pages ${pages} 0 R >>`);
set(pages, `<< /Type /Pages /Kids [${page} 0 R] /Count 1 >>`);
set(
  page,
  `<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 595.2 841.92] /Rotate 90 ` +
    `/Contents ${content} 0 R /Resources << /Font << /F0 ${font} 0 R >> >> ` +
    `/Annots [${aAnnot} 0 R ${bAnnot} 0 R ${cAnnot} 0 R] >>`,
);

let pdf = '%PDF-1.7\n';
const offsets = objects.map((body, index) => {
  const offset = pdf.length;
  pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  return offset;
});
const xref = pdf.length;
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

writeFileSync(outputPath, pdf, 'latin1');
console.log(`wrote ${outputPath}`);
