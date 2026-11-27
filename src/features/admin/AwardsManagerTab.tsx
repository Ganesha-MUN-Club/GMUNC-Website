import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload
} from 'lucide-react';
import { findSimilarAwards, type SimilarAwardMatch } from '../../lib/awardSimilarity';
import {
  downloadAwardsCsv,
  downloadAwardsXlsx,
  parseAwardsFromCsv,
  parseAwardsFromXlsxBytes
} from '../../lib/awardsSpreadsheet';
import { normalizeAwardEventDate } from '../../lib/contentRepo';
import type { Award } from '../../types/domain';
import { AwardCertificateCard } from '../awards/AwardCertificateCard';

interface AwardsManagerTabProps {
  awards: Award[];
  onSaveAward: (award: Award) => Promise<Award>;
  onDeleteAward: (awardId: string) => Promise<void>;
  onImportBatch: (items: Award[]) => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

interface BatchReviewRow {
  award: Award;
  matches: SimilarAwardMatch[];
  selected: boolean;
}

const RANK_SUGGESTIONS = [
  'Best Delegate',
  'Most Outstanding Delegate',
  'Outstanding Delegate',
  'Honorable Mention',
  'Verbal Commendation',
  'Best Position Paper',
  'Best Delegation',
  'Best Article'
];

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

  // Single-entry duplicate verification state (admin always has final override)
  const [pendingDuplicateConfirm, setPendingDuplicateConfirm] = useState(false);
  const [acknowledgedWarningKey, setAcknowledgedWarningKey] = useState<string | null>(null);

