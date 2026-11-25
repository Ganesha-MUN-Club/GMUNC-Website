import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Award, AwardScope } from '../../types/domain';
import { AwardCertificateCard } from '../awards/AwardCertificateCard';

interface AwardsManagerTabProps {
  awards: Award[];
  onSaveAward: (award: Award) => Promise<Award>;
  onDeleteAward: (awardId: string) => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const RANK_SUGGESTIONS = [
  'Best Delegate',
  'Outstanding Delegate',
  'Honorable Mention',
  'Verbal Commendation',
  'Best Position Paper',
  'Best Delegation'
];

function createEmptyAwardDraft(nextYear: number): Award {
  return {
    id: '',
    fullName: '',
    delegates: [],
    awardTitle: 'Best Delegate',
    countryOrRole: '',
    conference: '',
    year: nextYear,
    eventDate: `${nextYear}-06`,
    council: '',
    scope: 'International',
    featured: true,
    orderWeight: 1
  };
}

export function AwardsManagerTab({
  awards,
  onSaveAward,
  onDeleteAward,
  onNotify
}: AwardsManagerTabProps) {
  const currentYear = new Date().getFullYear();
  const [draft, setDraft] = useState<Award>(() => createEmptyAwardDraft(currentYear));
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visibleAwards = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return awards;
    return awards.filter((a) =>
      `${a.fullName} ${a.awardTitle} ${a.countryOrRole} ${a.conference} ${a.year}`
        .toLowerCase()
        .includes(q)
    );
  }, [awards, search]);

  function startNewAward() {
    setDraft(createEmptyAwardDraft(currentYear));
    setIsEditing(false);
  }

  function startEditAward(item: Award) {
    setDraft({ ...item });
    setIsEditing(true);
    setConfirmDeleteId(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const delegates = draft.fullName
        .split('&')
        .map((s) => s.trim())
        .filter(Boolean);

      const saved = await onSaveAward({
        ...draft,
        delegates: delegates.length > 0 ? delegates : [draft.fullName.trim()],
        createdAt: draft.createdAt ?? Date.now()
      });

      onNotify(
        'success',
        isEditing
          ? `Updated certificate for ${saved.fullName}.`
          : `Published certificate for ${saved.fullName} (now leading the carousel).`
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

  async function handleConfirmDelete(awardId: string) {
    setDeletingId(awardId);
    try {
      await onDeleteAward(awardId);
      if (draft.id === awardId) {
        startNewAward();
      }
      setConfirmDeleteId(null);
      onNotify('success', 'Award certificate deleted from database.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to delete award certificate.'
      );
    } finally {
      setDeletingId(null);
    }
  }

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
                {isEditing ? 'Edit Award Certificate' : 'Add New Award Certificate'}
              </h2>
              <p className="mt-1 mb-0 text-xs text-ink-muted">
                Newest entries automatically appear first on the left of the Home Page carousel and
                on `/awards`.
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
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Award Rank (Centered)
              </span>
              <input
                type="text"
                list="gmunc-award-ranks"
                required
                maxLength={100}
                placeholder="e.g., Best Delegate"
                value={draft.awardTitle}
                onChange={(e) => setDraft({ ...draft, awardTitle: e.target.value })}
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

            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                MUN Conference
              </span>
              <input
                type="text"
                required
                maxLength={160}
                placeholder="e.g., Harvard WorldMUN 2026"
                value={draft.conference}
                onChange={(e) => setDraft({ ...draft, conference: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Council (Optional)
              </span>
              <input
                type="text"
                maxLength={160}
                placeholder="e.g., UN Security Council"
                value={draft.council}
                onChange={(e) => setDraft({ ...draft, council: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Circuit Scope
              </span>
              <select
                value={draft.scope}
                onChange={(e) => setDraft({ ...draft, scope: e.target.value as AwardScope })}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              >
                <option value="International">International</option>
                <option value="National">National</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Year
              </span>
              <input
                type="number"
                required
                min={2000}
                max={2100}
                value={draft.year}
                onChange={(e) => {
                  const yr = Number(e.target.value) || currentYear;
                  setDraft({ ...draft, year: yr });
                }}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink tabular-nums focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wider text-ink-muted uppercase">
                Event Month (YYYY-MM)
              </span>
              <input
                type="text"
                required
                maxLength={20}
                placeholder="2026-06"
                value={draft.eventDate}
                onChange={(e) => setDraft({ ...draft, eventDate: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink tabular-nums focus:border-navy focus:bg-white focus:outline-2 focus:outline-navy/25"
              />
            </label>
          </div>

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
          <AwardCertificateCard award={draft} />
        </div>
      </div>

      {/* Existing Awards Table / Cards */}
      <div className="rounded-2xl border border-border bg-white p-6">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="m-0 font-serif text-xl font-medium text-ink">
              Stored Award Certificates ({awards.length})
            </h3>
            <p className="mt-0.5 mb-0 text-xs text-ink-muted">
              Ordered newest-first (matches left-to-right carousel order).
            </p>
          </div>
          <label className="relative block w-full sm:w-72">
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
                    {item.eventDate || item.year} &middot; {item.scope}
                  </span>
                </div>
                <p className="mt-1 mb-0 truncate text-xs text-ink-muted">
                  <em>{item.countryOrRole}</em> &middot; {item.conference}
                  {item.council ? ` (${item.council})` : ''}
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
      </div>
    </div>
  );
}
