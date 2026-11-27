import { normalizeAwardEventDate } from './contentRepo';
import type { Award } from '../types/domain';

export interface SimilarAwardMatch {
  existing: Award;
  severity: 'exact-duplicate' | 'similar-entry';
  reason: string;
  score: number;
}

function normalizeTokens(raw: string): string[] {
  return (raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = new Array<number>(n + 1);
  for (let j = 0; j <= n; j += 1) dp[j] = j;

  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = Math.min(prev, dp[j - 1], dp[j]) + 1;
      }
      prev = temp;
    }
  }
  return dp[n];
}

function levenshteinSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const maxLen = Math.max(a.length, b.length);
  return maxLen === 0 ? 1 : 1 - levenshteinDistance(a, b) / maxLen;
}

function tokensCompatible(shortTok: string, longTok: string): boolean {
  if (shortTok === longTok) return true;
  if (shortTok.length === 1 && longTok.startsWith(shortTok)) return true;
  if (longTok.length === 1 && shortTok.startsWith(longTok)) return true;
  if (Math.min(shortTok.length, longTok.length) >= 3 && levenshteinSimilarity(shortTok, longTok) >= 0.8) {
    return true;
  }
  return false;
}

export function computeNameSimilarity(rawA: string, rawB: string): number {
  const tokA = normalizeTokens(rawA);
  const tokB = normalizeTokens(rawB);
  if (tokA.length === 0 || tokB.length === 0) return 0;

  const strA = tokA.join(' ');
  const strB = tokB.join(' ');
  if (strA === strB) return 1;

  const compactSim = levenshteinSimilarity(tokA.join(''), tokB.join(''));
  const spacedSim = levenshteinSimilarity(strA, strB);
  let best = Math.max(compactSim, spacedSim);

  // Token/initial matching (handles "Amiiratu Muthiia W." vs "Amiiratu Muthiia Wisasani" or middle initials)
  const shorter = tokA.length <= tokB.length ? tokA : tokB;
  const longer = tokA.length <= tokB.length ? tokB : tokA;

  if (shorter.length >= 2) {
    let matchedCount = 0;
    const used = new Set<number>();
    for (const sTok of shorter) {
      const idx = longer.findIndex((lTok, i) => !used.has(i) && tokensCompatible(sTok, lTok));
      if (idx >= 0) {
        used.add(idx);
        matchedCount += 1;
      }
    }
    if (matchedCount === shorter.length) {
      best = Math.max(best, 0.91);
    }
  }

  return best;
}

export function computeCouncilSimilarity(rawA: string, rawB: string): number {
  const compactA = normalizeTokens(rawA).join('');
  const compactB = normalizeTokens(rawB).join('');
  if (!compactA || !compactB) return 0;
  if (compactA === compactB) return 1;

  const minLen = Math.min(compactA.length, compactB.length);
  if (minLen >= 3 && (compactA.includes(compactB) || compactB.includes(compactA))) {
    return 0.9;
  }

  return levenshteinSimilarity(compactA, compactB);
}

export function computeConferenceSimilarity(rawA: string, rawB: string): number {
  const strA = normalizeTokens(rawA).join(' ');
  const strB = normalizeTokens(rawB).join(' ');
  if (!strA || !strB) return 0;
  if (strA === strB) return 1;

  if (Math.min(strA.length, strB.length) >= 6 && (strA.includes(strB) || strB.includes(strA))) {
    return 0.85;
  }
  return levenshteinSimilarity(strA, strB);
}

/**
 * Checks whether a candidate award matches any existing database entry on
 * delegate name + council + date (or same month + conference) so the admin
 * can verify duplicates before saving.
 */
export function findSimilarAwards(
  candidate: Pick<Award, 'fullName' | 'awardTitle' | 'council' | 'conference' | 'eventDate'> & {
    id?: string;
  },
  existingAwards: Award[]
): SimilarAwardMatch[] {
  const cleanName = (candidate.fullName || '').trim();
  if (cleanName.length < 2) return [];

  const candDate = normalizeAwardEventDate(candidate.eventDate);
  const matches: SimilarAwardMatch[] = [];

  for (const existing of existingAwards) {
    if (candidate.id && existing.id === candidate.id) continue;

    const nameSim = computeNameSimilarity(cleanName, existing.fullName);
    if (nameSim < 0.8) continue;

    const councilSim = computeCouncilSimilarity(candidate.council, existing.council);
    const confSim = computeConferenceSimilarity(candidate.conference, existing.conference);
    const existDate = normalizeAwardEventDate(existing.eventDate, existing.year);

    const sameYear = candDate.year === existDate.year;
    const sameMonth = candDate.eventDate.slice(0, 7) === existDate.eventDate.slice(0, 7);

    const matchedByCouncilAndYear = councilSim >= 0.75 && sameYear;
    const matchedBySameMonth = sameMonth && (councilSim >= 0.6 || confSim >= 0.75);

    if (!matchedByCouncilAndYear && !matchedBySameMonth) continue;

    const rankSim = levenshteinSimilarity(
      normalizeTokens(candidate.awardTitle).join(''),
      normalizeTokens(existing.awardTitle).join('')
    );
    const isExactRank = rankSim >= 0.85;

    const reasons: string[] = [];
    reasons.push(nameSim >= 0.99 ? 'same delegate name' : 'similar delegate name');
    if (councilSim >= 0.75) {
      reasons.push(councilSim >= 0.99 ? 'same council' : 'similar council');
    } else if (confSim >= 0.75) {
      reasons.push('same conference');
    }
    reasons.push(sameMonth ? 'same conference month' : 'same year');
    reasons.push(isExactRank ? 'matching award rank' : 'different award rank');

    const score = Number((nameSim * 0.45 + Math.max(councilSim, confSim) * 0.35 + (sameMonth ? 0.2 : 0.1)).toFixed(3));

    matches.push({
      existing,
      severity: isExactRank ? 'exact-duplicate' : 'similar-entry',
      reason: `Matched on ${reasons.join(', ')}.`,
      score
    });
  }

  return matches.sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === 'exact-duplicate' ? -1 : 1;
    }
    return b.score - a.score;
  });
}
