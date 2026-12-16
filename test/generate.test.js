import assert from 'node:assert/strict';
import { test } from 'node:test';

import { columnLetter, generate, MAX_ROWS } from '../src/generate.js';
import { templates } from '../src/templates.js';

const stock = {
  rows: 2,
  columns: [
    { header: 'Item', values: ['Bolts'] },
    { header: 'Qty', total: true },
    { header: 'Double', formula: '=B{row}*2', total: true },
  ],
};

test('builds header, data rows with presets and formulas, and totals', () => {
  assert.deepEqual(generate(stock, 3), [
    ['Item', 'Qty', 'Double'],
    ['Bolts', '', '=B2*2'],
    ['', '', '=B3*2'],
    ['', '', '=B4*2'],
    ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)'],
  ]);
});

test("uses the template's row count by default", () => {
  assert.equal(generate(stock).length, 4);
});

test('adds no totals row when no column is totalled', () => {
  assert.deepEqual(generate({ rows: 1, columns: [{ header: 'Note' }] }), [['Note'], ['']]);
});

test('rejects row counts that are not whole numbers from 1 to MAX_ROWS', () => {
  for (const rows of [0, -1, 1.5, MAX_ROWS + 1, NaN]) {
    assert.throws(() => generate(stock, rows), RangeError, `rows = ${rows}`);
  }
  assert.equal(generate(stock, MAX_ROWS).length, MAX_ROWS + 2);
});

test('letters columns past Z', () => {
  assert.deepEqual([0, 25, 26, 701, 702].map(columnLetter), ['A', 'Z', 'AA', 'ZZ', 'AAA']);
});

test('built-in templates have unique ids', () => {
  const ids = templates.map((template) => template.id);
  assert.equal(new Set(ids).size, ids.length);
});

for (const template of templates) {
  test(`${template.id}: formulas refer only to the template's own columns`, () => {
    const letters = new Set(template.columns.map((_, i) => columnLetter(i)));
    for (const { formula = '' } of template.columns) {
      for (const [letter] of formula.matchAll(/[A-Z]+(?=\{row\})/g)) {
        assert.ok(letters.has(letter), `${formula} refers to missing column ${letter}`);
      }
    }
  });

  test(`${template.id}: presets fit in the default rows`, () => {
    for (const { header, values = [] } of template.columns) {
      assert.ok(values.length <= template.rows, `${header} has more presets than rows`);
    }
  });
}
