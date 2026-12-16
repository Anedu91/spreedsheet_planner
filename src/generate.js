export const MAX_ROWS = 1000;

/** 0 → A, 25 → Z, 26 → AA. */
export function columnLetter(index) {
  let letter = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letter = String.fromCharCode(65 + ((n - 1) % 26)) + letter;
  }
  return letter;
}

/**
 * Builds a template's sheet as rows of cells: the header row, `rows` data rows
 * (sheet rows 2 to rows + 1) and, when a column has `total`, a "Total" row.
 * Throws RangeError unless `rows` is a whole number from 1 to MAX_ROWS.
 */
export function generate(template, rows = template.rows) {
  if (!Number.isInteger(rows) || rows < 1 || rows > MAX_ROWS) {
    throw new RangeError(`Rows must be a whole number from 1 to ${MAX_ROWS}.`);
  }
  const { columns } = template;
  const sheet = [columns.map((column) => column.header)];
  for (let i = 0; i < rows; i++) {
    sheet.push(
      columns.map((column) =>
        column.formula ? column.formula.replaceAll('{row}', i + 2) : (column.values?.[i] ?? ''),
      ),
    );
  }
  if (columns.some((column) => column.total)) {
    sheet.push(
      columns.map((column, i) => {
        if (column.total) return `=SUM(${columnLetter(i)}2:${columnLetter(i)}${rows + 1})`;
        return i === 0 ? 'Total' : '';
      }),
    );
  }
  return sheet;
}
