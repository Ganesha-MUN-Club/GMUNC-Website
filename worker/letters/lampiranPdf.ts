import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { LetterAttachmentInput } from '../../src/types/domain';
import {
  base64ToUint8Array,
  base64UrlToUint8Array,
  uint8ArrayToBase64Url
} from './firestoreRest';
import type { LettersWorkerEnv } from './types';

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;
const AES_GCM_IV_BYTES = 12;
const MIN_SEALED_PAYLOAD_BYTES = 30;

async function deriveAssetAesKey(
  env: LettersWorkerEnv | undefined,
  usage: 'encrypt' | 'decrypt'
): Promise<CryptoKey | null> {
  const rawSecret = (env?.LETTER_ASSET_SECRET || env?.GOOGLE_CLIENT_SECRET || '').trim();
  if (!rawSecret) {
    return null;
  }
  const keyMaterial = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`gmunc-letter-asset-v1:${rawSecret}`)
  );
  return crypto.subtle.importKey(
    'raw',
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage]
  );
}

/**
 * Encrypts a short-lived admin bearer token + expiry with AES-256-GCM bound to `mediaId`
 * via `additionalData` so Google Docs `replaceImage` fetches can authenticate against
 * admin-locked `site_media` slots without exposing raw signature/stamp PNGs publicly.
 */
export async function sealMediaAssetToken(
  mediaId: string,
  expEpochSec: number,
  bearerToken: string,
  env: LettersWorkerEnv | undefined
): Promise<string> {
  const trimmedBearer = bearerToken.trim();
  if (!mediaId || !trimmedBearer || !Number.isFinite(expEpochSec)) {
    throw new Error('Invalid parameters for sealing letter asset token.');
  }
  const key = await deriveAssetAesKey(env, 'encrypt');
  if (!key) {
    throw new Error(
      'Missing LETTER_ASSET_SECRET or GOOGLE_CLIENT_SECRET required to seal letter asset URLs.'
    );
  }

  const iv = crypto.getRandomValues(new Uint8Array(AES_GCM_IV_BYTES));
  const plaintext = new TextEncoder().encode(
    JSON.stringify({ e: Math.trunc(expEpochSec), t: trimmedBearer })
  );
  const ciphertextBuf = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: new TextEncoder().encode(mediaId)
    },
    key,
    plaintext
  );

  const cipherBytes = new Uint8Array(ciphertextBuf);
  const combined = new Uint8Array(iv.length + cipherBytes.length);
  combined.set(iv, 0);
  combined.set(cipherBytes, iv.length);
  return uint8ArrayToBase64Url(combined);
}

/**
 * Decrypts and validates a sealed asset token, failing closed (`null`) if secrets are missing,
 * ciphertext/AAD was tampered with, or the token TTL has expired.
 */
export async function unsealMediaAssetToken(
  mediaId: string,
  sealStr: string | undefined,
  env: LettersWorkerEnv | undefined
): Promise<{ bearerToken: string; expEpochSec: number } | null> {
  if (!mediaId || !sealStr || !sealStr.trim()) {
    return null;
  }
  const key = await deriveAssetAesKey(env, 'decrypt');
  if (!key) {
    return null;
  }

  let combined: Uint8Array<ArrayBuffer>;
  try {
    combined = base64UrlToUint8Array(sealStr.trim());
  } catch {
    return null;
  }
  if (combined.byteLength < MIN_SEALED_PAYLOAD_BYTES) {
    return null;
  }

  const iv = combined.slice(0, AES_GCM_IV_BYTES);
  const ciphertext = combined.slice(AES_GCM_IV_BYTES);
  try {
    const plainBuf = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: new TextEncoder().encode(mediaId)
      },
      key,
      ciphertext
    );
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf)) as {
      e?: unknown;
      t?: unknown;
    };
    if (
      typeof parsed.e !== 'number' ||
      !Number.isFinite(parsed.e) ||
      parsed.e < Math.floor(Date.now() / 1000) ||
      typeof parsed.t !== 'string' ||
      !parsed.t.trim()
    ) {
      return null;
    }
    return { bearerToken: parsed.t.trim(), expEpochSec: parsed.e };
  } catch {
    return null;
  }
}

export async function countAttachmentPages(attachment: LetterAttachmentInput | null): Promise<number> {
  if (!attachment) {
    return 0;
  }
  if (attachment.mimeType === 'application/pdf') {
    const pdfDoc = await PDFDocument.load(base64ToUint8Array(attachment.base64Data));
    return Math.max(1, pdfDoc.getPageCount());
  }
  return 1;
}

export async function appendLampiranToPdf(
  mainPdfBytes: Uint8Array,
  attachment: LetterAttachmentInput
): Promise<Uint8Array> {
  const merged = await PDFDocument.load(mainPdfBytes);
  const rawBytes = base64ToUint8Array(attachment.base64Data);

  if (attachment.mimeType === 'application/pdf') {
    const extraPdf = await PDFDocument.load(rawBytes);
    const copiedPages = await merged.copyPages(extraPdf, extraPdf.getPageIndices());
    for (const page of copiedPages) {
      merged.addPage(page);
    }
    return merged.save();
  }

  const page = merged.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);
  const font = await merged.embedFont(StandardFonts.TimesRoman);
  const embeddedImg =
    attachment.mimeType === 'image/png'
      ? await merged.embedPng(rawBytes)
      : await merged.embedJpg(rawBytes);

  const margin = 56;
  page.drawText('Lampiran', {
    x: margin,
    y: A4_HEIGHT_PT - margin,
    size: 12,
    font,
    color: rgb(0, 0, 0)
  });

  const maxW = A4_WIDTH_PT - margin * 2;
  const maxH = A4_HEIGHT_PT - margin * 2 - 28;
  const scale = Math.min(maxW / embeddedImg.width, maxH / embeddedImg.height, 1);
  const drawW = embeddedImg.width * scale;
  const drawH = embeddedImg.height * scale;

  page.drawImage(embeddedImg, {
    x: margin,
    y: A4_HEIGHT_PT - margin - 24 - drawH,
    width: drawW,
    height: drawH
  });

  return merged.save();
}
