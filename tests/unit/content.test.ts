import { describe, expect, it } from 'vitest';
import {
  filterAwards,
  getAwards,
  getCurrentAdministration,
  getFaqItems,
  getFeaturedAwards,
  getSiteSettings,
  sanitizeDocId,
  sortAwardsNewestFirst
} from '../../src/lib/contentRepo';
import type { Award } from '../../src/types/domain';

describe('contentRepo', () => {
  it('sorts all awards newest-first by year, eventDate, createdAt, and orderWeight', () => {
    const sample: Award[] = [
      {
        id: 'old-2024',
        fullName: 'Old Delegate',
        delegates: ['Old Delegate'],
        awardTitle: 'Honorable Mention',
        countryOrRole: 'Delegate of Peru',
        conference: 'TestMUN 2024',
        year: 2024,
        eventDate: '2024-09',
        council: 'DISEC',
        scope: 'National',
        featured: false,
        orderWeight: 1
      },
      {
        id: 'mid-2026-feb',
        fullName: 'Early 2026 Delegate',
        delegates: ['Early 2026 Delegate'],
        awardTitle: 'Outstanding Delegate',
        countryOrRole: 'Delegate of Spain',
        conference: 'TestMUN Feb 2026',
        year: 2026,
        eventDate: '2026-02',
        council: 'UNSC',
        scope: 'International',
        featured: false,
        orderWeight: 1
      },
      {
        id: 'newest-2026-oct',
        fullName: 'Newest 2026 Delegate',
        delegates: ['Newest 2026 Delegate'],
        awardTitle: 'Best Delegate',
        countryOrRole: 'Delegate of Japan',
        conference: 'TestMUN Oct 2026',
        year: 2026,
        eventDate: '2026-10',
        council: 'UNSC',
        scope: 'International',
        featured: true,
        orderWeight: 2
      }
    ];

    const sorted = sortAwardsNewestFirst(sample);
    expect(sorted.map((a) => a.id)).toEqual(['newest-2026-oct', 'mid-2026-feb', 'old-2024']);
  });

  it('returns featured awards sorted newest-first', () => {
    const featured = getFeaturedAwards(3);
    expect(featured).toHaveLength(3);
    expect(featured.every((award) => award.featured)).toBe(true);
    expect(featured[0].year).toBeGreaterThanOrEqual(featured[1].year);
  });

  it('filters awards by query, rank, year, and scope', () => {
    const all = getAwards();
    expect(filterAwards(all, { query: 'Japan' })).toHaveLength(1);
    expect(filterAwards(all, { rank: 'Best Delegate' })).toHaveLength(1);
    expect(filterAwards(all, { year: 2026 })).toHaveLength(2);
    expect(
      filterAwards(all, { scope: 'International' }).every((a) => a.scope === 'International')
    ).toBe(true);
  });

  it('sanitizes document IDs cleanly for Firestore rule compliance', () => {
    expect(sanitizeDocId('Harvard WorldMUN 2026!!', 'award')).toBe('harvard-worldmun-2026');
    expect(sanitizeDocId('a', 'award').startsWith('award-')).toBe(true);
  });

  it('abbreviates ITB outside the Location full university field', () => {
    const settings = getSiteSettings();
    const admin = getCurrentAdministration();
    const awards = getAwards();
    const faqs = getFaqItems();

    expect(settings.universityFullName).toBe('Institut Teknologi Bandung');
    expect(settings.heroSubtitle).toBe('ITB');

    const nonLocationText = [
      settings.heroTitle,
      settings.b2oSummary,
      admin.tenureLabel,
      admin.headline,
      admin.summary,
      ...admin.pillars.map((p) => `${p.title} ${p.description}`),
      ...awards.map((a) => `${a.fullName} ${a.conference} ${a.countryOrRole}`),
      ...faqs.map((f) => `${f.question} ${f.answer}`)
    ]
      .join(' ')
      .toLowerCase();

    expect(nonLocationText).not.toContain('institut teknologi bandung');
  });
});
