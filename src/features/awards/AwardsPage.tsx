import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';

export function AwardsPage() {
  const { settings } = useSiteContent();

  return (
    <section className="bg-white py-16 md:py-24">
      <div className="mx-auto max-w-[760px] px-6">
        <h1 className="mt-0 mb-4 font-serif text-[36px] leading-[1.1] font-medium text-ink md:text-[46px]">
          Delegation Honours Archive
        </h1>
        <p className="mb-8 max-w-[60ch] text-[15px] leading-relaxed text-ink-muted">
          The full searchable archive of GMUNC ITB national and international Model United Nations
          certificates is currently being compiled. Recent delegation honours are featured on the
          home page carousel, and verified award records can also be followed through our official
          social dispatches.
        </p>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-7">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
          >
            Back to Home &rarr;
          </Link>
          <a
            href={settings.socialLinks.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-navy hover:text-navy"
          >
            @gmunc.itb &rarr;
          </a>
        </div>
      </div>
    </section>
  );
}
