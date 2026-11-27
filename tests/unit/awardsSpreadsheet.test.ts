import { describe, expect, it } from 'vitest';
import {
  exportAwardsToCsv,
  exportAwardsToXlsxBytes,
  parseAwardsFromCsv,
  parseAwardsFromXlsxBytes
} from '../../src/lib/awardsSpreadsheet';
import type { Award } from '../../src/types/domain';

const SAMPLE_AWARDS: Award[] = [
  {
    id: 'jimun-2022-sample-hm',
    fullName: 'Sample Delegate One',
    delegates: ['Sample Delegate One'],
    awardTitle: 'Honorable Mention',
    countryOrRole: 'Delegate of Switzerland',
    council: 'DISEC • General Assembly',
    conference: 'Sample MUN, Jakarta',
    year: 2022,
    eventDate: '2022-08-12',
    orderWeight: 1,
    createdAt: 1700000000000
  },
  {
    id: 'jimun-2022-sample-bpp',
    fullName: 'Sample Delegate One',
    delegates: ['Sample Delegate One'],
    awardTitle: 'Best Position Paper',
    countryOrRole: 'Delegate of Switzerland',
    council: 'DISEC • General Assembly',
    conference: 'Sample MUN, Jakarta',
    year: 2022,
    eventDate: '2022-08-12',
    orderWeight: 2,
    createdAt: 1700000000000
  }
];

describe('awardsSpreadsheet', () => {
  it('round-trips complete award metadata through UTF-8 BOM CSV with quoted commas', () => {
    const csv = exportAwardsToCsv(SAMPLE_AWARDS);
    expect(csv.startsWith('\uFEFFID,Full Name,')).toBe(true);
    expect(csv).toContain('"Sample MUN, Jakarta"');

    const parsed = parseAwardsFromCsv(csv);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      id: 'jimun-2022-sample-hm',
      fullName: 'Sample Delegate One',
      awardTitle: 'Honorable Mention',
      countryOrRole: 'Delegate of Switzerland',
      council: 'DISEC • General Assembly',
      conference: 'Sample MUN, Jakarta',
      year: 2022,
      eventDate: '2022-08-12'
    });
    expect(parsed[1].awardTitle).toBe('Best Position Paper');
  });

  it('builds a valid PKZIP ECMA-376 .xlsx workbook and round-trips all fields cleanly', async () => {
    const bytes = exportAwardsToXlsxBytes(SAMPLE_AWARDS);
    // ZIP magic bytes PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    const parsed = await parseAwardsFromXlsxBytes(bytes);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      id: 'jimun-2022-sample-hm',
      fullName: 'Sample Delegate One',
      awardTitle: 'Honorable Mention',
      countryOrRole: 'Delegate of Switzerland',
      council: 'DISEC • General Assembly',
      conference: 'Sample MUN, Jakarta',
      year: 2022,
      eventDate: '2022-08-12',
      orderWeight: 1
    });
    expect(parsed[1].id).toBe('jimun-2022-sample-bpp');
    expect(parsed[1].awardTitle).toBe('Best Position Paper');
  });
});
