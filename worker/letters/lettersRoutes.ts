import { Hono } from 'hono';
import {
  LETTER_TYPES,
  buildLetterPdfFileName,
  cleanRoleList,
  extractGoogleResourceId,
  formatIndonesianDate,
  formatLampiranLabel,
  formatLetterNumber,
  validateLetterSubmission
} from '../../src/lib/lettersModel';
import type { LetterAttachmentInput, LetterSubmissionInput } from '../../src/types/domain';
import {
  base64ToUint8Array,
  decodeFirestoreDocument,
  firestoreGetDoc,
  firestorePatchDoc,
  firestoreQueryByRequestId,
  getProjectId,
  getServiceAccountAccessToken,
  hasServiceAccountConfig,
  hydrateLetterRequest,
  hydrateLetterSettings,
  incrementLetterCounterAtomically,
  serializeLetterRequestUpdate,
  verifyAdminBearerToken
} from './firestoreRest';
import { renderAndArchiveLetterPdf } from './googleDocsRenderer';
import { countAttachmentPages, unsealMediaAssetToken } from './lampiranPdf';
import {
  exchangeGoogleAccessToken,
  hasGoogleOAuthConfig,
  sendApprovedLetterEmail,
  sendRejectedLetterEmail,
  sendSubmissionAlertEmail
} from './mailDelivery';
import type { LettersWorkerEnv } from './types';

const CHUNK_CHAR_SIZE = 600_000;
const SUBMIT_RATE_WINDOW_MS = 10 * 60 * 1000;
const SUBMIT_RATE_MAX_REQUESTS = 5;
const TRUSTED_EXACT_ORIGINS = new Set([
  'https://gmuncitb.org',
  'https://www.gmuncitb.org',
  'https://gmunc.gmunc-itb.workers.dev'
]);

const submitRateBuckets = new Map<string, number[]>();

export function resetSubmitRateLimiterForTests(): void {
  submitRateBuckets.clear();
}

function checkSubmitRateLimit(
  clientIp: string | undefined,
  nowMs = Date.now()
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const ip = (clientIp ?? '').trim();
  if (!ip) {
    return { allowed: true };
  }

  if (submitRateBuckets.size > 500) {
    for (const [key, timestamps] of submitRateBuckets.entries()) {
      const active = timestamps.filter((ts) => nowMs - ts < SUBMIT_RATE_WINDOW_MS);
      if (active.length === 0) {
        submitRateBuckets.delete(key);
      } else {
        submitRateBuckets.set(key, active);
      }
    }
  }

  const recent = (submitRateBuckets.get(ip) ?? []).filter(
    (ts) => nowMs - ts < SUBMIT_RATE_WINDOW_MS
  );
  if (recent.length >= SUBMIT_RATE_MAX_REQUESTS) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + SUBMIT_RATE_WINDOW_MS - nowMs) / 1000));
    submitRateBuckets.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(nowMs);
  submitRateBuckets.set(ip, recent);
  return { allowed: true };
}

export function resolveTrustedOrigin(
  reqUrl: string,
  env: LettersWorkerEnv | undefined
): string {
  const configured = env?.PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const parsedConfig = new URL(configured);
      if (parsedConfig.protocol === 'https:') {
        return parsedConfig.origin;
      }
    } catch {
      // Fall through to allowlisted origin resolution
    }
  }

  try {
    const parsedReq = new URL(reqUrl);
    if (TRUSTED_EXACT_ORIGINS.has(parsedReq.origin)) {
      return parsedReq.origin;
    }
    if (
      parsedReq.protocol === 'http:' &&
      (parsedReq.hostname === 'localhost' || parsedReq.hostname === '127.0.0.1')
    ) {
      return parsedReq.origin;
    }
  } catch {
    // Fall through to canonical production origin
  }

  return 'https://gmuncitb.org';
}

async function verifyTurnstile(
  token: string | undefined,
  secret: string,
  remoteIp?: string
): Promise<boolean> {
  if (!token || !token.trim()) {
    return false;
  }
  const form = new URLSearchParams();
  form.set('secret', secret);
  form.set('response', token.trim());
  if (remoteIp && remoteIp.trim()) {
    form.set('remoteip', remoteIp.trim());
  }

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(5000)
  });
  if (!res.ok) {
    return false;
  }
  const payload = (await res.json()) as { success?: boolean };
  return payload.success === true;
}

export const lettersRoutes = new Hono<{ Bindings: LettersWorkerEnv }>();

