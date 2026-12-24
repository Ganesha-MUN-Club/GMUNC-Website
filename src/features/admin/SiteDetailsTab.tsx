import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import type { SiteSettings } from '../../types/domain';

interface SiteDetailsTabProps {
  settings: SiteSettings;
  onSaveSettings: (next: SiteSettings) => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function SiteDetailsTab({
  settings,
  onSaveSettings,
  onNotify
}: SiteDetailsTabProps) {
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings(draftSettings);
      onNotify('success', 'Site location, contact channels, and social links saved.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to save site settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => void handleSaveSettings(e)}
        className="rounded-[8px] border border-border bg-white p-6"
      >
        <h2 className="m-0 mb-1 font-serif text-2xl font-medium text-ink">
          Hero, ITB Location &amp; Contact Channels
        </h2>
        <p className="mt-0 mb-5 text-xs text-ink-muted">
          Full university spelling (&ldquo;Institut Teknologi Bandung&rdquo;) is reserved for the
          Location field below; keep Hero and B2O copy concise with &ldquo;ITB&rdquo;.
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">Hero Title</span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.heroTitle}
              onChange={(e) => setDraftSettings({ ...draftSettings, heroTitle: e.target.value })}
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">Hero Subtitle</span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.heroSubtitle}
              onChange={(e) => setDraftSettings({ ...draftSettings, heroSubtitle: e.target.value })}
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">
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
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">
              Campus Location Label
            </span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.locationName}
              onChange={(e) => setDraftSettings({ ...draftSettings, locationName: e.target.value })}
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-ink">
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
              className="w-full rounded-[6px] border border-border bg-surface p-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">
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
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">Coordinates</span>
            <input
              type="text"
              required
              maxLength={200}
              value={draftSettings.locationCoordinates}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, locationCoordinates: e.target.value })
              }
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink tabular-nums focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">Google Maps URL</span>
            <input
              type="url"
              required
              maxLength={1000}
              value={draftSettings.locationMapUrl}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, locationMapUrl: e.target.value })
              }
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">Public Contact Email</span>
            <input
              type="email"
              required
              maxLength={200}
              value={draftSettings.contactEmail}
              onChange={(e) => setDraftSettings({ ...draftSettings, contactEmail: e.target.value })}
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">Instagram URL</span>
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
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">LinkedIn URL</span>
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
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-ink">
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
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-ink">
              B2O Partnership Summary
            </span>
            <textarea
              rows={2}
              required
              maxLength={1500}
              value={draftSettings.b2oSummary}
              onChange={(e) => setDraftSettings({ ...draftSettings, b2oSummary: e.target.value })}
              className="w-full rounded-[6px] border border-border bg-surface p-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[6px] bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingSettings ? 'Saving...' : 'Save Site Details'}
          </button>
        </div>
      </form>
    </div>
  );
}
