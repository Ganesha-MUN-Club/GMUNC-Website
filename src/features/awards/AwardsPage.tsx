import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { CornerJoinery } from '../../components/ui/CornerJoinery';
import { useAuth } from '../../context/AuthContext';
import { useSiteContent } from '../../context/SiteContentContext';
import { filterAwards } from '../../lib/contentRepo';
import type { Award } from '../../types/domain';
import { AwardCertificateCard } from './AwardCertificateCard';

/**
 * Modular Cubby Vitrine Display Cabinet for GMUNC ITB Delegation Honours.
 * Canonical awards archive ordered newest-first (top-left -> rows going down).
 */
export function AwardsPage() {
  const { awards, loading } = useSiteContent();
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
    <section className="py-12 md:py-16">
      <div className="page-container">
        {/* Archive Header + Quiet Search */}
        <div className="mb-8 flex flex-col justify-between gap-5 border-b border-navy/12 pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="m-0 font-serif text-[38px] leading-[1.06] font-medium text-ink md:text-[50px] md:tracking-[-0.015em]">
              Delegation Honours
            </h1>
            <p className="mt-3 mb-0 max-w-[54ch] text-sm leading-relaxed text-ink-muted">
              Model United Nations honours earned by GMUNC ITB delegations, arranged
              chronologically from most recent at top left.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="relative block w-full sm:w-64">
              <span className="sr-only">Search delegation awards</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-ink-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search delegate, council, conference"
                className="min-h-[44px] w-full rounded-[6px] border border-border bg-white pr-3 pl-9 text-xs text-ink focus:border-navy focus:outline-2 focus:outline-navy/20"
              />
            </label>

            {isAdmin && (
              <Link
                to="/admin?tab=awards"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-hover"
              >
                Manage Cabinet &rarr;
              </Link>
            )}
          </div>
        </div>

        {/* Modular Cubby Vitrine Cabinet */}
        {loading && awards.length === 0 ? (
          <div
            aria-busy="true"
            aria-label="Loading delegation awards"
            className="grid min-h-[440px] grid-cols-2 border border-navy/15 bg-white/60 sm:grid-cols-3 lg:grid-cols-4"
          >
            {[0, 1, 2, 3, 4, 5, 6, 7].map((slot) => (
              <div
                key={slot}
                className="min-h-[220px] animate-pulse border-r border-b border-navy/10 bg-white/50 p-4"
              />
            ))}
          </div>
        ) : visibleAwards.length === 0 ? (
          <div className="border-t border-b border-navy/12 py-14 text-center text-sm text-ink-muted">
            {query.trim()
              ? 'No awards match your search.'
              : 'No award certificates recorded yet.'}
          </div>
        ) : (
          <div className="relative overflow-hidden border border-navy/25 bg-[#f7f8fa]">
            <CornerJoinery />

            <div
              className="-mr-px -mb-px grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
              aria-label="GMUNC ITB award certificates display cabinet"
            >
              {visibleAwards.map((award) => (
                <div
                  key={award.id}
                  className="border-r border-b-[2px] border-r-border border-b-navy/15 bg-white/60 p-2 shadow-[inset_0_2px_5px_rgba(20,35,74,0.03)] transition-colors duration-150 hover:bg-white sm:p-4"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedAward(award)}
                    aria-label={`Inspect award certificate for ${award.fullName}, ${award.awardTitle} at ${award.conference}`}
                    className="block h-full w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-navy"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
        >
          <div className="relative w-full max-w-[440px] rounded-[12px] border border-border bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-navy">Delegation Record</span>
              <button
                type="button"
                onClick={() => setSelectedAward(null)}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-[6px] px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
              >
                Close
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>
            <AwardCertificateCard award={selectedAward} variant="preview" />
          </div>
        </div>
      )}
    </section>
  );
}