lettersRoutes.get('/status', (c) => {
  return c.json({
    turnstileEnabled: Boolean(c.env?.TURNSTILE_SECRET_KEY?.trim()),
    googleOAuthConfigured: hasGoogleOAuthConfig(c.env),
    firestoreServiceAccountConfigured: hasServiceAccountConfig(c.env),
    envTemplates: {
      aktif: Boolean(extractGoogleResourceId(c.env?.GOOGLE_DOC_TEMPLATE_AKTIF ?? '')),
      skpi: Boolean(extractGoogleResourceId(c.env?.GOOGLE_DOC_TEMPLATE_SKPI ?? '')),
      izin: Boolean(extractGoogleResourceId(c.env?.GOOGLE_DOC_TEMPLATE_IZIN ?? '')),
      driveFolder: Boolean(extractGoogleResourceId(c.env?.GOOGLE_DRIVE_FOLDER_ID ?? ''))
    }
  });
});

lettersRoutes.get('/assets/:mediaId', async (c) => {
  const mediaId = c.req.param('mediaId');
  if (!/^[a-z0-9_-]{3,40}$/.test(mediaId)) {
    return c.json({ error: 'Invalid media ID' }, 400);
  }

  const unsealed = await unsealMediaAssetToken(mediaId, c.req.query('seal'), c.env);
  if (!unsealed) {
    return c.json({ error: 'Invalid or expired asset signature' }, 403);
  }

  const projectId = getProjectId(c.env);
  const doc = await firestoreGetDoc(projectId, `site_media/${mediaId}`, unsealed.bearerToken);
  if (!doc) {
    return c.json({ error: 'Asset not found' }, 404);
  }

  const data = decodeFirestoreDocument(doc);
  const dataUrl = typeof data.dataUrl === 'string' ? data.dataUrl : '';
  const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(dataUrl);
  if (!match) {
    return c.json({ error: 'Corrupt image payload' }, 500);
  }

  const bytes = base64ToUint8Array(match[2]);
  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': match[1],
      'Cache-Control': 'no-store'
    }
  });
});

