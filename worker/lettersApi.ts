import { Hono } from 'hono';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  DEFAULT_LETTER_SETTINGS,
  LETTER_TYPES,
  buildLetterPdfFileName,
  buildPlaceholderMap,
  cleanRoleList,
  extractGoogleResourceId,
  formatIndonesianDate,
  formatLampiranLabel,
  formatLetterNumber,
  formatNeededByDateForEmail,
  validateLetterSubmission
} from '../src/lib/lettersModel';
import type {
  LetterAttachmentInput,
  LetterRequest,
  LetterSettingsConfig,
  LetterStatus,
  LetterSubmissionInput,
  LetterType
} from '../src/types/domain';

export interface LettersWorkerEnv {
  ADMIN_EMAIL?: string;
  FIREBASE_PROJECT_ID?: string;
  TURNSTILE_SECRET_KEY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_REFRESH_TOKEN?: string;
  GOOGLE_DOC_TEMPLATE_AKTIF?: string;
  GOOGLE_DOC_TEMPLATE_SKPI?: string;
  GOOGLE_DOC_TEMPLATE_IZIN?: string;
  GOOGLE_DRIVE_FOLDER_ID?: string;
  LETTER_ASSET_SECRET?: string;
}

const CHUNK_CHAR_SIZE = 600_000;
const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;

interface FirebaseJwtPayload {
  aud?: string;
  iss?: string;
  exp?: number;
  email?: string;
  email_verified?: boolean;
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
  updateTime?: string;
}

interface JwkEntry extends JsonWebKey {
  kid?: string;
}

let cachedJwks: { expiresAt: number; keys: JwkEntry[] } | null = null;

function base64UrlToUint8Array(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  return uint8ArrayToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64ToUint8Array(b64: string): Uint8Array<ArrayBuffer> {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function encodeFirestoreValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (typeof value === 'string') {
    return { stringValue: value };
  }
  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return { integerValue: String(value) };
    }
    return { doubleValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeFirestoreValue) } };
  }
  if (typeof value === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

function decodeFirestoreValue(value: FirestoreValue | undefined): unknown {
  if (!value || typeof value !== 'object') {
    return undefined;
  }
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) {
    return (value.arrayValue.values ?? []).map(decodeFirestoreValue);
  }
  if ('mapValue' in value) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value.mapValue.fields ?? {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDocument(doc: FirestoreDocument): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

function encodeFirestoreDocumentFields(obj: Record<string, unknown>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  return fields;
}

function getProjectId(env: LettersWorkerEnv | undefined): string {
  return (env?.FIREBASE_PROJECT_ID || 'gmunc-website').trim();
}

function getAdminEmail(env: LettersWorkerEnv | undefined): string {
  return (env?.ADMIN_EMAIL || 'gmunc_itb@km.itb.ac.id').trim().toLowerCase();
}

function getFirestoreBaseUrl(projectId: string): string {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
}

async function fetchSecureTokenJwks(forceRefresh = false): Promise<JwkEntry[]> {
  if (!forceRefresh && cachedJwks && cachedJwks.expiresAt > Date.now()) {
    return cachedJwks.keys;
  }
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/jwk/securetoken@system.gserviceaccount.com',
    { signal: AbortSignal.timeout(5000) }
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase JWK set (${res.status}).`);
  }
  const body = (await res.json()) as { keys?: JwkEntry[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  cachedJwks = { keys, expiresAt: Date.now() + 60 * 60 * 1000 };
  return keys;
}

async function verifyAdminBearerToken(
  authHeader: string | undefined,
  env: LettersWorkerEnv | undefined
): Promise<{ token: string; email: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Missing Firebase Authorization Bearer token.');
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(
    new TextDecoder().decode(base64UrlToUint8Array(headerB64))
  ) as { alg?: string; kid?: string };
  const payload = JSON.parse(
    new TextDecoder().decode(base64UrlToUint8Array(payloadB64))
  ) as FirebaseJwtPayload;

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported Firebase token signing algorithm.');
  }

  const projectId = getProjectId(env);
  const adminEmail = getAdminEmail(env);
  const nowSec = Math.floor(Date.now() / 1000);

  if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Firebase token audience or issuer mismatch.');
  }
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Firebase session token has expired.');
  }
  if (!payload.email || payload.email.toLowerCase() !== adminEmail || payload.email_verified !== true) {
    throw new Error(`Unauthorized account. Only ${adminEmail} is permitted.`);
  }

  let jwks = await fetchSecureTokenJwks();
  let matchingKey = jwks.find((k) => k.kid === header.kid);
  if (!matchingKey) {
    jwks = await fetchSecureTokenJwks(true);
    matchingKey = jwks.find((k) => k.kid === header.kid);
  }
  if (!matchingKey) {
    throw new Error('Signing key for Firebase ID token was not found.');
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    matchingKey,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    base64UrlToUint8Array(sigB64),
    new TextEncoder().encode(`${headerB64}.${payloadB64}`)
  );

  if (!valid) {
    throw new Error('Invalid Firebase ID token signature.');
  }

  return { token, email: payload.email.toLowerCase() };
}

async function firestoreGetDoc(
  projectId: string,
  path: string,
  bearerToken?: string
): Promise<FirestoreDocument | null> {
  const headers: Record<string, string> = {};
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }
  const res = await fetch(`${getFirestoreBaseUrl(projectId)}/${path}`, {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(8000)
  });
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore read failed (${path}): ${res.status} ${errText}`);
  }
  return (await res.json()) as FirestoreDocument;
}

