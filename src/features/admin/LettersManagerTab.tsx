import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { FileCheck2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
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
import { DEFAULT_LETTER_SETTINGS, LETTER_SIGNATORY_MEDIA_IDS } from '../../lib/lettersModel';
import type { CabinetMediaAsset, LetterRequest, LetterSettingsConfig, LetterStatus } from '../../types/domain';
import { LetterConfigPanel, type WorkerLetterStatus } from './letters/LetterConfigPanel';
import { LetterQueuePanel, type AttachmentPreviewData } from './letters/LetterQueuePanel';

interface LettersManagerTabProps {
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function LettersManagerTab({ onNotify }: LettersManagerTabProps) {
  const { user } = useAuth();
  const [requests, setRequests] = useState<LetterRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | LetterStatus>('pending');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<AttachmentPreviewData | null>(null);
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
      <LetterQueuePanel
        requests={requests}
        filteredRequests={filteredRequests}
        statusFilter={statusFilter}
        selectedId={selectedId}
        selectedRequest={selectedRequest}
        attachmentPreview={attachmentPreview}
        rejectionNote={rejectionNote}
        busyId={busyId}
        loading={loading}
        nextNumberPreview={nextNumberPreview}
        onStatusFilterChange={setStatusFilter}
        onSelectRequest={setSelectedId}
        onRejectionNoteChange={setRejectionNote}
        onRefresh={() => void loadAll()}
        onDecision={(request, action) => void handleRequestDecision(request, action)}
      />

      <LetterConfigPanel
        config={config}
        workerStatus={workerStatus}
        slotAssets={slotAssets}
        stripWhiteBg={stripWhiteBg}
        savingConfig={savingConfig}
        uploadingSlot={uploadingSlot}
        onConfigChange={setConfig}
        onStripWhiteBgChange={setStripWhiteBg}
        onUploadSignatoryImage={(slot, event) => void handleUploadSignatoryImage(slot, event)}
        onResetSignatoryImage={(slot) => void handleResetSignatoryImage(slot)}
        onSaveConfig={() => void handleSaveConfig()}
      />

      <div className="flex items-center gap-2 rounded-[8px] border border-border bg-white px-4 py-3 text-xs text-ink-muted">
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
