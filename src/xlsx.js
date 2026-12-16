import { columnLetter } from './generate.js';

const XML = '<?xml version="1.0" encoding="UTF-8"?>';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const PARTS = {
  '[Content_Types].xml': `${XML}<Types xmlns="${PACKAGE}/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`,
  '_rels/.rels': `${XML}<Relationships xmlns="${PACKAGE}/relationships">
  <Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
  'xl/workbook.xml': `${XML}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}">
  <sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets>
</workbook>`,
  'xl/_rels/workbook.xml.rels': `${XML}<Relationships xmlns="${PACKAGE}/relationships">
  <Relationship Id="rId1" Type="${OFFICE}/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`,
};

function xmlText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\r', '&#13;');
}

function inlineText(value) {
  // SpreadsheetML uses _xHHHH_ for code units that XML cannot carry.
  const escaped = value
    .replace(/_(?=x[0-9a-f]{4}_)/gi, '_x005F_')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF\p{Surrogate}]/gu, (char) =>
      `_x${char.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}_`,
    );
  return xmlText(escaped);
}

function cell(value, ref) {
  if (value === '') return `<c r="${ref}"/>`;
  if (typeof value === 'number') return `<c r="${ref}" t="n"><v>${value}</v></c>`;
  if (value.startsWith('=')) return `<c r="${ref}"><f>${xmlText(value.slice(1))}</f></c>`;
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${inlineText(value)}</t></is></c>`;
}

function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xEDB88320 : 0);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// XLSX is a ZIP archive. Use stored entries (method 0) to keep it dependency-free.
function zip(parts) {
  const encoder = new TextEncoder();
  const entries = Object.entries(parts).map(([path, xml]) => ({
    name: encoder.encode(path),
    data: encoder.encode(xml),
  }));
  const endSize = 22;
  const localSize = 30;
  const centralSize = 46;
  let directoryStart = 0;
  let directorySize = 0;
  for (const { name, data } of entries) {
    directoryStart += localSize + name.length + data.length;
    directorySize += centralSize + name.length;
  }
  const bytes = new Uint8Array(directoryStart + directorySize + endSize);
  const view = new DataView(bytes.buffer);
  const u16 = (offset, value) => view.setUint16(offset, value, true);
  const u32 = (offset, value) => view.setUint32(offset, value, true);
  let local = 0;
  let central = directoryStart;
  for (const { name, data } of entries) {
    const crc = crc32(data);
    u32(local, 0x04034B50);
    u16(local + 4, 10); // ZIP 1.0: stored entries.
    u16(local + 12, 0x21); // DOS date: 1980-01-01.
    u32(local + 14, crc);
    u32(local + 18, data.length);
    u32(local + 22, data.length);
    u16(local + 26, name.length);
    bytes.set(name, local + localSize);
    bytes.set(data, local + localSize + name.length);

    u32(central, 0x02014B50);
    u16(central + 4, 10);
    u16(central + 6, 10);
    u16(central + 14, 0x21);
    u32(central + 16, crc);
    u32(central + 20, data.length);
    u32(central + 24, data.length);
    u16(central + 28, name.length);
    u32(central + 42, local);
    bytes.set(name, central + centralSize);
    local += localSize + name.length + data.length;
    central += centralSize + name.length;
  }
  u32(central, 0x06054B50);
  u16(central + 8, entries.length);
  u16(central + 10, entries.length);
  u32(central + 12, directorySize);
  u32(central + 16, directoryStart);
  return bytes;
}

/** Serializes generated rows to the bytes of a single-sheet XLSX workbook. */
export function toXlsx(rows) {
  const sheetData = rows.map((row, i) => {
    const rowNumber = i + 1;
    const cells = row.map((value, j) => cell(value, `${columnLetter(j)}${rowNumber}`)).join('');
    return `<row r="${rowNumber}">${cells}</row>`;
  }).join('');
  return zip({
    ...PARTS,
    'xl/worksheets/sheet1.xml': `${XML}<worksheet xmlns="${MAIN}"><sheetData>${sheetData}</sheetData></worksheet>`,
  });
}