async function firestorePatchDoc(
  projectId: string,
  path: string,
  fieldsObj: Record<string, unknown>,
  options: { bearerToken?: string; mustNotExist?: boolean } = {}
): Promise<void> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.bearerToken) {
    headers.Authorization = `Bearer ${options.bearerToken}`;
  }
  const suffix = options.mustNotExist ? '?currentDocument.exists=false' : '';
  const res = await fetch(`${getFirestoreBaseUrl(projectId)}/${path}${suffix}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ fields: encodeFirestoreDocumentFields(fieldsObj) }),
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore write failed (${path}): ${res.status} ${errText}`);
  }
}

async function firestoreQueryByRequestId(
  projectId: string,
  collectionId: string,
  requestId: string,
  bearerToken: string
): Promise<Array<Record<string, unknown>>> {
  const res = await fetch(`${getFirestoreBaseUrl(projectId)}:runQuery`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'requestId' },
            op: 'EQUAL',
            value: { stringValue: requestId }
          }
        }
      }
    }),
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore query failed (${collectionId}): ${res.status} ${errText}`);
  }
  const rows = (await res.json()) as Array<{ document?: FirestoreDocument }>;
  return rows.filter((r) => Boolean(r.document)).map((r) => decodeFirestoreDocument(r.document!));
}

async function incrementLetterCounterAtomically(
  projectId: string,
  floorSeq: number,
  bearerToken: string
): Promise<number> {
  const docName = `projects/${projectId}/databases/(default)/documents/letter_counters/ext`;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const existing = await firestoreGetDoc(projectId, 'letter_counters/ext', bearerToken);
    const decoded = existing ? decodeFirestoreDocument(existing) : {};
    const currentSeq =
      typeof decoded.lastSeq === 'number' && Number.isFinite(decoded.lastSeq)
        ? Math.trunc(decoded.lastSeq)
        : floorSeq;
    const nextSeq = Math.max(currentSeq, floorSeq) + 1;

    const res = await fetch(`${getFirestoreBaseUrl(projectId)}:commit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearerToken}`
      },
      body: JSON.stringify({
        writes: [
          {
            currentDocument: existing?.updateTime
              ? { updateTime: existing.updateTime }
              : { exists: false },
            update: {
              name: docName,
              fields: encodeFirestoreDocumentFields({
                lastSeq: nextSeq,
                updatedAt: Date.now()
              })
            }
          }
        ]
      }),
      signal: AbortSignal.timeout(8000)
    });

    if (res.ok) {
      return nextSeq;
    }

    if (res.status === 400 || res.status === 409) {
      continue;
    }

    const errText = await res.text();
    throw new Error(`Atomic letter counter commit failed: ${res.status} ${errText}`);
  }

  throw new Error('Could not acquire a unique letter sequence number after retries.');
}

async function signMediaPath(mediaId: string, expEpochSec: number, env: LettersWorkerEnv | undefined): Promise<string> {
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

async function verifyMediaSignature(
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

async function verifyTurnstile(token: string | undefined, secret: string): Promise<boolean> {
  if (!token || !token.trim()) {
    return false;
  }
  const form = new URLSearchParams();
  form.set('secret', secret);
  form.set('response', token.trim());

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

function hasGoogleOAuthConfig(env: LettersWorkerEnv | undefined): boolean {
  return Boolean(
    env?.GOOGLE_CLIENT_ID?.trim() &&
      env?.GOOGLE_CLIENT_SECRET?.trim() &&
      env?.GOOGLE_REFRESH_TOKEN?.trim()
  );
}

async function exchangeGoogleAccessToken(env: LettersWorkerEnv): Promise<string> {
  const form = new URLSearchParams();
  form.set('client_id', env.GOOGLE_CLIENT_ID!.trim());
  form.set('client_secret', env.GOOGLE_CLIENT_SECRET!.trim());
  form.set('refresh_token', env.GOOGLE_REFRESH_TOKEN!.trim());
  form.set('grant_type', 'refresh_token');

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google OAuth token refresh failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('Google OAuth response omitted access_token.');
  }
  return data.access_token;
}

function encodeRfc2047Subject(subject: string): string {
  if (/^[\x20-\x7e]*$/.test(subject)) {
    return subject;
  }
  const utf8 = new TextEncoder().encode(subject);
  return `=?UTF-8?B?${uint8ArrayToBase64(utf8)}?=`;
}

function wrapBase6476(b64: string): string {
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 76) {
    lines.push(b64.slice(i, i + 76));
  }
  return lines.join('\r\n');
}

async function sendGmailMessage(
  accessToken: string,
  options: {
    to: string;
    subject: string;
    bodyText: string;
    attachment?: { fileName: string; pdfBytes: Uint8Array };
  }
): Promise<void> {
  let rawMime: string;
  const headers = [
    `To: ${options.to}`,
    `Subject: ${encodeRfc2047Subject(options.subject)}`,
    'MIME-Version: 1.0'
  ];

  if (!options.attachment) {
    rawMime = [
      ...headers,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      options.bodyText
    ].join('\r\n');
  } else {
    const boundary = `gmunc_mix_${crypto.randomUUID().replace(/-/g, '')}`;
    const safeFileName = options.attachment.fileName.replace(/["\r\n]/g, '');
    const pdfB64 = wrapBase6476(uint8ArrayToBase64(options.attachment.pdfBytes));
    rawMime = [
      ...headers,
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      options.bodyText,
      '',
      `--${boundary}`,
      `Content-Type: application/pdf; name="${safeFileName}"`,
      `Content-Disposition: attachment; filename="${safeFileName}"`,
      'Content-Transfer-Encoding: base64',
      '',
      pdfB64,
      `--${boundary}--`
    ].join('\r\n');
  }

  const rawEncoded = uint8ArrayToBase64Url(new TextEncoder().encode(rawMime));
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw: rawEncoded }),
    signal: AbortSignal.timeout(15000)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gmail API send failed (${res.status}): ${errText}`);
  }
}

