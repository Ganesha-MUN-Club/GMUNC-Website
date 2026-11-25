import { useState } from 'react';
import { ChevronDown, ExternalLink, Mail } from 'lucide-react';
import { getFaqItems, getSiteSettings } from '../../lib/contentRepo';

export function ContactPage() {
  const settings = getSiteSettings();
  const faqs = getFaqItems();
  const [openFaq, setOpenFaq] = useState<string | null>(faqs[0]?.id ?? null);

  return (
    <div className="bg-white">
      {/* B2O Partnerships & Direct Contact */}
      <section id="partners" className="border-b border-border bg-surface py-14">
        <div className="mx-auto grid max-w-[1220px] grid-cols-1 gap-10 px-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-navy uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-navy" />
              B2O &amp; Institutional Inquiries
            </span>
            <h1 className="mt-2 mb-3 font-serif text-[36px] leading-tight font-medium text-ink md:text-[44px]">
              Contact &amp; Partnerships
            </h1>
            <p className="mb-6 max-w-[58ch] text-ink-muted">{settings.b2oSummary}</p>
            <div className="flex flex-wrap gap-3">
              <a
                href={`mailto:${settings.contactEmail}?subject=Partnership%20Inquiry%20-%20GMUNC%20ITB`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover"
              >
                <Mail className="h-4 w-4" />
                Email {settings.contactEmail}
              </a>
              <a
                href={settings.socialLinks.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-border bg-white px-5 text-sm font-semibold text-ink transition hover:border-navy hover:text-navy"
              >
                LinkedIn <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-6">
            <h2 className="mb-3 font-serif text-2xl font-medium text-ink">Direct Channels</h2>
            <dl className="space-y-3 text-sm">
              <div className="border-b border-surface-alt pb-2.5">
                <dt className="text-xs font-bold tracking-wider text-ink-muted uppercase">
                  Official Club Email
                </dt>
                <dd className="mt-0.5 font-semibold text-navy">{settings.contactEmail}</dd>
              </div>
              <div className="border-b border-surface-alt pb-2.5">
                <dt className="text-xs font-bold tracking-wider text-ink-muted uppercase">
                  Secretariat Location
                </dt>
                <dd className="mt-0.5 text-ink">{settings.secretariatLabel}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wider text-ink-muted uppercase">
                  Social Channels
                </dt>
                <dd className="mt-1 flex gap-4 font-medium text-navy">
                  <a href={settings.socialLinks.instagram} target="_blank" rel="noreferrer">
                    Instagram &rarr;
                  </a>
                  <a href={settings.socialLinks.linkedin} target="_blank" rel="noreferrer">
                    LinkedIn &rarr;
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Beginner MUN FAQ (Sanctuary Pillar) */}
      <section id="faq" className="border-b border-border py-14">
        <div className="mx-auto max-w-[920px] px-6">
          <div className="mb-8 text-center">
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-navy uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-navy" />
              Pillar 01 &middot; Sanctuary
            </span>
            <h2 className="mt-2 font-serif text-3xl font-medium text-ink md:text-4xl">
              Frequently Asked Questions for Freshmen
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq) => {
              const isOpen = openFaq === faq.id;
              return (
                <div key={faq.id} className="rounded-xl border border-border bg-white">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-[15px] font-semibold text-ink"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-navy transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-surface-alt px-5 py-3.5 text-sm text-ink-muted">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Member External Gateway */}
      <section id="members" className="bg-surface py-14">
        <div className="mx-auto max-w-[1220px] px-6">
          <div className="mb-7">
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-navy uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-navy" />
              Active Members
            </span>
            <h2 className="mt-2 font-serif text-3xl font-medium text-ink">
              Member Resource Gateway
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {settings.memberGatewayLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col justify-between rounded-xl border border-border bg-white p-5 transition hover:-translate-y-0.5 hover:border-navy"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="m-0 text-base font-bold text-navy">{link.label}</h3>
                    <ExternalLink className="h-4 w-4 text-ink-muted" />
                  </div>
                  <p className="m-0 text-sm text-ink-muted">{link.description}</p>
                </div>
                <span className="mt-4 text-xs font-semibold text-navy">Open workspace &rarr;</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
