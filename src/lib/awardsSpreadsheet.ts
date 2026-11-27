import { normalizeAwardEventDate, sanitizeDocId, sortAwardsNewestFirst } from './contentRepo';
import type { Award } from '../types/domain';

export const AWARD_SPREADSHEET_HEADERS = [
  'ID',
  'Full Name',
  'Delegates',
  'Award Rank',
  'Country / Role',
  'Council',
  'MUN Conference',
  'Sorting Date',
  'Year',
  'Order Weight',
  'Created At'
] as const;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8');

function sanitizeCsvTextCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportAwardsToCsv(awards: Award[]): string {
  const sorted = sortAwardsNewestFirst(awards);
  const rows: string[] = [AWARD_SPREADSHEET_HEADERS.join(',')];

  for (const item of sorted) {
    const cells = [
      sanitizeCsvTextCell(item.id || ''),
      sanitizeCsvTextCell(item.fullName || ''),
      sanitizeCsvTextCell((item.delegates ?? []).join('; ')),
      sanitizeCsvTextCell(item.awardTitle || ''),
      sanitizeCsvTextCell(item.countryOrRole || ''),
      sanitizeCsvTextCell(item.council || ''),
      sanitizeCsvTextCell(item.conference || ''),
      sanitizeCsvTextCell(item.eventDate || ''),
      String(item.year ?? ''),
      String(item.orderWeight ?? 1),
      item.createdAt ? new Date(item.createdAt).toISOString() : ''
    ];
    rows.push(cells.join(','));
  }

  return `\uFEFF${rows.join('\r\n')}`;
}

export function downloadAwardsCsv(awards: Award[], filenamePrefix = 'gmunc-itb-awards'): void {
  const csv = exportAwardsToCsv(awards);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerBrowserDownload(blob, `${filenamePrefix}-${todayDateSlug()}.csv`);
}

