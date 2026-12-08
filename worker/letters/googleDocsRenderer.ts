import { buildPlaceholderMap } from '../../src/lib/lettersModel';
import type { LetterAttachmentInput, LetterRequest, LetterSettingsConfig } from '../../src/types/domain';
import { appendLampiranToPdf, sealMediaAssetToken } from './lampiranPdf';
import type {
  DocsEmbeddedObjectInfo,
  GoogleDocsObjectContainer,
  LettersWorkerEnv
} from './types';

function collectBodyImages(docJson: GoogleDocsObjectContainer): DocsEmbeddedObjectInfo[] {
  const containers: GoogleDocsObjectContainer[] = [docJson];
  if (Array.isArray(docJson.tabs) && docJson.tabs[0]?.documentTab) {
    containers.push(docJson.tabs[0].documentTab);
  }

  const results: DocsEmbeddedObjectInfo[] = [];
  const seen = new Set<string>();

  for (const container of containers) {
    for (const [objectId, val] of Object.entries(container.positionedObjects ?? {})) {
      if (seen.has(objectId)) continue;
      seen.add(objectId);
      const props = val.positionedObjectProperties;
      const emb = props?.embeddedObject;
      results.push({
        objectId,
        title: (emb?.title ?? '').trim(),
        description: (emb?.description ?? '').trim(),
        widthPt: emb?.size?.width?.magnitude ?? 0,
        heightPt: emb?.size?.height?.magnitude ?? 0,
        leftOffsetPt: props?.positioning?.leftOffset?.magnitude ?? null
      });
    }
    for (const [objectId, val] of Object.entries(container.inlineObjects ?? {})) {
      if (seen.has(objectId)) continue;
      seen.add(objectId);
      const emb = val.inlineObjectProperties?.embeddedObject;
      results.push({
        objectId,
        title: (emb?.title ?? '').trim(),
        description: (emb?.description ?? '').trim(),
        widthPt: emb?.size?.width?.magnitude ?? 0,
        heightPt: emb?.size?.height?.magnitude ?? 0,
        leftOffsetPt: null
      });
    }
  }

  return results;
}

function matchImageObjectId(
  images: DocsEmbeddedObjectInfo[],
  slot: 'stamp' | 'secgen' | 'kadivAcads'
): string | null {
  const marker =
    slot === 'stamp'
      ? 'GMUNC_STAMP'
      : slot === 'secgen'
        ? 'SECGEN_SIGNATURE'
        : 'KADIV_ACADS_SIGNATURE';

  const byTag = images.find(
    (img) => img.title.toUpperCase() === marker || img.description.toUpperCase() === marker
  );
  if (byTag) {
    return byTag.objectId;
  }

  if (slot === 'stamp') {
    const candidate = images.find(
      (img) => img.widthPt > 0 && img.heightPt > 0 && img.widthPt / img.heightPt < 1.8
    );
    return candidate?.objectId ?? null;
  }

  const wideCandidates = images.filter(
    (img) => img.widthPt > 0 && img.heightPt > 0 && img.widthPt / img.heightPt >= 1.8
  );
  if (wideCandidates.length === 0) return null;

  if (slot === 'secgen') {
    const sortedRightFirst = [...wideCandidates].sort(
      (a, b) => (b.leftOffsetPt ?? 300) - (a.leftOffsetPt ?? 300)
    );
    return sortedRightFirst[0]?.objectId ?? null;
  }

  const leftMost = [...wideCandidates].sort(
    (a, b) => (a.leftOffsetPt ?? 999) - (b.leftOffsetPt ?? 999)
  );
  return leftMost[0] && (leftMost[0].leftOffsetPt ?? 999) < 160 ? leftMost[0].objectId : null;
}

async function uploadPdfFlatToDrive(
  accessToken: string,
  folderId: string,
  fileName: string,
  pdfBytes: Uint8Array
): Promise<{ id: string; webViewLink: string }> {
  const boundary = `gmunc_drive_${crypto.randomUUID().replace(/-/g, '')}`;
  const metadataPart = JSON.stringify({
    name: fileName,
    parents: [folderId],
    mimeType: 'application/pdf'
  });

  const headerPart = new TextEncoder().encode(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataPart}\r\n--${boundary}\r\nContent-Type: application/pdf\r\n\r\n`
  );
  const closingPart = new TextEncoder().encode(`\r\n--${boundary}--`);

  const combined = new Uint8Array(headerPart.length + pdfBytes.length + closingPart.length);
  combined.set(headerPart, 0);
  combined.set(pdfBytes, headerPart.length);
  combined.set(closingPart, headerPart.length + pdfBytes.length);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: combined,
      signal: AbortSignal.timeout(20000)
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive upload failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { id?: string; webViewLink?: string };
  if (!data.id) {
    throw new Error('Google Drive upload response did not include file id.');
  }
  return {
    id: data.id,
    webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`
  };
}