interface DocsEmbeddedObjectInfo {
  objectId: string;
  title: string;
  description: string;
  widthPt: number;
  heightPt: number;
  leftOffsetPt: number | null;
}

interface GoogleDocsObjectContainer {
  positionedObjects?: Record<
    string,
    {
      positionedObjectProperties?: {
        positioning?: { leftOffset?: { magnitude?: number } };
        embeddedObject?: {
          title?: string;
          description?: string;
          size?: { width?: { magnitude?: number }; height?: { magnitude?: number } };
        };
      };
    }
  >;
  inlineObjects?: Record<
    string,
    {
      inlineObjectProperties?: {
        embeddedObject?: {
          title?: string;
          description?: string;
          size?: { width?: { magnitude?: number }; height?: { magnitude?: number } };
        };
      };
    }
  >;
  tabs?: Array<{ documentTab?: GoogleDocsObjectContainer }>;
}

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

async function countAttachmentPages(attachment: LetterAttachmentInput | null): Promise<number> {
  if (!attachment) {
    return 0;
  }
  if (attachment.mimeType === 'application/pdf') {
    const pdfDoc = await PDFDocument.load(base64ToUint8Array(attachment.base64Data));
    return Math.max(1, pdfDoc.getPageCount());
  }
  return 1;
}

