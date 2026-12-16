import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'bun:test';

import { toCsv } from '../src/csv.js';
import { generate } from '../src/generate.js';
import { findTemplate, templates } from '../src/templates.js';

const BIN = join(import.meta.dirname, '../bin/sheetgen.ts');
const USAGE = `Usage:
  sheetgen list
  sheetgen <template> [--rows N] [--format csv|xlsx] [--out FILE]

CSV is the default. Without --out, export to stdout.
For XLSX on an interactive terminal, use --out FILE.
`;

function sheetgen(...args) {
  return spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' });
}

function withTempFile(name, check) {
  const dir = mkdtempSync(join(tmpdir(), 'sheetgen-'));
  try {
    check(join(dir, name));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

test('list names and describes every template in order', () => {
  const { status, stdout } = sheetgen('list');
  assert.equal(status, 0);
  assert.equal(stdout, templates.map(({ id, description }) => `${id.padEnd(12)}${description}\n`).join(''));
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

test('writes to the --out file instead of stdout', () => withTempFile('invoice.csv', (out) => {
  const { status, stdout } = sheetgen('invoice', '--out', out);
  assert.equal(status, 0);
  assert.equal(stdout, '');
  assert.equal(readFileSync(out, 'utf8'), toCsv(generate(findTemplate('invoice'))));
}));

test('reports a missing --out value on stderr with usage', () => {
  const { status, stdout, stderr } = sheetgen('budget', '--out');
  assert.equal(status, 1);
  assert.equal(stdout, '');
  assert.equal(stderr, `sheetgen: Option '-o, --out <value>' argument missing\n${USAGE}`);
});

test('explicit CSV produces the default output', () => {
  const result = sheetgen('budget', '--rows', '3', '--format', 'csv');
  assert.equal(result.status, 0);
  assert.equal(result.stdout, sheetgen('budget', '--rows', '3').stdout);
});

test('writes XLSX bytes to a file or noninteractive stdout', () => withTempFile('budget.xlsx', (out) => {
  const args = [BIN, 'budget', '--rows', '3', '--format', 'xlsx'];
  const file = spawnSync(process.execPath, [...args, '--out', out]);
  assert.equal(file.status, 0, file.stderr.toString());
  assert.equal(file.stdout.length, 0);
  const workbook = readFileSync(out);
  assert.equal(workbook.readUInt32LE(0), 0x04034B50);

  const piped = spawnSync(process.execPath, args);
  assert.equal(piped.status, 0, piped.stderr.toString());
  assert.deepEqual(piped.stdout, workbook);
}));

test('unsupported formats do not export to a file or stdout', () => withTempFile('budget.pdf', (out) => {
  for (const args of [[], ['--out', out]]) {
    const { status, stdout, stderr } = sheetgen('budget', '--format', 'pdf', ...args);
    assert.equal(status, 1);
    assert.equal(stdout, '');
    assert.equal(stderr, 'sheetgen: unsupported format "pdf"; use csv or xlsx\n');
  }
  assert.equal(existsSync(out), false);
}));

test('both help flags print usage to stdout without error', () => {
  for (const flag of ['--help', '-h']) {
    const { status, stdout, stderr } = sheetgen(flag);
    assert.equal(status, 0);
    assert.equal(stdout, USAGE);
    assert.equal(stderr, '');
  }
});

test('fails with a diagnostic and no output on bad input', () => {
  const cases = [
    [['nope'], 'unknown template "nope"; run "sheetgen list" to see the templates\n'],
    [['budget', '--rows', '0'], 'Rows must be a whole number from 1 to 1000.\n'],
    [['budget', '--rows', 'many'], 'Rows must be a whole number from 1 to 1000.\n'],
    [[], `expected one template or "list"\n${USAGE}`],
  ];
  for (const [args, diagnostic] of cases) {
    const { status, stdout, stderr } = sheetgen(...args);
    assert.equal(status, 1, `sheetgen ${args.join(' ')}`);
    assert.equal(stdout, '');
    assert.equal(stderr, `sheetgen: ${diagnostic}`);
  }
});

test('reports an unknown option on stderr with usage', () => {
  const { status, stdout, stderr } = sheetgen('budget', '--bogus');
  assert.equal(status, 1);
  assert.equal(stdout, '');
  assert.match(stderr, /^sheetgen: Unknown option '--bogus'\./);
  assert.ok(stderr.endsWith(`\n${USAGE}`));
});