  // Batch CSV/XLSX import review state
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
      {/* Editor + Live Certificate Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl border border-border bg-white p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="m-0 font-serif text-2xl font-medium text-ink">
                {isEditing ? 'Edit Award in Cabinet' : 'Add Award to Firebase Cabinet'}
              </h2>
              <p className="mt-1 mb-0 text-xs text-ink-muted">
                All awards live in Firebase Firestore, auto-sort chronologically (newest top-left of
                `/awards`), and sync directly to the Home Page carousel.
              </p>
            </div>
            {isEditing && (
              <button
                type="button"
                onClick={startNewAward}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-navy"
              >
                <Plus className="h-3.5 w-3.5" />
                New Entry
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Full Name (Delegate / Team)
              </span>
              <input
                type="text"
                required
                maxLength={160}
                placeholder="e.g., Alya Rahmawati"
                value={draft.fullName}
                onChange={(e) => {
                  setPendingDuplicateConfirm(false);
                  setDraft({ ...draft, fullName: e.target.value });
                }}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Award Rank
              </span>
              <input
                type="text"
                list="gmunc-award-ranks"
                required
                maxLength={100}
                placeholder="e.g., Best Delegate"
                value={draft.awardTitle}
                onChange={(e) => {
                  setPendingDuplicateConfirm(false);
                  setDraft({ ...draft, awardTitle: e.target.value });
                }}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
              <datalist id="gmunc-award-ranks">
                {RANK_SUGGESTIONS.map((rank) => (
                  <option key={rank} value={rank} />
                ))}
              </datalist>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Country / Role in Council
              </span>
              <input
                type="text"
                required
                maxLength={120}
                placeholder="e.g., Delegate of Japan"
                value={draft.countryOrRole}
                onChange={(e) => setDraft({ ...draft, countryOrRole: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Council
              </span>
              <input
                type="text"
                required
                maxLength={160}
                placeholder="e.g., UN Security Council"
                value={draft.council}
                onChange={(e) => {
                  setPendingDuplicateConfirm(false);
                  setDraft({ ...draft, council: e.target.value });
                }}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                MUN Conference
              </span>
              <input
                type="text"
                required
                maxLength={160}
                placeholder="e.g., Harvard WorldMUN"
                value={draft.conference}
                onChange={(e) => {
                  setPendingDuplicateConfirm(false);
                  setDraft({ ...draft, conference: e.target.value });
                }}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Conference Month &amp; Year (Sorting Only)
              </span>
              <input
                type="month"
                required
                value={draft.eventDate.slice(0, 7)}
                onChange={(e) => {
                  setPendingDuplicateConfirm(false);
                  const nextMonth = e.target.value;
                  const preserveDay =
                    draft.eventDate.length === 10 && draft.eventDate.startsWith(nextMonth)
                      ? draft.eventDate
                      : nextMonth;
                  const normalized = normalizeAwardEventDate(preserveDay, draft.year);
                  setDraft({ ...draft, eventDate: normalized.eventDate, year: normalized.year });
                }}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink tabular-nums focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
              <span className="mt-1.5 block text-[11px] text-ink-muted">
                Used only to sort awards chronologically (newest at top-left). Never shown on public
                certificates.
              </span>
            </label>
          </div>

          {/* Live Duplicate / Similarity Verification Banner */}
          {similarMatches.length > 0 && (
            <div
              role="alert"
              className={`mt-5 rounded-xl border p-4 text-xs ${
                pendingDuplicateConfirm
                  ? 'border-amber-500 bg-amber-50 text-amber-950'
                  : 'border-amber-300 bg-amber-50/70 text-amber-950'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div className="min-w-0 flex-1">
                  <p className="m-0 font-bold text-amber-950">
                    Possible Duplicate or Dual-Award Entry Detected ({similarMatches.length} match
                    {similarMatches.length > 1 ? 'es' : ''})
                  </p>
                  <p className="mt-1 mb-2 text-[11px] text-amber-900">
                    {pendingDuplicateConfirm
                      ? 'Confirm below if this is intentional (e.g., a second award in the same council) or cancel to review.'
                      : 'Verify that this delegate, council, and conference date is not already stored:'}
                  </p>

                  <ul className="m-0 list-none space-y-1.5 p-0">
                    {similarMatches.slice(0, 3).map(({ existing, severity, reason }) => (
                      <li
                        key={existing.id}
                        className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-[11px]"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <strong className="text-ink">{existing.fullName}</strong>
                          <span className="rounded bg-navy px-1.5 py-0.5 text-[9.5px] font-bold text-cream uppercase">
                            {existing.awardTitle}
                          </span>
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-semibold text-amber-900 uppercase">
                            {severity === 'exact-duplicate' ? 'Exact Duplicate' : 'Similar Entry'}
                          </span>
                        </div>
                        <p className="mt-0.5 mb-0 text-ink-muted">
                          {existing.countryOrRole ? `${existing.countryOrRole} · ` : ''}
                          {existing.council} · {existing.conference} ({existing.eventDate})
                        </p>
                        <p className="mt-0.5 mb-0 text-[10.5px] text-amber-800">{reason}</p>
                      </li>
                    ))}
                  </ul>

                  {pendingDuplicateConfirm && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleConfirmOverridePublish()}
                        className="inline-flex min-h-[38px] items-center rounded-lg bg-navy px-3.5 text-xs font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
                      >
                        {saving ? 'Saving...' : 'Publish Anyway (Confirm Not a Mistake)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDuplicateConfirm(false)}
                        className="inline-flex min-h-[38px] items-center rounded-lg border border-amber-400 bg-white px-3.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                      >
                        Cancel &amp; Review
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            {isEditing && (
              <button
                type="button"
                onClick={startNewAward}
                className="inline-flex min-h-[44px] items-center rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-ink hover:border-navy"
              >
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Saving...' : isEditing ? 'Update Award Certificate' : 'Publish Award'}
            </button>
          </div>
        </form>

        {/* Live Certificate Preview */}
        <div className="rounded-2xl border border-border bg-white p-6">
          <p className="m-0 mb-3 text-xs font-bold tracking-wider text-navy uppercase">
            Live Boilerplate Certificate Preview
          </p>
          <AwardCertificateCard award={draft} variant="preview" />
        </div>
      </div>

      {/* Batch Import Review Panel (.csv / .xlsx) */}
      {batchRows && (
        <div className="rounded-2xl border-2 border-navy/30 bg-white p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="m-0 font-serif text-xl font-medium text-ink">
                Batch Import Preview: {batchFilename}
              </h3>
              <p className="mt-1 mb-0 text-xs text-ink-muted">
                {batchRows.length} rows parsed ·{' '}
                {flaggedBatchCount > 0
                  ? `${flaggedBatchCount} flagged for similarity (exact duplicates unchecked by default — check or uncheck any row before uploading).`
                  : 'Zero duplicates found against current Firebase records.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBatchRows(null);
                  setBatchFilename('');
                }}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-border bg-white px-3.5 text-xs font-semibold text-ink hover:border-navy"
              >
                Cancel Import
              </button>
              <button
                type="button"
                disabled={importingBatch || selectedBatchCount === 0}
                onClick={() => void handleUploadSelectedBatch()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-navy px-4 text-xs font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {importingBatch
                  ? 'Uploading to Firebase...'
                  : `Upload Selected (${selectedBatchCount}) to Firebase`}
              </button>
            </div>
          </div>

          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {batchRows.map((row, idx) => (
              <label
                key={`${row.award.id}-${idx}`}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition ${
                  row.matches.length > 0
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-border bg-surface'
                }`}
              >
                <input
                  type="checkbox"
                  checked={row.selected}
                  onChange={() => toggleBatchRow(idx)}
                  className="mt-1 h-4 w-4 accent-navy"
                />
                <div className="min-w-0 flex-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-ink">{row.award.fullName}</strong>
                    <span className="rounded bg-navy px-2 py-0.5 text-[10px] font-bold text-cream uppercase">
                      {row.award.awardTitle}
                    </span>
                    <span className="text-ink-muted tabular-nums">
                      {row.award.eventDate}
                    </span>
                    {row.matches.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-950 uppercase">
                        <AlertTriangle className="h-3 w-3" />
                        {row.matches[0].severity === 'exact-duplicate'
                          ? 'Exact Duplicate Warning'
                          : 'Similar Entry Warning'}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 mb-0 text-ink-muted">
                    <em>{row.award.countryOrRole}</em> · {row.award.council} ·{' '}
                    {row.award.conference}
                  </p>
                  {row.matches[0] && (
                    <p className="mt-1 mb-0 text-[11px] text-amber-900">
                      Matches existing: <strong>{row.matches[0].existing.fullName}</strong> (
                      {row.matches[0].existing.awardTitle}, {row.matches[0].existing.council},{' '}
                      {row.matches[0].existing.conference}, {row.matches[0].existing.eventDate}) —{' '}
                      {row.matches[0].reason}
                    </p>
                  )}
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Existing Awards List + Export / Import Controls */}
      <div className="rounded-2xl border border-border bg-white p-6">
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
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-navy transition hover:border-navy"
            >
              <Upload className="h-3.5 w-3.5" />
              Import .CSV / .XLSX
            </button>

            <button
              type="button"
              disabled={awards.length === 0}
              onClick={() => downloadAwardsCsv(awards)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-ink transition hover:border-navy hover:text-navy disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              Export .CSV
            </button>

            <button
              type="button"
              disabled={awards.length === 0}
              onClick={() => downloadAwardsXlsx(awards)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-navy px-3 text-xs font-semibold text-white transition hover:bg-navy-hover disabled:opacity-45"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export .XLSX
            </button>

            <label className="relative block w-full sm:w-56">
              <span className="sr-only">Filter stored awards</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                placeholder="Search stored awards..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-border bg-surface pr-3 pl-9 text-xs text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>
          </div>
        </div>

        {visibleAwards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-10 text-center text-xs text-ink-muted">
            {awards.length === 0
              ? 'No awards stored in Firebase yet. Add an entry above or click "Import .CSV / .XLSX" to upload a spreadsheet batch.'
              : 'No stored awards match your search filter.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleAwards.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm text-ink">{item.fullName}</strong>
                    <span className="rounded bg-navy px-2 py-0.5 text-[10px] font-bold tracking-wide text-cream uppercase">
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
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-ink hover:border-navy hover:text-navy"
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
                        className="inline-flex min-h-[36px] items-center rounded-lg bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                      >
                        {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex min-h-[36px] items-center rounded-lg border border-border bg-white px-2.5 text-xs font-semibold text-ink"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-red-700 hover:border-red-700"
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
