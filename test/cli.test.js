import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'bun:test';

import { toCsv } from '../src/csv.js';
import { generate } from '../src/generate.js';
import { findTemplate, templates } from '../src/templates.js';

const BIN = join(import.meta.dirname, '../bin/sheetgen.js');

function sheetgen(...args) {
  return spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' });
}

test('list names every template', () => {
  const { status, stdout } = sheetgen('list');
  assert.equal(status, 0);
  assert.deepEqual(
    stdout.trimEnd().split('\n').map((line) => line.split(' ')[0]),
    templates.map((template) => template.id),
  );
});

test('writes a template to stdout with the requested rows', () => {
  const { status, stdout } = sheetgen('budget', '--rows', '3');
  assert.equal(status, 0);
  assert.equal(stdout, toCsv(generate(findTemplate('budget'), 3)));
});

test('writes a ten-row inventory sheet by default', () => {
  const { status, stdout } = sheetgen('inventory');
  assert.equal(status, 0);
  assert.deepEqual(stdout.trimEnd().split(/\r?\n/), [
    'Item,SKU,Quantity,Unit cost,Value',
    ',,,,=C2*D2',
    ',,,,=C3*D3',
    ',,,,=C4*D4',
    ',,,,=C5*D5',
    ',,,,=C6*D6',
    ',,,,=C7*D7',
    ',,,,=C8*D8',
    ',,,,=C9*D9',
    ',,,,=C10*D10',
    ',,,,=C11*D11',
    'Total,,=SUM(C2:C11),,=SUM(E2:E11)',
  ]);
});

test('uses the requested inventory row count in the formulas and totals', () => {
  const { status, stdout } = sheetgen('inventory', '--rows', '3');
  assert.equal(status, 0);
  assert.deepEqual(stdout.trimEnd().split(/\r?\n/), [
    'Item,SKU,Quantity,Unit cost,Value',
    ',,,,=C2*D2',
    ',,,,=C3*D3',
    ',,,,=C4*D4',
    'Total,,=SUM(C2:C4),,=SUM(E2:E4)',
  ]);
});

test('writes to the --out file instead of stdout', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sheetgen-'));
  try {
    const out = join(dir, 'invoice.csv');
    const { status, stdout } = sheetgen('invoice', '--out', out);
    assert.equal(status, 0);
    assert.equal(stdout, '');
    assert.equal(readFileSync(out, 'utf8'), toCsv(generate(findTemplate('invoice'))));
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('reports a missing --out value on stderr with usage', () => {
  const { status, stdout, stderr } = sheetgen('budget', '--out');
  assert.equal(status, 1);
  assert.equal(stdout, '');
  assert.equal(stderr, `sheetgen: Option '-o, --out <value>' argument missing
Usage:
  sheetgen list                                 show the templates
  sheetgen <template> [--rows N] [--out FILE]   write a template as CSV (to stdout without --out)
`);
});

test('fails with a message and no output on bad input', () => {
  for (const args of [['nope'], ['budget', '--rows', '0'], ['budget', '--rows', 'many'], ['budget', '--bogus'], []]) {
    const { status, stdout, stderr } = sheetgen(...args);
    assert.equal(status, 1, `sheetgen ${args.join(' ')}`);
    assert.equal(stdout, '');
    assert.match(stderr, /^sheetgen: /);
  }
});
