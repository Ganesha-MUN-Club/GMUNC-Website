import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImageUp, RotateCcw, Save } from 'lucide-react';
import { compressImageForFirestore, type CompressedImageResult } from '../../lib/imageCompression';
import type { CabinetMediaAsset, SiteSettings } from '../../types/domain';

interface SiteDetailsTabProps {
  settings: SiteSettings;
  onSaveSettings: (next: SiteSettings) => Promise<void>;
  onUploadLocationPhoto: (media: CabinetMediaAsset, draftSettings?: SiteSettings) => Promise<void>;
  onRestoreDefaultLocationPhoto: (draftSettings?: SiteSettings) => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function SiteDetailsTab({
  settings,
  onSaveSettings,
  onUploadLocationPhoto,
  onRestoreDefaultLocationPhoto,
  onNotify
}: SiteDetailsTabProps) {
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<CompressedImageResult | null>(null);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings(draftSettings);
      onNotify('success', 'Site location, secretariat details, and contact channels saved.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to save site settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleLocationPhotoSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProcessingPhoto(true);
    try {
      const compressed = await compressImageForFirestore(file);
      setPendingMedia(compressed);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to compress the selected photo.'
      );
    } finally {
      setProcessingPhoto(false);
    }
  }

  async function handleSaveLocationPhoto() {
    if (!pendingMedia) return;
    setUploadingPhoto(true);
    try {
      await onUploadLocationPhoto(pendingMedia, draftSettings);
      setPendingMedia(null);
      onNotify('success', 'Campus location photograph and current edits saved to Firestore.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to save campus location photograph.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleRestoreDefaultPhoto() {
    setUploadingPhoto(true);
    try {
      await onRestoreDefaultLocationPhoto(draftSettings);
      setPendingMedia(null);
      onNotify('success', 'Restored default ITB Ganesha Campus photograph.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to restore default campus photograph.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  const currentPhotoUrl =
    pendingMedia?.dataUrl ||
    draftSettings.locationPhotoUrl ||
    '/images/itb-ganesha-aerial.jpg';

  return (
    <div className="space-y-6">
      <div className="rounded-[8px] border border-border bg-white p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="m-0 mb-1 font-serif text-2xl font-medium text-ink">
              Location &amp; Secretariat Photo
            </h2>
            <p className="m-0 text-xs text-ink-muted">
              Displayed beside the ITB campus address and secretariat details on the home page.
              Images are automatically compressed to WebP for Firestore Spark Free Tier storage.
            </p>
          </div>
          <button
            type="button"
            disabled={uploadingPhoto}
            onClick={() => void handleRestoreDefaultPhoto()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[6px] border border-border bg-surface px-3 text-xs font-semibold text-ink-muted transition-colors hover:border-navy hover:text-navy disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5 stroke-[1.5]" />
            Restore Default
          </button>
        </div>

        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1.1fr_0.9fr]">
          <div className="aspect-[4/3] overflow-hidden rounded-[6px] border border-border bg-surface">
            <img
              src={currentPhotoUrl}
              alt="Campus location preview"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-3">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[6px] border border-navy/25 bg-surface px-4 text-xs font-semibold text-navy transition-colors hover:border-navy hover:bg-white">
              <ImageUp className="h-4 w-4 stroke-[1.5]" />
              <span>{processingPhoto ? 'Compressing...' : 'Choose New Campus Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleLocationPhotoSelect(e)}
                className="sr-only"
              />
            </label>

            {pendingMedia && (
              <div className="rounded-[6px] border border-navy/20 bg-surface p-3 text-xs text-ink-muted">
                <p className="m-0 font-semibold text-ink">
                  Ready to upload ({pendingMedia.width}&times;{pendingMedia.height}px,{' '}
                  {Math.round(pendingMedia.byteSize / 1024)} KB)
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => void handleSaveLocationPhoto()}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[6px] bg-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-hover disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5 stroke-[1.5]" />
                    {uploadingPhoto ? 'Uploading...' : 'Save Location Photo'}
                  </button>
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => setPendingMedia(null)}
                    className="inline-flex min-h-[38px] cursor-pointer items-center rounded-[6px] border border-border bg-white px-3 text-xs font-medium text-ink-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <form
        onSubmit={(e) => void handleSaveSettings(e)}
        className="rounded-[8px] border border-border bg-white p-6"
      >
        <h2 className="m-0 mb-1 font-serif text-2xl font-medium text-ink">
          Hero, ITB Location &amp; Contact Channels
        </h2>
        <p className="mt-0 mb-5 text-xs text-ink-muted">
          Full university spelling (&ldquo;Institut Teknologi Bandung&rdquo;) is reserved for the
          Location field below. Keep Hero and B2O copy concise with &ldquo;ITB&rdquo;.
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
            <span className="mb-1 block text-xs font-semibold text-ink">
              Secretariat Caption (Under Photo)
            </span>
            <input
              type="text"
              maxLength={240}
              placeholder="Bi-weekly council training"
              value={draftSettings.locationCaption ?? ''}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, locationCaption: e.target.value })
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

          <label className="block">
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

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">
              Home Instagram Gallery Posts
            </span>
            <select
              value={draftSettings.instagramPostLimit ?? 6}
              onChange={(e) =>
                setDraftSettings({
                  ...draftSettings,
                  instagramPostLimit: Number(e.target.value) === 12 ? 12 : 6
                })
              }
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            >
              <option value={6}>6 posts (1 row on desktop)</option>
              <option value={12}>12 posts (2 rows on desktop)</option>
            </select>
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
            <Save className="h-4 w-4 stroke-[1.5]" />
            {savingSettings ? 'Saving...' : 'Save Site Details'}
          </button>
        </div>
      </form>
    </div>
  );
}
