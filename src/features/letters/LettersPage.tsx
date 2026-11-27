import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  FileText,
  Paperclip,
  Plus,
  Send,
  ShieldAlert,
  Trash2
} from 'lucide-react';
import {
  LETTER_TYPES,
  cleanRoleLine,
  cleanRoleList,
  formatNumberedRoles
} from '../../lib/lettersModel';
import { prepareLampiranUpload } from '../../lib/letterAssets';
import type { LetterAttachmentInput, LetterType } from '../../types/domain';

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

export function LettersPage() {
  const [letterType, setLetterType] = useState<LetterType>('aktif');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [nama, setNama] = useState('');
  const [nim, setNim] = useState('');
  const [fakultas, setFakultas] = useState('');
  const [programStudi, setProgramStudi] = useState('');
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

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    requestId: string;
    email: string;
    letterLabel: string;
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

  const meta = LETTER_TYPES[letterType];
  const numberedPreview = formatNumberedRoles(roles);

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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMsg(null);
    setSubmittedResult(null);

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrorMsg('Please complete the human verification check before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanedRoles = letterType === 'izin' ? [] : cleanRoleList(roles);
      const res = await fetch('/api/letters/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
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
          attachment: letterType === 'izin' ? attachment : null,
          turnstileToken: turnstileToken || undefined
        })
      });

      const body = (await res.json()) as { ok?: boolean; requestId?: string; error?: string };
      if (!res.ok || !body.requestId) {
        throw new Error(body.error || `Submission failed (${res.status}).`);
      }

      setSubmittedResult({
        requestId: body.requestId,
        email: requesterEmail.trim(),
        letterLabel: meta.label
      });
      setRoles(['']);
      setAttachment(null);
      if (TURNSTILE_SITE_KEY && window.turnstile && turnstileWidgetIdRef.current) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken('');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit letter request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="bg-surface py-12 md:py-16">
      <div className="mx-auto max-w-[820px] px-6">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-navy uppercase">
            <FileText className="h-3.5 w-3.5" />
            Secretariat Letter Portal
          </span>
          <h1 className="mt-2 mb-2 font-serif text-3xl font-medium text-ink md:text-4xl">
            Official Letter Requests
          </h1>
          <p className="m-0 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
            Select your letter type and submit your exact details. Once approved by the GMUNC ITB
            Secretary, the signed PDF is issued automatically, archived to Drive, and sent straight
            to your email.
          </p>
        </div>

        {submittedResult && (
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
                Reference ID: <code>{submittedResult.requestId}</code>. Once reviewed and approved,
                your signed PDF will be emailed directly to{' '}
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

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-6 rounded-2xl border border-border bg-white p-6 shadow-sm md:p-8"
        >
          {/* Letter Type Selector */}
          <div>
            <span className="mb-2 block text-xs font-bold tracking-[0.06em] text-ink uppercase">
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
                    className={`flex flex-col rounded-xl border p-3.5 text-left transition ${
                      active
                        ? 'border-navy bg-navy/5 ring-1 ring-navy'
                        : 'border-border bg-white hover:border-navy/50'
                    }`}
                  >
                    <span className="text-xs font-bold text-navy">{item.shortLabel}</span>
                    <span className="mt-1 text-[11px] leading-snug text-ink-muted">
                      {item.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Member Identity */}
          <div className="space-y-4 border-t border-border pt-5">
            <span className="block text-xs font-bold tracking-[0.06em] text-ink uppercase">
              2. Member Information
            </span>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="req-email" className="mb-1 block text-xs font-semibold text-ink">
                  Email Penerima (Approved PDF will be sent here)
                </label>
                <input
                  id="req-email"
                  type="email"
                  required
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  placeholder="nama@mahasiswa.itb.ac.id"
                  className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="req-nama" className="mb-1 block text-xs font-semibold text-ink">
                  Nama Lengkap
                </label>
                <input
                  id="req-nama"
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Full legal name"
                  className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="req-nim" className="mb-1 block text-xs font-semibold text-ink">
                  NIM
                </label>
                <input
                  id="req-nim"
                  type="text"
                  required
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  placeholder="e.g. 15025131"
                  className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              {meta.requiresFacultyAndRoles && (
                <div>
                  <label
                    htmlFor="req-fakultas"
                    className="mb-1 block text-xs font-semibold text-ink"
                  >
                    Fakultas / Sekolah
                  </label>
                  <input
                    id="req-fakultas"
                    type="text"
                    required
                    value={fakultas}
                    onChange={(e) => setFakultas(e.target.value)}
                    placeholder="e.g. STEI-K / FTSL / SBM"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                  />
                </div>
              )}

              <div className={meta.requiresFacultyAndRoles ? '' : 'sm:col-span-2'}>
                <label htmlFor="req-prodi" className="mb-1 block text-xs font-semibold text-ink">
                  Program Studi
                </label>
                <input
                  id="req-prodi"
                  type="text"
                  required
                  value={programStudi}
                  onChange={(e) => setProgramStudi(e.target.value)}
                  placeholder="e.g. Teknik Sipil / Teknik Informatika"
                  className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Roles Section (Aktif / SKPI) */}
          {meta.requiresFacultyAndRoles && (
            <div className="space-y-3 border-t border-border pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-bold tracking-[0.06em] text-ink uppercase">
                    3. Current &amp; Past GMUNC Roles
                  </span>
                  <p className="mt-0.5 mb-0 text-xs text-ink-muted">
                    Add each current or past role on its own row. It prints as a clean 1, 2, 3
                    numbered list beneath &ldquo;berpartisipasi aktif sebagai:&rdquo;.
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
                      placeholder="e.g. Staff of External Relations GMUNC ITB (2025/2026)"
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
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

              {numberedPreview && (
                <div className="rounded-xl border border-border bg-surface p-3 text-xs text-ink-muted">
                  <strong className="mb-1 block text-ink">Document preview:</strong>
                  <pre className="m-0 whitespace-pre-wrap font-serif text-xs text-ink">
                    {numberedPreview}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Permit & Lampiran Section (Surat Izin) */}
          {meta.requiresPermitDetails && (
            <div className="space-y-4 border-t border-border pt-5">
              <span className="block text-xs font-bold tracking-[0.06em] text-ink uppercase">
                3. Excused Activity &amp; Competition Details
              </span>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="req-tujuan" className="mb-1 block text-xs font-semibold text-ink">
                    Tujuan Surat (Kepada Yth.)
                  </label>
                  <input
                    id="req-tujuan"
                    type="text"
                    required
                    value={tujuanSurat}
                    onChange={(e) => setTujuanSurat(e.target.value)}
                    placeholder="e.g. Panitia Kaderisasi Pasif Awal HMS ITB"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="req-kompetisi"
                    className="mb-1 block text-xs font-semibold text-ink"
                  >
                    Nama Kompetisi MUN
                  </label>
                  <input
                    id="req-kompetisi"
                    type="text"
                    required
                    value={namaKompetisi}
                    onChange={(e) => setNamaKompetisi(e.target.value)}
                    placeholder="e.g. Jakarta Model United Nations (JMUN 2026)"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="req-tgl-komp"
                    className="mb-1 block text-xs font-semibold text-ink"
                  >
                    Tanggal Kompetisi
                  </label>
                  <input
                    id="req-tgl-komp"
                    type="text"
                    required
                    value={tanggalKompetisi}
                    onChange={(e) => setTanggalKompetisi(e.target.value)}
                    placeholder="e.g. 21 Agustus 2026 - 23 Agustus 2026"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="req-kegiatan"
                    className="mb-1 block text-xs font-semibold text-ink"
                  >
                    Kegiatan / Kelas yang Diizinkan
                  </label>
                  <input
                    id="req-kegiatan"
                    type="text"
                    required
                    value={namaKegiatanIzin}
                    onChange={(e) => setNamaKegiatanIzin(e.target.value)}
                    placeholder="e.g. day 2 kaderisasi pasif awal HMS ITB"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="req-tgl-izin"
                    className="mb-1 block text-xs font-semibold text-ink"
                  >
                    Tanggal Tidak Mengikuti Kegiatan
                  </label>
                  <input
                    id="req-tgl-izin"
                    type="text"
                    required
                    value={tanggalKegiatanIzin}
                    onChange={(e) => setTanggalKegiatanIzin(e.target.value)}
                    placeholder="e.g. 23 Agustus 2026"
                    className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm text-ink focus:border-navy focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <span className="mb-1 block text-xs font-semibold text-ink">
                    Lampiran Rundown / Bukti Delegasi (Opsional — PDF, PNG, JPG, max 2.4 MB)
                  </span>
                  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border bg-surface p-3.5">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-hover">
                      <Paperclip className="h-3.5 w-3.5" />
                      {preparingFile ? 'Preparing...' : attachment ? 'Replace File' : 'Upload Lampiran'}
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
            <span className="text-xs text-ink-muted">
              Processed automatically upon approval by <code>gmunc_itb@km.itb.ac.id</code>.
            </span>
            <button
              type="submit"
              disabled={submitting || preparingFile}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-[10px] bg-navy px-6 text-sm font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting Request...' : 'Submit Letter Request'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
