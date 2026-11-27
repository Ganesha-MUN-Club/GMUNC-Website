import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  buildGmailComposeUrl,
  buildInstagramDmUrl,
  buildInstagramProfileUrl,
  buildMailtoUrl,
  DEFAULT_CLUB_EMAIL,
  extractInstagramHandle
} from '../../lib/contactLinks';

function InstagramOutlineIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Option A Two-Channel Split Outreach Portal (`/contact`).
 * Displays full destination credentials on 1 line before redirecting visitors to Gmail or Instagram DM.
 */
export function ContactPage() {
  const { settings } = useSiteContent();
  const [copiedField, setCopiedField] = useState<'email' | 'ig' | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const email = settings.contactEmail.trim() || DEFAULT_CLUB_EMAIL;
  const igHandle = extractInstagramHandle(settings.socialLinks.instagram);
  const gmailComposeUrl = buildGmailComposeUrl(email);
  const mailtoUrl = buildMailtoUrl(email);
  const igDmUrl = buildInstagramDmUrl(igHandle);
  const igProfileUrl = buildInstagramProfileUrl(igHandle);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopy(field: 'email' | 'ig', value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard API may be unavailable on non-HTTPS previews; visual state still confirms click.
    }
    setCopiedField(field);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1600);
  }

  return (
    <section className="bg-white py-12 md:py-16">
      <div className="mx-auto max-w-[1080px] px-4 sm:px-6">
        {/* Editorial Intro */}
        <div className="mb-8 border-b border-border pb-6">
          <h1 className="m-0 font-serif text-[34px] leading-[1.08] font-medium text-ink md:text-[44px]">
            Contact &amp; Partnerships
          </h1>
          <p className="mt-2.5 mb-0 max-w-[58ch] text-sm leading-relaxed text-ink-muted">
            Collaborations, sponsorships, speaker invitations, and media inquiries reach the GMUNC
            ITB cabinet directly through our official email and Instagram.
          </p>
        </div>

        {/* Option A: Two-Channel Hairline Split */}
        <div className="grid grid-cols-1 gap-px border border-border bg-border md:grid-cols-2">
          {/* Panel 1: Official Email -> Direct Gmail Compose */}
          <div className="flex flex-col justify-between bg-white p-5 sm:p-7 lg:p-9">
            <div className="min-w-0">
              <div className="mb-4 flex items-center gap-2.5 text-navy">
                <Mail className="h-5 w-5" aria-hidden="true" />
                <span className="text-xs font-semibold tracking-[0.12em] uppercase">Email</span>
              </div>

              <p
                data-contact-handle="email"
                className="m-0 font-serif text-[clamp(17px,4.5vw,25px)] leading-tight font-medium tracking-[-0.01em] whitespace-nowrap text-ink md:text-[clamp(18px,2.05vw,27px)]"
              >
                {email}
              </p>

              <p className="mt-3 mb-0 max-w-[40ch] text-sm leading-relaxed text-ink-muted">
                Formal proposals, sponsorship decks, invitations, and official documents.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
              >
                Compose in Gmail
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => void handleCopy('email', email)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-white px-3.5 text-xs font-semibold text-ink transition-colors hover:border-navy hover:text-navy"
              >
                {copiedField === 'email' ? (
                  <Check className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedField === 'email' ? 'Copied' : 'Copy address'}
              </button>

              <a
                href={mailtoUrl}
                className="px-1 text-xs font-medium text-ink-muted underline underline-offset-4 transition-colors hover:text-navy"
              >
                Other mail app
              </a>
            </div>
          </div>

          {/* Panel 2: Instagram -> Direct DM */}
          <div className="flex flex-col justify-between bg-white p-5 sm:p-7 lg:p-9">
            <div className="min-w-0">
              <div className="mb-4 flex items-center gap-2.5 text-navy">
                <InstagramOutlineIcon />
                <span className="text-xs font-semibold tracking-[0.12em] uppercase">Instagram</span>
              </div>

              <p
                data-contact-handle="instagram"
                className="m-0 font-serif text-[clamp(17px,4.5vw,25px)] leading-tight font-medium tracking-[-0.01em] whitespace-nowrap text-ink md:text-[clamp(18px,2.05vw,27px)]"
              >
                @{igHandle}
              </p>

              <p className="mt-3 mb-0 max-w-[40ch] text-sm leading-relaxed text-ink-muted">
                Quick questions, event collaborations, and media partnerships.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <a
                href={igDmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
              >
                Send a DM
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => void handleCopy('ig', `@${igHandle}`)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-white px-3.5 text-xs font-semibold text-ink transition-colors hover:border-navy hover:text-navy"
              >
                {copiedField === 'ig' ? (
                  <Check className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedField === 'ig' ? 'Copied' : 'Copy handle'}
              </button>

              <a
                href={igProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-1 text-xs font-medium text-ink-muted underline underline-offset-4 transition-colors hover:text-navy"
              >
                View profile
              </a>
            </div>
          </div>
        </div>

        {/* Secondary Channels Strip */}
        <dl className="mt-10 grid grid-cols-1 divide-y divide-border border-t border-b border-border text-sm md:grid-cols-2 md:divide-x md:divide-y-0">
          <div className="flex items-center justify-between gap-4 py-3.5 md:pr-6">
            <dt className="font-semibold text-ink">Secretariat</dt>
            <dd className="m-0 text-right">
              <a
                href={settings.locationMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink-muted transition-colors hover:text-navy hover:underline"
              >
                {settings.secretariatLabel} &rarr;
              </a>
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5 md:pl-6">
            <dt className="font-semibold text-ink">LinkedIn</dt>
            <dd className="m-0 text-right">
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
      </div>
    </section>
  );
}
