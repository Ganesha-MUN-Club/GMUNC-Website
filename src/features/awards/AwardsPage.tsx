import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSiteContent } from '../../context/SiteContentContext';
import { filterAwards } from '../../lib/contentRepo';
import type { Award } from '../../types/domain';
import { AwardCertificateCard } from './AwardCertificateCard';

/**
 * Option C Modular Cubby Vitrine Display Cabinet for GMUNC ITB Delegation Honours.
 * Canonical awards archive ordered newest-first (top-left -> rows going down).
 */
export function AwardsPage() {
  const { awards } = useSiteContent();
  const { isAdmin } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedAward, setSelectedAward] = useState<Award | null>(null);

  const visibleAwards = useMemo(() => filterAwards(awards, { query }), [awards, query]);

  useEffect(() => {
    if (!selectedAward) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSelectedAward(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedAward]);

  return (
    <section className="bg-white py-12 md:py-16">
      <div className="mx-auto max-w-[1220px] px-3 sm:px-6">
        {/* Archive Header + Quiet Search */}
        <div className="mb-8 flex flex-col justify-between gap-5 border-b border-border pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="m-0 font-serif text-[34px] leading-[1.08] font-medium text-ink md:text-[44px]">
              Delegation Honours
            </h1>
            <p className="mt-2.5 mb-0 max-w-[54ch] text-sm leading-relaxed text-ink-muted">
              Model United Nations honours earned by GMUNC ITB delegations, arranged
              chronologically from most recent at top left.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative block w-full sm:w-64">
              <span className="sr-only">Search delegation awards</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search delegate, council, conference..."
                className="min-h-[40px] w-full rounded-lg border border-border bg-surface pr-3 pl-8.5 text-xs text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/20"
              />
            </label>

            {isAdmin && (
              <Link
                to="/admin?tab=awards"
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-hover"
              >
                Manage Cabinet &rarr;
              </Link>
            )}
          </div>
        </div>

        {/* Option C: Modular Cubby Vitrine Cabinet */}
        {visibleAwards.length === 0 ? (
          <div className="border-t border-b border-border py-14 text-center text-sm text-ink-muted">
            {query.trim()
              ? 'No awards match your search.'
              : 'No award certificates recorded yet.'}
          </div>
        ) : (
          <div className="relative overflow-hidden border border-navy/25 bg-[#FAF9F6]">
            {/* Subtle Architectural Corner Joinery Ticks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 z-10 h-3.5 w-3.5 border-t-2 border-l-2 border-navy"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 z-10 h-3.5 w-3.5 border-t-2 border-r-2 border-navy"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 z-10 h-3.5 w-3.5 border-b-2 border-l-2 border-navy"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 z-10 h-3.5 w-3.5 border-r-2 border-b-2 border-navy"
            />

            <div
              className="-mr-px -mb-px grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
              aria-label="GMUNC ITB award certificates display cabinet"
            >
              {visibleAwards.map((award) => (
                <div
                  key={award.id}
                  className="border-r border-b-[2px] border-r-border border-b-navy/15 bg-[#F7F7F8]/80 p-1.5 shadow-[inset_0_2px_5px_rgba(20,35,74,0.035)] transition-colors hover:bg-white sm:p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedAward(award)}
                    aria-label={`Inspect award certificate for ${award.fullName}, ${award.awardTitle} at ${award.conference}`}
                    className="block h-full w-full cursor-pointer text-left transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-navy"
                  >
                    <AwardCertificateCard award={award} variant="cubby" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Certificate Inspection Dialog */}
      {selectedAward && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Certificate for ${selectedAward.fullName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedAward(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-[2px]"
        >
          <div className="relative w-full max-w-[440px] border border-border bg-white p-4 shadow-2xl sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-[0.12em] text-navy uppercase">
                Delegation Record
              </span>
              <button
                type="button"
                onClick={() => setSelectedAward(null)}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded px-2 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
              >
                Close
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <AwardCertificateCard award={selectedAward} variant="preview" />
          </div>
        </div>
      )}
    </section>
  );
}
