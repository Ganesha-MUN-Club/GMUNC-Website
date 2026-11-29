import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { LetterAttachmentInput } from '../../src/types/domain';
import { base64ToUint8Array, uint8ArrayToBase64Url } from './firestoreRest';
import type { LettersWorkerEnv } from './types';

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;

export async function signMediaPath(
  mediaId: string,
  expEpochSec: number,
  env: LettersWorkerEnv | undefined
): Promise<string> {
  const secret = env?.LETTER_ASSET_SECRET || env?.GOOGLE_CLIENT_SECRET || 'gmunc-ephemeral-media-key';
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${mediaId}:${expEpochSec}`)
  );
  return uint8ArrayToBase64Url(new Uint8Array(sig));
}

export async function verifyMediaSignature(
  mediaId: string,
  expStr: string | undefined,
  sigStr: string | undefined,
  env: LettersWorkerEnv | undefined
): Promise<boolean> {
  if (!expStr || !sigStr) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = await signMediaPath(mediaId, exp, env);
  if (expected.length !== sigStr.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ sigStr.charCodeAt(i);
  }
  return diff === 0;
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
