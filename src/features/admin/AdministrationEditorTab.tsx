import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImageUp, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { compressImageForFirestore, type CompressedImageResult } from '../../lib/imageCompression';
import type { CabinetMediaAsset, CabinetProfile, PastCabinetEntry } from '../../types/domain';

interface AdministrationEditorTabProps {
  profile: CabinetProfile;
  onSaveProfile: (next: CabinetProfile) => Promise<void>;
  onUploadPhoto: (media: CabinetMediaAsset, draftProfile?: CabinetProfile) => Promise<void>;
  onUploadPastCabinetPhoto: (
    cabinetId: string,
    media: CabinetMediaAsset,
    draftProfile?: CabinetProfile
  ) => Promise<void>;
  onRestoreDefaultPhoto: (draftProfile?: CabinetProfile) => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function AdministrationEditorTab({
  profile,
  onSaveProfile,
  onUploadPhoto,
  onUploadPastCabinetPhoto,
  onRestoreDefaultPhoto,
  onNotify
}: AdministrationEditorTabProps) {
  const [draft, setDraft] = useState<CabinetProfile>(profile);
  const [savingProfile, setSavingProfile] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingPastId, setUploadingPastId] = useState<string | null>(null);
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
      await onUploadPhoto(pendingMedia, draft);
      setPendingMedia(null);
      onNotify(
        'success',
        'Administration cabinet photograph and current edits saved to Firestore.'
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
      await onRestoreDefaultPhoto(draft);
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

  async function handlePastPhotoSelect(cabinetId: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingPastId(cabinetId);
    try {
      const compressed = await compressImageForFirestore(file);
      await onUploadPastCabinetPhoto(cabinetId, compressed, draft);
      onNotify('success', 'Previous cabinet photograph and edits saved to Firestore.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to upload previous cabinet photo.'
      );
    } finally {
      setUploadingPastId(null);
    }
  }

  function handleAddPastCabinet() {
    const existing = draft.pastCabinets ?? [];
    if (existing.length >= 10) return;
    const nextEntry: PastCabinetEntry = {
      id: `cabinet_past_${Date.now().toString(36).slice(-5)}`,
      tenureLabel: '2023 / 2024 Administration',
      headline: 'GMUNC ITB Executive Cabinet',
      summary: '',
      groupPhotoUrl: ''
    };
    setDraft({ ...draft, pastCabinets: [...existing, nextEntry] });
  }

  function handleUpdatePastCabinet(index: number, patch: Partial<PastCabinetEntry>) {
    const nextList = (draft.pastCabinets ?? []).map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    setDraft({ ...draft, pastCabinets: nextList });
  }

  function handleRemovePastCabinet(index: number) {
    const nextList = (draft.pastCabinets ?? []).filter((_, idx) => idx !== index);
    setDraft({ ...draft, pastCabinets: nextList });
  }

  const previewSrc = pendingMedia ? pendingMedia.dataUrl : draft.groupPhotoUrl;

  return (
    <div className="space-y-6">
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.05fr]">
      {/* Photo Manager */}
      <div className="rounded-[8px] border border-border bg-white p-6">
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
            <span className="shrink-0 font-mono text-xs font-semibold text-navy tabular-nums">
              {Math.round(pendingMedia.byteSize / 1024)} KB ready
            </span>
          )}
        </div>

        <div className="mb-4 aspect-[4/3] overflow-hidden rounded-[6px] border border-border bg-surface">
          <img
            src={previewSrc}
            alt="Administration cabinet preview"
            className="h-full w-full object-cover object-[center_22%]"
          />
        </div>

        {pendingMedia && (
          <div className="mb-4 rounded-[6px] border border-navy/25 bg-surface p-3.5 text-xs text-ink">
            <p className="m-0 font-semibold text-navy tabular-nums">
              Compressed Preview ({pendingMedia.width}&times;{pendingMedia.height}px,{' '}
              {Math.round(pendingMedia.byteSize / 1024)} KB, {pendingMedia.mimeType})
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => void handleSaveCompressedPhoto()}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[6px] bg-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-hover disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {uploadingPhoto ? 'Uploading...' : 'Publish Photo Live'}
              </button>
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => setPendingMedia(null)}
                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[6px] border border-border bg-white px-3.5 text-xs font-semibold text-ink hover:border-navy"
              >
                Discard Selection
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[6px] bg-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-hover">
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
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[6px] border border-border bg-white px-4 text-xs font-semibold text-ink transition-colors hover:border-navy hover:text-navy disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Repo Photo
          </button>
        </div>
      </div>

      {/* Text & Pillars Form */}
      <form
        onSubmit={(e) => void handleSubmitProfile(e)}
        className="rounded-[8px] border border-border bg-white p-6"
      >
        <h2 className="m-0 mb-1 font-serif text-2xl font-medium text-ink">
          Current Cabinet Vision, Summary &amp; Values
        </h2>
        <p className="mt-0 mb-5 text-xs text-ink-muted">
          Each cabinet year defines its own vision headline, mission summary, and core values or
          commitments (up to 6). Use &ldquo;ITB&rdquo; rather than the full university name.
        </p>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">Tenure Label</span>
            <input
              type="text"
              required
              maxLength={100}
              value={draft.tenureLabel}
              onChange={(e) => setDraft({ ...draft, tenureLabel: e.target.value })}
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">Headline</span>
            <input
              type="text"
              required
              maxLength={200}
              value={draft.headline}
              onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
              className="min-h-[42px] w-full rounded-[6px] border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">
              Administration Summary
            </span>
            <textarea
              rows={3}
              required
              maxLength={1500}
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
              className="w-full rounded-[6px] border border-border bg-surface p-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
            />
          </label>

          <div className="border-t border-surface-alt pt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">
                Cabinet Commitments &amp; Values (Up to 6)
              </span>
              <button
                type="button"
                disabled={draft.pillars.length >= 6}
                onClick={() => {
                  const nextNum = String(draft.pillars.length + 1).padStart(2, '0');
                  setDraft({
                    ...draft,
                    pillars: [
                      ...draft.pillars,
                      { number: nextNum, title: '', description: '' }
                    ]
                  });
                }}
                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-[5px] border border-navy/25 bg-white px-2.5 text-xs font-semibold text-navy hover:border-navy disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Value
              </button>
            </div>
            <div className="space-y-3">
              {draft.pillars.map((pillar, idx) => (
                <div key={`${pillar.number}-${idx}`} className="rounded-[6px] border border-border bg-surface p-3.5">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-navy tabular-nums">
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
                      className="min-h-[38px] flex-1 rounded-[6px] border border-border bg-white px-2.5 text-sm font-semibold text-ink focus:border-navy focus:outline-2 focus:outline-navy/25"
                    />
                    {draft.pillars.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove value ${pillar.number}`}
                        onClick={() => {
                          const nextPillars = draft.pillars
                            .filter((_, i) => i !== idx)
                            .map((p, i) => ({
                              ...p,
                              number: String(i + 1).padStart(2, '0')
                            }));
                          setDraft({ ...draft, pillars: nextPillars });
                        }}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] border border-border bg-white text-ink-muted hover:border-red-300 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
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
                    className="w-full rounded-[6px] border border-border bg-white p-2.5 text-xs text-ink focus:border-navy focus:outline-2 focus:outline-navy/25"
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
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[6px] bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Administration Details'}
          </button>
        </div>
      </form>
    </div>

    {/* Previous Years' Cabinets Slider Manager */}
    <div className="rounded-[8px] border border-border bg-white p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 font-serif text-2xl font-medium text-ink">
            Previous Years&apos; Cabinets (Slider Archive)
          </h2>
          <p className="mt-1 mb-0 text-xs text-ink-muted">
            Visitors can slide through past cabinets in the Executive Cabinets Archive on the About
            page. Save Administration Details above after adding or editing text.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddPastCabinet}
          disabled={(draft.pastCabinets ?? []).length >= 10}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[6px] border border-navy/30 bg-white px-3.5 text-xs font-semibold text-navy transition-colors hover:border-navy disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Previous Cabinet
        </button>
      </div>

      {(draft.pastCabinets ?? []).length === 0 ? (
        <p className="m-0 text-xs text-ink-muted">No previous cabinets configured yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {(draft.pastCabinets ?? []).map((item, idx) => (
            <div key={item.id} className="rounded-[6px] border border-border bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-navy">{item.id}</span>
                <button
                  type="button"
                  onClick={() => handleRemovePastCabinet(idx)}
                  aria-label={`Remove ${item.tenureLabel}`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] border border-border bg-white text-ink-muted hover:border-red-300 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                <div className="space-y-2">
                  <div className="aspect-[4/3] overflow-hidden rounded-[5px] border border-border bg-white">
                    {item.groupPhotoUrl ? (
                      <img
                        src={item.groupPhotoUrl}
                        alt={item.tenureLabel}
                        className="h-full w-full object-cover object-[center_22%]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-ink-muted">
                        No photo
                      </div>
                    )}
                  </div>
                  <label className="inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1 rounded-[5px] bg-navy px-2 text-[11px] font-semibold text-white hover:bg-navy-hover">
                    <ImageUp className="h-3 w-3" />
                    <span>{uploadingPastId === item.id ? 'Saving...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingPastId === item.id}
                      onChange={(e) => void handlePastPhotoSelect(item.id, e)}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    maxLength={100}
                    value={item.tenureLabel}
                    onChange={(e) => handleUpdatePastCabinet(idx, { tenureLabel: e.target.value })}
                    placeholder="e.g. 2025 / 2026 Administration"
                    className="min-h-[36px] w-full rounded-[5px] border border-border bg-white px-2.5 text-xs font-semibold text-ink focus:border-navy focus:outline-none"
                  />
                  <input
                    type="text"
                    maxLength={200}
                    value={item.headline}
                    onChange={(e) => handleUpdatePastCabinet(idx, { headline: e.target.value })}
                    placeholder="Cabinet headline"
                    className="min-h-[36px] w-full rounded-[5px] border border-border bg-white px-2.5 text-xs text-ink focus:border-navy focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    maxLength={1500}
                    value={item.summary}
                    onChange={(e) => handleUpdatePastCabinet(idx, { summary: e.target.value })}
                    placeholder="Short tenure highlights..."
                    className="w-full rounded-[5px] border border-border bg-white p-2 text-xs text-ink focus:border-navy focus:outline-none"
                  />
                </div>
              </div>

              {/* Per-Tenure Values / Commitments (Optional) */}
              <div className="border-t border-border pt-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-ink-muted">
                    Values / Commitments for This Tenure (Optional)
                  </span>
                  <button
                    type="button"
                    disabled={(item.pillars ?? []).length >= 6}
                    onClick={() => {
                      const existing = item.pillars ?? [];
                      const nextNum = String(existing.length + 1).padStart(2, '0');
                      handleUpdatePastCabinet(idx, {
                        pillars: [...existing, { number: nextNum, title: '', description: '' }]
                      });
                    }}
                    className="inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-[5px] border border-navy/25 bg-white px-2 text-[11px] font-semibold text-navy hover:border-navy disabled:opacity-50"
                  >
                    <Plus className="h-3 w-3" />
                    Add Value
                  </button>
                </div>

                {(item.pillars ?? []).length > 0 && (
                  <div className="space-y-2">
                    {(item.pillars ?? []).map((p, pIdx) => (
                      <div key={`${item.id}-${pIdx}`} className="rounded-[5px] border border-border bg-white p-2.5 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-navy tabular-nums">
                            {p.number}
                          </span>
                          <input
                            type="text"
                            maxLength={80}
                            value={p.title}
                            onChange={(e) => {
                              const next = (item.pillars ?? []).map((entry, i) =>
                                i === pIdx ? { ...entry, title: e.target.value } : entry
                              );
                              handleUpdatePastCabinet(idx, { pillars: next });
                            }}
                            placeholder="Value title"
                            className="min-h-[32px] flex-1 rounded-[4px] border border-border px-2 text-xs font-semibold text-ink focus:border-navy focus:outline-none"
                          />
                          <button
                            type="button"
                            aria-label={`Remove value ${p.number} from ${item.tenureLabel}`}
                            onClick={() => {
                              const next = (item.pillars ?? [])
                                .filter((_, i) => i !== pIdx)
                                .map((entry, i) => ({
                                  ...entry,
                                  number: String(i + 1).padStart(2, '0')
                                }));
                              handleUpdatePastCabinet(idx, { pillars: next });
                            }}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] border border-border text-ink-muted hover:border-red-300 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <input
                          type="text"
                          maxLength={400}
                          value={p.description}
                          onChange={(e) => {
                            const next = (item.pillars ?? []).map((entry, i) =>
                              i === pIdx ? { ...entry, description: e.target.value } : entry
                            );
                            handleUpdatePastCabinet(idx, { pillars: next });
                          }}
                          placeholder="Short description of this value..."
                          className="min-h-[32px] w-full rounded-[4px] border border-border px-2 text-xs text-ink focus:border-navy focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
    </div>
  );
}
