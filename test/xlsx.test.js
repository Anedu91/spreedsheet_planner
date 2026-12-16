import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inflateRawSync } from 'node:zlib';

import { generate } from '../src/generate.js';
import { findTemplate } from '../src/templates.js';
import { toXlsx } from '../src/xlsx.js';

function workbookParts(rows) {
  const data = Buffer.from(toXlsx(rows));
  const end = data.lastIndexOf(Buffer.from('504b0506', 'hex'));
  assert.notEqual(end, -1, 'ZIP end of central directory');
  const parts = new Map();
  let entry = data.readUInt32LE(end + 16);
  for (let i = 0; i < data.readUInt16LE(end + 10); i++) {
    assert.equal(data.readUInt32LE(entry), 0x02014B50);
    const method = data.readUInt16LE(entry + 10);
    const size = data.readUInt32LE(entry + 20);
    const nameSize = data.readUInt16LE(entry + 28);
    const local = data.readUInt32LE(entry + 42);
    const name = data.toString('utf8', entry + 46, entry + 46 + nameSize);
    assert.equal(data.readUInt32LE(local), 0x04034B50);
    const start = local + 30 + data.readUInt16LE(local + 26) + data.readUInt16LE(local + 28);
    const bytes = data.subarray(start, start + size);
    assert.ok(method === 0 || method === 8, `supported ZIP method for ${name}`);
    parts.set(name, (method === 0 ? bytes : inflateRawSync(bytes)).toString('utf8'));
    entry += 46 + nameSize + data.readUInt16LE(entry + 30) + data.readUInt16LE(entry + 32);
  }
  return parts;
}

test('workbook preserves numeric cells, text, blanks, and formulas at their positions', () => {
  const parts = workbookParts([
    [12.5, '0012', ' A&B < "C" > D\r\n café ', '', '=IF(A1<20,"A&B","")'],
    ['', 'next'],
  ]);
  const sheet = parts.get('xl/worksheets/sheet1.xml');
  assert.match(sheet, /<row r="1"><c r="A1" t="n"><v>12\.5<\/v><\/c>/);
  assert.match(sheet, /<c r="B1" t="inlineStr"><is><t[^>]*>0012<\/t><\/is><\/c>/);
  assert.match(sheet, /<c r="C1" t="inlineStr"><is><t xml:space="preserve"> A&amp;B &lt; "C" &gt; D&#13;\n café <\/t><\/is><\/c>/);
  assert.match(sheet, /<c r="D1"\/>/);
  assert.match(sheet, /<c r="E1"><f>IF\(A1&lt;20,"A&amp;B",""\)<\/f><\/c>/);
  assert.match(sheet, /<row r="2"><c r="A2"\/><c r="B2" t="inlineStr"><is><t[^>]*>next<\/t>/);
});

test('budget exports one worksheet with headers, generated formulas, and totals', () => {
  const parts = workbookParts(generate(findTemplate('budget'), 3));
  const workbook = parts.get('xl/workbook.xml');
  assert.equal([...workbook.matchAll(/<sheet\b/g)].length, 1);
  const sheetRef = workbook.match(/<sheet\b[^>]*\br:id="([^"]+)"/)[1];
  const relationships = parts.get('xl/_rels/workbook.xml.rels');
  const sheetTarget = [...relationships.matchAll(/<Relationship Id="([^"]+)"[^>]*Target="([^"]+)"/g)]
    .find(([, id]) => id === sheetRef)[2];
  const sheet = parts.get(`xl/${sheetTarget}`);
  assert.deepEqual([...sheet.matchAll(/<row r="(\d+)"/g)].map(([, row]) => row), ['1', '2', '3', '4', '5']);
  assert.match(sheet, /<c r="A1"[^>]*><is><t[^>]*>Category<\/t>/);
  assert.match(sheet, /<c r="A2"[^>]*><is><t[^>]*>Housing<\/t><\/is><\/c><c r="B2"\/><c r="C2"\/><c r="D2"><f>B2-C2<\/f>/);
  assert.match(sheet, /<c r="A5"[^>]*><is><t[^>]*>Total<\/t>/);
  assert.match(sheet, /<c r="B5"><f>SUM\(B2:B4\)<\/f>/);
  assert.match(sheet, /<c r="D5"><f>SUM\(D2:D4\)<\/f>/);
});
