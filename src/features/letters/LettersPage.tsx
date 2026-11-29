import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  FileText,
  Paperclip,
  Plus,
  Send,
  ShieldAlert,
  Trash2
} from 'lucide-react';
import { prepareLampiranUpload } from '../../lib/letterAssets';
import {
  LETTER_TYPES,
  cleanRoleLine,
  cleanRoleList,
  formatNeededByDateForEmail,
  validateLetterSubmission
} from '../../lib/lettersModel';
import type { LetterAttachmentInput, LetterSubmissionInput, LetterType } from '../../types/domain';
import { LetterLivePreview } from './LetterLivePreview';
import {
  LetterSubmissionModal,
  type ModalPhase,
  type SubmittedLetterSummary
} from './LetterSubmissionModal';
import { TurnstileWidget } from './TurnstileWidget';

const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim();

const SIGNATORY_SUBLABELS: Record<LetterType, string> = {
  aktif: 'Signed · SecGen',
  skpi: 'Signed · SecGen',
  izin: 'Signed · Kadiv Acads + SecGen'
};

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
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);

  const [modalPhase, setModalPhase] = useState<ModalPhase>('closed');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<SubmittedLetterSummary | null>(null);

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
      setTurnstileResetSignal((prev) => prev + 1);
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

            <TurnstileWidget
              siteKey={TURNSTILE_SITE_KEY}
              resetSignal={turnstileResetSignal}
              onTokenChange={setTurnstileToken}
            />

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

          <LetterLivePreview
            letterType={letterType}
            nama={nama}
            nim={nim}
            fakultas={fakultas}
            programStudi={programStudi}
            cleanedRoles={cleanedPreviewRoles}
            tujuanSurat={tujuanSurat}
            namaKompetisi={namaKompetisi}
            tanggalKompetisi={tanggalKompetisi}
            namaKegiatanIzin={namaKegiatanIzin}
            tanggalKegiatanIzin={tanggalKegiatanIzin}
            attachment={attachment}
          />
        </div>
      </div>

      <LetterSubmissionModal
        modalPhase={modalPhase}
        submitting={submitting}
        letterLabel={meta.label}
        nama={nama}
        nim={nim}
        neededByDate={neededByDate}
        requesterEmail={requesterEmail}
        submittedResult={submittedResult}
        onClose={() => setModalPhase('closed')}
        onConfirmSubmit={() => void handleConfirmSubmit()}
      />
    </section>
  );
}
