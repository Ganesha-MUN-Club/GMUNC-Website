import {
  CheckCircle2,
  ExternalLink,
  Paperclip,
  RefreshCw,
  XCircle
} from 'lucide-react';
import { LETTER_TYPES, formatNumberedRoles } from '../../../lib/lettersModel';
import type { LetterRequest, LetterStatus } from '../../../types/domain';

export interface AttachmentPreviewData {
  dataUrl: string;
  mimeType: string;
  fileName: string;
}

interface LetterQueuePanelProps {
  requests: LetterRequest[];
  filteredRequests: LetterRequest[];
  statusFilter: 'all' | LetterStatus;
  selectedId: string | null;
  selectedRequest: LetterRequest | null;
  attachmentPreview: AttachmentPreviewData | null;
  rejectionNote: string;
  busyId: string | null;
  loading: boolean;
  nextNumberPreview: number;
  onStatusFilterChange: (next: 'all' | LetterStatus) => void;
  onSelectRequest: (id: string) => void;
  onRejectionNoteChange: (note: string) => void;
  onRefresh: () => void;
  onDecision: (request: LetterRequest, action: 'approve' | 'reject') => void;
}

function StatusDot({ status }: { status: LetterStatus }) {
  const dotColor =
    status === 'approved'
      ? 'bg-emerald-600'
      : status === 'rejected'
        ? 'bg-red-600'
        : 'bg-amber-600';
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold capitalize text-ink-muted">
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      {status}
    </span>
  );
}

export function LetterQueuePanel({
  requests,
  filteredRequests,
  statusFilter,
  selectedId,
  selectedRequest,
  attachmentPreview,
  rejectionNote,
  busyId,
  loading,
  nextNumberPreview,
  onStatusFilterChange,
  onSelectRequest,
  onRejectionNoteChange,
  onRefresh,
  onDecision
}: LetterQueuePanelProps) {
  return (
    <div className="rounded-[8px] border border-border bg-white p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="m-0 font-serif text-xl font-medium text-ink">
            Letters Queue &amp; Archive
          </h2>
          <p className="mt-1 mb-0 text-xs text-ink-muted">
            Next issued EXT number starts at <strong>{nextNumberPreview}</strong>{' '}
            (format <code>{nextNumberPreview}/[Month]/EXT/GMUNC/[YEAR]</code>).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => onStatusFilterChange(tab)}
              className={`cursor-pointer rounded-[6px] border px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                statusFilter === tab
                  ? 'border-navy bg-navy text-white'
                  : 'border-border bg-surface text-ink-muted hover:border-navy'
              }`}
            >
              {tab} (
              {tab === 'all'
                ? requests.length
                : requests.filter((r) => r.status === tab).length}
              )
            </button>
          ))}
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-border bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-navy"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="rounded-[6px] border border-dashed border-border bg-surface px-4 py-8 text-center text-xs text-ink-muted">
          No {statusFilter === 'all' ? '' : statusFilter} letter requests yet.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="max-h-[420px] divide-y divide-border overflow-y-auto border-y border-border pr-1">
            {filteredRequests.map((req) => (
              <button
                key={req.id}
                type="button"
                onClick={() => onSelectRequest(req.id)}
                className={`w-full cursor-pointer px-3.5 py-3 text-left transition-colors ${
                  selectedId === req.id
                    ? 'bg-cream/85'
                    : 'bg-white hover:bg-surface'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-navy">
                    {LETTER_TYPES[req.letterType].shortLabel}
                  </span>
                  <StatusDot status={req.status} />
                </div>
                <div className="mt-1 font-semibold text-ink">
                  {req.nama} ({req.nim})
                </div>
                <div className="mt-0.5 truncate text-xs text-ink-muted">
                  {req.letterNumber ? `No. ${req.letterNumber}` : req.requesterEmail}
                </div>
              </button>
            ))}
          </div>

          {selectedRequest && (
            <div className="rounded-[6px] border border-border bg-surface p-4 text-xs">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
                <div>
                  <div className="font-semibold text-navy">
                    {LETTER_TYPES[selectedRequest.letterType].label}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-ink">
                    {selectedRequest.nama} — NIM {selectedRequest.nim}
                  </div>
                  <div className="text-ink-muted">{selectedRequest.requesterEmail}</div>
                </div>
                {selectedRequest.letterNumber && (
                  <span className="rounded-[4px] border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-900">
                    {selectedRequest.letterNumber}
                  </span>
                )}
              </div>

              <div className="space-y-2 text-ink">
                <div>
                  <strong className="text-ink-muted">Program Studi:</strong>{' '}
                  {selectedRequest.programStudi}
                </div>
                {selectedRequest.letterType !== 'izin' ? (
                  <>
                    <div>
                      <strong className="text-ink-muted">Fakultas:</strong>{' '}
                      {selectedRequest.fakultas}
                    </div>
                    <div>
                      <strong className="text-ink-muted">Roles:</strong>
                      <pre className="mt-1 mb-0 whitespace-pre-wrap rounded-[6px] border border-border bg-white p-2.5 font-sans text-xs">
                        {formatNumberedRoles(selectedRequest.roles)}
                      </pre>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <strong className="text-ink-muted">Tujuan Surat:</strong>{' '}
                      {selectedRequest.tujuanSurat}
                    </div>
                    <div>
                      <strong className="text-ink-muted">Kompetisi:</strong>{' '}
                      {selectedRequest.namaKompetisi} ({selectedRequest.tanggalKompetisi})
                    </div>
                    <div>
                      <strong className="text-ink-muted">Izin Kegiatan:</strong>{' '}
                      {selectedRequest.namaKegiatanIzin} ({selectedRequest.tanggalKegiatanIzin})
                    </div>
                  </>
                )}
              </div>

              {attachmentPreview && (
                <div className="mt-3 rounded-[6px] border border-border bg-white p-2.5">
                  <div className="mb-1.5 flex items-center justify-between font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Paperclip className="h-3.5 w-3.5 text-navy" />
                      {attachmentPreview.fileName}
                    </span>
                    <a
                      href={attachmentPreview.dataUrl}
                      download={attachmentPreview.fileName}
                      className="text-navy underline"
                    >
                      Download
                    </a>
                  </div>
                  {attachmentPreview.mimeType.startsWith('image/') && (
                    <img
                      src={attachmentPreview.dataUrl}
                      alt={attachmentPreview.fileName}
                      className="max-h-44 rounded-[4px] border border-border object-contain"
                    />
                  )}
                </div>
              )}

              {selectedRequest.driveWebViewLink && (
                <div className="mt-3">
                  <a
                    href={selectedRequest.driveWebViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    Open PDF in Google Drive
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              {selectedRequest.status === 'pending' && (
                <div className="mt-4 space-y-2.5 border-t border-border pt-3">
                  <input
                    type="text"
                    value={rejectionNote}
                    onChange={(e) => onRejectionNoteChange(e.target.value)}
                    placeholder="Optional rejection reason (if rejecting)"
                    className="w-full rounded-[6px] border border-border bg-white px-3 py-2 text-xs text-ink focus:border-navy focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => onDecision(selectedRequest, 'approve')}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[6px] bg-navy px-4 text-xs font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {busyId === selectedRequest.id ? 'Issuing PDF...' : 'Approve & Send PDF'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => onDecision(selectedRequest, 'reject')}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[6px] border border-red-300 bg-white px-4 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
