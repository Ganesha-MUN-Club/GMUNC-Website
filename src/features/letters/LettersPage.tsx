import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';

export function LettersPage() {
  const { settings } = useSiteContent();

  return (
    <section className="bg-white py-16 md:py-24">
      <div className="mx-auto max-w-[760px] px-6">
        <h1 className="mt-0 mb-4 font-serif text-[36px] leading-[1.1] font-medium text-ink md:text-[46px]">
          Official Letter Requests
        </h1>
        <p className="mb-8 max-w-[60ch] text-[15px] leading-relaxed text-ink-muted">
          Active GMUNC ITB members can request delegation assignment letters, active membership
          certificates, and academic dispensation documents through the Club Secretary. Include your
          full name, NIM, requested letter type, and conference details in your message.
        </p>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-7">
          <a
            href={`mailto:${settings.contactEmail}?subject=Official%20Letter%20Request%20-%20GMUNC%20ITB`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
          >
            <Mail className="h-4 w-4" />
            Request via {settings.contactEmail}
          </a>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-navy hover:text-navy"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}
