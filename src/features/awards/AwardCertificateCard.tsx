import type { Award } from '../../types/domain';
import { BrandCrestImg } from '../../components/ui/BrandCrestImg';

interface AwardCertificateCardProps {
  award: Award;
  variant?: 'cubby' | 'carousel' | 'preview';
}

/**
 * Institutional Boilerplate MUN Award Certificate rendered directly from Award data.
 * Displays Full Name, centered engraved Award Rank, Country/Role in Council,
 * Council inside the certificate sheet, and MUN Conference with clean multi-line wrapping.
 */
export function AwardCertificateCard({ award, variant = 'cubby' }: AwardCertificateCardProps) {
  if (variant === 'preview') {
    return (
      <article className="relative flex min-h-[268px] flex-col justify-center border border-navy/75 bg-cream px-6 py-7 text-center shadow-[0_10px_24px_-14px_rgba(20,35,74,0.18)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[5px] border border-navy/20"
        />

        <div className="mb-3 flex items-center justify-center gap-3">
          <span className="h-px flex-1 bg-navy/25" />
          <BrandCrestImg alt="GMUNC ITB Seal" size="sm" className="h-7 w-7 object-contain" />
          <span className="h-px flex-1 bg-navy/25" />
        </div>

        <div>
          <p className="mb-1 text-[10px] tracking-[0.16em] text-ink-muted uppercase">
            Awarded To
          </p>
          <h3 className="mt-1 mb-2.5 text-balance font-serif text-[25px] leading-[1.12] font-semibold break-words text-ink">
            {award.fullName || 'Delegate Full Name'}
          </h3>
          <div className="mx-auto mb-2.5 inline-block max-w-full border-y border-navy/25 px-3 py-1 text-[10.5px] leading-[1.2] font-semibold tracking-[0.1em] text-navy uppercase text-balance">
            {award.awardTitle || 'Award Rank'}
          </div>
          <p className="my-0.5 text-balance font-serif text-[15px] italic text-ink">
            {award.countryOrRole || 'Delegate / Council Role'}
          </p>
          <p className="mt-0.5 mb-0 text-balance text-xs font-medium text-ink-muted">
            {award.council || 'Council'}
          </p>
          <div className="mx-auto my-2.5 h-px w-10 bg-navy/30" />
          <p className="m-0 text-balance text-[13px] leading-snug font-semibold text-navy">
            {award.conference || 'MUN Conference'}
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="relative flex min-h-[204px] w-full flex-1 flex-col justify-between border border-navy/70 bg-cream px-2.5 py-3 text-center shadow-[0_6px_18px_-12px_rgba(20,35,74,0.16)] transition-colors hover:border-navy sm:min-h-[240px] sm:px-4 sm:py-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3px] border border-navy/20 sm:inset-[4px]"
      />

      <div className="mb-1.5 flex items-center justify-center gap-2">
        <span className="h-px flex-1 bg-navy/25" />
        <BrandCrestImg
          alt="GMUNC ITB Seal"
          size="sm"
          className="h-[18px] w-[18px] object-contain sm:h-6 sm:w-6"
        />
        <span className="h-px flex-1 bg-navy/25" />
      </div>

      <div className="px-0.5 sm:px-1">
        <p className="mb-0.5 text-[7.5px] tracking-[0.13em] text-ink-muted uppercase sm:text-[9px]">
          Awarded To
        </p>
        <h3 className="mt-0.5 mb-1.5 line-clamp-3 text-balance font-serif text-[14.5px] leading-[1.12] font-semibold text-ink sm:mb-2 sm:line-clamp-2 sm:text-[20px]">
          {award.fullName || 'Delegate Full Name'}
        </h3>
        <div className="mx-auto mb-1.5 inline-block max-w-full border-y border-navy/25 px-2 py-0.5 text-[8px] leading-[1.2] font-semibold tracking-[0.08em] text-navy uppercase text-balance sm:px-3 sm:py-1 sm:text-[9.5px] sm:tracking-[0.1em]">
          {award.awardTitle || 'Award Rank'}
        </div>
        <p className="my-0 line-clamp-2 text-balance font-serif text-[11.5px] leading-[1.2] italic text-ink sm:text-[13.5px]">
          {award.countryOrRole || 'Delegate / Council Role'}
        </p>
        {award.council && (
          <p className="mt-0.5 mb-0 line-clamp-2 text-balance text-[9.5px] leading-tight font-medium text-ink-muted sm:text-[11px]">
            {award.council}
          </p>
        )}
      </div>

      <div>
        <div className="mx-auto mt-1.5 mb-1 h-px w-7 bg-navy/25 sm:mt-2 sm:mb-1.5 sm:w-9" />
        <div className="flex min-h-[24px] items-center justify-center sm:min-h-[29px]">
          <p className="m-0 line-clamp-2 text-balance text-[10px] leading-[1.18] font-semibold text-navy sm:text-[12px]">
            {award.conference || 'MUN Conference'}
          </p>
        </div>
      </div>
    </article>
  );
}
