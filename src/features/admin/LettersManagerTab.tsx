import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Paperclip,
  RefreshCw,
  Save,
  Trash2,
  XCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_LETTER_SETTINGS,
  LETTER_SIGNATORY_MEDIA_IDS,
  LETTER_TYPES,
  formatNumberedRoles
} from '../../lib/lettersModel';
import {
  SIGNATORY_SLOT_SPECS,
  deleteSignatoryMediaAsset,
  fetchCurrentLetterLastSeq,
  fetchLetterAttachmentDataUrl,
  fetchLetterRequests,
  fetchLetterSettings,
  fetchSignatoryMediaAsset,
  normalizeSignatoryPngForSlot,
  saveLetterSettings,
  saveSignatoryMediaAsset,
  type SignatorySlotKey
} from '../../lib/letterAssets';
import type { CabinetMediaAsset, LetterRequest, LetterSettingsConfig, LetterStatus } from '../../types/domain';

interface LettersManagerTabProps {
  onNotify: (type: 'success' | 'error', message: string) => void;
}

interface WorkerLetterStatus {
  turnstileEnabled: boolean;
  googleOAuthConfigured: boolean;
  envTemplates: {
    aktif: boolean;
    skpi: boolean;
    izin: boolean;
    driveFolder: boolean;
  };
}