function todayDateSlug(): string {
  return new Date().toISOString().slice(0, 10);
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// ECMA-376 OOXML .XLSX Binary Builder & Reader (Zero External Dependencies)
// ============================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(value: string): string {
  return value
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unescapeXml(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function columnIndexToLetters(index: number): string {
  let n = index;
  let out = '';
  while (n >= 0) {
    out = String.fromCharCode((n % 26) + 65) + out;
    n = Math.floor(n / 26) - 1;
  }
  return out;
}

function columnLettersToIndex(letters: string): number {
  let col = 0;
  for (let i = 0; i < letters.length; i += 1) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return col - 1;
}

function createZipArchive(files: Array<{ name: string; content: Uint8Array }>): Uint8Array {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = textEncoder.encode(file.name);
    const data = file.content;
    const sum = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lView = new DataView(localHeader.buffer);
    lView.setUint32(0, 0x04034b50, true);
    lView.setUint16(4, 20, true); // version needed 2.0
    lView.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lView.setUint16(8, 0, true); // STORE compression
    lView.setUint16(10, 0, true);
    lView.setUint16(12, 0x5421, true);
    lView.setUint32(14, sum, true);
    lView.setUint32(18, data.length, true);
    lView.setUint32(22, data.length, true);
    lView.setUint16(26, nameBytes.length, true);
    lView.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cView = new DataView(centralHeader.buffer);
    cView.setUint32(0, 0x02014b50, true);
    cView.setUint16(4, 20, true);
    cView.setUint16(6, 20, true);
    cView.setUint16(8, 0x0800, true);
    cView.setUint16(10, 0, true);
    cView.setUint16(12, 0, true);
    cView.setUint16(14, 0x5421, true);
    cView.setUint32(16, sum, true);
    cView.setUint32(20, data.length, true);
    cView.setUint32(24, data.length, true);
    cView.setUint16(28, nameBytes.length, true);
    cView.setUint16(30, 0, true);
    cView.setUint16(32, 0, true);
    cView.setUint16(34, 0, true);
    cView.setUint16(36, 0, true);
    cView.setUint32(38, 0, true);
    cView.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((acc, part) => acc + part.length, 0);
  const eocd = new Uint8Array(22);
  const eView = new DataView(eocd.buffer);
  eView.setUint32(0, 0x06054b50, true);
  eView.setUint16(4, 0, true);
  eView.setUint16(6, 0, true);
  eView.setUint16(8, files.length, true);
  eView.setUint16(10, files.length, true);
  eView.setUint32(12, centralSize, true);
  eView.setUint32(16, offset, true);
  eView.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const archive = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of localParts) {
    archive.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    archive.set(part, pos);
    pos += part.length;
  }
  archive.set(eocd, pos);
  return archive;
}

export function exportAwardsToXlsxBytes(awards: Award[]): Uint8Array {
  const sorted = sortAwardsNewestFirst(awards);
  const matrix: Array<Array<string | number>> = [
    [...AWARD_SPREADSHEET_HEADERS],
    ...sorted.map((item) => [
      item.id || '',
      item.fullName || '',
      (item.delegates ?? []).join('; '),
      item.awardTitle || '',
      item.countryOrRole || '',
      item.council || '',
      item.conference || '',
      item.eventDate || '',
      Number(item.year ?? 0),
      Number(item.orderWeight ?? 1),
      item.createdAt ? new Date(item.createdAt).toISOString() : ''
    ])
  ];

  const colWidths = AWARD_SPREADSHEET_HEADERS.map((header, colIdx) => {
    const longest = matrix.reduce(
      (max, row) => Math.max(max, String(row[colIdx] ?? '').length),
      header.length
    );
    return Math.min(46, Math.max(12, longest + 3));
  });

  const colsXml = colWidths
    .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const sheetRowsXml = matrix
    .map((row, rIdx) => {
      const rowNum = rIdx + 1;
      const isHeader = rIdx === 0;
      const styleAttr = isHeader ? ' s="1"' : '';
      const cellsXml = row
        .map((val, cIdx) => {
          const ref = `${columnIndexToLetters(cIdx)}${rowNum}`;
          if (!isHeader && typeof val === 'number' && Number.isFinite(val)) {
            return `<c r="${ref}"><v>${val}</v></c>`;
          }
          const strVal = String(val ?? '');
          const xmlSpace = /^\s|\s$/.test(strVal) ? ' xml:space="preserve"' : '';
          return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t${xmlSpace}>${escapeXml(strVal)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}"${isHeader ? ' ht="22" customHeight="1"' : ''}>${cellsXml}</row>`;
    })
    .join('');

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="GMUNC ITB Awards" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><color rgb="FF111114"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFF4F1EA"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF14234A"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`;

  const worksheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="18"/>
  <cols>${colsXml}</cols>
  <sheetData>${sheetRowsXml}</sheetData>
</worksheet>`;

  return createZipArchive([
    { name: '[Content_Types].xml', content: textEncoder.encode(contentTypesXml) },
    { name: '_rels/.rels', content: textEncoder.encode(rootRelsXml) },
    { name: 'xl/workbook.xml', content: textEncoder.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', content: textEncoder.encode(workbookRelsXml) },
    { name: 'xl/styles.xml', content: textEncoder.encode(stylesXml) },
    { name: 'xl/worksheets/sheet1.xml', content: textEncoder.encode(worksheetXml) }
  ]);
}

export function downloadAwardsXlsx(awards: Award[], filenamePrefix = 'gmunc-itb-awards'): void {
  const bytes = exportAwardsToXlsxBytes(awards);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  triggerBrowserDownload(blob, `${filenamePrefix}-${todayDateSlug()}.xlsx`);
}

// ============================================================================
// Batch Import Parsers (.CSV and .XLSX)
// ============================================================================

function parseCsvMatrix(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  return rows;
}

function unguardCsvText(value: string): string {
  return value.replace(/^'(?=[=+\-@\t\r])/, '');
}

function normalizeHeaderKey(rawHeader: string): string {
  return rawHeader.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function mapRowsToAwards(matrix: string[][]): Award[] {
  if (matrix.length < 2) {
    throw new Error('Spreadsheet must include a header row and at least one award row.');
  }

  const headers = matrix[0].map(normalizeHeaderKey);
  const findCol = (...candidates: string[]) =>
    headers.findIndex((h) => candidates.some((cand) => h === cand || h.includes(cand)));

  const colId = findCol('id');
  const colName = findCol('fullname', 'name', 'nama', 'delegate');
  const colDelegates = findCol('delegates');
  const colRank = findCol('awardrank', 'awardtitle', 'award', 'rank');
  const colRole = findCol('countryrole', 'countryorrole', 'country', 'role');
  const colCouncil = findCol('council', 'committee');
  const colConf = findCol('munconference', 'conference', 'mun', 'kompetisi');
  const colDate = findCol('sortingdate', 'eventdate', 'dates', 'date');
  const colYear = findCol('year', 'tahun');
  const colOrder = findCol('orderweight', 'order');
  const colCreated = findCol('createdat');

  if (colName < 0 || colRank < 0 || colConf < 0) {
    throw new Error(
      'Missing required columns: expected headers for Full Name, Award Rank, and MUN Conference.'
    );
  }

  const awards: Award[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const row = matrix[i];
    const get = (idx: number) => (idx >= 0 ? unguardCsvText((row[idx] ?? '').trim()) : '');

    const fullName = get(colName);
    const awardTitle = get(colRank);
    const conference = get(colConf);
    if (!fullName || !awardTitle || !conference) continue;

    const delegatesRaw = get(colDelegates);
    const delegates = (delegatesRaw ? delegatesRaw.split(/[;&]+/) : fullName.split('&'))
      .map((s) => s.trim())
      .filter(Boolean);

    const rawYear = Number(get(colYear));
    const normalizedDate = normalizeAwardEventDate(
      get(colDate),
      Number.isFinite(rawYear) ? rawYear : undefined
    );
    const rawOrder = Number(get(colOrder));
    const rawCreated = Date.parse(get(colCreated));
    const explicitId = get(colId);

    awards.push({
      id: explicitId
        ? sanitizeDocId(explicitId, 'award')
        : sanitizeDocId(`${conference}-${fullName}-${awardTitle}`, 'award'),
      fullName,
      delegates: delegates.length > 0 ? delegates : [fullName],
      awardTitle,
      countryOrRole: get(colRole),
      council: get(colCouncil),
      conference,
      year: normalizedDate.year,
      eventDate: normalizedDate.eventDate,
      orderWeight: Number.isFinite(rawOrder) && rawOrder > 0 ? rawOrder : i,
      createdAt: Number.isFinite(rawCreated) ? rawCreated : undefined
    });
  }

  return sortAwardsNewestFirst(awards);
}

export function parseAwardsFromCsv(csvText: string): Award[] {
  return mapRowsToAwards(parseCsvMatrix(csvText));
}

async function readZipEntries(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65558);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Invalid .xlsx file (missing ZIP End of Central Directory).');
  }

  const entryCount = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const files = new Map<string, Uint8Array>();

  for (let i = 0; i < entryCount; i += 1) {
    if (view.getUint32(cdOffset, true) !== 0x02014b50) {
      throw new Error('Corrupt .xlsx ZIP central directory.');
    }
    const method = view.getUint16(cdOffset + 10, true);
    const compressedSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const fileName = textDecoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    cdOffset += 46 + nameLen + extraLen + commentLen;

    const lNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compressedSize);

    if (method === 0) {
      files.set(fileName, rawSlice);
    } else if (method === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Deflated .xlsx files require Web DecompressionStream support.');
      }
      const copy = new Uint8Array(rawSlice.byteLength);
      copy.set(rawSlice);
      const stream = new Blob([copy.buffer]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      const decompressed = new Uint8Array(await new Response(stream).arrayBuffer());
      files.set(fileName, decompressed);
    }
  }

  return files;
}

function parseSharedStringsXml(xmlText: string): string[] {
  const strings: string[] = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let siMatch: RegExpExecArray | null;
  while ((siMatch = siRegex.exec(xmlText)) !== null) {
    const inner = siMatch[1];
    const parts: string[] = [];
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tMatch: RegExpExecArray | null;
    while ((tMatch = tRegex.exec(inner)) !== null) {
      parts.push(unescapeXml(tMatch[1]));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function parseWorksheetXml(xmlText: string, sharedStrings: string[]): string[][] {
  const rows: string[][] = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch: RegExpExecArray | null;

  while ((rowMatch = rowRegex.exec(xmlText)) !== null) {
    const rowBody = rowMatch[1];
    const rowCells: string[] = [];
    const cellRegex = /<c\b([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch: RegExpExecArray | null;
    let fallbackColIdx = 0;

    while ((cellMatch = cellRegex.exec(rowBody)) !== null) {
      const attrs = cellMatch[1];
      const inner = cellMatch[2] || '';
      const refMatch = /\br="([A-Z]+)\d+"/.exec(attrs);
      const colIdx = refMatch ? columnLettersToIndex(refMatch[1]) : fallbackColIdx;
      fallbackColIdx = colIdx + 1;

      const typeMatch = /\bt="([^"]+)"/.exec(attrs);
      const cellType = typeMatch ? typeMatch[1] : '';

      let value = '';
      if (cellType === 'inlineStr') {
        const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        const parts: string[] = [];
        let tMatch: RegExpExecArray | null;
        while ((tMatch = tRegex.exec(inner)) !== null) {
          parts.push(unescapeXml(tMatch[1]));
        }
        value = parts.join('');
      } else {
        const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(inner);
        const rawV = vMatch ? unescapeXml(vMatch[1]) : '';
        if (cellType === 's') {
          const ssIdx = Number(rawV);
          value = Number.isInteger(ssIdx) && sharedStrings[ssIdx] !== undefined ? sharedStrings[ssIdx] : '';
        } else {
          value = rawV;
        }
      }

      rowCells[colIdx] = value.trim();
    }

    if (rowCells.some((c) => typeof c === 'string' && c.length > 0)) {
      rows.push(rowCells);
    }
  }

  return rows;
}

export async function parseAwardsFromXlsxBytes(bytes: Uint8Array): Promise<Award[]> {
  const files = await readZipEntries(bytes);
  const sharedStringsBytes = files.get('xl/sharedStrings.xml');
  const sharedStrings = sharedStringsBytes
    ? parseSharedStringsXml(textDecoder.decode(sharedStringsBytes))
    : [];

  const worksheetKey =
    files.has('xl/worksheets/sheet1.xml')
      ? 'xl/worksheets/sheet1.xml'
      : Array.from(files.keys()).find((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k));

  if (!worksheetKey) {
    throw new Error('Could not find a worksheet inside this .xlsx workbook.');
  }

  const sheetBytes = files.get(worksheetKey);
  if (!sheetBytes) {
    throw new Error('Worksheet data could not be read from .xlsx archive.');
  }

  const matrix = parseWorksheetXml(textDecoder.decode(sheetBytes), sharedStrings);
  return mapRowsToAwards(matrix);
}
