import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  FileSpreadsheet,
  Pencil,
  Search,
  Trash2,
  Upload
} from 'lucide-react';
import { findSimilarAwards } from '../../lib/awardSimilarity';
import {
  downloadAwardsCsv,
  downloadAwardsXlsx,
  parseAwardsFromCsv,
  parseAwardsFromXlsxBytes
} from '../../lib/awardsSpreadsheet';
import { normalizeAwardEventDate } from '../../lib/contentRepo';
import type { Award } from '../../types/domain';
import { AwardBatchImportCard, type BatchReviewRow } from './awards/AwardBatchImportCard';
import { AwardFormCard } from './awards/AwardFormCard';

interface AwardsManagerTabProps {
  awards: Award[];
  onSaveAward: (award: Award) => Promise<Award>;
  onDeleteAward: (awardId: string) => Promise<void>;
  onImportBatch: (items: Award[]) => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

function createEmptyAwardDraft(now: Date): Award {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return {
    id: '',
    fullName: '',
    delegates: [],
    awardTitle: 'Best Delegate',
    countryOrRole: '',
    council: '',
    conference: '',
    year,
    eventDate: `${year}-${month}`,
    orderWeight: 1
  };
}

export function AwardsManagerTab({
  awards,
  onSaveAward,
  onDeleteAward,
  onImportBatch,
  onNotify
}: AwardsManagerTabProps) {
  const [draft, setDraft] = useState<Award>(() => createEmptyAwardDraft(new Date()));
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [pendingDuplicateConfirm, setPendingDuplicateConfirm] = useState(false);
  const [acknowledgedWarningKey, setAcknowledgedWarningKey] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [batchFilename, setBatchFilename] = useState<string>('');
  const [batchRows, setBatchRows] = useState<BatchReviewRow[] | null>(null);
  const [importingBatch, setImportingBatch] = useState(false);

  const similarMatches = useMemo(() => findSimilarAwards(draft, awards), [draft, awards]);
  const draftSignature = `${draft.id}|${draft.fullName}|${draft.awardTitle}|${draft.council}|${draft.conference}|${draft.eventDate}`;
  const hasUnacknowledgedSimilar =
    similarMatches.length > 0 && acknowledgedWarningKey !== draftSignature;

  const visibleAwards = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return awards;
    return awards.filter((a) =>
      `${a.fullName} ${a.awardTitle} ${a.countryOrRole} ${a.council} ${a.conference} ${a.eventDate}`
        .toLowerCase()
        .includes(q)
    );
  }, [awards, search]);

  function startNewAward() {
    setDraft(createEmptyAwardDraft(new Date()));
    setIsEditing(false);
    setPendingDuplicateConfirm(false);
    setAcknowledgedWarningKey(null);
  }

  function startEditAward(item: Award) {
    const normalized = normalizeAwardEventDate(item.eventDate, item.year);
    setDraft({ ...item, eventDate: normalized.eventDate, year: normalized.year });
    setIsEditing(true);
    setConfirmDeleteId(null);
    setPendingDuplicateConfirm(false);
    setAcknowledgedWarningKey(null);
  }

  async function commitDraftSave() {
    setSaving(true);
    try {
      const delegates = draft.fullName
        .split('&')
        .map((s) => s.trim())
        .filter(Boolean);
      const normalized = normalizeAwardEventDate(draft.eventDate, draft.year);

      const saved = await onSaveAward({
        ...draft,
        delegates: delegates.length > 0 ? delegates : [draft.fullName.trim()],
        eventDate: normalized.eventDate,
        year: normalized.year,
        createdAt: draft.createdAt ?? Date.now()
      });

      onNotify(
        'success',
        isEditing
          ? `Updated certificate for ${saved.fullName} in Firebase.`
          : `Published certificate for ${saved.fullName} to Firebase (/awards & Home Page synced).`
      );
      startNewAward();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to save award certificate.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (hasUnacknowledgedSimilar) {
      setPendingDuplicateConfirm(true);
      return;
    }
    await commitDraftSave();
  }

  async function handleConfirmOverridePublish() {
    setAcknowledgedWarningKey(draftSignature);
    setPendingDuplicateConfirm(false);
    await commitDraftSave();
  }

  async function handleConfirmDelete(awardId: string) {
    setDeletingId(awardId);
    try {
      await onDeleteAward(awardId);
      if (draft.id === awardId) {
        startNewAward();
      }
      setConfirmDeleteId(null);
      onNotify('success', 'Award certificate deleted from Firebase.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to delete award certificate.'
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handleImportFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const lowerName = file.name.toLowerCase();
      let parsed: Award[];
      if (lowerName.endsWith('.xlsx')) {
        const buffer = await file.arrayBuffer();
        parsed = await parseAwardsFromXlsxBytes(new Uint8Array(buffer));
      } else if (lowerName.endsWith('.csv')) {
        const text = await file.text();
        parsed = parseAwardsFromCsv(text);
      } else {
        throw new Error('Please choose a valid .csv or .xlsx spreadsheet file.');
      }

      if (parsed.length === 0) {
        throw new Error('No complete award rows were found in this file.');
      }

      const pool = [...awards];
      const reviewRows: BatchReviewRow[] = parsed.map((candidate) => {
        const matches = findSimilarAwards(candidate, pool);
        pool.push(candidate);
        const hasExactDuplicate = matches.some((m) => m.severity === 'exact-duplicate');
        return {
          award: candidate,
          matches,
          selected: !hasExactDuplicate
        };
      });

      setBatchFilename(file.name);
      setBatchRows(reviewRows);
      onNotify(
        'success',
        `Parsed ${reviewRows.length} entries from ${file.name}. Review duplicates below before uploading to Firebase.`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to read spreadsheet import file.'
      );
    }
  }

  function toggleBatchRow(index: number) {
    setBatchRows((prev) =>
      prev
        ? prev.map((row, i) => (i === index ? { ...row, selected: !row.selected } : row))
        : prev
    );
  }

  async function handleUploadSelectedBatch() {
    if (!batchRows) return;
    const selectedAwards = batchRows.filter((r) => r.selected).map((r) => r.award);
    if (selectedAwards.length === 0) {
      onNotify('error', 'Select at least one row to upload to Firebase.');
      return;
    }

    setImportingBatch(true);
    try {
      await onImportBatch(selectedAwards);
      onNotify(
        'success',
        `Uploaded ${selectedAwards.length} award certificates from ${batchFilename} to Firebase Firestore.`
      );
      setBatchRows(null);
      setBatchFilename('');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to upload batch to Firebase.'
      );
    } finally {
      setImportingBatch(false);
    }
  }

  const flaggedBatchCount = batchRows ? batchRows.filter((r) => r.matches.length > 0).length : 0;
  const selectedBatchCount = batchRows ? batchRows.filter((r) => r.selected).length : 0;

  return (
    <div className="space-y-6">
      <AwardFormCard
        draft={draft}
        isEditing={isEditing}
        saving={saving}
        similarMatches={similarMatches}
        pendingDuplicateConfirm={pendingDuplicateConfirm}
        onDraftChange={(next, clearDup) => {
          if (clearDup) setPendingDuplicateConfirm(false);
          setDraft(next);
        }}
        onStartNew={startNewAward}
        onSubmit={(e) => void handleSubmit(e)}
        onConfirmOverridePublish={() => void handleConfirmOverridePublish()}
        onCancelDuplicateConfirm={() => setPendingDuplicateConfirm(false)}
      />

      {batchRows && (
        <AwardBatchImportCard
          batchFilename={batchFilename}
          batchRows={batchRows}
          flaggedBatchCount={flaggedBatchCount}
          selectedBatchCount={selectedBatchCount}
          importingBatch={importingBatch}
          onToggleRow={toggleBatchRow}
          onCancelImport={() => {
            setBatchRows(null);
            setBatchFilename('');
          }}
          onUploadSelected={() => void handleUploadSelectedBatch()}
        />
      )}

      {/* Existing Awards List + Export / Import Controls */}
      <div className="rounded-[8px] border border-border bg-white p-6">
        <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <h3 className="m-0 font-serif text-xl font-medium text-ink">
              Stored Award Certificates ({awards.length})
            </h3>
            <p className="mt-0.5 mb-0 text-xs text-ink-muted">
              Ordered newest-first from Firebase Firestore (matches `/awards` and Home Page
              carousel).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx"
              onChange={(e) => void handleImportFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[6px] border border-border bg-surface px-3 text-xs font-semibold text-navy transition-colors hover:border-navy"
            >
              <Upload className="h-3.5 w-3.5" />
              Import .CSV / .XLSX
            </button>

            <button
              type="button"
              disabled={awards.length === 0}
              onClick={() => downloadAwardsCsv(awards)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[6px] border border-border bg-white px-3 text-xs font-semibold text-ink transition-colors hover:border-navy hover:text-navy disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              Export .CSV
            </button>

            <button
              type="button"
              disabled={awards.length === 0}
              onClick={() => downloadAwardsXlsx(awards)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[6px] bg-navy px-3 text-xs font-semibold text-white transition-colors hover:bg-navy-hover disabled:opacity-45"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export .XLSX
            </button>

            <label className="relative block w-full sm:w-56">
              <span className="sr-only">Filter stored awards</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                placeholder="Search stored awards"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-[40px] w-full rounded-[6px] border border-border bg-surface pr-3 pl-9 text-xs text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>
          </div>
        </div>

        {visibleAwards.length === 0 ? (
          <div className="rounded-[6px] border border-dashed border-border bg-surface px-6 py-10 text-center text-xs text-ink-muted">
            {awards.length === 0
              ? 'No awards stored in Firebase yet. Add an entry above or click "Import .CSV / .XLSX" to upload a spreadsheet batch.'
              : 'No stored awards match your search filter.'}
          </div>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {visibleAwards.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm text-ink">{item.fullName}</strong>
                    <span className="border-y border-navy/25 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-navy uppercase">
                      {item.awardTitle}
                    </span>
                    <span className="text-xs text-ink-muted tabular-nums">
                      Sorting Date: {item.eventDate || item.year}
                    </span>
                  </div>
                  <p className="mt-1 mb-0 truncate text-xs text-ink-muted">
                    <em>{item.countryOrRole}</em>
                    {item.council ? ` · ${item.council}` : ''} &middot; {item.conference}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditAward(item)}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[6px] border border-border bg-white px-3 text-xs font-semibold text-ink hover:border-navy hover:text-navy"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>

                  {confirmDeleteId === item.id ? (
                    <>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleConfirmDelete(item.id)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[6px] bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                      >
                        {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[6px] border border-border bg-white px-2.5 text-xs font-semibold text-ink"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[6px] border border-border bg-white px-3 text-xs font-semibold text-red-700 hover:border-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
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
