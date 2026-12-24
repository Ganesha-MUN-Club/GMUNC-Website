import { describe, expect, it } from 'vitest';
import {
  filterAwards,
  getAwards,
  getCurrentAdministration,
  getFaqItems,
  getSiteSettings,
  hydrateSiteSettings,
  normalizeAwardEventDate,
  sanitizeDocId,
  serializeSiteSettingsPayload,
  sortAwardsNewestFirst
} from '../../src/lib/contentRepo';
import type { Award } from '../../src/types/domain';

describe('contentRepo', () => {
  it('keeps DEFAULT_AWARDS empty so awards live exclusively in Firebase Firestore', () => {
    expect(getAwards()).toEqual([]);
  });

  it('sorts all awards newest-first with YYYY-MM-DD precision and auto-positions backdated entries', () => {
    const sample: Award[] = [
      {
        id: 'old-2021',
        fullName: 'Sample Old Delegate',
        delegates: ['Sample Old Delegate'],
        awardTitle: 'Honorable Mention',
        countryOrRole: 'Delegate of Peru',
        council: 'DISEC',
        conference: 'Sample MUN 2021',
        year: 2021,
        eventDate: '2021-09-06',
        orderWeight: 1,
        createdAt: 100
      },
      {
        id: 'same-month-early',
        fullName: 'Sample Early Feb',
        delegates: ['Sample Early Feb'],
        awardTitle: 'Verbal Commendation',
        countryOrRole: 'Delegate of Spain',
        council: 'ICAO',
        conference: 'Sample MUN Feb Early',
        year: 2022,
        eventDate: '2022-02-04',
        orderWeight: 1,
        createdAt: 200
      },
      {
        id: 'same-month-late',
        fullName: 'Sample Late Feb',
        delegates: ['Sample Late Feb'],
        awardTitle: 'Best Delegate',
        countryOrRole: 'Delegate of Uganda',
        council: 'UNEP',
        conference: 'Sample MUN Feb Late',
        year: 2022,
        eventDate: '2022-02-25',
        orderWeight: 2,
        createdAt: 200
      },
      {
        id: 'backdated-2021-may',
        fullName: 'Backdated Mid 2021',
        delegates: ['Backdated Mid 2021'],
        awardTitle: 'Outstanding Delegate',
        countryOrRole: 'Delegate of Brazil',
        council: 'UNDP',
        conference: 'Sample MUN May 2021',
        year: 2021,
        eventDate: '2021-05',
        orderWeight: 1,
        createdAt: 999999
      }
    ];

    const sorted = sortAwardsNewestFirst(sample);
    expect(sorted.map((a) => a.id)).toEqual([
      'same-month-late',
      'same-month-early',
      'old-2021',
      'backdated-2021-may'
    ]);
  });

  it('derives year cleanly while preserving YYYY-MM-DD day precision in normalizeAwardEventDate', () => {
    expect(normalizeAwardEventDate('2022-02-25', 2026)).toEqual({
      eventDate: '2022-02-25',
      year: 2022
    });
    expect(normalizeAwardEventDate('2025-05', 2026)).toEqual({
      eventDate: '2025-05',
      year: 2025
    });
    expect(normalizeAwardEventDate('invalid', 2024)).toEqual({
      eventDate: '2024-01',
      year: 2024
    });
  });

  it('filters awards by query across delegate, rank, countryOrRole, council, and conference', () => {
    const sample: Award[] = [
      {
        id: 'sample-1',
        fullName: 'Alpha Delegate',
        delegates: ['Alpha Delegate'],
        awardTitle: 'Best Delegate',
        countryOrRole: 'Delegate of Japan',
        council: 'Arctic Council',
        conference: 'Sample Global MUN',
        year: 2023,
        eventDate: '2023-02-03',
        orderWeight: 1
      },
      {
        id: 'sample-2',
        fullName: 'Beta Delegate',
        delegates: ['Beta Delegate'],
        awardTitle: 'Best Article',
        countryOrRole: 'Press — Wire',
        council: 'UNCA',
        conference: 'Sample Regional MUN',
        year: 2022,
        eventDate: '2022-08-12',
        orderWeight: 2
      }
    ];
    expect(filterAwards(sample, { query: 'UNCA' })).toHaveLength(1);
    expect(filterAwards(sample, { query: 'Wire' })).toHaveLength(1);
    expect(filterAwards(sample, { query: 'Arctic Council' })).toHaveLength(1);
    expect(filterAwards(sample, { rank: 'Best Delegate' })).toHaveLength(1);
  });

  it('sanitizes document IDs cleanly for Firestore rule compliance', () => {
    expect(sanitizeDocId('Malang International MUN 2023!!', 'award')).toBe(
      'malang-international-mun-2023'
    );
    expect(sanitizeDocId('a', 'award').startsWith('award-')).toBe(true);
  });

  it('abbreviates ITB outside the Location full university field', () => {
    const settings = getSiteSettings();
    const admin = getCurrentAdministration();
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
      ...faqs.map((f) => `${f.question} ${f.answer}`)
    ]
      .join(' ')
      .toLowerCase();

    expect(nonLocationText).not.toContain('institut teknologi bandung');
  });

  it('defaults, serializes, and hydrates instagramFeedUrl bounded to 300 chars', () => {
    const defaults = getSiteSettings();
    expect(defaults.instagramFeedUrl).toBe('');

    const longUrl = `https://feeds.behold.so/${'a'.repeat(350)}`;
    const serialized = serializeSiteSettingsPayload(
      { ...defaults, instagramFeedUrl: `  ${longUrl}  ` },
      123456
    );
    expect(serialized.instagramFeedUrl).toHaveLength(300);
    expect(serialized.instagramFeedUrl.startsWith('https://feeds.behold.so/')).toBe(true);

    const hydrated = hydrateSiteSettings({ instagramFeedUrl: `  ${longUrl}  ` });
    expect(hydrated.instagramFeedUrl).toHaveLength(300);

    const hydratedMissing = hydrateSiteSettings({});
    expect(hydratedMissing.instagramFeedUrl).toBe('');
    expect(hydratedMissing.socialLinks.instagram).toBe('https://www.instagram.com/gmunc_itb/');

    const hydratedLegacy = hydrateSiteSettings({
      socialLinks: {
        instagram: 'https://instagram.com/gmunc.itb',
        linkedin: 'https://linkedin.com/company/ganesha-mun-club-itb'
      }
    });
    expect(hydratedLegacy.socialLinks.instagram).toBe('https://www.instagram.com/gmunc_itb/');
  });

  it('documents Bridging and includes bilingual Indonesian translations for every default FAQ', () => {
    const faqs = getFaqItems();
    const recruitmentFaq = faqs.find((f) => f.id === 'recruitment');
    const trainingFaq = faqs.find((f) => f.id === 'training');
    expect(recruitmentFaq?.answer).toContain('Bridging');
    expect(recruitmentFaq?.answer).toContain('inaugurated');
    expect(trainingFaq?.answer).toContain('Bridging');

    for (const faq of faqs) {
      expect(faq.questionId?.trim().length).toBeGreaterThan(10);
      expect(faq.answerId?.trim().length).toBeGreaterThan(20);
      expect(`${faq.questionId} ${faq.answerId}`.toLowerCase()).not.toContain(
        'institut teknologi bandung'
      );
    }
  });
});
