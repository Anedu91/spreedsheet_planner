/**
 * The built-in templates. They are plain data, so the CLI and the page share
 * them unchanged.
 *
 * Template: `id` (also the download's file name), `name`, `description`,
 * `rows` (default number of data rows) and `columns`.
 *
 * Column:
 *   header   the column's title
 *   values   optional preset cells for the first data rows
 *   formula  optional formula for every data row; `{row}` becomes the sheet row
 *   total    true to sum the column's data rows in a closing "Total" row
 *
 * Columns are lettered from A in order; formulas refer to them by letter.
 */
export const templates = [
  {
    id: 'budget',
    name: 'Monthly budget',
    description: 'Planned and actual spending by category, with the difference.',
    rows: 10,
    columns: [
      {
        header: 'Category',
        values: ['Housing', 'Utilities', 'Groceries', 'Transport', 'Insurance', 'Health', 'Savings', 'Leisure'],
      },
      { header: 'Planned', total: true },
      { header: 'Actual', total: true },
      { header: 'Difference', formula: '=B{row}-C{row}', total: true },
    ],
  },
  {
    id: 'invoice',
    name: 'Invoice',
    description: 'Line items with quantity, unit price and a computed amount.',
    rows: 10,
    columns: [
      { header: 'Description' },
      { header: 'Quantity' },
      { header: 'Unit price' },
      { header: 'Amount', formula: '=B{row}*C{row}', total: true },
    ],
  },
  {
    id: 'timesheet',
    name: 'Weekly timesheet',
    description: 'Start, end and break per day, with the hours worked.',
    rows: 7,
    columns: [
      { header: 'Day', values: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
      { header: 'Start' },
      { header: 'End' },
      { header: 'Break (h)' },
      { header: 'Hours', formula: '=(C{row}-B{row})*24-D{row}', total: true },
    ],
  },
  {
    id: 'inventory',
    name: 'Inventory',
    description: 'Items with SKU, quantity, unit cost and a computed value.',
    rows: 10,
    columns: [
      { header: 'Item' },
      { header: 'SKU' },
      { header: 'Quantity', total: true },
      { header: 'Unit cost' },
      { header: 'Value', formula: '=C{row}*D{row}', total: true },
    ],
  },
];

export function findTemplate(id) {
  return templates.find((template) => template.id === id);
}
