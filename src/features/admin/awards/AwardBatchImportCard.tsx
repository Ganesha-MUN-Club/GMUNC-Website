import { AlertTriangle, Upload } from 'lucide-react';
import type { SimilarAwardMatch } from '../../../lib/awardSimilarity';
import type { Award } from '../../../types/domain';

export interface BatchReviewRow {
  award: Award;
  matches: SimilarAwardMatch[];
  selected: boolean;
}

interface AwardBatchImportCardProps {
  batchFilename: string;
  batchRows: BatchReviewRow[];
  flaggedBatchCount: number;
  selectedBatchCount: number;
  importingBatch: boolean;
  onToggleRow: (index: number) => void;
  onCancelImport: () => void;
  onUploadSelected: () => void;
}

export function AwardBatchImportCard({
  batchFilename,
  batchRows,
  flaggedBatchCount,
  selectedBatchCount,
  importingBatch,
  onToggleRow,
  onCancelImport,
  onUploadSelected
}: AwardBatchImportCardProps) {
  return (
    <div className="rounded-[8px] border border-navy/30 bg-white p-6">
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
            onClick={onCancelImport}
            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[6px] border border-border bg-white px-3.5 text-xs font-semibold text-ink hover:border-navy"
          >
            Cancel Import
          </button>
          <button
            type="button"
            disabled={importingBatch || selectedBatchCount === 0}
            onClick={onUploadSelected}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[6px] bg-navy px-4 text-xs font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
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
            className={`flex cursor-pointer items-start gap-3 rounded-[6px] border px-4 py-3 transition-colors ${
              row.matches.length > 0
                ? 'border-amber-300 bg-amber-50/50'
                : 'border-border bg-surface'
            }`}
          >
            <input
              type="checkbox"
              checked={row.selected}
              onChange={() => onToggleRow(idx)}
              className="mt-1 h-4 w-4 accent-navy"
            />
            <div className="min-w-0 flex-1 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-ink">{row.award.fullName}</strong>
                <span className="border-y border-navy/25 px-1.5 py-0.5 text-[10px] font-semibold text-navy uppercase">
                  {row.award.awardTitle}
                </span>
                <span className="text-ink-muted tabular-nums">
                  {row.award.eventDate}
                </span>
                {row.matches.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-900">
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
  );
}
