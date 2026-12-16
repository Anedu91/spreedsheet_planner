#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { toCsv } from '../src/csv.js';
import { generate } from '../src/generate.js';
import { findTemplate, templates } from '../src/templates.js';

const USAGE = `Usage:
  sheetgen list                                 show the templates
  sheetgen <template> [--rows N] [--out FILE]   write a template as CSV (to stdout without --out)`;

function fail(message) {
  console.error(`sheetgen: ${message}`);
  process.exit(1);
}

function parse() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        rows: { type: 'string', short: 'r' },
        out: { type: 'string', short: 'o' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    fail(`${error.message}\n${USAGE}`);
  }
}

const { values, positionals } = parse();
const [id] = positionals;

if (values.help) {
  console.log(USAGE);
} else if (positionals.length !== 1) {
  fail(`expected one template or "list"\n${USAGE}`);
} else if (id === 'list') {
  for (const template of templates) {
    console.log(`${template.id.padEnd(12)}${template.description}`);
  }
} else {
  const template = findTemplate(id);
  if (!template) fail(`unknown template "${id}"; run "sheetgen list" to see the templates`);
  let sheet;
  try {
    sheet = generate(template, values.rows === undefined ? undefined : Number(values.rows));
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    fail(error.message);
  }
  const csv = toCsv(sheet);
  if (values.out) writeFileSync(values.out, csv);
  else process.stdout.write(csv);
}
