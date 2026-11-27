import { describe, expect, it } from 'vitest';
import { findSimilarAwards } from '../../src/lib/awardSimilarity';
import type { Award } from '../../src/types/domain';

const EXISTING_AWARDS: Award[] = [
  {
    id: 'sample-mun-2022-one-hm',
    fullName: 'Rohan L.H. Santoso',
    delegates: ['Rohan L.H. Santoso'],
    awardTitle: 'Honorable Mention',
    countryOrRole: 'Delegate of Switzerland',
    council: 'DISEC',
    conference: 'Sample Capital MUN 2022',
    year: 2022,
    eventDate: '2022-08-12',
    orderWeight: 1
  },
  {
    id: 'sample-mun-2021-two',
    fullName: 'Nadira Kusuma Wijaya',
    delegates: ['Nadira Kusuma Wijaya'],
    awardTitle: 'Best Delegate',
    countryOrRole: 'Delegate of Russia',
    council: 'Arctic Council',
    conference: 'Sample Regional MUN X',
    year: 2021,
    eventDate: '2021-10-22',
    orderWeight: 2
  },
  {
    id: 'sample-mun-2021-three',
    fullName: 'Rafa Pratama',
    delegates: ['Rafa Pratama'],
    awardTitle: 'Honorable Mention',
    countryOrRole: 'Delegate of USA',
    council: 'ICAO',
    conference: 'Sample Capital MUN 2021',
    year: 2021,
    eventDate: '2021-08-13',
    orderWeight: 3
  }
];

describe('awardSimilarity', () => {
  it('flags exact duplicate entries with exact-duplicate severity', () => {
    const matches = findSimilarAwards(
      {
        fullName: 'Rafa Pratama',
        awardTitle: 'Honorable Mention',
        council: 'ICAO',
        conference: 'Sample Capital MUN 2021',
        eventDate: '2021-08'
      },
      EXISTING_AWARDS
    );

    expect(matches).toHaveLength(1);
    expect(matches[0].severity).toBe('exact-duplicate');
    expect(matches[0].existing.id).toBe('sample-mun-2021-three');
  });

  it('flags same delegate + council + date with different award rank as similar-entry', () => {
    const matches = findSimilarAwards(
      {
        fullName: 'Rohan L.H. Santoso',
        awardTitle: 'Best Position Paper',
        council: 'DISEC',
        conference: 'Sample Capital MUN 2022',
        eventDate: '2022-08-12'
      },
      EXISTING_AWARDS
    );

    expect(matches).toHaveLength(1);
    expect(matches[0].severity).toBe('similar-entry');
  });

  it('catches surname initials and minor spelling typos across delegate names', () => {
    const initialMatch = findSimilarAwards(
      {
        fullName: 'Nadira Kusuma W.',
        awardTitle: 'Best Delegate',
        council: 'Arctic Council',
        conference: 'Sample MUN X',
        eventDate: '2021-10'
      },
      EXISTING_AWARDS
    );
    expect(initialMatch).toHaveLength(1);
    expect(initialMatch[0].existing.id).toBe('sample-mun-2021-two');

    const typoMatch = findSimilarAwards(
      {
        fullName: 'Rafa Pratamo',
        awardTitle: 'Honorable Mention',
        council: 'ICAO',
        conference: 'Sample Capital MUN',
        eventDate: '2021-08'
      },
      EXISTING_AWARDS
    );
    expect(typoMatch).toHaveLength(1);
    expect(typoMatch[0].existing.id).toBe('sample-mun-2021-three');
  });

  it('does not self-flag when editing an existing award record', () => {
    const selfEditMatches = findSimilarAwards(
      {
        id: 'sample-mun-2021-three',
        fullName: 'Rafa Pratama',
        awardTitle: 'Honorable Mention',
        council: 'ICAO',
        conference: 'Sample Capital MUN 2021',
        eventDate: '2021-08-13'
      },
      EXISTING_AWARDS
    );
    expect(selfEditMatches).toHaveLength(0);
  });

  it('does not falsely flag unrelated delegates in the same council and conference', () => {
    const unrelated = findSimilarAwards(
      {
        fullName: 'Bima Wijaya',
        awardTitle: 'Honorable Mention',
        council: 'ICAO',
        conference: 'Sample Capital MUN 2021',
        eventDate: '2021-08-13'
      },
      EXISTING_AWARDS
    );
    expect(unrelated).toHaveLength(0);
  });
});