lettersRoutes.post('/submit', async (c) => {
  const clientIp = c.req.header('CF-Connecting-IP');
  const rateCheck = checkSubmitRateLimit(clientIp);
  if (!rateCheck.allowed) {
    return c.json(
      {
        error:
          'Too many letter requests from this network. Please wait 10 minutes before submitting again.'
      },
      429,
      { 'Retry-After': String(rateCheck.retryAfterSec) }
    );
  }

  let payload: LetterSubmissionInput;
  try {
    payload = (await c.req.json()) as LetterSubmissionInput;
  } catch {
    return c.json({ error: 'Invalid JSON request body.' }, 400);
  }

  const turnstileSecret = c.env?.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSecret) {
    const turnstileOk = await verifyTurnstile(payload.turnstileToken, turnstileSecret, clientIp);
    if (!turnstileOk) {
      return c.json({ error: 'Human verification failed. Please complete the captcha check.' }, 400);
    }
  }

  const validation = validateLetterSubmission(payload);
  if (!validation.ok) {
    return c.json({ error: validation.error }, 400);
  }

  const projectId = getProjectId(c.env);
  const requestId = `ltr_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
  const now = Date.now();
  const roles = cleanRoleList(payload.roles ?? []);
  const attachment = payload.letterType === 'izin' ? payload.attachment ?? null : null;

  let attachmentCount = 0;
  let chunks: string[] = [];
  if (attachment) {
    chunks = [];
    for (let i = 0; i < attachment.base64Data.length; i += CHUNK_CHAR_SIZE) {
      chunks.push(attachment.base64Data.slice(i, i + CHUNK_CHAR_SIZE));
    }
    if (chunks.length > 6) {
      return c.json({ error: 'Lampiran exceeds maximum supported chunk count (6).' }, 400);
    }
    attachmentCount = chunks.length;
  }

  try {
    const serviceBearer = await getServiceAccountAccessToken(c.env);

    if (attachment && chunks.length > 0) {
      for (let idx = 0; idx < chunks.length; idx += 1) {
        const chunkId = `${requestId}_${idx}`;
        await firestorePatchDoc(
          projectId,
          `letter_attachments/${chunkId}`,
          {
            requestId,
            chunkIndex: idx,
            totalChunks: chunks.length,
            mimeType: attachment.mimeType,
            fileName: attachment.fileName.slice(0, 160),
            base64Data: chunks[idx],
            createdAt: now
          },
          { mustNotExist: true, bearerToken: serviceBearer }
        );
      }
    }

    await firestorePatchDoc(
      projectId,
      `letter_requests/${requestId}`,
      {
        letterType: payload.letterType,
        status: 'pending',
        requesterEmail: payload.requesterEmail.trim(),
        nama: payload.nama.trim(),
        nim: payload.nim.trim(),
        fakultas: payload.letterType === 'izin' ? '' : payload.fakultas.trim(),
        programStudi: payload.programStudi.trim(),
        roles: payload.letterType === 'izin' ? [] : roles,
        tujuanSurat: payload.letterType === 'izin' ? payload.tujuanSurat.trim() : '',
        namaKompetisi: payload.letterType === 'izin' ? payload.namaKompetisi.trim() : '',
        tanggalKompetisi: payload.letterType === 'izin' ? payload.tanggalKompetisi.trim() : '',
        namaKegiatanIzin: payload.letterType === 'izin' ? payload.namaKegiatanIzin.trim() : '',
        tanggalKegiatanIzin: payload.letterType === 'izin' ? payload.tanggalKegiatanIzin.trim() : '',
        attachmentCount,
        attachmentMimeType: attachment?.mimeType ?? '',
        attachmentFileName: attachment ? attachment.fileName.slice(0, 160) : '',
        letterNumber: '',
        driveFileId: '',
        driveWebViewLink: '',
        rejectionReason: '',
        createdAt: now,
        updatedAt: now
      },
      { mustNotExist: true, bearerToken: serviceBearer }
    );
  } catch (err) {
    console.error(
      'Letter submission persistence failed:',
      err instanceof Error ? err.message : err
    );
    return c.json(
      { error: 'Failed to record letter submission. Please try again shortly.' },
      500
    );
  }

  let adminEmailNotified = false;
  if (hasGoogleOAuthConfig(c.env)) {
    try {
      await sendSubmissionAlertEmail(c.env, {
        origin: resolveTrustedOrigin(c.req.url, c.env),
        requestId,
        letterType: payload.letterType,
        nama: payload.nama.trim(),
        nim: payload.nim.trim(),
        programStudi: payload.programStudi.trim(),
        requesterEmail: payload.requesterEmail.trim(),
        neededByDate: payload.neededByDate
      });
      adminEmailNotified = true;
    } catch (err) {
      console.error('Admin notification email failed:', err instanceof Error ? err.message : err);
    }
  }

  return c.json({ ok: true, requestId, adminEmailNotified }, 201);
});

lettersRoutes.post('/:id/approve', async (c) => {
  let adminAuth: { token: string; email: string };
  try {
    adminAuth = await verifyAdminBearerToken(c.req.header('Authorization'), c.env);
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : 'Unauthorized' }, 401);
  }

  const requestId = c.req.param('id');
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(requestId)) {
    return c.json({ error: 'Invalid letter request ID.' }, 400);
  }

  if (!hasGoogleOAuthConfig(c.env)) {
    return c.json(
      {
        error:
          'Google OAuth Worker secrets (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN) are not configured yet.'
      },
      503
    );
  }

  try {
    const projectId = getProjectId(c.env);
    const reqDoc = await firestoreGetDoc(projectId, `letter_requests/${requestId}`, adminAuth.token);
    if (!reqDoc) {
      return c.json({ error: 'Letter request not found.' }, 404);
    }

    const request = hydrateLetterRequest(requestId, decodeFirestoreDocument(reqDoc));
    if (request.status !== 'pending') {
      return c.json({ error: `Request is already ${request.status}.` }, 409);
    }

    const settingsDoc = await firestoreGetDoc(projectId, 'letter_settings/config', adminAuth.token);
    const settings = hydrateLetterSettings(
      settingsDoc ? decodeFirestoreDocument(settingsDoc) : null
    );

    const templateIdRaw =
      request.letterType === 'aktif'
        ? settings.templateDocIdAktif || c.env?.GOOGLE_DOC_TEMPLATE_AKTIF || ''
        : request.letterType === 'skpi'
          ? settings.templateDocIdSkpi || c.env?.GOOGLE_DOC_TEMPLATE_SKPI || ''
          : settings.templateDocIdIzin || c.env?.GOOGLE_DOC_TEMPLATE_IZIN || '';
    const templateId = extractGoogleResourceId(templateIdRaw);
    const driveFolderId = extractGoogleResourceId(
      settings.driveFolderId || c.env?.GOOGLE_DRIVE_FOLDER_ID || ''
    );

    if (!templateId) {
      return c.json(
        {
          error: `Google Doc Template ID for "${LETTER_TYPES[request.letterType].label}" is missing. Add it in Admin > Letters & Signatories or Worker secrets.`
        },
        503
      );
    }
    if (!driveFolderId) {
      return c.json(
        {
          error:
            'Target Google Drive Folder ID is missing. Add it in Admin > Letters & Signatories or Worker secrets.'
        },
        503
      );
    }

    let attachment: LetterAttachmentInput | null = null;
    if (request.attachmentCount > 0) {
      const chunkRows = await firestoreQueryByRequestId(
        projectId,
        'letter_attachments',
        requestId,
        adminAuth.token
      );
      chunkRows.sort(
        (a, b) =>
          (typeof a.chunkIndex === 'number' ? a.chunkIndex : 0) -
          (typeof b.chunkIndex === 'number' ? b.chunkIndex : 0)
      );
      const joinedBase64 = chunkRows
        .map((row) => (typeof row.base64Data === 'string' ? row.base64Data : ''))
        .join('');
      if (joinedBase64) {
        const mimeType =
          request.attachmentMimeType === 'image/png' || request.attachmentMimeType === 'image/jpeg'
            ? request.attachmentMimeType
            : 'application/pdf';
        attachment = {
          fileName: request.attachmentFileName || 'lampiran',
          mimeType,
          base64Data: joinedBase64
        };
      }
    }

    const lampiranPageCount = await countAttachmentPages(attachment);
    const lampiranLabel = formatLampiranLabel(lampiranPageCount);
    const googleAccessToken = await exchangeGoogleAccessToken(c.env);
    const assetBearerToken = (await getServiceAccountAccessToken(c.env)) || adminAuth.token;

    const nowDate = new Date();
    const seq = await incrementLetterCounterAtomically(
      projectId,
      settings.lastIssuedNumberFloor,
      adminAuth.token
    );
    const letterNumber = formatLetterNumber(seq, nowDate);
    const tanggalSurat = formatIndonesianDate(nowDate);
    const pdfFileName = buildLetterPdfFileName(request, letterNumber);

    const { finalPdfBytes, uploadedDriveFile } = await renderAndArchiveLetterPdf({
      env: c.env,
      googleAccessToken,
      adminBearerToken: assetBearerToken,
      origin: resolveTrustedOrigin(c.req.url, c.env),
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
    });

    await sendApprovedLetterEmail(googleAccessToken, {
      to: request.requesterEmail,
      nama: request.nama,
      letterType: request.letterType,
      letterNumber,
      pdfFileName,
      pdfBytes: finalPdfBytes
    });

    const approvedAt = Date.now();
    await firestorePatchDoc(
      projectId,
      `letter_requests/${requestId}`,
      serializeLetterRequestUpdate(request, {
        status: 'approved',
        letterNumber,
        driveFileId: uploadedDriveFile.id,
        driveWebViewLink: uploadedDriveFile.webViewLink,
        approvedAt,
        updatedAt: approvedAt
      }),
      { bearerToken: adminAuth.token }
    );

    return c.json({
      ok: true,
      requestId,
      status: 'approved',
      letterNumber,
      driveFileId: uploadedDriveFile.id,
      driveWebViewLink: uploadedDriveFile.webViewLink,
      pdfFileName
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Letter approve error:', msg);
    return c.json({ error: msg }, 500);
  }
});

lettersRoutes.post('/:id/reject', async (c) => {
  let adminAuth: { token: string; email: string };
  try {
    adminAuth = await verifyAdminBearerToken(c.req.header('Authorization'), c.env);
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : 'Unauthorized' }, 401);
  }

  const requestId = c.req.param('id');
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(requestId)) {
    return c.json({ error: 'Invalid letter request ID.' }, 400);
  }

  let body: { reason?: string } = {};
  try {
    body = (await c.req.json()) as { reason?: string };
  } catch {
    body = {};
  }

  const reason = (body.reason ?? '').trim().slice(0, 500);
  try {
    const projectId = getProjectId(c.env);
    const reqDoc = await firestoreGetDoc(projectId, `letter_requests/${requestId}`, adminAuth.token);
    if (!reqDoc) {
      return c.json({ error: 'Letter request not found.' }, 404);
    }

    const request = hydrateLetterRequest(requestId, decodeFirestoreDocument(reqDoc));
    if (request.status !== 'pending') {
      return c.json({ error: `Request is already ${request.status}.` }, 409);
    }

    const rejectedAt = Date.now();
    await firestorePatchDoc(
      projectId,
      `letter_requests/${requestId}`,
      serializeLetterRequestUpdate(request, {
        status: 'rejected',
        rejectionReason: reason,
        rejectedAt,
        updatedAt: rejectedAt
      }),
      { bearerToken: adminAuth.token }
    );

    if (hasGoogleOAuthConfig(c.env)) {
      try {
        await sendRejectedLetterEmail(c.env, {
          to: request.requesterEmail,
          nama: request.nama,
          letterType: request.letterType,
          reason
        });
      } catch (err) {
        console.error('Rejection email failed:', err instanceof Error ? err.message : err);
      }
    }

    return c.json({
      ok: true,
      requestId,
      status: 'rejected',
      rejectionReason: reason
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Letter reject error:', msg);
    return c.json({ error: msg }, 500);
  }
});
