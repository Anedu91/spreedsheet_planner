#!/usr/bin/env bun
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { toCsv } from '../src/csv.js';
import { generate } from '../src/generate.js';
import { findTemplate, templates } from '../src/templates.js';
import { toXlsx } from '../src/xlsx.js';

const USAGE = `Usage:
  sheetgen list
  sheetgen <template> [--rows N] [--format csv|xlsx] [--out FILE]

CSV is the default. Without --out, export to stdout.
For XLSX on an interactive terminal, use --out FILE.`;

function fail(message: string): never {
  console.error(`sheetgen: ${message}`);
  process.exit(1);
}

function parse() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        rows: { type: 'string', short: 'r' },
        format: { type: 'string', default: 'csv' },
        out: { type: 'string', short: 'o' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    fail(`${(error as Error).message}\n${USAGE}`);
  }
}

const { values, positionals } = parse();
const [id] = positionals;
const { format, out, rows } = values;

if (values.help) {
  console.log(USAGE);
} else if (format !== 'csv' && format !== 'xlsx') {
  fail(`unsupported format "${format}"; use csv or xlsx`);
} else if (positionals.length !== 1) {
  fail(`expected one template or "list"\n${USAGE}`);
} else if (id === 'list') {
  for (const template of templates) {
    console.log(`${template.id.padEnd(12)}${template.description}`);
  }
} else {
  const template = findTemplate(id);
  if (!template) fail(`unknown template "${id}"; run "sheetgen list" to see the templates`);
  if (format === 'xlsx' && !out && process.stdout.isTTY) {
    fail('cannot write XLSX to an interactive terminal; use --out FILE');
  }
  let sheet;
  try {
    sheet = generate(template, rows === undefined ? undefined : Number(rows));
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    fail(error.message);
  }
  const contents = format === 'xlsx' ? toXlsx(sheet) : toCsv(sheet);
  if (out) writeFileSync(out, contents);
  else process.stdout.write(contents);
}
