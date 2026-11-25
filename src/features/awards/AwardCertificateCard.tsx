import type { Award } from '../../types/domain';

interface AwardCertificateCardProps {
  award: Award;
}

/**
 * Institutional Boilerplate MUN Award Certificate rendered directly from Award data.
 * Displays Full Name, centered prominent Award Rank, Country/Role in Council, and MUN Conference.
 */
export function AwardCertificateCard({ award }: AwardCertificateCardProps) {
  return (
    <article className="rounded-xl border border-border bg-white p-2.5 shadow-[0_12px_32px_-18px_rgba(17,17,20,0.18)] transition hover:-translate-y-0.5 hover:border-navy">
      <div className="relative flex min-h-[318px] flex-col justify-between border-2 border-navy bg-gradient-to-b from-white to-cream px-[18px] pt-5 pb-4 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[5px] border border-navy/20"
        />

        <div className="mb-2.5 flex items-center justify-center gap-3">
          <span className="h-px flex-1 bg-navy/25" />
          <img
            src="/brand/gmunc-logo.png"
            alt="GMUNC ITB Seal"
            className="h-9 w-9 object-contain"
          />
          <span className="h-px flex-1 bg-navy/25" />
        </div>

        <div>
          <p className="mb-1 text-[10px] tracking-[0.16em] text-ink-muted uppercase">
            Certificate of Achievement &middot; Awarded To
          </p>
          <h3 className="mt-0.5 mb-3 font-serif text-[25px] leading-[1.14] font-semibold break-words text-ink">
            {award.fullName || 'Delegate Full Name'}
          </h3>
          <div className="mx-auto mb-2.5 inline-block rounded bg-navy px-4 py-1.5 text-xs font-bold tracking-[0.11em] text-cream uppercase shadow-[0_4px_12px_rgba(20,35,74,0.18)]">
            {award.awardTitle || 'Award Rank'}
          </div>
          <p className="my-1 font-serif text-[15px] italic text-ink">
            {award.countryOrRole || 'Delegate / Council Role'}
          </p>
          <div className="mx-auto my-2 h-px w-11 bg-navy/35" />
          <p className="m-0 text-sm leading-snug font-bold text-navy">
            {award.conference || 'MUN Conference'}
          </p>
          {award.council && (
            <p className="mt-0.5 mb-0 text-xs text-ink-muted">{award.council}</p>
          )}
        </div>

        <div className="mt-3.5 flex items-center justify-between border-t border-navy/15 pt-2.5 text-[10px] tracking-[0.08em] text-ink-muted uppercase tabular-nums">
          <span>GMUNC ITB</span>
          <span>{award.year}</span>
        </div>
      </div>
    </article>
  );
}
