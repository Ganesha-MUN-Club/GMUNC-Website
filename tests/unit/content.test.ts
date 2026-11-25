import { describe, expect, it } from 'vitest';
import {
  filterAwards,
  getAwards,
  getCurrentAdministration,
  getFaqItems,
  getFeaturedAwards,
  getSiteSettings
} from '../../src/lib/contentRepo';

describe('contentRepo', () => {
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
    expect(filterAwards(all, { scope: 'International' }).every((a) => a.scope === 'International')).toBe(
      true
    );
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
