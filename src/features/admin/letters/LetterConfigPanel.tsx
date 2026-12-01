import type { ChangeEvent } from 'react';
import { FileText, Image as ImageIcon, Save, Trash2 } from 'lucide-react';
import { SIGNATORY_SLOT_SPECS, type SignatorySlotKey } from '../../../lib/letterAssets';
import type { CabinetMediaAsset, LetterSettingsConfig } from '../../../types/domain';

export interface WorkerLetterStatus {
  turnstileEnabled: boolean;
  googleOAuthConfigured: boolean;
  envTemplates: {
    aktif: boolean;
    skpi: boolean;
    izin: boolean;
    driveFolder: boolean;
  };
}

interface LetterConfigPanelProps {
  config: LetterSettingsConfig;
  workerStatus: WorkerLetterStatus | null;
  slotAssets: Partial<Record<SignatorySlotKey, CabinetMediaAsset | null>>;
  stripWhiteBg: boolean;
  savingConfig: boolean;
  uploadingSlot: SignatorySlotKey | null;
  onConfigChange: (next: LetterSettingsConfig) => void;
  onStripWhiteBgChange: (checked: boolean) => void;
  onUploadSignatoryImage: (slot: SignatorySlotKey, event: ChangeEvent<HTMLInputElement>) => void;
  onResetSignatoryImage: (slot: SignatorySlotKey) => void;
  onSaveConfig: () => void;
}

export function LetterConfigPanel({
  config,
  workerStatus,
  slotAssets,
  stripWhiteBg,
  savingConfig,
  uploadingSlot,
  onConfigChange,
  onStripWhiteBgChange,
  onUploadSignatoryImage,
  onResetSignatoryImage,
  onSaveConfig
}: LetterConfigPanelProps) {
  return (
    <div className="rounded-[8px] border border-border bg-white p-6">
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
          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  workerStatus.googleOAuthConfigured ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              />
              {workerStatus.googleOAuthConfigured
                ? 'Google OAuth Ready'
                : 'Google OAuth Pending Secrets'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  workerStatus.turnstileEnabled ? 'bg-emerald-600' : 'bg-zinc-400'
                }`}
              />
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
            onChange={(e) => onConfigChange({ ...config, secgenName: e.target.value })}
            className="w-full rounded-[6px] border border-border px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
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
            onChange={(e) => onConfigChange({ ...config, secgenNim: e.target.value })}
            className="w-full rounded-[6px] border border-border px-3 py-2 text-sm text-ink tabular-nums focus:border-navy focus:outline-none"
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
            onChange={(e) => onConfigChange({ ...config, kadivAcadsName: e.target.value })}
            className="w-full rounded-[6px] border border-border px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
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
            onChange={(e) => onConfigChange({ ...config, kadivAcadsNim: e.target.value })}
            className="w-full rounded-[6px] border border-border px-3 py-2 text-sm text-ink tabular-nums focus:border-navy focus:outline-none"
          />
        </div>
      </div>

      {/* Signatory & Stamp PNG Slots */}
      <div className="mt-5 rounded-[6px] border border-border bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
            <ImageIcon className="h-4 w-4 text-navy" />
            Signature &amp; Stamp Overrides (Optional — defaults stay inside Google Doc)
          </span>
          <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <input
              type="checkbox"
              checked={stripWhiteBg}
              onChange={(e) => onStripWhiteBgChange(e.target.checked)}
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
                className="flex flex-col justify-between rounded-[6px] border border-border bg-white p-3"
              >
                <div>
                  <div className="text-xs font-semibold text-ink">{spec.label}</div>
                  <div className="text-[11px] text-ink-muted tabular-nums">
                    Normalized slot: {spec.targetWidth}&times;{spec.targetHeight}px
                  </div>
                  <div className="mt-2 flex h-20 items-center justify-center rounded-[6px] border border-dashed border-border bg-surface p-2">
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
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] bg-navy px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-navy-hover">
                    <FileText className="h-3 w-3" />
                    {uploadingSlot === slotKey ? 'Uploading...' : 'Upload PNG'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingSlot !== null}
                      onChange={(e) => onUploadSignatoryImage(slotKey, e)}
                      className="sr-only"
                    />
                  </label>
                  {asset && (
                    <button
                      type="button"
                      disabled={uploadingSlot !== null}
                      onClick={() => onResetSignatoryImage(slotKey)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-border px-2.5 py-1.5 text-[11px] font-semibold text-ink-muted hover:text-red-700"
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
            onChange={(e) => onConfigChange({ ...config, templateDocIdAktif: e.target.value })}
            placeholder={
              workerStatus?.envTemplates.aktif
                ? 'Configured via Worker secret (override optional)'
                : 'Paste Google Doc URL or ID'
            }
            className="w-full rounded-[6px] border border-border px-3 py-2 font-mono text-xs text-ink focus:border-navy focus:outline-none"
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
            onChange={(e) => onConfigChange({ ...config, templateDocIdSkpi: e.target.value })}
            placeholder={
              workerStatus?.envTemplates.skpi
                ? 'Configured via Worker secret (override optional)'
                : 'Paste Google Doc URL or ID'
            }
            className="w-full rounded-[6px] border border-border px-3 py-2 font-mono text-xs text-ink focus:border-navy focus:outline-none"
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
            onChange={(e) => onConfigChange({ ...config, templateDocIdIzin: e.target.value })}
            placeholder={
              workerStatus?.envTemplates.izin
                ? 'Configured via Worker secret (override optional)'
                : 'Paste Google Doc URL or ID'
            }
            className="w-full rounded-[6px] border border-border px-3 py-2 font-mono text-xs text-ink focus:border-navy focus:outline-none"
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
            onChange={(e) => onConfigChange({ ...config, driveFolderId: e.target.value })}
            placeholder={
              workerStatus?.envTemplates.driveFolder
                ? 'Configured via Worker secret (override optional)'
                : 'Paste Drive Folder URL or ID'
            }
            className="w-full rounded-[6px] border border-border px-3 py-2 font-mono text-xs text-ink focus:border-navy focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="number-floor" className="mb-1 block text-xs font-semibold text-ink">
            Last Issued EXT Number Floor (Minimum 245 &rarr; Next starts at 246)
          </label>
          <input
            id="number-floor"
            type="number"
            min={245}
            value={config.lastIssuedNumberFloor}
            onChange={(e) =>
              onConfigChange({
                ...config,
                lastIssuedNumberFloor: Math.max(245, Number(e.target.value) || 245)
              })
            }
            className="w-full rounded-[6px] border border-border px-3 py-2 text-sm text-ink tabular-nums focus:border-navy focus:outline-none"
          />
        </div>
        <div className="flex items-end">
          <button
            type="button"
            disabled={savingConfig}
            onClick={onSaveConfig}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[6px] bg-navy px-5 text-xs font-semibold text-white transition-colors hover:bg-navy-hover disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingConfig ? 'Saving Settings...' : 'Save Signatories & Drive Config'}
          </button>
        </div>
      </div>
    </div>
  );
}