export async function renderAndArchiveLetterPdf(params: {
  env: LettersWorkerEnv | undefined;
  googleAccessToken: string;
  adminBearerToken: string;
  origin: string;
  requestId: string;
  templateId: string;
  driveFolderId: string;
  request: LetterRequest;
  settings: LetterSettingsConfig;
  letterNumber: string;
  tanggalSurat: string;
  lampiranLabel: string;
  lampiranPageCount: number;
  pdfFileName: string;
  attachment: LetterAttachmentInput | null;
}): Promise<{
  finalPdfBytes: Uint8Array;
  uploadedDriveFile: { id: string; webViewLink: string };
}> {
  const {
    env,
    googleAccessToken,
    adminBearerToken,
    origin,
    requestId,
    templateId,
    driveFolderId,
    request,
    settings,
    letterNumber,
    tanggalSurat,
    lampiranLabel,
    lampiranPageCount,
    pdfFileName,
    attachment
  } = params;

  // Copy master template as a native Google Doc -> populate text + optional custom images -> export PDF -> cleanup
  const copyRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(templateId)}/copy`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${googleAccessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: `TMP_${requestId}_${pdfFileName}`,
        mimeType: 'application/vnd.google-apps.document'
      }),
      signal: AbortSignal.timeout(15000)
    }
  );
  if (!copyRes.ok) {
    const errText = await copyRes.text();
    throw new Error(`Google Drive copy template failed (${copyRes.status}): ${errText}`);
  }
  const copied = (await copyRes.json()) as { id?: string };
  const tempDocId = copied.id;
  if (!tempDocId) {
    throw new Error('Google Drive copy response omitted file id.');
  }

  let basePdfBytes: Uint8Array;
  try {
    const placeholderMap = buildPlaceholderMap(request, settings, {
      letterNumber,
      tanggalSurat,
      lampiranLabel
    });

    const batchRequests: Array<Record<string, unknown>> = Object.entries(placeholderMap).map(
      ([tag, replaceText]) => ({
        replaceAllText: {
          containsText: { text: tag, matchCase: true },
          replaceText
        }
      })
    );

    const hasCustomAssets = Boolean(
      settings.secgenSignatureMediaId ||
        settings.stampMediaId ||
        (request.letterType === 'izin' && settings.kadivAcadsSignatureMediaId)
    );

    if (hasCustomAssets) {
      const docGetRes = await fetch(
        `https://docs.googleapis.com/v1/documents/${encodeURIComponent(tempDocId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${googleAccessToken}` },
          signal: AbortSignal.timeout(15000)
        }
      );
      if (docGetRes.ok) {
        const docJson = (await docGetRes.json()) as GoogleDocsObjectContainer;
        const bodyImages = collectBodyImages(docJson);
        const expSec = Math.floor(Date.now() / 1000) + 300;

        const assetTargets: Array<{ slot: 'stamp' | 'secgen' | 'kadivAcads'; mediaId: string }> = [
          { slot: 'stamp', mediaId: settings.stampMediaId },
          { slot: 'secgen', mediaId: settings.secgenSignatureMediaId },
          ...(request.letterType === 'izin'
            ? [{ slot: 'kadivAcads' as const, mediaId: settings.kadivAcadsSignatureMediaId }]
            : [])
        ];

        for (const target of assetTargets) {
          if (!target.mediaId) continue;
          const objectId = matchImageObjectId(bodyImages, target.slot);
          if (!objectId) continue;
          const seal = await sealMediaAssetToken(target.mediaId, expSec, adminBearerToken, env);
          const signedUri = `${origin}/api/letters/assets/${encodeURIComponent(target.mediaId)}?seal=${encodeURIComponent(seal)}`;
          batchRequests.push({
            replaceImage: {
              imageObjectId: objectId,
              uri: signedUri,
              imageReplaceMethod: 'CENTER_CROP'
            }
          });
        }
      }
    }

    const updateRes = await fetch(
      `https://docs.googleapis.com/v1/documents/${encodeURIComponent(tempDocId)}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${googleAccessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ requests: batchRequests }),
        signal: AbortSignal.timeout(20000)
      }
    );
    if (!updateRes.ok) {
      const errText = await updateRes.text();
      throw new Error(`Google Docs batchUpdate failed (${updateRes.status}): ${errText}`);
    }

    const exportRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(tempDocId)}/export?mimeType=application/pdf`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${googleAccessToken}` },
        signal: AbortSignal.timeout(20000)
      }
    );
    if (!exportRes.ok) {
      const errText = await exportRes.text();
      throw new Error(`Google Drive PDF export failed (${exportRes.status}): ${errText}`);
    }
    basePdfBytes = new Uint8Array(await exportRes.arrayBuffer());
  } finally {
    await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(tempDocId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${googleAccessToken}` },
        signal: AbortSignal.timeout(8000)
      }
    ).catch((cleanupErr) => {
      console.error('Temporary Google Doc cleanup failed:', cleanupErr);
    });
  }

  const finalPdfBytes =
    attachment && lampiranPageCount > 0
      ? await appendLampiranToPdf(basePdfBytes, attachment)
      : basePdfBytes;

  const uploadedDriveFile = await uploadPdfFlatToDrive(
    googleAccessToken,
    driveFolderId,
    pdfFileName,
    finalPdfBytes
  );

  return { finalPdfBytes, uploadedDriveFile };
}
