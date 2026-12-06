import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where
} from 'firebase/firestore/lite';
import { MAX_RAW_IMAGE_BYTES, MAX_STORED_DATA_URL_BYTES } from './imageCompression';
import { getFirebaseDb } from './firebase';
import {
  DEFAULT_LETTER_SETTINGS,
  LETTER_SIGNATORY_MEDIA_IDS,
  extractGoogleResourceId
} from './lettersModel';
import type {
  CabinetMediaAsset,
  LetterAttachmentInput,
  LetterRequest,
  LetterSettingsConfig,
  LetterStatus,
  LetterType
} from '../types/domain';

export type SignatorySlotKey = 'secgen' | 'kadivAcads' | 'stamp';

export const SIGNATORY_SLOT_SPECS: Record<
  SignatorySlotKey,
  {
    mediaId: string;
    targetWidth: number;
    targetHeight: number;
    label: string;
  }
> = {
  secgen: {
    mediaId: LETTER_SIGNATORY_MEDIA_IDS.secgen,
    targetWidth: 684,
    targetHeight: 224,
    label: 'Secretary General Signature'
  },
  kadivAcads: {
    mediaId: LETTER_SIGNATORY_MEDIA_IDS.kadivAcads,
    targetWidth: 820,
    targetHeight: 200,
    label: 'Kadiv Academics Signature'
  },
  stamp: {
    mediaId: LETTER_SIGNATORY_MEDIA_IDS.stamp,
    targetWidth: 400,
    targetHeight: 337,
    label: 'GMUNC Official Stamp'
  }
};

export const LAMPIRAN_CHUNK_CHAR_SIZE = 600_000;
export const MAX_LAMPIRAN_PDF_BYTES = 2_400_000;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the uploaded image file.'));
    img.src = src;
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Normalizes an uploaded signature or stamp image in the browser:
 * optionally knocks out white scanner paper backgrounds to true transparency,
 * crops tightly around visible strokes, and centers inside the fixed slot aspect ratio
 * so Google Docs ReplaceImageRequest never crops strokes.
 */
