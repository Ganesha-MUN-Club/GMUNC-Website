import fs from 'node:fs';
import path from 'node:path';

const WORKSPACE_ROOT = process.cwd();
const FIRESTORE_AWARDS_ENDPOINT =
  'https://firestore.googleapis.com/v1/projects/gmunc-website/databases/(default)/documents/awards?pageSize=300';

const MONTHS = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12'
};

function parseCsvRows(text) {
  const rows = [];
  let row = [];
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
      row.push(cell.replace(/\s+/g, ' ').trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(cell.replace(/\s+/g, ' ').trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.replace(/\s+/g, ' ').trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  return rows;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseNaturalDateToIso(rawDate) {
  const clean = (rawDate || '').replace(/(\d+)(st|nd|rd|th)/gi, '$1').trim();
  const isoMatch = /^(\d{4})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.exec(clean);
  if (isoMatch) return clean;

  const yearMatch = /\b(20\d{2})\b/.exec(clean);
  if (!yearMatch) return '';
  const year = yearMatch[1];

  const monthRegex = new RegExp(`\\b(${Object.keys(MONTHS).join('|')})\\b`, 'i');
  const monthMatch = monthRegex.exec(clean);
  if (!monthMatch) return year;

  const month = MONTHS[monthMatch[1].toLowerCase()];
  const beforeMonth = clean.slice(0, monthMatch.index);
  const afterMonth = clean.slice(monthMatch.index + monthMatch[0].length).replace(year, '');
  const dayMatch =
    /\b([1-9]|[12]\d|3[01])\b/.exec(beforeMonth) || /\b([1-9]|[12]\d|3[01])\b/.exec(afterMonth);
  const day = dayMatch ? String(Number(dayMatch[1])).padStart(2, '0') : '';
  return day ? `${year}-${month}-${day}` : `${year}-${month}`;
}

function normalizeAwardTitle(rawAward) {
  let clean = (rawAward || '').replace(/^Juara\s*\d+\s*,\s*/i, '').trim();
  if (/^most outstanding$/i.test(clean)) clean = 'Most Outstanding Delegate';
  if (/^verbal commenda$/i.test(clean)) clean = 'Verbal Commendation';
  return clean;
}

function slugifyId(conference, fullName, suffix = '') {
  return `${conference}-${fullName}${suffix ? `-${suffix}` : ''}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function parseRawSpreadsheet(csvPath, outPath) {
  const resolved = path.resolve(WORKSPACE_ROOT, csvPath);
  const rows = parseCsvRows(fs.readFileSync(resolved, 'utf8'));
  const complete = [];
  const incomplete = [];

  for (const cols of rows) {
    const first = (cols[0] || '').trim();
    if (/^(role|no\.?|nama)$/i.test(first) || (!first && /^(mun|tingkat)$/i.test((cols[1] || '').trim()))) {
      continue;
    }

    if (/^(delegate|chair|juri)$/i.test(first)) {
      if (!/^delegate$/i.test(first)) continue;
      const conference = (cols[1] || '').trim();
      const eventDate = parseNaturalDateToIso(cols[2] || '');
      const fullName = (cols[3] || '').trim();
      const councilCountry = (cols[5] || '').trim();
      const rawAwards = cols.slice(6).map(normalizeAwardTitle).filter(Boolean);

      if (/\b(chair|juri)\b/i.test(rawAwards.join(' '))) continue;

      const splitIdx = councilCountry.indexOf(' - ');
      const council = splitIdx >= 0 ? councilCountry.slice(0, splitIdx).trim() : councilCountry;
      const countryRaw = splitIdx >= 0 ? councilCountry.slice(splitIdx + 3).trim() : '';

      for (let i = 0; i < Math.max(1, rawAwards.length); i += 1) {
        const awardTitle = rawAwards[i] || '';
        const missing = [];
        if (!fullName) missing.push('fullName');
        if (!conference) missing.push('conference');
        if (!/^\d{4}-\d{2}/.test(eventDate)) missing.push('eventDate (YYYY-MM)');
        if (!council) missing.push('council');
        if (!countryRaw) missing.push('countryOrRole');
        if (!awardTitle) missing.push('awardTitle');

        if (missing.length > 0) {
          incomplete.push({ fullName, conference, council, eventDate, awardTitle, missing });
        } else {
          const isCrisis = /^crisis$/i.test(council);
          const isPress = /^unca|press$/i.test(council);
          const countryOrRole = isCrisis
            ? `Character: ${countryRaw}`
            : isPress
              ? `Press — ${countryRaw}`
              : `Delegate of ${countryRaw}`;
          complete.push({
            id: slugifyId(conference, fullName, rawAwards.length > 1 ? awardTitle : ''),
            fullName,
            awardTitle,
            countryOrRole,
            council,
            conference,
            eventDate
          });
        }
      }
      continue;
    }

    const joined = cols.join(' ');
    if (/(delegate|outstanding|honorable|verbal|position paper|article|pre-conference)/i.test(joined) && !/\b(juri|chair)\b/i.test(joined)) {
      incomplete.push({ rawRow: cols, missing: ['Requires fullName / council / countryOrRole / YYYY-MM review'] });
    }
  }

  if (outPath) {
    const resolvedOut = path.resolve(WORKSPACE_ROOT, outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    const header = ['ID', 'Full Name', 'Award Rank', 'Country / Role', 'Council', 'MUN Conference', 'Sorting Date'];
    const lines = [
      header.join(','),
      ...complete.map((c) =>
        [c.id, c.fullName, c.awardTitle, c.countryOrRole, c.council, c.conference, c.eventDate]
          .map(escapeCsvCell)
          .join(',')
      )
    ];
    fs.writeFileSync(resolvedOut, `\uFEFF${lines.join('\r\n')}`, 'utf8');
    console.log(`Wrote ${complete.length} clean records to ${outPath} (${incomplete.length} incomplete rows skipped).`);
    return;
  }

  console.log(JSON.stringify({ completeCount: complete.length, incompleteCount: incomplete.length, complete, incomplete }, null, 2));
}

async function checkLiveDuplicates(csvPath) {
  const resolved = path.resolve(WORKSPACE_ROOT, csvPath);
  const rows = parseCsvRows(fs.readFileSync(resolved, 'utf8'));
  if (rows.length < 2) {
    throw new Error('CSV must include header + at least one row.');
  }

  const res = await fetch(FIRESTORE_AWARDS_ENDPOINT);
  if (!res.ok) {
    throw new Error(`Failed querying Firestore REST API (${res.status})`);
  }
  const payload = await res.json();
  const docs = (payload.documents || []).map((doc) => ({
    fullName: doc.fields?.fullName?.stringValue || '',
    council: doc.fields?.council?.stringValue || '',
    eventDate: doc.fields?.eventDate?.stringValue || '',
    conference: doc.fields?.conference?.stringValue || '',
    awardTitle: doc.fields?.awardTitle?.stringValue || ''
  }));

  const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, ''));
  const idxName = headers.findIndex((h) => h.includes('fullname') || h === 'name');
  const idxCouncil = headers.findIndex((h) => h.includes('council'));
  const idxDate = headers.findIndex((h) => h.includes('date'));
  const matches = [];

  for (let i = 1; i < rows.length; i += 1) {
    const name = (rows[i][idxName] || '').trim().toLowerCase();
    const council = (rows[i][idxCouncil] || '').trim().toLowerCase();
    const ym = (rows[i][idxDate] || '').trim().slice(0, 7);

    const hit = docs.find(
      (d) =>
        d.fullName.toLowerCase() === name &&
        d.council.toLowerCase() === council &&
        d.eventDate.slice(0, 7) === ym
    );
    if (hit) matches.push({ row: i + 1, candidate: rows[i], existing: hit });
  }

  console.log(JSON.stringify({ checkedRows: rows.length - 1, liveDocs: docs.length, matches }, null, 2));
}

const args = process.argv.slice(2);
const command = args[0];

if (!command || command === '--help' || command === '-h') {
  console.log(`GMUNC ITB Awards Batch Utility (Firebase-Only Storage Mode)

Usage:
  node scripts/awards-batch.mjs parse <raw.csv> [--out .local/clean.csv]
    Parses messy multi-table CSV sheets into gitignored clean CSV ready for /admin Import.
    Automatically skips Chair/Juri rows, splits dual awards, and flags incomplete rows.

  node scripts/awards-batch.mjs check-live <clean.csv>
    Compares a local CSV batch against live Cloud Firestore (gmunc-website/awards)
    for similar delegate/council/date entries before uploading in /admin.`);
} else if (command === 'parse' && args[1]) {
  const outIdx = args.indexOf('--out');
  const outPath = outIdx >= 0 ? args[outIdx + 1] : '';
  parseRawSpreadsheet(args[1], outPath);
} else if (command === 'check-live' && args[1]) {
  await checkLiveDuplicates(args[1]);
} else {
  console.error('Invalid arguments. Run `node scripts/awards-batch.mjs --help`.');
  process.exit(1);
}
