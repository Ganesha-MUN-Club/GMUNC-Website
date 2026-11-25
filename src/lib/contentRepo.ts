import {
  DEFAULT_ADMINISTRATION,
  DEFAULT_AWARDS,
  DEFAULT_FAQS,
  DEFAULT_SITE_SETTINGS
} from './defaultContent';
import type { Award, AwardFilterCriteria, CabinetProfile, FaqItem, SiteSettings } from '../types/domain';

/**
 * Deep content repository module.
 * Phase 1 serves validated evergreen defaults; Phase 2 replaces the internal adapter
 * with live Cloud Firestore reads without changing caller contracts.
 */
export function getSiteSettings(): SiteSettings {
  return DEFAULT_SITE_SETTINGS;
}

export function getCurrentAdministration(): CabinetProfile {
  return DEFAULT_ADMINISTRATION;
}

export function getAwards(): Award[] {
  return [...DEFAULT_AWARDS].sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    return a.orderWeight - b.orderWeight;
  });
}

export function getFeaturedAwards(limit = 3): Award[] {
  return getAwards()
    .filter((award) => award.featured)
    .slice(0, limit);
}

export function getFaqItems(): FaqItem[] {
  return DEFAULT_FAQS;
}

export function filterAwards(awards: Award[], criteria: AwardFilterCriteria): Award[] {
  const query = (criteria.query ?? '').trim().toLowerCase();
  const rank = criteria.rank && criteria.rank !== 'ALL' ? criteria.rank.toLowerCase() : '';

  return awards.filter((award) => {
    if (criteria.year && criteria.year !== 'ALL' && award.year !== criteria.year) {
      return false;
    }
    if (criteria.scope && criteria.scope !== 'ALL' && award.scope !== criteria.scope) {
      return false;
    }
    if (rank && award.awardTitle.toLowerCase() !== rank) {
      return false;
    }
    if (!query) {
      return true;
    }

    const haystack = [
      award.fullName,
      award.awardTitle,
      award.countryOrRole,
      award.conference,
      award.council,
      String(award.year)
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(query);
  });
}
