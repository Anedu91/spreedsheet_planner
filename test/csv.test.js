import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toCsv } from '../src/csv.js';

test('ends every row with CRLF', () => {
  assert.equal(toCsv([['a', 1], ['b', '']]), 'a,1\r\nb,\r\n');
});

test('quotes cells holding commas, quotes or line breaks', () => {
  assert.equal(toCsv([['=SUM(A1,A2)', 'say "hi"', 'two\nlines']]), '"=SUM(A1,A2)","say ""hi""","two\nlines"\r\n');
});
