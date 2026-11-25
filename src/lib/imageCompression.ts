export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_STORED_DATA_URL_BYTES = 480_000;

export type SupportedMediaMime = 'image/webp' | 'image/jpeg' | 'image/png';

export interface CompressedImageResult {
  dataUrl: string;
  mimeType: SupportedMediaMime;
  width: number;
  height: number;
  byteSize: number;
}

export function validateImageFile(file: {
  type: string;
  size: number;
}): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as SupportedMediaMime)) {
    return {
      ok: false,
      error: 'Unsupported file format. Please choose a JPG, PNG, or WebP image.'
    };
  }
  if (file.size <= 0) {
    return {
      ok: false,
      error: 'The selected image file is empty.'
    };
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'Image file exceeds the 15 MB selection limit. Please choose a smaller export.'
    };
  }
  return { ok: true };
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image file.'));
    img.src = src;
  });
}

function encodeCanvasAtQuality(
  canvas: HTMLCanvasElement,
  mimeType: SupportedMediaMime,
  quality: number
): string {
  const dataUrl = canvas.toDataURL(mimeType, quality);
  if (dataUrl.startsWith(`data:${mimeType};base64,`)) {
    return dataUrl;
  }
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Resizes and compresses a cabinet portrait in the browser so it fits cleanly
 * inside a single Cloud Firestore Spark document (< 480 KB) with zero object storage cost.
 */
export async function compressImageForFirestore(file: File): Promise<CompressedImageResult> {
  const validation = validateImageFile(file);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const maxWidths = [1400, 1120, 900];
    const qualitySteps = [0.82, 0.72, 0.62, 0.52, 0.42];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Browser canvas context is unavailable for image compression.');
    }

    for (const maxWidth of maxWidths) {
      const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
      const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
      const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

      canvas.width = targetWidth;
      canvas.height = targetHeight;
      ctx.clearRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      for (const quality of qualitySteps) {
        const dataUrl = encodeCanvasAtQuality(canvas, 'image/webp', quality);
        const mimeMatch = /^data:(image\/(?:webp|jpeg|png));base64,/.exec(dataUrl);
        const resolvedMime = (mimeMatch?.[1] ?? 'image/jpeg') as SupportedMediaMime;

        if (dataUrl.length <= MAX_STORED_DATA_URL_BYTES) {
          return {
            dataUrl,
            mimeType: resolvedMime,
            width: targetWidth,
            height: targetHeight,
            byteSize: dataUrl.length
          };
        }
      }
    }

    throw new Error(
      'Image could not be compressed below 480 KB for Firestore Spark storage. Try a lower-resolution photo.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
