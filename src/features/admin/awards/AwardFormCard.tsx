import type { FormEvent } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import type { SimilarAwardMatch } from '../../../lib/awardSimilarity';
import { normalizeAwardEventDate } from '../../../lib/contentRepo';
import type { Award } from '../../../types/domain';
import { AwardCertificateCard } from '../../awards/AwardCertificateCard';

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

interface AwardFormCardProps {
  draft: Award;
  isEditing: boolean;
  saving: boolean;
  similarMatches: SimilarAwardMatch[];
  pendingDuplicateConfirm: boolean;
  onDraftChange: (next: Award, clearDuplicateConfirm?: boolean) => void;
  onStartNew: () => void;
  onSubmit: (event: FormEvent) => void;
  onConfirmOverridePublish: () => void;
  onCancelDuplicateConfirm: () => void;
}

export function AwardFormCard({
  draft,
  isEditing,
  saving,
  similarMatches,
  pendingDuplicateConfirm,
  onDraftChange,
  onStartNew,
  onSubmit,
  onConfirmOverridePublish,
  onCancelDuplicateConfirm
}: AwardFormCardProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <form
        onSubmit={onSubmit}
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
              onClick={onStartNew}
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
              onChange={(e) => onDraftChange({ ...draft, fullName: e.target.value }, true)}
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
              onChange={(e) => onDraftChange({ ...draft, awardTitle: e.target.value }, true)}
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
              onChange={(e) => onDraftChange({ ...draft, countryOrRole: e.target.value })}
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
              onChange={(e) => onDraftChange({ ...draft, council: e.target.value }, true)}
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
              onChange={(e) => onDraftChange({ ...draft, conference: e.target.value }, true)}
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
                const nextMonth = e.target.value;
                const preserveDay =
                  draft.eventDate.length === 10 && draft.eventDate.startsWith(nextMonth)
                    ? draft.eventDate
                    : nextMonth;
                const normalized = normalizeAwardEventDate(preserveDay, draft.year);
                onDraftChange(
                  { ...draft, eventDate: normalized.eventDate, year: normalized.year },
                  true
                );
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
                      onClick={onConfirmOverridePublish}
                      className="inline-flex min-h-[38px] items-center rounded-lg bg-navy px-3.5 text-xs font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Publish Anyway (Confirm Not a Mistake)'}
                    </button>
                    <button
                      type="button"
                      onClick={onCancelDuplicateConfirm}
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
              onClick={onStartNew}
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
  );
}
