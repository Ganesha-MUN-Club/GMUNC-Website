import { CheckCircle2, MessageSquareText, Send, X } from 'lucide-react';
import { MascotPose } from '../../components/ui/MascotPose';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="letter-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-[490px] rounded-[12px] border border-border bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {modalPhase === 'confirm' ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <h2
                id="letter-modal-title"
                className="m-0 font-serif text-[28px] leading-tight font-medium text-ink"
              >
                Submit Your Letter Request?
              </h2>
              <button
                type="button"
                aria-label="Close confirmation dialog"
                disabled={submitting}
                onClick={onClose}
                className="cursor-pointer rounded-[6px] p-2 text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-[6px] border border-border bg-surface p-4 text-xs">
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
                <dd className="m-0 mt-0.5 font-semibold text-ink tabular-nums">
                  {formatNeededByDateForEmail(neededByDate)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="font-semibold text-ink-muted">Delivery Email</dt>
                <dd className="m-0 mt-0.5 font-semibold text-ink">{requesterEmail.trim()}</dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-3 rounded-[6px] border border-navy/20 bg-cream p-4 text-xs leading-relaxed text-navy">
              <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5]" aria-hidden="true" />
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
                className="min-h-[40px] cursor-pointer rounded-[6px] border border-border bg-white px-4 text-xs font-semibold text-ink hover:border-navy hover:text-navy"
              >
                Back to Edit
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={onConfirmSubmit}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[6px] bg-navy px-5 text-xs font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
              >
                <Send className="h-4 w-4 stroke-[1.5]" />
                {submitting ? 'Sending Request...' : 'Confirm & Send Request'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <MascotPose pose="passed-celebrate" className="h-14 w-auto shrink-0" />
                <div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                    <span className="text-xs font-semibold text-emerald-800">Submitted</span>
                  </div>
                  <h2
                    id="letter-modal-title"
                    className="m-0 font-serif text-[26px] leading-tight font-medium text-ink"
                  >
                    Letter Request Submitted
                  </h2>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close submitted dialog"
                onClick={onClose}
                className="cursor-pointer rounded-[6px] p-2 text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            {submittedResult && (
              <p className="mt-3 mb-0 text-xs leading-relaxed text-ink-muted">
                Reference ID: <code className="text-ink">{submittedResult.requestId}</code> |
                Delivery email: <strong className="text-ink">{submittedResult.email}</strong>
                <br />
                Requested Needed By:{' '}
                <strong className="text-ink tabular-nums">{submittedResult.neededBySummary}</strong>
              </p>
            )}

            <div className="mt-4 flex items-start gap-3 rounded-[6px] border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
              <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-amber-800" />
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
                className="min-h-[40px] cursor-pointer rounded-[6px] bg-navy px-6 text-xs font-semibold text-white hover:bg-navy-hover"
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
