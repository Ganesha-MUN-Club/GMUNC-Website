import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImageUp, RotateCcw, Save } from 'lucide-react';
import { compressImageForFirestore, type CompressedImageResult } from '../../lib/imageCompression';
import type { CabinetMediaAsset, CabinetProfile } from '../../types/domain';

interface AdministrationEditorTabProps {
  profile: CabinetProfile;
  onSaveProfile: (next: CabinetProfile) => Promise<void>;
  onUploadPhoto: (media: CabinetMediaAsset) => Promise<void>;
  onRestoreDefaultPhoto: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function AdministrationEditorTab({
  profile,
  onSaveProfile,
  onUploadPhoto,
  onRestoreDefaultPhoto,
  onNotify
}: AdministrationEditorTabProps) {
  const [draft, setDraft] = useState<CabinetProfile>(profile);
  const [savingProfile, setSavingProfile] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<CompressedImageResult | null>(null);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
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

  async function handleSaveCompressedPhoto() {
    if (!pendingMedia) return;
    setUploadingPhoto(true);
    try {
      await onUploadPhoto(pendingMedia);
      setPendingMedia(null);
      onNotify(
        'success',
        'Administration cabinet photograph updated in Firestore (Spark Free Tier).'
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to save cabinet photograph.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleRestoreDefault() {
    setUploadingPhoto(true);
    try {
      await onRestoreDefaultPhoto();
      setPendingMedia(null);
      onNotify('success', 'Restored default repository cabinet photograph.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to restore default photograph.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmitProfile(event: FormEvent) {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await onSaveProfile(draft);
      onNotify('success', 'Administration text and pillars saved to Firestore.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to save administration details.'
      );
    } finally {
      setSavingProfile(false);
    }
  }

  const previewSrc = pendingMedia ? pendingMedia.dataUrl : draft.groupPhotoUrl;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.05fr]">
      {/* Photo Manager */}
      <div className="rounded-2xl border border-border bg-white p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="m-0 font-serif text-2xl font-medium text-ink">
              Cabinet Group Photograph
            </h2>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              Automatically resized &amp; WebP-compressed in your browser (&lt;= 480 KB) for
              zero-cost Cloud Firestore Spark storage.
            </p>
          </div>
          {pendingMedia && (
            <span className="shrink-0 rounded-full bg-navy px-2.5 py-1 text-[11px] font-bold text-cream tabular-nums">
              {Math.round(pendingMedia.byteSize / 1024)} KB Ready
            </span>
          )}
        </div>

        <div className="mb-4 aspect-[4/3] overflow-hidden rounded-xl border border-border bg-surface">
          <img
            src={previewSrc}
            alt="Administration cabinet preview"
            className="h-full w-full object-cover object-[center_22%]"
          />
        </div>

        {pendingMedia && (
          <div className="mb-4 rounded-xl border border-navy/25 bg-surface p-3.5 text-xs text-ink">
            <p className="m-0 font-semibold text-navy">
              Compressed Preview ({pendingMedia.width}&times;{pendingMedia.height}px &middot;{' '}
              {Math.round(pendingMedia.byteSize / 1024)} KB &middot; {pendingMedia.mimeType})
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => void handleSaveCompressedPhoto()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-navy px-4 text-xs font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {uploadingPhoto ? 'Uploading...' : 'Publish Photo Live'}
              </button>
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => setPendingMedia(null)}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-border bg-white px-3.5 text-xs font-semibold text-ink hover:border-navy"
              >
                Discard Selection
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] bg-navy px-4 text-xs font-semibold text-white transition hover:bg-navy-hover">
            <ImageUp className="h-4 w-4" />
            <span>{processingPhoto ? 'Compressing...' : 'Choose New Cabinet Photo'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileSelect(e)}
              disabled={processingPhoto || uploadingPhoto}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            disabled={uploadingPhoto}
            onClick={() => void handleRestoreDefault()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-border bg-white px-4 text-xs font-semibold text-ink transition hover:border-navy hover:text-navy disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Repo Photo
          </button>
        </div>
      </div>

      {/* Text & Pillars Form */}
      <form
        onSubmit={(e) => void handleSubmitProfile(e)}
        className="rounded-2xl border border-border bg-white p-6"
      >
        <h2 className="m-0 mb-1 font-serif text-2xl font-medium text-ink">
          Tenure Details &amp; Core Pillars
        </h2>
        <p className="mt-0 mb-5 text-xs text-ink-muted">
          Shown immediately below the Hero section on the home page. Use &ldquo;ITB&rdquo; rather
          than the full university name.
        </p>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Tenure Label
            </span>
            <input
              type="text"
              required
              maxLength={100}
              value={draft.tenureLabel}
              onChange={(e) => setDraft({ ...draft, tenureLabel: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Headline
            </span>
            <input
              type="text"
              required
              maxLength={200}
              value={draft.headline}
              onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Administration Summary
            </span>
            <textarea
              rows={3}
              required
              maxLength={1500}
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
              className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <div className="border-t border-surface-alt pt-4">
            <span className="mb-2.5 block text-xs font-bold tracking-wider text-ink-muted uppercase">
              Three Administration Pillars
            </span>
            <div className="space-y-3">
              {draft.pillars.map((pillar, idx) => (
                <div key={pillar.number} className="rounded-xl border border-border bg-surface p-3.5">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="rounded bg-navy px-2 py-0.5 text-[11px] font-bold text-cream">
                      {pillar.number}
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      aria-label={`Pillar ${pillar.number} title`}
                      value={pillar.title}
                      onChange={(e) => {
                        const nextPillars = draft.pillars.map((p, i) =>
                          i === idx ? { ...p, title: e.target.value } : p
                        );
                        setDraft({ ...draft, pillars: nextPillars });
                      }}
                      className="min-h-[38px] flex-1 rounded-lg border border-border bg-white px-2.5 text-sm font-semibold text-ink focus:border-navy focus:outline-2 focus:outline-navy/25"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    maxLength={400}
                    aria-label={`Pillar ${pillar.number} description`}
                    value={pillar.description}
                    onChange={(e) => {
                      const nextPillars = draft.pillars.map((p, i) =>
                        i === idx ? { ...p, description: e.target.value } : p
                      );
                      setDraft({ ...draft, pillars: nextPillars });
                    }}
                    className="w-full rounded-lg border border-border bg-white p-2.5 text-xs text-ink focus:border-navy focus:outline-2 focus:outline-navy/25"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Administration Details'}
          </button>
        </div>
      </form>
    </div>
  );
}