export async function normalizeSignatoryPngForSlot(
  file: File,
  slot: SignatorySlotKey,
  options: { stripWhiteBackground?: boolean } = {}
): Promise<CabinetMediaAsset> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Unsupported file type. Please upload a PNG, JPG, or WebP image.');
  }
  if (file.size <= 0 || file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('File must be between 1 byte and 15 MB.');
  }

  const spec = SIGNATORY_SLOT_SPECS[slot];
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await loadImage(objectUrl);
    const srcCanvas = document.createElement('canvas');
    const maxSampleDim = 1600;
    const sampleScale = Math.min(
      1,
      maxSampleDim / Math.max(1, img.naturalWidth, img.naturalHeight)
    );
    const sw = Math.max(1, Math.round(img.naturalWidth * sampleScale));
    const sh = Math.max(1, Math.round(img.naturalHeight * sampleScale));
    srcCanvas.width = sw;
    srcCanvas.height = sh;

    const sctx = srcCanvas.getContext('2d');
    if (!sctx) {
      throw new Error('Browser canvas context is unavailable.');
    }
    sctx.drawImage(img, 0, 0, sw, sh);

    const imgData = sctx.getImageData(0, 0, sw, sh);
    const data = imgData.data;
    const stripWhite = Boolean(options.stripWhiteBackground);

    let minX = sw;
    let minY = sh;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < sh; y += 1) {
      for (let x = 0; x < sw; x += 1) {
        const idx = (y * sw + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        let a = data[idx + 3];

        if (stripWhite && a > 0) {
          const minChannel = Math.min(r, g, b);
          if (minChannel >= 238) {
            a = 0;
          } else if (minChannel >= 210) {
            a = Math.round(a * ((238 - minChannel) / 28));
          }
          data[idx + 3] = a;
        }

        if (a > 12) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (stripWhite) {
      sctx.putImageData(imgData, 0, 0);
    }

    const hasInk = maxX >= minX && maxY >= minY;
    const pad = 8;
    const cropX = hasInk ? Math.max(0, minX - pad) : 0;
    const cropY = hasInk ? Math.max(0, minY - pad) : 0;
    const cropW = hasInk ? Math.min(sw - cropX, maxX - minX + 1 + pad * 2) : sw;
    const cropH = hasInk ? Math.min(sh - cropY, maxY - minY + 1 + pad * 2) : sh;

    const scales = [1, 0.75, 0.55];
    for (const dimFactor of scales) {
      const targetWidth = Math.max(120, Math.round(spec.targetWidth * dimFactor));
      const targetHeight = Math.max(60, Math.round(spec.targetHeight * dimFactor));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = targetWidth;
      outCanvas.height = targetHeight;
      const octx = outCanvas.getContext('2d');
      if (!octx) {
        throw new Error('Browser canvas context is unavailable.');
      }

      const margin = Math.max(2, Math.round(4 * dimFactor));
      const availW = targetWidth - margin * 2;
      const availH = targetHeight - margin * 2;
      const fitScale = Math.min(availW / cropW, availH / cropH);
      const drawW = Math.max(1, Math.round(cropW * fitScale));
      const drawH = Math.max(1, Math.round(cropH * fitScale));
      const drawX = Math.floor((targetWidth - drawW) / 2);
      const drawY = Math.floor((targetHeight - drawH) / 2);

      octx.clearRect(0, 0, targetWidth, targetHeight);
      octx.drawImage(srcCanvas, cropX, cropY, cropW, cropH, drawX, drawY, drawW, drawH);

      const dataUrl = outCanvas.toDataURL('image/png');
      if (dataUrl.length <= MAX_STORED_DATA_URL_BYTES) {
        return {
          dataUrl,
          mimeType: 'image/png',
          width: targetWidth,
          height: targetHeight,
          byteSize: dataUrl.length,
          updatedAt: Date.now()
        };
      }
    }

    throw new Error(
      'Normalized PNG exceeds Firestore 480 KB asset limit. Please upload a simpler transparent scan.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Prepares a Surat Izin Lampiran rundown upload (PDF/PNG/JPG/WebP) into a PDF-lib compatible
 * payload (`application/pdf`, `image/png`, or `image/jpeg`).
 */
export async function prepareLampiranUpload(file: File): Promise<LetterAttachmentInput> {
  if (file.size <= 0 || file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('Attachment must be between 1 byte and 15 MB.');
  }

  if (file.type === 'application/pdf') {
    if (file.size > MAX_LAMPIRAN_PDF_BYTES) {
      throw new Error(
        'PDF attachment exceeds 2.4 MB. Please compress the PDF or upload a PNG/JPG screenshot.'
      );
    }
    const buf = await file.arrayBuffer();
    return {
      fileName: file.name || 'lampiran.pdf',
      mimeType: 'application/pdf',
      base64Data: arrayBufferToBase64(buf)
    };
  }

  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Unsupported Lampiran format. Please upload a PDF, PNG, JPG, or WebP file.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas context is unavailable.');
    }

    const maxDims = [1600, 1200, 900];
    const targetMime: 'image/png' | 'image/jpeg' =
      file.type === 'image/png' ? 'image/png' : 'image/jpeg';

    for (const maxDim of maxDims) {
      const scale = Math.min(1, maxDim / Math.max(1, img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (targetMime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const qualities = targetMime === 'image/png' ? [undefined] : [0.85, 0.75, 0.62];
      for (const quality of qualities) {
        const dataUrl = canvas.toDataURL(targetMime, quality);
        const commaIdx = dataUrl.indexOf(',');
        const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
        if (base64Data.length <= 1_600_000) {
          return {
            fileName: file.name || (targetMime === 'image/png' ? 'lampiran.png' : 'lampiran.jpg'),
            mimeType: targetMime,
            base64Data
          };
        }
      }
    }

    throw new Error('Could not compress Lampiran image below 1.2 MB. Try a clearer crop.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export async function fetchLetterSettings(): Promise<LetterSettingsConfig> {
  const db = getFirebaseDb();
  if (!db) {
    return DEFAULT_LETTER_SETTINGS;
  }
  const snap = await getDoc(doc(db, 'letter_settings', 'config'));
  if (!snap.exists()) {
    return DEFAULT_LETTER_SETTINGS;
  }
  const data = snap.data() as Record<string, unknown>;
  return {
    secgenName: asString(data.secgenName, DEFAULT_LETTER_SETTINGS.secgenName),
    secgenNim: asString(data.secgenNim, DEFAULT_LETTER_SETTINGS.secgenNim),
    kadivAcadsName: asString(data.kadivAcadsName, DEFAULT_LETTER_SETTINGS.kadivAcadsName),
    kadivAcadsNim: asString(data.kadivAcadsNim, DEFAULT_LETTER_SETTINGS.kadivAcadsNim),
    secgenSignatureMediaId: asString(data.secgenSignatureMediaId),
    kadivAcadsSignatureMediaId: asString(data.kadivAcadsSignatureMediaId),
    stampMediaId: asString(data.stampMediaId),
    templateDocIdAktif: asString(data.templateDocIdAktif),
    templateDocIdSkpi: asString(data.templateDocIdSkpi),
    templateDocIdIzin: asString(data.templateDocIdIzin),
    driveFolderId: asString(data.driveFolderId),
    lastIssuedNumberFloor: Math.max(
      245,
      Math.trunc(asNumber(data.lastIssuedNumberFloor, DEFAULT_LETTER_SETTINGS.lastIssuedNumberFloor))
    ),
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : undefined
  };
}

export async function saveLetterSettings(config: LetterSettingsConfig): Promise<LetterSettingsConfig> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase Firestore is not configured in this environment.');
  }
  const cleaned: LetterSettingsConfig = {
    secgenName: config.secgenName.trim(),
    secgenNim: config.secgenNim.trim(),
    kadivAcadsName: config.kadivAcadsName.trim(),
    kadivAcadsNim: config.kadivAcadsNim.trim(),
    secgenSignatureMediaId: config.secgenSignatureMediaId.trim(),
    kadivAcadsSignatureMediaId: config.kadivAcadsSignatureMediaId.trim(),
    stampMediaId: config.stampMediaId.trim(),
    templateDocIdAktif: extractGoogleResourceId(config.templateDocIdAktif),
    templateDocIdSkpi: extractGoogleResourceId(config.templateDocIdSkpi),
    templateDocIdIzin: extractGoogleResourceId(config.templateDocIdIzin),
    driveFolderId: extractGoogleResourceId(config.driveFolderId),
    lastIssuedNumberFloor: Math.max(245, Math.trunc(config.lastIssuedNumberFloor || 245)),
    updatedAt: Date.now()
  };

  await setDoc(doc(db, 'letter_settings', 'config'), cleaned);
  return cleaned;
}

export async function fetchSignatoryMediaAsset(mediaId: string): Promise<CabinetMediaAsset | null> {
  const db = getFirebaseDb();
  if (!db || !mediaId.trim()) {
    return null;
  }
  const snap = await getDoc(doc(db, 'site_media', mediaId.trim()));
  if (!snap.exists()) {
    return null;
  }
  const data = snap.data() as Record<string, unknown>;
  if (typeof data.dataUrl !== 'string') {
    return null;
  }
  return {
    dataUrl: data.dataUrl,
    mimeType:
      data.mimeType === 'image/png' ||
      data.mimeType === 'image/jpeg' ||
      data.mimeType === 'image/webp'
        ? data.mimeType
        : 'image/png',
    width: asNumber(data.width, 1),
    height: asNumber(data.height, 1),
    byteSize: asNumber(data.byteSize, data.dataUrl.length),
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : undefined
  };
}

export async function saveSignatoryMediaAsset(
  mediaId: string,
  asset: CabinetMediaAsset
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase Firestore is not configured in this environment.');
  }
  await setDoc(doc(db, 'site_media', mediaId), {
    dataUrl: asset.dataUrl,
    mimeType: asset.mimeType,
    width: asset.width,
    height: asset.height,
    byteSize: asset.byteSize,
    updatedAt: asset.updatedAt ?? Date.now()
  });
}

export async function deleteSignatoryMediaAsset(mediaId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase Firestore is not configured in this environment.');
  }
  await deleteDoc(doc(db, 'site_media', mediaId));
}

function parseLetterRequestDoc(id: string, data: Record<string, unknown>): LetterRequest {
  const rawType = asString(data.letterType, 'aktif');
  const letterType: LetterType =
    rawType === 'skpi' || rawType === 'izin' ? rawType : 'aktif';
  const rawStatus = asString(data.status, 'pending');
  const status: LetterStatus =
    rawStatus === 'approved' || rawStatus === 'rejected' ? rawStatus : 'pending';

  return {
    id,
    letterType,
    status,
    requesterEmail: asString(data.requesterEmail),
    nama: asString(data.nama),
    nim: asString(data.nim),
    fakultas: asString(data.fakultas),
    programStudi: asString(data.programStudi),
    roles: Array.isArray(data.roles)
      ? data.roles.filter((r): r is string => typeof r === 'string')
      : [],
    tujuanSurat: asString(data.tujuanSurat),
    namaKompetisi: asString(data.namaKompetisi),
    tanggalKompetisi: asString(data.tanggalKompetisi),
    namaKegiatanIzin: asString(data.namaKegiatanIzin),
    tanggalKegiatanIzin: asString(data.tanggalKegiatanIzin),
    attachmentCount: asNumber(data.attachmentCount, 0),
    attachmentMimeType: asString(data.attachmentMimeType),
    attachmentFileName: asString(data.attachmentFileName),
    letterNumber: asString(data.letterNumber),
    driveFileId: asString(data.driveFileId),
    driveWebViewLink: asString(data.driveWebViewLink),
    rejectionReason: asString(data.rejectionReason),
    createdAt: asNumber(data.createdAt, 0),
    updatedAt: asNumber(data.updatedAt, 0),
    approvedAt: typeof data.approvedAt === 'number' ? data.approvedAt : undefined,
    rejectedAt: typeof data.rejectedAt === 'number' ? data.rejectedAt : undefined
  };
}

export async function fetchLetterRequests(): Promise<LetterRequest[]> {
  const db = getFirebaseDb();
  if (!db) {
    return [];
  }
  const snap = await getDocs(collection(db, 'letter_requests'));
  const items = snap.docs.map((entry) =>
    parseLetterRequestDoc(entry.id, entry.data() as Record<string, unknown>)
  );
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function fetchLetterRequestById(requestId: string): Promise<LetterRequest | null> {
  const db = getFirebaseDb();
  if (!db || !requestId.trim()) {
    return null;
  }
  const snap = await getDoc(doc(db, 'letter_requests', requestId.trim()));
  if (!snap.exists()) {
    return null;
  }
  return parseLetterRequestDoc(snap.id, snap.data() as Record<string, unknown>);
}

export async function fetchLetterAttachmentDataUrl(
  requestId: string
): Promise<{ dataUrl: string; mimeType: string; fileName: string } | null> {
  const db = getFirebaseDb();
  if (!db || !requestId.trim()) {
    return null;
  }
  const q = query(collection(db, 'letter_attachments'), where('requestId', '==', requestId.trim()));
  const snap = await getDocs(q);
  if (snap.empty) {
    return null;
  }
  const chunks = snap.docs
    .map((d) => d.data() as Record<string, unknown>)
    .sort((a, b) => asNumber(a.chunkIndex) - asNumber(b.chunkIndex));
  const mimeType = asString(chunks[0]?.mimeType, 'application/pdf');
  const fileName = asString(chunks[0]?.fileName, 'lampiran');
  const base64 = chunks.map((c) => asString(c.base64Data)).join('');
  if (!base64) {
    return null;
  }
  return {
    dataUrl: `data:${mimeType};base64,${base64}`,
    mimeType,
    fileName
  };
}

export async function fetchCurrentLetterLastSeq(): Promise<number> {
  const db = getFirebaseDb();
  if (!db) {
    return DEFAULT_LETTER_SETTINGS.lastIssuedNumberFloor;
  }
  const snap = await getDoc(doc(db, 'letter_counters', 'ext'));
  if (!snap.exists()) {
    return DEFAULT_LETTER_SETTINGS.lastIssuedNumberFloor;
  }
  const data = snap.data() as Record<string, unknown>;
  return Math.max(
    DEFAULT_LETTER_SETTINGS.lastIssuedNumberFloor,
    Math.trunc(asNumber(data.lastSeq, DEFAULT_LETTER_SETTINGS.lastIssuedNumberFloor))
  );
}