export function LettersManagerTab({ onNotify }: LettersManagerTabProps) {
  const { user } = useAuth();
  const [requests, setRequests] = useState<LetterRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | LetterStatus>('pending');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<{
    dataUrl: string;
    mimeType: string;
    fileName: string;
  } | null>(null);
  const [rejectionNote, setRejectionNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [config, setConfig] = useState<LetterSettingsConfig>(DEFAULT_LETTER_SETTINGS);
  const [lastCounterSeq, setLastCounterSeq] = useState<number>(245);
  const [workerStatus, setWorkerStatus] = useState<WorkerLetterStatus | null>(null);
  const [slotAssets, setSlotAssets] = useState<Partial<Record<SignatorySlotKey, CabinetMediaAsset | null>>>({});
  const [stripWhiteBg, setStripWhiteBg] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<SignatorySlotKey | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [reqs, cfg, seq, sigSecgen, sigKadiv, stamp] = await Promise.all([
        fetchLetterRequests(),
        fetchLetterSettings(),
        fetchCurrentLetterLastSeq(),
        fetchSignatoryMediaAsset(LETTER_SIGNATORY_MEDIA_IDS.secgen),
        fetchSignatoryMediaAsset(LETTER_SIGNATORY_MEDIA_IDS.kadivAcads),
        fetchSignatoryMediaAsset(LETTER_SIGNATORY_MEDIA_IDS.stamp)
      ]);
      setRequests(reqs);
      setConfig(cfg);
      setLastCounterSeq(seq);
      setSlotAssets({
        secgen: sigSecgen,
        kadivAcads: sigKadiv,
        stamp
      });
      if (reqs.length > 0) {
        setSelectedId((prev) => (prev && reqs.some((r) => r.id === prev) ? prev : reqs[0].id));
      } else {
        setSelectedId(null);
      }

      const statusRes = await fetch('/api/letters/status');
      if (statusRes.ok) {
        setWorkerStatus((await statusRes.json()) as WorkerLetterStatus);
      }
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to load letter queue or settings.'
      );
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const selectedRequest = requests.find((r) => r.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedRequest || selectedRequest.attachmentCount <= 0) {
      setAttachmentPreview(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const att = await fetchLetterAttachmentDataUrl(selectedRequest.id);
        if (!cancelled) setAttachmentPreview(att);
      } catch {
        if (!cancelled) setAttachmentPreview(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedRequest?.id, selectedRequest?.attachmentCount]);

  async function handleSaveConfig() {
    setSavingConfig(true);
    try {
      const saved = await saveLetterSettings(config);
      setConfig(saved);
      onNotify('success', 'Saved letter signatory details, template IDs, and numbering floor.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to save letter configuration.'
      );
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleUploadSignatoryImage(
    slot: SignatorySlotKey,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingSlot(slot);
    try {
      const asset = await normalizeSignatoryPngForSlot(file, slot, {
        stripWhiteBackground: stripWhiteBg
      });
      const mediaId = SIGNATORY_SLOT_SPECS[slot].mediaId;
      await saveSignatoryMediaAsset(mediaId, asset);

      const updatedConfig: LetterSettingsConfig = {
        ...config,
        secgenSignatureMediaId: slot === 'secgen' ? mediaId : config.secgenSignatureMediaId,
        kadivAcadsSignatureMediaId:
          slot === 'kadivAcads' ? mediaId : config.kadivAcadsSignatureMediaId,
        stampMediaId: slot === 'stamp' ? mediaId : config.stampMediaId
      };
      const saved = await saveLetterSettings(updatedConfig);
      setConfig(saved);
      setSlotAssets((prev) => ({ ...prev, [slot]: asset }));
      onNotify('success', `Uploaded custom ${SIGNATORY_SLOT_SPECS[slot].label}.`);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to process and upload image asset.'
      );
    } finally {
      setUploadingSlot(null);
    }
  }

  async function handleResetSignatoryImage(slot: SignatorySlotKey) {
    setUploadingSlot(slot);
    try {
      const mediaId = SIGNATORY_SLOT_SPECS[slot].mediaId;
      await deleteSignatoryMediaAsset(mediaId).catch(() => undefined);
      const updatedConfig: LetterSettingsConfig = {
        ...config,
        secgenSignatureMediaId: slot === 'secgen' ? '' : config.secgenSignatureMediaId,
        kadivAcadsSignatureMediaId:
          slot === 'kadivAcads' ? '' : config.kadivAcadsSignatureMediaId,
        stampMediaId: slot === 'stamp' ? '' : config.stampMediaId
      };
      const saved = await saveLetterSettings(updatedConfig);
      setConfig(saved);
      setSlotAssets((prev) => ({ ...prev, [slot]: null }));
      onNotify('success', `Reverted ${SIGNATORY_SLOT_SPECS[slot].label} to Google Doc default.`);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to clear custom asset.'
      );
    } finally {
      setUploadingSlot(null);
    }
  }

  async function handleRequestDecision(request: LetterRequest, action: 'approve' | 'reject') {
    if (!user) return;
    setBusyId(request.id);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`/api/letters/${encodeURIComponent(request.id)}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: action === 'reject' ? JSON.stringify({ reason: rejectionNote }) : undefined
      });
      const data = (await res.json()) as { error?: string; letterNumber?: string };
      if (!res.ok) {
        throw new Error(data.error || `Failed to ${action} request (${res.status}).`);
      }

      onNotify(
        'success',
        action === 'approve'
          ? `Approved! Issued ${data.letterNumber ?? 'letter'}, saved PDF flat to Drive, and emailed ${request.requesterEmail}.`
          : `Rejected request for ${request.nama} and emailed notice.`
      );
      setRejectionNote('');
      await loadAll();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : `Unable to ${action} letter request.`
      );
    } finally {
      setBusyId(null);
    }
  }

  const filteredRequests = requests.filter((r) =>
    statusFilter === 'all' ? true : r.status === statusFilter
  );

  const nextNumberPreview = Math.max(lastCounterSeq, config.lastIssuedNumberFloor || 245) + 1;

  return (
    <div className="space-y-6">
      {/* Queue & Archive Panel */}
      <div className="rounded-2xl border border-border bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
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
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition ${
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
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-navy"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center text-xs text-ink-muted">
            No {statusFilter === 'all' ? '' : statusFilter} letter requests yet.
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {filteredRequests.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => setSelectedId(req.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    selectedId === req.id
                      ? 'border-navy bg-navy/5'
                      : 'border-border bg-white hover:border-navy/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy">
                      {LETTER_TYPES[req.letterType].shortLabel}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        req.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-900'
                          : req.status === 'rejected'
                            ? 'bg-red-100 text-red-900'
                            : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {req.status}
                    </span>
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
              <div className="rounded-xl border border-border bg-surface p-4 text-xs">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <div className="font-bold text-navy">
                      {LETTER_TYPES[selectedRequest.letterType].label}
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-ink">
                      {selectedRequest.nama} — NIM {selectedRequest.nim}
                    </div>
                    <div className="text-ink-muted">{selectedRequest.requesterEmail}</div>
                  </div>
                  {selectedRequest.letterNumber && (
                    <span className="rounded-md bg-emerald-100 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-900">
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
                        <pre className="mt-1 mb-0 whitespace-pre-wrap rounded-lg border border-border bg-white p-2.5 font-sans text-xs">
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
                  <div className="mt-3 rounded-lg border border-border bg-white p-2.5">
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
                        className="max-h-44 rounded border border-border object-contain"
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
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
                      onChange={(e) => setRejectionNote(e.target.value)}
                      placeholder="Optional rejection reason (if rejecting)..."
                      className="w-full rounded-lg border border-border bg-white px-3 py-2 text-xs text-ink focus:border-navy focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => void handleRequestDecision(selectedRequest, 'approve')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-navy px-4 text-xs font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {busyId === selectedRequest.id ? 'Issuing PDF...' : 'Approve & Send PDF'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => void handleRequestDecision(selectedRequest, 'reject')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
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

      {/* Signatories, Stamp & Google Docs/Drive Settings */}
      <div className="rounded-2xl border border-border bg-white p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="m-0 font-serif text-xl font-medium text-ink">
              Signatories, Stamp &amp; Google Drive Configuration
            </h2>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              Update cabinet officers, transparent signature PNGs, GMUNC stamp, Google Doc master
              IDs, and flat archive folder ID anytime without redeploying code.
            </p>
          </div>
          {workerStatus && (
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span
                className={`rounded-full px-2.5 py-1 font-semibold ${
                  workerStatus.googleOAuthConfigured
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {workerStatus.googleOAuthConfigured ? 'Google OAuth Ready' : 'Google OAuth Pending Secrets'}
              </span>
              <span
                className={`rounded-full px-2.5 py-1 font-semibold ${
                  workerStatus.turnstileEnabled
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-surface text-ink-muted'
                }`}
              >
                {workerStatus.turnstileEnabled ? 'Turnstile Active' : 'Turnstile Optional'}
              </span>
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="secgen-name" className="mb-1 block text-xs font-semibold text-ink">
              Secretary General Name (All 3 Letters)
            </label>
            <input
              id="secgen-name"
              type="text"
              value={config.secgenName}
              onChange={(e) => setConfig({ ...config, secgenName: e.target.value })}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="secgen-nim" className="mb-1 block text-xs font-semibold text-ink">
              Secretary General NIM
            </label>
            <input
              id="secgen-nim"
              type="text"
              value={config.secgenNim}
              onChange={(e) => setConfig({ ...config, secgenNim: e.target.value })}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="kadiv-name" className="mb-1 block text-xs font-semibold text-ink">
              Kadiv Academics Name (Surat Izin)
            </label>
            <input
              id="kadiv-name"
              type="text"
              value={config.kadivAcadsName}
              onChange={(e) => setConfig({ ...config, kadivAcadsName: e.target.value })}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="kadiv-nim" className="mb-1 block text-xs font-semibold text-ink">
              Kadiv Academics NIM
            </label>
            <input
              id="kadiv-nim"
              type="text"
              value={config.kadivAcadsNim}
              onChange={(e) => setConfig({ ...config, kadivAcadsNim: e.target.value })}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>
        </div>

        {/* Signatory & Stamp PNG Slots */}
        <div className="mt-5 rounded-xl border border-border bg-surface p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
              <ImageIcon className="h-4 w-4 text-navy" />
              Signature &amp; Stamp Overrides (Optional — defaults stay inside Google Doc)
            </span>
            <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <input
                type="checkbox"
                checked={stripWhiteBg}
                onChange={(e) => setStripWhiteBg(e.target.checked)}
              />
              Auto-remove white paper background to transparent PNG
            </label>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {(['secgen', 'kadivAcads', 'stamp'] as const).map((slotKey) => {
              const spec = SIGNATORY_SLOT_SPECS[slotKey];
              const asset = slotAssets[slotKey];
              return (
                <div
                  key={slotKey}
                  className="flex flex-col justify-between rounded-xl border border-border bg-white p-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-ink">{spec.label}</div>
                    <div className="text-[11px] text-ink-muted">
                      Normalized slot: {spec.targetWidth}×{spec.targetHeight}px
                    </div>
                    <div className="mt-2 flex h-20 items-center justify-center rounded-lg border border-dashed border-border bg-surface p-2">
                      {asset?.dataUrl ? (
                        <img
                          src={asset.dataUrl}
                          alt={spec.label}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-[11px] text-ink-muted">
                          Using Google Doc embedded image
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-navy-hover">
                      <FileText className="h-3 w-3" />
                      {uploadingSlot === slotKey ? 'Uploading...' : 'Upload PNG'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={uploadingSlot !== null}
                        onChange={(e) => void handleUploadSignatoryImage(slotKey, e)}
                        className="sr-only"
                      />
                    </label>
                    {asset && (
                      <button
                        type="button"
                        disabled={uploadingSlot !== null}
                        onClick={() => void handleResetSignatoryImage(slotKey)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold text-ink-muted hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Google Docs Template IDs, Drive Folder & Floor */}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="doc-aktif" className="mb-1 block text-xs font-semibold text-ink">
              Google Doc ID — Aktif Organisasi (or paste full Docs URL)
            </label>
            <input
              id="doc-aktif"
              type="text"
              value={config.templateDocIdAktif}
              onChange={(e) => setConfig({ ...config, templateDocIdAktif: e.target.value })}
              placeholder={
                workerStatus?.envTemplates.aktif
                  ? 'Configured via Worker secret (override optional)'
                  : 'Paste Google Doc URL or ID'
              }
              className="w-full rounded-lg border border-border px-3 py-2 font-mono text-xs text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="doc-skpi" className="mb-1 block text-xs font-semibold text-ink">
              Google Doc ID — SKPI (or paste full Docs URL)
            </label>
            <input
              id="doc-skpi"
              type="text"
              value={config.templateDocIdSkpi}
              onChange={(e) => setConfig({ ...config, templateDocIdSkpi: e.target.value })}
              placeholder={
                workerStatus?.envTemplates.skpi
                  ? 'Configured via Worker secret (override optional)'
                  : 'Paste Google Doc URL or ID'
              }
              className="w-full rounded-lg border border-border px-3 py-2 font-mono text-xs text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="doc-izin" className="mb-1 block text-xs font-semibold text-ink">
              Google Doc ID — Surat Izin (or paste full Docs URL)
            </label>
            <input
              id="doc-izin"
              type="text"
              value={config.templateDocIdIzin}
              onChange={(e) => setConfig({ ...config, templateDocIdIzin: e.target.value })}
              placeholder={
                workerStatus?.envTemplates.izin
                  ? 'Configured via Worker secret (override optional)'
                  : 'Paste Google Doc URL or ID'
              }
              className="w-full rounded-lg border border-border px-3 py-2 font-mono text-xs text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="drive-folder" className="mb-1 block text-xs font-semibold text-ink">
              Target Flat Google Drive Folder ID (or paste Folder URL)
            </label>
            <input
              id="drive-folder"
              type="text"
              value={config.driveFolderId}
              onChange={(e) => setConfig({ ...config, driveFolderId: e.target.value })}
              placeholder={
                workerStatus?.envTemplates.driveFolder
                  ? 'Configured via Worker secret (override optional)'
                  : 'Paste Drive Folder URL or ID'
              }
              className="w-full rounded-lg border border-border px-3 py-2 font-mono text-xs text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="number-floor" className="mb-1 block text-xs font-semibold text-ink">
              Last Issued EXT Number Floor (Minimum 245 → Next starts at 246)
            </label>
            <input
              id="number-floor"
              type="number"
              min={245}
              value={config.lastIssuedNumberFloor}
              onChange={(e) =>
                setConfig({
                  ...config,
                  lastIssuedNumberFloor: Math.max(245, Number(e.target.value) || 245)
                })
              }
              className="w-full rounded-lg border border-border px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              disabled={savingConfig}
              onClick={() => void handleSaveConfig()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-navy px-5 text-xs font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingConfig ? 'Saving Settings...' : 'Save Signatories & Drive Config'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-3 text-xs text-ink-muted">
        <FileCheck2 className="h-4 w-4 shrink-0 text-navy" />
        <span>
          Approved PDFs sit flat inside your chosen Google Drive folder with filename{' '}
          <code>[Seq]_[LetterType]_[Nama].pdf</code> and are delivered directly from{' '}
          <code>gmunc_itb@km.itb.ac.id</code>.
        </span>
      </div>
    </div>
  );
}
