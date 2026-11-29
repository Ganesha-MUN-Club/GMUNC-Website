import { CheckCircle2, MessageSquareText, Send, X } from 'lucide-react';
import { formatNeededByDateForEmail } from '../../lib/lettersModel';

export type ModalPhase = 'closed' | 'confirm' | 'submitted';

export interface SubmittedLetterSummary {
  requestId: string;
  email: string;
  letterLabel: string;
  neededBySummary: string;
}

interface LetterSubmissionModalProps {
  modalPhase: ModalPhase;
  submitting: boolean;
  letterLabel: string;
  nama: string;
  nim: string;
  neededByDate: string;
  requesterEmail: string;
  submittedResult: SubmittedLetterSummary | null;
  onClose: () => void;
  onConfirmSubmit: () => void;
}

export function LetterSubmissionModal({
  modalPhase,
  submitting,
  letterLabel,
  nama,
  nim,
  neededByDate,
  requesterEmail,
  submittedResult,
  onClose,
  onConfirmSubmit
}: LetterSubmissionModalProps) {
  if (modalPhase === 'closed') {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="letter-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-[490px] rounded-2xl border border-border bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {modalPhase === 'confirm' ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold tracking-[0.12em] text-navy uppercase">
                  Final Confirmation
                </span>
                <h2
                  id="letter-modal-title"
                  className="mt-1 mb-0 font-serif text-2xl font-medium text-ink"
                >
                  Submit Your Letter Request?
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close confirmation dialog"
                disabled={submitting}
                onClick={onClose}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-3.5 text-xs">
              <div className="col-span-2">
                <dt className="font-semibold text-ink-muted">Letter Type</dt>
                <dd className="m-0 mt-0.5 font-semibold text-ink">{letterLabel}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Applicant</dt>
                <dd className="m-0 mt-0.5 font-semibold text-ink">
                  {nama.trim()} ({nim.trim()})
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Needed By (Email Note)</dt>
                <dd className="m-0 mt-0.5 font-semibold text-ink">
                  {formatNeededByDateForEmail(neededByDate)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="font-semibold text-ink-muted">Delivery Email</dt>
                <dd className="m-0 mt-0.5 font-semibold text-ink">{requesterEmail.trim()}</dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-navy/20 bg-cream p-3.5 text-xs leading-relaxed text-navy">
              <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                <strong>Important:</strong> After submitting, please contact the current{' '}
                <strong>Secretary General or Secretary</strong> directly to confirm that you have
                requested a letter so it can be prioritized for review.
              </span>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="min-h-[42px] rounded-[10px] border border-border bg-white px-4 text-xs font-semibold text-ink hover:border-navy hover:text-navy"
              >
                Back to Edit
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={onConfirmSubmit}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[10px] bg-navy px-5 text-xs font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Sending Request...' : 'Confirm & Send Request'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700" />
                <h2
                  id="letter-modal-title"
                  className="m-0 font-serif text-2xl font-medium text-ink"
                >
                  Letter Request Submitted
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close submitted dialog"
                onClick={onClose}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submittedResult && (
              <p className="mt-3 mb-0 text-xs leading-relaxed text-ink-muted">
                Reference ID: <code className="text-ink">{submittedResult.requestId}</code>{' '}
                &middot; Delivery email: <strong className="text-ink">{submittedResult.email}</strong>
                <br />
                Requested Needed By:{' '}
                <strong className="text-ink">{submittedResult.neededBySummary}</strong>
              </p>
            )}

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
              <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
              <span>
                <strong>Next Step:</strong> Please contact the current{' '}
                <strong>Secretary General or Secretary</strong> now to confirm that you have
                requested this letter. Your PDF will be sent to your email once approved.
              </span>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] cursor-pointer rounded-[10px] bg-navy px-6 text-xs font-semibold text-white hover:bg-navy-hover"
              >
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
