import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Paperclip,
  ShieldAlert,
  ShieldCheck,
  XCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ADMIN_EMAIL } from '../../lib/firebase';
import {
  fetchLetterAttachmentDataUrl,
  fetchLetterRequestById
} from '../../lib/letterAssets';
import { LETTER_TYPES, formatNumberedRoles } from '../../lib/lettersModel';
import type { LetterRequest } from '../../types/domain';

export function LetterReviewPage() {
  const { configured, loading: authLoading, user, isAdmin, authError, signInWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();
  const requestId = (searchParams.get('id') ?? '').trim();

  const [requestItem, setRequestItem] = useState<LetterRequest | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<{
    dataUrl: string;
    mimeType: string;
    fileName: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isAdmin || !requestId) return;
    let cancelled = false;
    setLoading(true);
    setStatusMessage(null);
    void (async () => {
      try {
        const item = await fetchLetterRequestById(requestId);
        if (cancelled) return;
        setRequestItem(item);
        if (item && item.attachmentCount > 0) {
          const att = await fetchLetterAttachmentDataUrl(requestId);
          if (!cancelled) setAttachmentPreview(att);
        } else {
          setAttachmentPreview(null);
        }
      } catch (err) {
        if (!cancelled) {
          setStatusMessage({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load letter request.'
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, requestId]);

  async function handleDecision(action: 'approve' | 'reject') {
    if (!user || !requestItem) return;
    setBusyAction(action);
    setStatusMessage(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`/api/letters/${encodeURIComponent(requestItem.id)}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: action === 'reject' ? JSON.stringify({ reason: rejectionReason }) : undefined
      });
      const data = (await res.json()) as {
        error?: string;
        letterNumber?: string;
        driveWebViewLink?: string;
        rejectionReason?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `Request ${action} failed (${res.status}).`);
      }

      const refreshed = await fetchLetterRequestById(requestItem.id);
      if (refreshed) {
        setRequestItem(refreshed);
      }

      if (action === 'approve') {
        setStatusMessage({
          type: 'success',
          text: `Approved & issued as ${data.letterNumber ?? 'new number'}. PDF uploaded flat to Google Drive and emailed to ${requestItem.requesterEmail}.`
        });
      } else {
        setStatusMessage({
          type: 'success',
          text: `Request marked rejected and applicant notified at ${requestItem.requesterEmail}.`
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : `Unable to ${action} letter request.`
      });
    } finally {
      setBusyAction(null);
    }
  }

  if (authLoading) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-surface px-6 py-14">
        <div className="rounded-2xl border border-border bg-white px-8 py-6 text-sm text-ink-muted">
          Checking admin session...
        </div>
      </section>
    );
  }

  if (!configured || !isAdmin || !user) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-surface px-6 py-14">
        <div className="w-full max-w-[480px] rounded-2xl border border-border bg-white p-8 shadow-sm">
          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.1em] text-navy uppercase">
            <ShieldCheck className="h-4 w-4" />
            Admin Verification Required
          </span>
          <h1 className="mt-2 mb-2 font-serif text-3xl font-medium text-ink">
            Review Letter Request
          </h1>
          <p className="mb-6 text-sm text-ink-muted">
            Sign in with <code className="rounded bg-surface px-1.5 py-0.5 text-navy">{ADMIN_EMAIL}</code>{' '}
            to review, approve, or reject member letter requests.
          </p>
          {authError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {authError}
            </div>
          )}
          <button
            type="button"
            disabled={!configured}
            onClick={() => void signInWithGoogle()}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
          >
            Sign in with Google Workspace
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-surface py-12">
      <div className="mx-auto max-w-[780px] px-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <Link to="/admin?tab=letters" className="text-xs font-semibold text-navy underline">
            ← Open Full Letters Queue in Admin
          </Link>
          <span className="text-xs text-ink-muted">Signed in as {user.email}</span>
        </div>

        <div className="rounded-2xl border border-border bg-white p-6 md:p-8">
          {!requestId && (
            <p className="m-0 text-sm text-ink-muted">
              No request ID provided. Open{' '}
              <Link to="/admin?tab=letters" className="font-semibold text-navy underline">
                Admin &gt; Letters Queue
              </Link>{' '}
              to select a pending letter request.
            </p>
          )}

          {requestId && loading && (
            <p className="m-0 text-sm text-ink-muted">Loading letter request details...</p>
          )}

          {requestId && !loading && !requestItem && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              No letter request found with ID <code>{requestId}</code>.
            </div>
          )}

          {requestItem && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.1em] text-navy uppercase">
                    <FileText className="h-3.5 w-3.5" />
                    {LETTER_TYPES[requestItem.letterType].label}
                  </span>
                  <h1 className="mt-1 mb-0 font-serif text-2xl font-medium text-ink">
                    {requestItem.nama} ({requestItem.nim})
                  </h1>
                  <p className="mt-1 mb-0 text-xs text-ink-muted">
                    Request ID: <code>{requestItem.id}</code> · Recipient Email:{' '}
                    <strong>{requestItem.requesterEmail}</strong>
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                    requestItem.status === 'approved'
                      ? 'bg-emerald-100 text-emerald-900'
                      : requestItem.status === 'rejected'
                        ? 'bg-red-100 text-red-900'
                        : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {requestItem.status}
                </span>
              </div>

              {statusMessage && (
                <div
                  role="status"
                  className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
                    statusMessage.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  {statusMessage.type === 'error' ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              <dl className="grid gap-3 rounded-xl border border-border bg-surface p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold text-ink-muted uppercase">Program Studi</dt>
                  <dd className="mt-0.5 font-medium text-ink">{requestItem.programStudi}</dd>
                </div>
                {requestItem.letterType !== 'izin' ? (
                  <>
                    <div>
                      <dt className="text-xs font-semibold text-ink-muted uppercase">Fakultas</dt>
                      <dd className="mt-0.5 font-medium text-ink">{requestItem.fakultas}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold text-ink-muted uppercase">
                        GMUNC Roles (Numbered List)
                      </dt>
                      <dd className="mt-1 whitespace-pre-line font-medium text-ink">
                        {formatNumberedRoles(requestItem.roles)}
                      </dd>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold text-ink-muted uppercase">
                        Tujuan Surat (Kepada Yth.)
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink">{requestItem.tujuanSurat}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-ink-muted uppercase">
                        MUN Competition
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink">{requestItem.namaKompetisi}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-ink-muted uppercase">
                        Competition Dates
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {requestItem.tanggalKompetisi}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-ink-muted uppercase">
                        Excused Activity
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {requestItem.namaKegiatanIzin}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-ink-muted uppercase">
                        Excused Date
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {requestItem.tanggalKegiatanIzin}
                      </dd>
                    </div>
                  </>
                )}
              </dl>

              {attachmentPreview && (
                <div className="rounded-xl border border-border p-4">
                  <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <Paperclip className="h-3.5 w-3.5 text-navy" />
                      Lampiran: {attachmentPreview.fileName}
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
                      className="max-h-72 rounded-lg border border-border object-contain"
                    />
                  )}
                </div>
              )}

              {requestItem.status === 'approved' && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                  <div>
                    <div className="text-xs font-semibold uppercase">Issued Letter Number</div>
                    <div className="font-mono text-base font-bold">{requestItem.letterNumber}</div>
                  </div>
                  {requestItem.driveWebViewLink && (
                    <a
                      href={requestItem.driveWebViewLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                    >
                      Open PDF in Google Drive
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}

              {requestItem.status === 'rejected' && requestItem.rejectionReason && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
                  <strong>Rejection reason:</strong> {requestItem.rejectionReason}
                </div>
              )}

              {requestItem.status === 'pending' && (
                <div className="space-y-4 border-t border-border pt-4">
                  <div>
                    <label
                      htmlFor="reject-reason"
                      className="mb-1 block text-xs font-semibold text-ink"
                    >
                      Optional rejection note (sent by email only if you reject)
                    </label>
                    <input
                      id="reject-reason"
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g. Please attach the competition rundown image for Lampiran."
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleDecision('approve')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {busyAction === 'approve'
                        ? 'Generating PDF & Sending...'
                        : 'Approve, Generate PDF & Email'}
                    </button>

                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleDecision('reject')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-red-300 bg-white px-5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      {busyAction === 'reject' ? 'Rejecting...' : 'Reject Request'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
