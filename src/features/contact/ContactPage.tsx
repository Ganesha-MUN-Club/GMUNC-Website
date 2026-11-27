import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';

export function ContactPage() {
  const { settings } = useSiteContent();

  return (
    <section className="bg-white py-16 md:py-24">
      <div className="mx-auto max-w-[760px] px-6">
        <h1 className="mt-0 mb-4 font-serif text-[36px] leading-[1.1] font-medium text-ink md:text-[46px]">
          Contact &amp; Partnerships
        </h1>
        <p className="mb-8 max-w-[60ch] text-[15px] leading-relaxed text-ink-muted">
          GMUNC ITB welcomes corporate sponsorships, diplomatic collaborations, and inquiries from
          prospective ITB delegates. Reach the cabinet directly through our official email or
          campus secretariat channels below.
        </p>

        <dl className="mb-8 divide-y divide-border border-t border-b border-border text-sm">
          <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
            <dt className="font-semibold text-ink">Official Email</dt>
            <dd className="m-0">
              <a
                href={`mailto:${settings.contactEmail}`}
                className="font-medium text-navy transition-colors hover:text-navy-hover hover:underline"
              >
                {settings.contactEmail}
              </a>
            </dd>
          </div>
          <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
            <dt className="font-semibold text-ink">Secretariat</dt>
            <dd className="m-0 text-ink-muted">{settings.secretariatLabel}</dd>
          </div>
          <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
            <dt className="font-semibold text-ink">Instagram</dt>
            <dd className="m-0">
              <a
                href={settings.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-navy transition-colors hover:text-navy-hover hover:underline"
              >
                @gmunc.itb &rarr;
              </a>
            </dd>
          </div>
          <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
            <dt className="font-semibold text-ink">LinkedIn</dt>
            <dd className="m-0">
              <a
                href={settings.socialLinks.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-navy transition-colors hover:text-navy-hover hover:underline"
              >
                GMUNC ITB &rarr;
              </a>
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`mailto:${settings.contactEmail}?subject=Inquiry%20-%20GMUNC%20ITB`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
          >
            <Mail className="h-4 w-4" />
            Email {settings.contactEmail}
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
