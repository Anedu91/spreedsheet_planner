import { toCsv } from '/src/csv.js';
import { generate, MAX_ROWS } from '/src/generate.js';
import { templates } from '/src/templates.js';

const form = document.querySelector('#options');
const select = document.querySelector('#template');
const rowsInput = document.querySelector('#rows');
const description = document.querySelector('#description');
const error = document.querySelector('#error');
const head = document.querySelector('#preview-head');
const body = document.querySelector('#preview-body');

function selected() {
  return templates[select.selectedIndex];
}

/** The sheet for the current options, or null with the reason shown to the user. */
function currentSheet() {
  try {
    const sheet = generate(selected(), rowsInput.valueAsNumber);
    error.textContent = '';
    return sheet;
  } catch (err) {
    if (!(err instanceof RangeError)) throw err;
    error.textContent = err.message;
    return null;
  }
}

function tableRow(cells, tag) {
  const tr = document.createElement('tr');
  for (const value of cells) {
    const cell = document.createElement(tag);
    if (tag === 'th') cell.scope = 'col';
    cell.textContent = value;
    tr.append(cell);
  }
  return tr;
}

function render() {
  description.textContent = selected().description;
  const sheet = currentSheet();
  if (!sheet) return;
  const [header, ...rows] = sheet;
  head.replaceChildren(tableRow(header, 'th'));
  body.replaceChildren(...rows.map((row) => tableRow(row, 'td')));
}

function download(event) {
  event.preventDefault();
  const sheet = currentSheet();
  if (!sheet) return;
  const url = URL.createObjectURL(new Blob([toCsv(sheet)], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${selected().id}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

for (const template of templates) select.add(new Option(template.name, template.id));
rowsInput.max = MAX_ROWS;
rowsInput.value = selected().rows;

select.addEventListener('change', () => {
  rowsInput.value = selected().rows;
  render();
});
rowsInput.addEventListener('input', render);
form.addEventListener('submit', download);
render();
