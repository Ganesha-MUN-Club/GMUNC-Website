import type { Award } from '../../types/domain';

interface AwardCertificateCardProps {
  award: Award;
  variant?: 'cubby' | 'carousel' | 'preview';
}

/**
 * Institutional Boilerplate MUN Award Certificate rendered directly from Award data.
 * Displays Full Name, centered prominent Award Rank, Country/Role in Council,
 * Council inside the certificate sheet, and MUN Conference.
 */
export function AwardCertificateCard({ award, variant = 'cubby' }: AwardCertificateCardProps) {
  if (variant === 'preview') {
    return (
      <article className="rounded-xl border border-border bg-white p-2 transition-colors hover:border-navy">
        <div className="relative flex min-h-[260px] flex-col justify-center border-2 border-navy bg-[#FCFBF8] px-5 py-6 text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5px] border border-navy/20"
          />

          <div className="mb-3 flex items-center justify-center gap-3">
            <span className="h-px flex-1 bg-navy/25" />
            <img
              src="/brand/gmunc-logo.png"
              alt="GMUNC ITB Seal"
              className="h-7 w-7 object-contain"
            />
            <span className="h-px flex-1 bg-navy/25" />
          </div>

          <div>
            <p className="mb-1 text-[10px] tracking-[0.16em] text-ink-muted uppercase">
              Awarded To
            </p>
            <h3 className="mt-1 mb-2.5 font-serif text-[22px] leading-[1.15] font-semibold break-words text-ink">
              {award.fullName || 'Delegate Full Name'}
            </h3>
            <div className="mx-auto mb-2 inline-block rounded bg-navy px-3.5 py-1 text-[10.5px] font-bold tracking-[0.1em] text-cream uppercase">
              {award.awardTitle || 'Award Rank'}
            </div>
            <p className="my-0.5 font-serif text-[14px] italic text-ink">
              {award.countryOrRole || 'Delegate / Council Role'}
            </p>
            <p className="mt-0.5 mb-0 text-xs font-medium text-ink-muted">
              {award.council || 'Council'}
            </p>
            <div className="mx-auto my-2.5 h-px w-10 bg-navy/30" />
            <p className="m-0 text-[13px] leading-snug font-bold text-navy">
              {award.conference || 'MUN Conference'}
            </p>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="flex h-full flex-col rounded-md border border-border bg-white p-1 transition-colors hover:border-navy">
      <div className="relative flex min-h-[150px] flex-1 flex-col justify-between border-[1.5px] border-navy bg-[#FCFBF8] px-2 py-2 text-center sm:min-h-[164px] sm:px-2.5 sm:py-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] border border-navy/20"
        />

        <div className="mb-1 flex items-center justify-center gap-1.5">
          <span className="h-px flex-1 bg-navy/25" />
          <img
            src="/brand/gmunc-logo.png"
            alt="GMUNC ITB Seal"
            className="h-4 w-4 object-contain sm:h-[18px] sm:w-[18px]"
          />
          <span className="h-px flex-1 bg-navy/25" />
        </div>

        <div className="px-0.5">
          <p className="mb-0 text-[7.5px] tracking-[0.12em] text-ink-muted uppercase sm:text-[8px]">
            Awarded To
          </p>
          <h3 className="mt-0.5 mb-1.5 line-clamp-2 font-serif text-[13px] leading-[1.16] font-semibold text-ink sm:text-[14px]">
            {award.fullName || 'Delegate Full Name'}
          </h3>
          <div className="mx-auto mb-1 inline-block max-w-full truncate rounded-[3px] bg-navy px-2 py-0.5 text-[8px] font-bold tracking-[0.08em] text-cream uppercase sm:text-[8.5px]">
            {award.awardTitle || 'Award Rank'}
          </div>
          <p className="my-0 truncate font-serif text-[10.5px] leading-snug italic text-ink sm:text-[11px]">
            {award.countryOrRole || 'Delegate / Council Role'}
          </p>
          {award.council && (
            <p className="mt-0.5 mb-0 truncate text-[9.5px] leading-tight font-medium text-ink-muted sm:text-[10px]">
              {award.council}
            </p>
          )}
        </div>

        <div>
          <div className="mx-auto my-1.5 h-px w-6 bg-navy/25" />
          <p className="m-0 truncate text-[9.5px] leading-tight font-bold text-navy sm:text-[10.5px]">
            {award.conference || 'MUN Conference'}
          </p>
        </div>
      </div>
    </article>
  );
}
