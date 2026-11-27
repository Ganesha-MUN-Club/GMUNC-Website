import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import type { FaqItem, SiteSettings } from '../../types/domain';

interface SiteDetailsTabProps {
  settings: SiteSettings;
  faqs: FaqItem[];
  onSaveSettings: (next: SiteSettings) => Promise<void>;
  onSaveFaqs: (next: FaqItem[]) => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function SiteDetailsTab({
  settings,
  faqs,
  onSaveSettings,
  onSaveFaqs,
  onNotify
}: SiteDetailsTabProps) {
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [draftFaqs, setDraftFaqs] = useState<FaqItem[]>(faqs);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingFaqs, setSavingFaqs] = useState(false);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    setDraftFaqs(faqs);
  }, [faqs]);

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings(draftSettings);
      onNotify('success', 'Site location, contact channels, and Member Gateway saved.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to save site settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSaveFaqs(event: FormEvent) {
    event.preventDefault();
    setSavingFaqs(true);
    try {
      await onSaveFaqs(draftFaqs);
      onNotify('success', 'Beginner MUN FAQ entries saved to Firestore.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save FAQs.');
    } finally {
      setSavingFaqs(false);
    }
  }

  function addGatewayLink() {
    if (draftSettings.memberGatewayLinks.length >= 12) return;
    setDraftSettings({
      ...draftSettings,
      memberGatewayLinks: [
        ...draftSettings.memberGatewayLinks,
        {
          id: `link-${Date.now().toString(36)}`,
          label: 'New Resource',
          url: 'https://',
          description: ''
        }
      ]
    });
  }

  function addFaqItem() {
    setDraftFaqs([
      ...draftFaqs,
      {
        id: `faq-${Date.now().toString(36)}`,
        question: '',
        answer: ''
      }
    ]);
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => void handleSaveSettings(e)}
        className="rounded-2xl border border-border bg-white p-6"
      >
        <h2 className="m-0 mb-1 font-serif text-2xl font-medium text-ink">
          Hero, ITB Location, B2O &amp; Member Gateway
        </h2>
        <p className="mt-0 mb-5 text-xs text-ink-muted">
          Full university spelling (&ldquo;Institut Teknologi Bandung&rdquo;) is reserved for the
          Location field below; keep Hero and B2O copy concise with &ldquo;ITB&rdquo;.
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Hero Title
            </span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.heroTitle}
              onChange={(e) => setDraftSettings({ ...draftSettings, heroTitle: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Hero Subtitle
            </span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.heroSubtitle}
              onChange={(e) => setDraftSettings({ ...draftSettings, heroSubtitle: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Location University Full Name
            </span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.universityFullName}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, universityFullName: e.target.value })
              }
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Campus Location Label
            </span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.locationName}
              onChange={(e) => setDraftSettings({ ...draftSettings, locationName: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Location Address &amp; Description
            </span>
            <textarea
              rows={2}
              required
              maxLength={1500}
              value={draftSettings.locationAddress}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, locationAddress: e.target.value })
              }
              className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Secretariat Room Label
            </span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.secretariatLabel}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, secretariatLabel: e.target.value })
              }
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Coordinates
            </span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.locationCoordinates}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, locationCoordinates: e.target.value })
              }
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink tabular-nums focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Google Maps URL
            </span>
            <input
              type="url"
              required
              maxLength={1000}
              value={draftSettings.locationMapUrl}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, locationMapUrl: e.target.value })
              }
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Public Contact Email
            </span>
            <input
              type="email"
              required
              maxLength={200}
              value={draftSettings.contactEmail}
              onChange={(e) => setDraftSettings({ ...draftSettings, contactEmail: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Instagram URL
            </span>
            <input
              type="url"
              required
              maxLength={500}
              value={draftSettings.socialLinks.instagram}
              onChange={(e) =>
                setDraftSettings({
                  ...draftSettings,
                  socialLinks: { ...draftSettings.socialLinks, instagram: e.target.value }
                })
              }
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              LinkedIn URL
            </span>
            <input
              type="url"
              required
              maxLength={500}
              value={draftSettings.socialLinks.linkedin}
              onChange={(e) =>
                setDraftSettings({
                  ...draftSettings,
                  socialLinks: { ...draftSettings.socialLinks, linkedin: e.target.value }
                })
              }
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Instagram Behold JSON Feed URL
            </span>
            <input
              type="url"
              maxLength={300}
              placeholder="https://feeds.behold.so/..."
              value={draftSettings.instagramFeedUrl ?? ''}
              onChange={(e) =>
                setDraftSettings({
                  ...draftSettings,
                  instagramFeedUrl: e.target.value
                })
              }
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              B2O Partnership Summary
            </span>
            <textarea
              rows={2}
              required
              maxLength={1500}
              value={draftSettings.b2oSummary}
              onChange={(e) => setDraftSettings({ ...draftSettings, b2oSummary: e.target.value })}
              className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>
        </div>

        {/* Member Gateway Links */}
        <div className="mt-6 border-t border-surface-alt pt-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-ink-muted uppercase">
              Active Member Gateway Links
            </span>
            <button
              type="button"
              onClick={addGatewayLink}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-navy"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Link
            </button>
          </div>

          <div className="space-y-3">
            {draftSettings.memberGatewayLinks.map((item, idx) => (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-surface p-3 md:grid-cols-[1fr_1.1fr_1.4fr_auto]"
              >
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder="Label"
                  value={item.label}
                  onChange={(e) => {
                    const next = draftSettings.memberGatewayLinks.map((l, i) =>
                      i === idx ? { ...l, label: e.target.value } : l
                    );
                    setDraftSettings({ ...draftSettings, memberGatewayLinks: next });
                  }}
                  className="min-h-[40px] rounded-lg border border-border bg-white px-2.5 text-xs font-semibold text-ink"
                />
                <input
                  type="url"
                  required
                  maxLength={500}
                  placeholder="https://..."
                  value={item.url}
                  onChange={(e) => {
                    const next = draftSettings.memberGatewayLinks.map((l, i) =>
                      i === idx ? { ...l, url: e.target.value } : l
                    );
                    setDraftSettings({ ...draftSettings, memberGatewayLinks: next });
                  }}
                  className="min-h-[40px] rounded-lg border border-border bg-white px-2.5 text-xs text-ink"
                />
                <input
                  type="text"
                  maxLength={300}
                  placeholder="Short description"
                  value={item.description}
                  onChange={(e) => {
                    const next = draftSettings.memberGatewayLinks.map((l, i) =>
                      i === idx ? { ...l, description: e.target.value } : l
                    );
                    setDraftSettings({ ...draftSettings, memberGatewayLinks: next });
                  }}
                  className="min-h-[40px] rounded-lg border border-border bg-white px-2.5 text-xs text-ink"
                />
                <button
                  type="button"
                  aria-label={`Remove ${item.label}`}
                  onClick={() => {
                    const next = draftSettings.memberGatewayLinks.filter((_, i) => i !== idx);
                    setDraftSettings({ ...draftSettings, memberGatewayLinks: next });
                  }}
                  className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-border bg-white text-red-700 hover:border-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingSettings ? 'Saving...' : 'Save Site Details & Links'}
          </button>
        </div>
      </form>

      {/* Beginner FAQs */}
      <form
        onSubmit={(e) => void handleSaveFaqs(e)}
        className="rounded-2xl border border-border bg-white p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="m-0 font-serif text-xl font-medium text-ink">
              Beginner MUN FAQs (/contact#faq)
            </h3>
            <p className="mt-0.5 mb-0 text-xs text-ink-muted">
              Supports the Sanctuary pillar for incoming ITB freshmen.
            </p>
          </div>
          <button
            type="button"
            onClick={addFaqItem}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-navy"
          >
            <Plus className="h-3.5 w-3.5" />
            Add FAQ
          </button>
        </div>

        <div className="space-y-3">
          {draftFaqs.map((faq, idx) => (
            <div key={faq.id} className="rounded-xl border border-border bg-surface p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <input
                  type="text"
                  required
                  maxLength={300}
                  placeholder="Question..."
                  value={faq.question}
                  onChange={(e) => {
                    const next = draftFaqs.map((item, i) =>
                      i === idx ? { ...item, question: e.target.value } : item
                    );
                    setDraftFaqs(next);
                  }}
                  className="min-h-[40px] flex-1 rounded-lg border border-border bg-white px-3 text-sm font-semibold text-ink"
                />
                <button
                  type="button"
                  aria-label="Remove FAQ"
                  onClick={() => setDraftFaqs(draftFaqs.filter((_, i) => i !== idx))}
                  className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-border bg-white text-red-700 hover:border-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                required
                maxLength={2000}
                placeholder="Answer..."
                value={faq.answer}
                onChange={(e) => {
                  const next = draftFaqs.map((item, i) =>
                    i === idx ? { ...item, answer: e.target.value } : item
                  );
                  setDraftFaqs(next);
                }}
                className="w-full rounded-lg border border-border bg-white p-2.5 text-xs text-ink"
              />
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={savingFaqs}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingFaqs ? 'Saving...' : 'Save FAQ Items'}
          </button>
        </div>
      </form>
    </div>
  );
}
