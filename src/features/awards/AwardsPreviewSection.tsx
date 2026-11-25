import { Link } from 'react-router-dom';
import type { Award } from '../../types/domain';
import { AwardCertificateCard } from './AwardCertificateCard';

interface AwardsPreviewSectionProps {
  awards: Award[];
}

export function AwardsPreviewSection({ awards }: AwardsPreviewSectionProps) {
  return (
    <section id="awards" className="border-b border-border bg-surface py-[54px] md:py-[72px]">
      <div className="mx-auto max-w-[1220px] px-6">
        <div className="mx-auto mb-9 max-w-[60ch] text-center">
          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-navy uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-navy" />
            Conference Track Record
          </span>
          <h2 className="mt-2 mb-2.5 font-serif text-[34px] font-medium text-ink md:text-[40px]">
            Delegation Honours
          </h2>
          <p className="m-0 text-ink-muted">
            Standardized institutional MUN award certificates generated directly from delegation
            records.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-[22px] md:grid-cols-2 lg:grid-cols-3">
          {awards.map((award) => (
            <AwardCertificateCard key={award.id} award={award} />
          ))}
        </div>

        <div className="mt-9 flex justify-center">
          <Link
            to="/awards"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-border bg-white px-5 text-sm font-semibold text-ink transition hover:border-navy hover:text-navy"
          >
            View All Award Certificates &rarr;
          </Link>
        </div>
      </div>
    </section>
  );
}
