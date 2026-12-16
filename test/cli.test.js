import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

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

test('writes to the --out file instead of stdout', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'sheetgen-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const out = join(dir, 'invoice.csv');
  const { status, stdout } = sheetgen('invoice', '--out', out);
  assert.equal(status, 0);
  assert.equal(stdout, '');
  assert.equal(readFileSync(out, 'utf8'), toCsv(generate(findTemplate('invoice'))));
});

test('fails with a message and no output on bad input', () => {
  for (const args of [['nope'], ['budget', '--rows', '0'], ['budget', '--rows', 'many'], ['budget', '--bogus'], []]) {
    const { status, stdout, stderr } = sheetgen(...args);
    assert.equal(status, 1, `sheetgen ${args.join(' ')}`);
    assert.equal(stdout, '');
    assert.match(stderr, /^sheetgen: /);
  }
});
