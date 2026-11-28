import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  FileText,
  MessageSquareText,
  Paperclip,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  X
} from 'lucide-react';
import {
  LETTER_TYPES,
  cleanRoleLine,
  cleanRoleList,
  formatLampiranLabel,
  formatNeededByDateForEmail,
  validateLetterSubmission
} from '../../lib/lettersModel';
import { prepareLampiranUpload } from '../../lib/letterAssets';
import type { LetterAttachmentInput, LetterSubmissionInput, LetterType } from '../../types/domain';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          'expired-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim();

const SIGNATORY_SUBLABELS: Record<LetterType, string> = {
  aktif: 'Signed · SecGen',
  skpi: 'Signed · SecGen',
  izin: 'Signed · Kadiv Acads + SecGen'
};

type ModalPhase = 'closed' | 'confirm' | 'submitted';

function PreviewValue({ value, placeholder }: { value: string; placeholder: string }) {
  const trimmed = value.trim();
  if (trimmed) {
    return <strong className="font-semibold text-ink">{trimmed}</strong>;
  }
  return (
    <span className="rounded bg-navy/8 px-1 py-0.5 font-semibold text-navy">{placeholder}</span>
  );
}

export function LettersPage() {
  const [letterType, setLetterType] = useState<LetterType>('aktif');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [nama, setNama] = useState('');
  const [nim, setNim] = useState('');
  const [fakultas, setFakultas] = useState('');
  const [programStudi, setProgramStudi] = useState('');
  const [neededByDate, setNeededByDate] = useState('');
  const [roles, setRoles] = useState<string[]>(['']);

  const [tujuanSurat, setTujuanSurat] = useState('');
  const [namaKompetisi, setNamaKompetisi] = useState('');
  const [tanggalKompetisi, setTanggalKompetisi] = useState('');
  const [namaKegiatanIzin, setNamaKegiatanIzin] = useState('');
  const [tanggalKegiatanIzin, setTanggalKegiatanIzin] = useState('');
  const [attachment, setAttachment] = useState<LetterAttachmentInput | null>(null);
  const [preparingFile, setPreparingFile] = useState(false);

  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const [modalPhase, setModalPhase] = useState<ModalPhase>('closed');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    requestId: string;
    email: string;
    letterLabel: string;
    neededBySummary: string;
  } | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !turnstileContainerRef.current) {
      return;
    }

    let cancelled = false;
    function renderWidget() {
      if (cancelled || !turnstileContainerRef.current || !window.turnstile) return;
      if (turnstileWidgetIdRef.current) return;
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: (token) => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken('')
      });
    }

    if (window.turnstile) {
      renderWidget();
      return () => {
        cancelled = true;
      };
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = renderWidget;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (modalPhase === 'closed') return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) {
        setModalPhase('closed');
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalPhase, submitting]);

  const meta = LETTER_TYPES[letterType];
  const cleanedPreviewRoles = cleanRoleList(roles);

  function buildSubmissionPayload(): LetterSubmissionInput {
    const cleanedRoles = letterType === 'izin' ? [] : cleanRoleList(roles);
    return {
      letterType,
      requesterEmail: requesterEmail.trim(),
      nama: nama.trim(),
      nim: nim.trim(),
      fakultas: letterType === 'izin' ? '' : fakultas.trim(),
      programStudi: programStudi.trim(),
      roles: cleanedRoles,
      tujuanSurat: letterType === 'izin' ? tujuanSurat.trim() : '',
      namaKompetisi: letterType === 'izin' ? namaKompetisi.trim() : '',
      tanggalKompetisi: letterType === 'izin' ? tanggalKompetisi.trim() : '',
      namaKegiatanIzin: letterType === 'izin' ? namaKegiatanIzin.trim() : '',
      tanggalKegiatanIzin: letterType === 'izin' ? tanggalKegiatanIzin.trim() : '',
      neededByDate: neededByDate.trim() || undefined,
      attachment: letterType === 'izin' ? attachment : null,
      turnstileToken: turnstileToken || undefined
    };
  }

  function handleRoleChange(index: number, value: string) {
    setRoles((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  function handleAddRole() {
    if (roles.length >= 20) return;
    setRoles((prev) => [...prev, '']);
  }

  function handleRemoveRole(index: number) {
    setRoles((prev) => {
      if (prev.length <= 1) return [''];
      return prev.filter((_, idx) => idx !== index);
    });
  }

  async function handleAttachmentChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setPreparingFile(true);
    setErrorMsg(null);
    try {
      const prepared = await prepareLampiranUpload(file);
      setAttachment(prepared);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to attach rundown file.');
    } finally {
      setPreparingFile(false);
    }
  }

  function handleRequestReviewModal(event: FormEvent) {
    event.preventDefault();
    setErrorMsg(null);

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrorMsg('Please complete the human verification check before submitting.');
      return;
    }

    const payload = buildSubmissionPayload();
    const validation = validateLetterSubmission(payload);
    if (!validation.ok) {
      setErrorMsg(validation.error);
      return;
    }

    setModalPhase('confirm');
  }

  async function handleConfirmSubmit() {
    setSubmitting(true);
    setErrorMsg(null);
    const payload = buildSubmissionPayload();
    const submittedNeededBy = formatNeededByDateForEmail(payload.neededByDate);

    try {
      const res = await fetch('/api/letters/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const body = (await res.json()) as { ok?: boolean; requestId?: string; error?: string };
      if (!res.ok || !body.requestId) {
        throw new Error(body.error || `Submission failed (${res.status}).`);
      }

      setSubmittedResult({
        requestId: body.requestId,
        email: payload.requesterEmail,
        letterLabel: meta.label,
        neededBySummary: submittedNeededBy
      });
      setModalPhase('submitted');
      setRoles(['']);
      setAttachment(null);
      setNeededByDate('');
      if (TURNSTILE_SITE_KEY && window.turnstile && turnstileWidgetIdRef.current) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken('');
      }
    } catch (err) {
      setModalPhase('closed');
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit letter request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="bg-surface py-10 md:py-14">
      <div className="mx-auto max-w-[1140px] px-4 sm:px-6">
        {/* Header */}
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-navy uppercase">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Secretariat Letter Portal
          </span>
          <h1 className="mt-2 mb-2 font-serif text-[34px] leading-[1.08] font-medium text-ink md:text-[42px]">
            Official Letter Requests
          </h1>
          <p className="m-0 max-w-[66ch] text-sm leading-relaxed text-ink-muted">
            Select your letter type, fill in your exact details, and inspect the live document
            draft beside your form before submitting.
          </p>
        </div>

        {/* Letter Type Horizontal Selector */}
        <div className="mb-6">
          <span className="mb-2 block text-xs font-bold tracking-[0.08em] text-navy uppercase">
            1. Letter Type
          </span>
          <div className="grid gap-3 md:grid-cols-3">
            {(['aktif', 'skpi', 'izin'] as const).map((typeKey) => {
              const item = LETTER_TYPES[typeKey];
              const active = letterType === typeKey;
              return (
                <button
                  key={typeKey}
                  type="button"
                  onClick={() => {
                    setLetterType(typeKey);
                    setErrorMsg(null);
                  }}
                  className={`flex cursor-pointer flex-col rounded-xl border px-4 py-3.5 text-left transition ${
                    active
                      ? 'border-navy bg-navy text-white shadow-sm'
                      : 'border-border bg-white text-ink hover:border-navy/50'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-bold">{item.shortLabel}</span>
                    <span
                      className={`text-[11px] font-semibold ${
                        active ? 'text-cream/85' : 'text-ink-muted'
                      }`}
                    >
                      {SIGNATORY_SUBLABELS[typeKey]}
                    </span>
                  </div>
                  <span
                    className={`mt-1.5 text-xs leading-snug ${
                      active ? 'text-white/80' : 'text-ink-muted'
                    }`}
                  >
                    {item.description}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 mb-0 text-xs text-ink-muted">
            Need a different type of letter? Please contact the current Secretary General or
            Secretaries directly.
          </p>
        </div>

        {submittedResult && modalPhase === 'closed' && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <div className="font-semibold">
                Request submitted ({submittedResult.letterLabel})
              </div>
              <p className="mt-1 mb-0 text-xs leading-relaxed text-emerald-900">
                Reference ID: <code>{submittedResult.requestId}</code>. Needed By:{' '}
                <strong>{submittedResult.neededBySummary}</strong>. Please contact the current
                Secretary General or Secretary to confirm that you have requested this letter; once
                approved, the signed PDF will be emailed to{' '}
                <strong>{submittedResult.email}</strong>.
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-800"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Option B Asymmetric Split Desk */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
          {/* Left Form Card */}
          <form
            onSubmit={handleRequestReviewModal}
            className="space-y-6 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7"
          >
            {/* Member Identity */}
            <div className="space-y-4">
              <div className="border-b border-border pb-2">
                <span className="text-xs font-bold tracking-[0.08em] text-navy uppercase">
                  2. Member Information
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="req-email" className="mb-1 block text-xs font-semibold text-ink">
                    Recipient Email (Approved PDF will be sent here)
                  </label>
                  <input
                    id="req-email"
                    type="email"
                    required
                    value={requesterEmail}
                    onChange={(e) => setRequesterEmail(e.target.value)}
                    placeholder="name@gmail.com"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="req-nama" className="mb-1 block text-xs font-semibold text-ink">
                    Full Name
                  </label>
                  <input
                    id="req-nama"
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="e.g. Budi Santoso"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="req-nim" className="mb-1 block text-xs font-semibold text-ink">
                    Student ID (NIM)
                  </label>
                  <input
                    id="req-nim"
                    type="text"
                    required
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                    placeholder="e.g. 15025131"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                  />
                </div>

                {meta.requiresFacultyAndRoles && (
                  <div>
                    <label
                      htmlFor="req-fakultas"
                      className="mb-1 block text-xs font-semibold text-ink"
                    >
                      Faculty / School
                    </label>
                    <input
                      id="req-fakultas"
                      type="text"
                      required
                      value={fakultas}
                      onChange={(e) => setFakultas(e.target.value)}
                      placeholder="e.g. STEI-K / FTSL / SBM"
                      className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                    />
                  </div>
                )}

                <div className={meta.requiresFacultyAndRoles ? '' : 'sm:col-span-2'}>
                  <label htmlFor="req-prodi" className="mb-1 block text-xs font-semibold text-ink">
                    Study Program
                  </label>
                  <input
                    id="req-prodi"
                    type="text"
                    required
                    value={programStudi}
                    onChange={(e) => setProgramStudi(e.target.value)}
                    placeholder="e.g. Teknik Sipil / Teknik Informatika"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="req-needed-by"
                    className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-ink"
                  >
                    <CalendarClock className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
                    Needed By Date (Optional)
                  </label>
                  <input
                    id="req-needed-by"
                    type="date"
                    value={neededByDate}
                    onChange={(e) => setNeededByDate(e.target.value)}
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none sm:max-w-[260px]"
                  />
                  <p className="mt-1 mb-0 text-[11px] text-ink-muted">
                    Included only in the notification email to GMUNC Secretariat &mdash; not
                    printed on the letter itself.
                  </p>
                </div>
              </div>
            </div>

            {/* Roles Section (Aktif / SKPI) */}
            {meta.requiresFacultyAndRoles && (
              <div className="space-y-3 border-t border-border pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="block text-xs font-bold tracking-[0.08em] text-navy uppercase">
                      3. Current &amp; Past GMUNC Roles
                    </span>
                    <p className="mt-0.5 mb-0 text-xs text-ink-muted">
                      Add each role on its own row. It prints as a clean 1, 2, 3 numbered list
                      beneath &ldquo;berpartisipasi aktif sebagai:&rdquo;.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddRole}
                    className="inline-flex items-center gap-1 rounded-lg border border-navy px-3 py-1.5 text-xs font-semibold text-navy hover:bg-navy/5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Role
                  </button>
                </div>

                <div className="space-y-2">
                  {roles.map((roleText, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 shrink-0 text-right font-mono text-xs font-semibold text-ink-muted">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={roleText}
                        onChange={(e) => handleRoleChange(idx, e.target.value)}
                        onBlur={(e) => handleRoleChange(idx, cleanRoleLine(e.target.value))}
                        placeholder="e.g. Staf External Relations GMUNC ITB (2025/2026)"
                        className="w-full rounded-lg border border-border px-3 py-2 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Remove role ${idx + 1}`}
                        onClick={() => handleRemoveRole(idx)}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-ink-muted hover:border-red-300 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Permit & Lampiran Section (Surat Izin) */}
            {meta.requiresPermitDetails && (
              <div className="space-y-4 border-t border-border pt-5">
                <span className="block text-xs font-bold tracking-[0.08em] text-navy uppercase">
                  3. Excused Activity &amp; Competition Details
                </span>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="req-tujuan"
                      className="mb-1 block text-xs font-semibold text-ink"
                    >
                      Recipient / Organizing Committee
                    </label>
                    <input
                      id="req-tujuan"
                      type="text"
                      required
                      value={tujuanSurat}
                      onChange={(e) => setTujuanSurat(e.target.value)}
                      placeholder="e.g. Panitia Kaderisasi Pasif Awal HMS ITB"
                      className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="req-kompetisi"
                      className="mb-1 block text-xs font-semibold text-ink"
                    >
                      MUN Competition Name
                    </label>
                    <input
                      id="req-kompetisi"
                      type="text"
                      required
                      value={namaKompetisi}
                      onChange={(e) => setNamaKompetisi(e.target.value)}
                      placeholder="e.g. Jakarta Model United Nations (JMUN 2026)"
                      className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="req-tgl-komp"
                      className="mb-1 block text-xs font-semibold text-ink"
                    >
                      Competition Dates
                    </label>
                    <input
                      id="req-tgl-komp"
                      type="text"
                      required
                      value={tanggalKompetisi}
                      onChange={(e) => setTanggalKompetisi(e.target.value)}
                      placeholder="e.g. 21 Agustus 2026 - 23 Agustus 2026"
                      className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="req-kegiatan"
                      className="mb-1 block text-xs font-semibold text-ink"
                    >
                      Activity / Class to Be Excused From
                    </label>
                    <input
                      id="req-kegiatan"
                      type="text"
                      required
                      value={namaKegiatanIzin}
                      onChange={(e) => setNamaKegiatanIzin(e.target.value)}
                      placeholder="e.g. day 2 kaderisasi pasif awal HMS ITB"
                      className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="req-tgl-izin"
                      className="mb-1 block text-xs font-semibold text-ink"
                    >
                      Excused Activity Date
                    </label>
                    <input
                      id="req-tgl-izin"
                      type="text"
                      required
                      value={tanggalKegiatanIzin}
                      onChange={(e) => setTanggalKegiatanIzin(e.target.value)}
                      placeholder="e.g. 23 Agustus 2026"
                      className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-navy focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <span className="mb-1 block text-xs font-semibold text-ink">
                      Supporting Attachment / Rundown (Optional — PDF, PNG, JPG, max 2.4 MB)
                    </span>
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border bg-surface p-3.5">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-hover">
                        <Paperclip className="h-3.5 w-3.5" />
                        {preparingFile
                          ? 'Preparing...'
                          : attachment
                            ? 'Replace File'
                            : 'Upload Attachment'}
                        <input
                          type="file"
                          accept="application/pdf,image/png,image/jpeg,image/webp"
                          disabled={preparingFile}
                          onChange={(e) => void handleAttachmentChange(e)}
                          className="sr-only"
                        />
                      </label>
                      {attachment ? (
                        <div className="flex items-center gap-2 text-xs text-ink">
                          <span className="font-medium">{attachment.fileName}</span>
                          <button
                            type="button"
                            onClick={() => setAttachment(null)}
                            className="text-red-700 underline"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-muted">
                          No rundown attached (Lampiran will display &ldquo;-&rdquo;)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {TURNSTILE_SITE_KEY && <div ref={turnstileContainerRef} className="pt-1" />}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              <span className="max-w-[42ch] text-xs leading-relaxed text-ink-muted">
                Your letter request will be reviewed by the GMUNC Secretariat and sent to your
                email upon approval.
              </span>
              <button
                type="submit"
                disabled={submitting || preparingFile}
                className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-[10px] bg-navy px-6 text-sm font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                Submit Letter Request
              </button>
            </div>
          </form>

          {/* Right Live A4 Letter Preview Desk */}
          <aside
            aria-label="Live document preview"
            className="rounded-2xl border border-[#dfd8c8] bg-cream p-4 sm:p-5 lg:sticky lg:top-24"
          >
            <div className="mb-3 flex items-center justify-between text-[11px] font-bold tracking-[0.08em] text-navy uppercase">
              <span>Live Document Preview</span>
              <span>Draft &middot; A4 Format</span>
            </div>

            <div className="rounded border border-zinc-300 bg-white px-5 py-5 font-['Times_New_Roman',Georgia,serif] text-[11.5px] leading-[1.48] text-ink shadow-[0_14px_28px_-18px_rgba(12,23,51,0.35)] sm:px-6 sm:py-6">
              {/* Kop Surat Mini Banner */}
              <div className="mb-3 flex items-center justify-between border-b-2 border-navy pb-2">
                <div>
                  <strong className="block text-[11px] tracking-[0.04em] text-navy">
                    GANESHA MODEL UNITED NATIONS CLUB ITB
                  </strong>
                  <span className="font-sans text-[9px] text-ink-muted">
                    Sekretariat GMUNC ITB &middot; Bandung
                  </span>
                </div>
                <span className="font-sans text-[9px] font-bold text-navy">KOP SURAT</span>
              </div>

              <div className="mb-1.5 text-right">
                Bandung,{' '}
                <span className="rounded bg-navy/8 px-1 py-0.5 font-semibold text-navy">
                  [Approval Date]
                </span>
              </div>

              <div className="mb-3 space-y-0.5">
                <div>
                  No &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: <PreviewValue value="" placeholder="246/XI/EXT/GMUNC/2026" />
                </div>
                <div>Perihal &nbsp;: {meta.perihal}</div>
                <div>
                  Lampiran :{' '}
                  {letterType === 'izin' ? formatLampiranLabel(attachment ? 1 : 0) : '-'}
                </div>
              </div>

              {letterType !== 'izin' ? (
                <>
                  <p className="mt-0 mb-2.5">
                    Kepada Yth.
                    <br />
                    Direktorat Kemahasiswaan Institut Teknologi Bandung
                    <br />
                    di tempat
                  </p>
                  <p className="mt-0 mb-1.5">
                    Dengan surat ini, unit kegiatan mahasiswa Ganesha Model United Nations Club
                    menerangkan bahwa:
                  </p>
                  <div className="mb-2 space-y-0.5 pl-4">
                    <div>
                      Nama &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                      <PreviewValue value={nama} placeholder="[Full Name]" />
                    </div>
                    <div>
                      NIM &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                      <PreviewValue value={nim} placeholder="[NIM]" />
                    </div>
                    <div>
                      Fakultas &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                      <PreviewValue value={fakultas} placeholder="[Faculty]" />
                    </div>
                    <div>
                      Program Studi :{' '}
                      <PreviewValue value={programStudi} placeholder="[Study Program]" />
                    </div>
                  </div>
                  <p className="mt-0 mb-1.5">
                    benar terdaftar sebagai anggota Ganesha Model United Nations Club (GMUNC)
                    Institut Teknologi Bandung dan berpartisipasi aktif sebagai:
                  </p>
                  <div className="mb-2.5 pl-5">
                    {cleanedPreviewRoles.length > 0 ? (
                      cleanedPreviewRoles.map((roleText, idx) => (
                        <div key={idx}>
                          {idx + 1}. {roleText}
                        </div>
                      ))
                    ) : (
                      <PreviewValue value="" placeholder="1. [Current / Past GMUNC Role]" />
                    )}
                  </div>
                  <p className="mt-0 mb-4">
                    Demikian surat keterangan ini dibuat agar dapat digunakan sebagaimana mestinya.
                  </p>
                  <div className="flex justify-end text-center">
                    <div className="w-[52%]">
                      Hormat kami,
                      <br />
                      <i>Secretary General</i> of Ganesha MUN Club
                      <div className="my-2 font-sans text-[9px] italic text-zinc-400">
                        [SecGen Signature + GMUNC Stamp]
                      </div>
                      <u className="font-bold">Christian Wilfredo Pakpahan</u>
                      <br />
                      NIM 18224038
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-0 mb-2.5">
                    Kepada Yth.
                    <br />
                    <PreviewValue value={tujuanSurat} placeholder="[Organizing Committee]" />
                    <br />
                    di tempat
                  </p>
                  <p className="mt-0 mb-1.5">Dengan hormat,</p>
                  <p className="mt-0 mb-2 text-justify">
                    Sehubungan dengan keterlibatan delegasi Ganesha Model United Nations Club ITB
                    (GMUNC ITB) pada{' '}
                    <strong>Kompetisi Perlombaan Model United Nations (MUN)</strong>, yaitu{' '}
                    <strong>
                      <PreviewValue value={namaKompetisi} placeholder="[MUN Competition]" />
                    </strong>{' '}
                    yang akan dilaksanakan pada tanggal{' '}
                    <strong>
                      <PreviewValue value={tanggalKompetisi} placeholder="[Competition Dates]" />
                    </strong>
                    , kami selaku pengurus GMUNC memohon izin untuk anggota kami:
                  </p>
                  <div className="mb-2 space-y-0.5 pl-4">
                    <div>
                      Nama &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                      <PreviewValue value={nama} placeholder="[Full Name]" />
                    </div>
                    <div>
                      NIM &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                      <PreviewValue value={nim} placeholder="[NIM]" />
                    </div>
                    <div>
                      Program Studi :{' '}
                      <PreviewValue value={programStudi} placeholder="[Study Program]" />
                    </div>
                  </div>
                  <p className="mt-0 mb-2 text-justify">
                    Sebagai peserta dari{' '}
                    <PreviewValue value={namaKompetisi} placeholder="[MUN Competition]" />, mohon
                    diizinkan untuk tidak mengikuti{' '}
                    <PreviewValue value={namaKegiatanIzin} placeholder="[Excused Activity]" /> pada{' '}
                    <PreviewValue value={tanggalKegiatanIzin} placeholder="[Excused Date]" />{' '}
                    dikarenakan menjadi peserta pada lomba tersebut.
                  </p>
                  <p className="mt-0 mb-4">
                    Demikian surat permohonan izin tidak hadir kegiatan ini kami sampaikan. Atas
                    perhatian dan izin yang diberikan, kami ucapkan terima kasih.
                  </p>
                  <div className="flex justify-between gap-2 text-center text-[10.5px]">
                    <div className="w-[48%]">
                      Mengetahui,
                      <br />
                      Ketua Divisi Academics Ganesha MUN Club
                      <div className="my-2 font-sans text-[9px] italic text-zinc-400">
                        [Kadiv Signature]
                      </div>
                      <u className="font-bold">Samuel Lorenzo Simanjuntak</u>
                      <br />
                      NIM 13424084
                    </div>
                    <div className="w-[48%]">
                      Hormat kami,
                      <br />
                      <i>Secretary General</i> of Ganesha MUN Club
                      <div className="my-2 font-sans text-[9px] italic text-zinc-400">
                        [SecGen Signature + Stamp]
                      </div>
                      <u className="font-bold">Christian Wilfredo Pakpahan</u>
                      <br />
                      NIM 18224038
                    </div>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Final Confirmation & Post-Submit Pop-Up */}
      {modalPhase !== 'closed' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="letter-modal-title"
          onClick={() => {
            if (!submitting) setModalPhase('closed');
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
                    onClick={() => setModalPhase('closed')}
                    className="rounded-lg p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-3.5 text-xs">
                  <div className="col-span-2">
                    <dt className="font-semibold text-ink-muted">Letter Type</dt>
                    <dd className="m-0 mt-0.5 font-semibold text-ink">{meta.label}</dd>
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
                    <strong>Secretary General or Secretary</strong> directly to confirm that you
                    have requested a letter so it can be prioritized for review.
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setModalPhase('closed')}
                    className="min-h-[42px] rounded-[10px] border border-border bg-white px-4 text-xs font-semibold text-ink hover:border-navy hover:text-navy"
                  >
                    Back to Edit
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleConfirmSubmit()}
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
                    onClick={() => setModalPhase('closed')}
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
                    onClick={() => setModalPhase('closed')}
                    className="min-h-[42px] cursor-pointer rounded-[10px] bg-navy px-6 text-xs font-semibold text-white hover:bg-navy-hover"
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