async function appendLampiranToPdf(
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

function hydrateLetterSettings(raw: Record<string, unknown> | null): LetterSettingsConfig {
  if (!raw) return DEFAULT_LETTER_SETTINGS;
  const s = (k: string, fb = '') => (typeof raw[k] === 'string' ? (raw[k] as string) : fb);
  return {
    secgenName: s('secgenName', DEFAULT_LETTER_SETTINGS.secgenName),
    secgenNim: s('secgenNim', DEFAULT_LETTER_SETTINGS.secgenNim),
    kadivAcadsName: s('kadivAcadsName', DEFAULT_LETTER_SETTINGS.kadivAcadsName),
    kadivAcadsNim: s('kadivAcadsNim', DEFAULT_LETTER_SETTINGS.kadivAcadsNim),
    secgenSignatureMediaId: s('secgenSignatureMediaId'),
    kadivAcadsSignatureMediaId: s('kadivAcadsSignatureMediaId'),
    stampMediaId: s('stampMediaId'),
    templateDocIdAktif: s('templateDocIdAktif'),
    templateDocIdSkpi: s('templateDocIdSkpi'),
    templateDocIdIzin: s('templateDocIdIzin'),
    driveFolderId: s('driveFolderId'),
    lastIssuedNumberFloor:
      typeof raw.lastIssuedNumberFloor === 'number'
        ? Math.max(245, Math.trunc(raw.lastIssuedNumberFloor))
        : DEFAULT_LETTER_SETTINGS.lastIssuedNumberFloor
  };
}

function hydrateLetterRequest(id: string, raw: Record<string, unknown>): LetterRequest {
  const s = (k: string, fb = '') => (typeof raw[k] === 'string' ? (raw[k] as string) : fb);
  const n = (k: string, fb = 0) => (typeof raw[k] === 'number' ? (raw[k] as number) : fb);
  const rawType = s('letterType', 'aktif');
  const rawStatus = s('status', 'pending');
  return {
    id,
    letterType: (rawType === 'skpi' || rawType === 'izin' ? rawType : 'aktif') as LetterType,
    status: (rawStatus === 'approved' || rawStatus === 'rejected'
      ? rawStatus
      : 'pending') as LetterStatus,
    requesterEmail: s('requesterEmail'),
    nama: s('nama'),
    nim: s('nim'),
    fakultas: s('fakultas'),
    programStudi: s('programStudi'),
    roles: Array.isArray(raw.roles) ? raw.roles.filter((r): r is string => typeof r === 'string') : [],
    tujuanSurat: s('tujuanSurat'),
    namaKompetisi: s('namaKompetisi'),
    tanggalKompetisi: s('tanggalKompetisi'),
    namaKegiatanIzin: s('namaKegiatanIzin'),
    tanggalKegiatanIzin: s('tanggalKegiatanIzin'),
    attachmentCount: n('attachmentCount'),
    attachmentMimeType: s('attachmentMimeType'),
    attachmentFileName: s('attachmentFileName'),
    letterNumber: s('letterNumber'),
    driveFileId: s('driveFileId'),
    driveWebViewLink: s('driveWebViewLink'),
    rejectionReason: s('rejectionReason'),
    createdAt: n('createdAt'),
    updatedAt: n('updatedAt')
  };
}

function serializeLetterRequestUpdate(
  req: LetterRequest,
  patch: Partial<
    Pick<
      LetterRequest,
      | 'status'
      | 'letterNumber'
      | 'driveFileId'
      | 'driveWebViewLink'
      | 'rejectionReason'
      | 'updatedAt'
      | 'approvedAt'
      | 'rejectedAt'
    >
  >
): Record<string, unknown> {
  const merged = { ...req, ...patch };
  const out: Record<string, unknown> = {
    letterType: merged.letterType,
    status: merged.status,
    requesterEmail: merged.requesterEmail,
    nama: merged.nama,
    nim: merged.nim,
    fakultas: merged.fakultas,
    programStudi: merged.programStudi,
    roles: merged.roles,
    tujuanSurat: merged.tujuanSurat,
    namaKompetisi: merged.namaKompetisi,
    tanggalKompetisi: merged.tanggalKompetisi,
    namaKegiatanIzin: merged.namaKegiatanIzin,
    tanggalKegiatanIzin: merged.tanggalKegiatanIzin,
    attachmentCount: merged.attachmentCount,
    attachmentMimeType: merged.attachmentMimeType,
    attachmentFileName: merged.attachmentFileName,
    letterNumber: merged.letterNumber,
    driveFileId: merged.driveFileId,
    driveWebViewLink: merged.driveWebViewLink,
    rejectionReason: merged.rejectionReason,
    createdAt: merged.createdAt,
    updatedAt: merged.updatedAt
  };
  if (typeof merged.approvedAt === 'number') {
    out.approvedAt = merged.approvedAt;
  }
  if (typeof merged.rejectedAt === 'number') {
    out.rejectedAt = merged.rejectedAt;
  }
  return out;
}

export const lettersRoutes = new Hono<{ Bindings: LettersWorkerEnv }>();

lettersRoutes.get('/status', (c) => {
  return c.json({
    turnstileEnabled: Boolean(c.env?.TURNSTILE_SECRET_KEY?.trim()),
    googleOAuthConfigured: hasGoogleOAuthConfig(c.env),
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

  const validSig = await verifyMediaSignature(
    mediaId,
    c.req.query('exp'),
    c.req.query('sig'),
    c.env
  );
  if (!validSig) {
    return c.json({ error: 'Invalid or expired asset signature' }, 403);
  }

  const projectId = getProjectId(c.env);
  const doc = await firestoreGetDoc(projectId, `site_media/${mediaId}`);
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
  let payload: LetterSubmissionInput;
  try {
    payload = (await c.req.json()) as LetterSubmissionInput;
  } catch {
    return c.json({ error: 'Invalid JSON request body.' }, 400);
  }

  const turnstileSecret = c.env?.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSecret) {
    const turnstileOk = await verifyTurnstile(payload.turnstileToken, turnstileSecret);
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
  if (attachment) {
    const chunks: string[] = [];
    for (let i = 0; i < attachment.base64Data.length; i += CHUNK_CHAR_SIZE) {
      chunks.push(attachment.base64Data.slice(i, i + CHUNK_CHAR_SIZE));
    }
    if (chunks.length > 6) {
      return c.json({ error: 'Lampiran exceeds maximum supported chunk count (6).' }, 400);
    }
    attachmentCount = chunks.length;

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
        { mustNotExist: true }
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
    { mustNotExist: true }
  );

  let adminEmailNotified = false;
  if (hasGoogleOAuthConfig(c.env)) {
    try {
      const origin = new URL(c.req.url).origin;
      const accessToken = await exchangeGoogleAccessToken(c.env);
      const letterLabel = LETTER_TYPES[payload.letterType].label;
      await sendGmailMessage(accessToken, {
        to: getAdminEmail(c.env),
        subject: `[GMUNC Letter Request] ${letterLabel} — ${payload.nama.trim()} (${payload.nim.trim()})`,
        bodyText: [
          'A new official GMUNC ITB letter request has been submitted:',
          '',
          `Type: ${letterLabel}`,
          `Requester: ${payload.nama.trim()} (${payload.nim.trim()})`,
          `Program Studi: ${payload.programStudi.trim()}`,
          `Recipient Email: ${payload.requesterEmail.trim()}`,
          `Needed By: ${formatNeededByDateForEmail(payload.neededByDate)}`,
          `Request ID: ${requestId}`,
          '',
          `Review & Approve: ${origin}/letters/review?id=${encodeURIComponent(requestId)}`
        ].join('\n')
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

  const nowDate = new Date();
  const seq = await incrementLetterCounterAtomically(
    projectId,
    settings.lastIssuedNumberFloor,
    adminAuth.token
  );
  const letterNumber = formatLetterNumber(seq, nowDate);
  const tanggalSurat = formatIndonesianDate(nowDate);
  const pdfFileName = buildLetterPdfFileName(request, letterNumber);

  // Copy master Google Doc template -> populate text + optional custom images -> export PDF -> cleanup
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
        const origin = new URL(c.req.url).origin;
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
          const sig = await signMediaPath(target.mediaId, expSec, c.env);
          const signedUri = `${origin}/api/letters/assets/${encodeURIComponent(target.mediaId)}?exp=${expSec}&sig=${encodeURIComponent(sig)}`;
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

  const letterLabel = LETTER_TYPES[request.letterType].label;
  await sendGmailMessage(googleAccessToken, {
    to: request.requesterEmail,
    subject: `[GMUNC ITB] ${letterLabel} — No. ${letterNumber}`,
    bodyText: [
      `Halo ${request.nama},`,
      '',
      `Permohonan ${letterLabel} Anda telah disetujui dan diterbitkan dengan nomor surat:`,
      `No: ${letterNumber}`,
      '',
      'File PDF resmi terlampir pada email ini.',
      '',
      'Hormat kami,',
      'Ganesha Model United Nations Club (GMUNC ITB)'
    ].join('\n'),
    attachment: {
      fileName: pdfFileName,
      pdfBytes: finalPdfBytes
    }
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
        const accessToken = await exchangeGoogleAccessToken(c.env);
        const letterLabel = LETTER_TYPES[request.letterType].label;
        await sendGmailMessage(accessToken, {
          to: request.requesterEmail,
          subject: `[GMUNC ITB] Pembaruan Permohonan ${letterLabel}`,
          bodyText: [
            `Halo ${request.nama},`,
            '',
            `Permohonan ${letterLabel} Anda belum dapat disetujui saat ini.`,
            reason ? `Catatan Admin: ${reason}` : 'Silakan perbaiki detail permohonan dan ajukan ulang melalui website GMUNC ITB.',
            '',
            'Terima kasih,',
            'Ganesha Model United Nations Club (GMUNC ITB)'
          ].join('\n')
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
