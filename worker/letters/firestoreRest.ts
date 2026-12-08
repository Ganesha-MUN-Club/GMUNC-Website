import { DEFAULT_LETTER_SETTINGS } from '../../src/lib/lettersModel';
import type {
  LetterRequest,
  LetterSettingsConfig,
  LetterStatus,
  LetterType
} from '../../src/types/domain';
import type { FirestoreDocument, FirestoreValue, LettersWorkerEnv } from './types';

interface FirebaseJwtPayload {
  aud?: string;
  iss?: string;
  exp?: number;
  email?: string;
  email_verified?: boolean;
}

interface JwkEntry extends JsonWebKey {
  kid?: string;
}

interface GoogleServiceAccountCredentials {
  client_email: string;
  private_key: string;
  token_uri: string;
}

let cachedJwks: { expiresAt: number; keys: JwkEntry[] } | null = null;
let cachedServiceAccountToken: {
  clientEmail: string;
  accessToken: string;
  expiresAt: number;
} | null = null;

function parseServiceAccountJson(
  env: LettersWorkerEnv | undefined
): GoogleServiceAccountCredentials | null {
  const raw = env?.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<GoogleServiceAccountCredentials>;
    if (
      typeof parsed.client_email === 'string' &&
      parsed.client_email.trim().includes('@') &&
      typeof parsed.private_key === 'string' &&
      parsed.private_key.includes('PRIVATE KEY-----')
    ) {
      return {
        client_email: parsed.client_email.trim(),
        private_key: parsed.private_key,
        token_uri:
          typeof parsed.token_uri === 'string' && parsed.token_uri.trim().startsWith('https://')
            ? parsed.token_uri.trim()
            : 'https://oauth2.googleapis.com/token'
      };
    }
  } catch {
    return null;
  }
  return null;
}

function pemToPkcs8Bytes(pem: string): Uint8Array<ArrayBuffer> {
  const cleanB64 = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----/g, '')
    .replace(/-----END [A-Z ]*PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  return base64ToUint8Array(cleanB64);
}

export function hasServiceAccountConfig(env: LettersWorkerEnv | undefined): boolean {
  return parseServiceAccountJson(env) !== null;
}

export function resetServiceAccountTokenCacheForTests(): void {
  cachedServiceAccountToken = null;
}

/**
 * Mints and caches a 55-minute Google Cloud IAM OAuth2 bearer token
 * (`https://www.googleapis.com/auth/datastore`) from `GOOGLE_SERVICE_ACCOUNT_JSON`
 * so Worker writes bypass public Firestore client rules while direct REST spam is blocked.
 * Returns `undefined` when `GOOGLE_SERVICE_ACCOUNT_JSON` is unset.
 */
export async function getServiceAccountAccessToken(
  env: LettersWorkerEnv | undefined
): Promise<string | undefined> {
  const raw = env?.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) {
    return undefined;
  }

  const creds = parseServiceAccountJson(env);
  if (!creds) {
    throw new Error('Invalid GOOGLE_SERVICE_ACCOUNT_JSON secret format.');
  }

  if (
    cachedServiceAccountToken &&
    cachedServiceAccountToken.clientEmail === creds.client_email &&
    cachedServiceAccountToken.expiresAt > Date.now()
  ) {
    return cachedServiceAccountToken.accessToken;
  }

  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToPkcs8Bytes(creds.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = uint8ArrayToBase64Url(
    new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  );
  const payloadB64 = uint8ArrayToBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        iss: creds.client_email,
        scope: 'https://www.googleapis.com/auth/datastore',
        aud: creds.token_uri,
        iat: nowSec,
        exp: nowSec + 3600
      })
    )
  );

  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(`${headerB64}.${payloadB64}`)
  );
  const assertion = `${headerB64}.${payloadB64}.${uint8ArrayToBase64Url(new Uint8Array(sigBuf))}`;

  const form = new URLSearchParams();
  form.set('grant_type', 'urn:ietf:params:oauth:grant-type:jwt-bearer');
  form.set('assertion', assertion);

  const res = await fetch(creds.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Service Account OAuth token exchange failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error('Service Account OAuth response omitted access_token.');
  }

  const ttlSeconds =
    typeof data.expires_in === 'number' && Number.isFinite(data.expires_in)
      ? Math.max(60, data.expires_in - 300)
      : 55 * 60;

  cachedServiceAccountToken = {
    clientEmail: creds.client_email,
    accessToken: data.access_token,
    expiresAt: Date.now() + ttlSeconds * 1000
  };

  return data.access_token;
}

export function base64UrlToUint8Array(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  return uint8ArrayToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64ToUint8Array(b64: string): Uint8Array<ArrayBuffer> {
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

export function decodeFirestoreDocument(doc: FirestoreDocument): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

export function encodeFirestoreDocumentFields(
  obj: Record<string, unknown>
): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  return fields;
}

export function getProjectId(env: LettersWorkerEnv | undefined): string {
  return (env?.FIREBASE_PROJECT_ID || 'gmunc-website').trim();
}

export function getAdminEmail(env: LettersWorkerEnv | undefined): string {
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

export async function verifyAdminBearerToken(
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

export async function firestoreGetDoc(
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

export async function firestorePatchDoc(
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

export async function firestoreQueryByRequestId(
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

export async function incrementLetterCounterAtomically(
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

export function hydrateLetterSettings(raw: Record<string, unknown> | null): LetterSettingsConfig {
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

export function hydrateLetterRequest(id: string, raw: Record<string, unknown>): LetterRequest {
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

/**
 * Serializes a LetterRequest update without synthetic keys (such as `id`)
 * so strict Firestore security rule allowlists accept the PATCH payload.
 */
export function serializeLetterRequestUpdate(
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
