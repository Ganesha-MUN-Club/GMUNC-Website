import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { filterAwards } from '../../lib/contentRepo';
import type { AwardScope } from '../../types/domain';
import { AwardCertificateCard } from './AwardCertificateCard';

const RANKS = [
  'ALL',
  'Best Delegate',
  'Outstanding Delegate',
  'Honorable Mention',
  'Verbal Commendation',
  'Best Position Paper',
  'Best Delegation'
];

export function AwardsPage() {
  const { awards: allAwards } = useSiteContent();
  const years = useMemo(
    () => Array.from(new Set(allAwards.map((a) => a.year))).sort((a, b) => b - a),
    [allAwards]
  );

  const [query, setQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>('ALL');
  const [selectedRank, setSelectedRank] = useState('ALL');
  const [selectedScope, setSelectedScope] = useState<AwardScope | 'ALL'>('ALL');

  const filtered = useMemo(
    () =>
      filterAwards(allAwards, {
        query,
        year: selectedYear,
        rank: selectedRank,
        scope: selectedScope
      }),
    [allAwards, query, selectedYear, selectedRank, selectedScope]
  );

  return (
    <section className="bg-surface py-12 md:py-16">
      <div className="mx-auto max-w-[1220px] px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-navy uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-navy" />
              GMUNC ITB Archive
            </span>
            <h1 className="mt-2 mb-2 font-serif text-[36px] leading-tight font-medium text-ink md:text-[44px]">
              Awards &amp; Certificates
            </h1>
            <p className="m-0 max-w-[60ch] text-ink-muted">
              Verified national and international MUN achievements represented as official GMUNC
              ITB certificates.
            </p>
          </div>
          <span className="text-sm font-semibold text-navy tabular-nums">
            Showing {filtered.length} of {allAwards.length} certificates
          </span>
        </div>

        {/* Filter Bar */}
        <div className="mb-8 rounded-2xl border border-border bg-white p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.4fr_1fr_auto]">
            <label className="relative block">
              <span className="sr-only">Search awards</span>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search delegate, country/role, conference, or council..."
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface pr-3 pl-10 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>

            <select
              aria-label="Filter by award rank"
              value={selectedRank}
              onChange={(e) => setSelectedRank(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            >
              {RANKS.map((rank) => (
                <option key={rank} value={rank}>
                  {rank === 'ALL' ? 'All Award Ranks' : rank}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'International', 'National'] as const).map((scope) => (
                <button
                  key={scope}
                  type="button"
                  onClick={() => setSelectedScope(scope)}
                  className={`min-h-[44px] rounded-lg border px-3.5 text-xs font-semibold transition ${
                    selectedScope === scope
                      ? 'border-navy bg-navy text-cream'
                      : 'border-border bg-white text-ink-muted hover:border-navy hover:text-navy'
                  }`}
                >
                  {scope === 'ALL' ? 'All Scopes' : scope}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-surface-alt pt-4">
            <span className="mr-1 text-xs font-semibold text-ink-muted uppercase">Year:</span>
            <button
              type="button"
              onClick={() => setSelectedYear('ALL')}
              className={`min-h-[34px] rounded-full border px-3 text-xs font-semibold transition ${
                selectedYear === 'ALL'
                  ? 'border-navy bg-navy text-cream'
                  : 'border-border bg-white text-ink-muted hover:border-navy'
              }`}
            >
              All Years
            </button>
            {years.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`min-h-[34px] rounded-full border px-3 text-xs font-semibold tabular-nums transition ${
                  selectedYear === yr
                    ? 'border-navy bg-navy text-cream'
                    : 'border-border bg-white text-ink-muted hover:border-navy'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-white p-12 text-center">
            <p className="mb-3 font-serif text-2xl text-ink">No matching certificates found</p>
            <p className="mb-5 text-sm text-ink-muted">
              Try clearing a year or award rank filter to inspect the full archive.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedYear('ALL');
                setSelectedRank('ALL');
                setSelectedScope('ALL');
              }}
              className="min-h-[44px] rounded-[10px] bg-navy px-5 text-sm font-semibold text-white hover:bg-navy-hover"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-[22px] md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((award) => (
              <AwardCertificateCard key={award.id} award={award} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
