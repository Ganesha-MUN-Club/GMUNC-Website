import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import { MascotPose } from '../../components/ui/MascotPose';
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
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Two-Channel Split Outreach Portal (`/contact`).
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
    <section className="py-12 md:py-16">
      <div className="page-container">
        {/* Editorial Intro */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <span aria-hidden="true" className="mb-3 block h-[2px] w-8 bg-navy" />
            <h1 className="m-0 font-serif text-[38px] leading-[1.06] font-medium text-ink md:text-[50px] md:tracking-[-0.015em]">
              Contact &amp; Partnerships
            </h1>
            <p className="mt-3 mb-0 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
              Partner with GMUNC ITB to sponsor our national and international MUN delegations or
              our flagship conference, <strong className="font-semibold text-ink">ITBMUN</strong>.
              CSR collaborations, speaker invitations, and media inquiries reach our cabinet
              directly via official email and Instagram.
            </p>
          </div>
          <MascotPose pose="working-paper" className="hidden h-24 w-auto shrink-0 sm:block" />
        </div>

        {/* Open Two-Channel Split */}
        <div className="grid grid-cols-1 gap-10 border-t border-navy/18 pt-8 md:grid-cols-2 md:gap-8">
          {/* Channel 1: Official Email -> Direct Gmail Compose */}
          <div className="flex flex-col justify-between border-l-[3px] border-navy pl-5">
            <div className="min-w-0">
              <div className="mb-3 flex items-center gap-2 text-navy">
                <Mail className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                <span className="text-xs font-semibold">Email</span>
              </div>

              <p
                data-contact-handle="email"
                className="m-0 font-serif text-[clamp(20px,4.8vw,28px)] leading-tight font-medium whitespace-nowrap text-ink md:text-[clamp(21px,2.2vw,30px)]"
              >
                {email}
              </p>

              <p className="mt-3 mb-0 max-w-[40ch] text-sm leading-relaxed text-ink-muted">
                Formal proposals, sponsorship decks, invitations, and official documents.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
              >
                Compose in Gmail
                <ArrowUpRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => void handleCopy('email', email)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[6px] border border-border bg-white px-4 text-xs font-semibold text-ink transition-colors hover:border-navy hover:text-navy"
              >
                {copiedField === 'email' ? (
                  <Check className="h-4 w-4 stroke-[1.5] text-navy" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                )}
                {copiedField === 'email' ? 'Copied' : 'Copy address'}
              </button>

              <a
                href={mailtoUrl}
                className="inline-flex min-h-[44px] items-center px-1 text-xs font-medium text-ink-muted underline underline-offset-4 transition-colors hover:text-navy"
              >
                Other mail app
              </a>
            </div>
          </div>

          {/* Channel 2: Instagram -> Direct DM */}
          <div className="flex flex-col justify-between border-l-[3px] border-navy pl-5">
            <div className="min-w-0">
              <div className="mb-3 flex items-center gap-2 text-navy">
                <InstagramOutlineIcon />
                <span className="text-xs font-semibold">Instagram</span>
              </div>

              <p
                data-contact-handle="instagram"
                className="m-0 font-serif text-[clamp(20px,4.8vw,28px)] leading-tight font-medium whitespace-nowrap text-ink md:text-[clamp(21px,2.2vw,30px)]"
              >
                @{igHandle}
              </p>

              <p className="mt-3 mb-0 max-w-[40ch] text-sm leading-relaxed text-ink-muted">
                Quick questions, event collaborations, and media partnerships.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={igDmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
              >
                Send a DM
                <ArrowUpRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => void handleCopy('ig', `@${igHandle}`)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[6px] border border-border bg-white px-4 text-xs font-semibold text-ink transition-colors hover:border-navy hover:text-navy"
              >
                {copiedField === 'ig' ? (
                  <Check className="h-4 w-4 stroke-[1.5] text-navy" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                )}
                {copiedField === 'ig' ? 'Copied' : 'Copy handle'}
              </button>

              <a
                href={igProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center px-1 text-xs font-medium text-ink-muted underline underline-offset-4 transition-colors hover:text-navy"
              >
                View profile
              </a>
            </div>
          </div>
        </div>

        {/* Secondary Channels Strip */}
        <div className="mt-10 flex flex-col gap-6 border-t border-navy/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <dl className="m-0 grid flex-1 grid-cols-1 gap-4 text-sm sm:grid-cols-2 sm:gap-8">
            <div className="flex items-center justify-between gap-4">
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

            <div className="flex items-center justify-between gap-4">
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

          <img
            src="/brand/gmunc-alt-logo.webp"
            alt=""
            aria-hidden="true"
            width={320}
            height={273}
            loading="lazy"
            decoding="async"
            className="hidden h-8 w-auto shrink-0 object-contain opacity-80 select-none sm:block"
          />
        </div>
      </div>
    </section>
  );
}
