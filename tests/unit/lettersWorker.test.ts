import { PDFDocument } from 'pdf-lib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../../worker/index';

const PROJECT_ID = 'gmunc-website';

function base64UrlEncode(input: string | Uint8Array): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function createMockAdminJwt() {
  const kid = `test-key-${crypto.randomUUID()}`;
  const pair = (await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256'
    },
    true,
    ['sign', 'verify']
  )) as CryptoKeyPair;

  const jwk = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey & {
    kid?: string;
  };
  jwk.kid = kid;
  jwk.alg = 'RS256';
  jwk.use = 'sig';

  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' }));
  const nowSec = Math.floor(Date.now() / 1000);
  const payloadB64 = base64UrlEncode(
    JSON.stringify({
      aud: PROJECT_ID,
      iss: `https://securetoken.google.com/${PROJECT_ID}`,
      exp: nowSec + 3600,
      email: 'gmunc_itb@km.itb.ac.id',
      email_verified: true
    })
  );
  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    pair.privateKey,
    new TextEncoder().encode(`${headerB64}.${payloadB64}`)
  );
  return {
    token: `${headerB64}.${payloadB64}.${base64UrlEncode(new Uint8Array(sigBuf))}`,
    jwk
  };
}

// Minimal 1x1 transparent PNG
const TINY_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('Cloudflare Worker Letters API', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports letter subsystem status without leaking secrets', async () => {
    const res = await app.request(
      'http://localhost/api/letters/status',
      {},
      {
        ADMIN_EMAIL: 'gmunc_itb@km.itb.ac.id',
        FIREBASE_PROJECT_ID: PROJECT_ID,
        GOOGLE_CLIENT_ID: 'cid',
        GOOGLE_CLIENT_SECRET: 'csec',
        GOOGLE_REFRESH_TOKEN: 'rtok',
        GOOGLE_DOC_TEMPLATE_AKTIF: 'doc-aktif-template-1234'
      } as unknown as Env
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      turnstileEnabled: boolean;
      googleOAuthConfigured: boolean;
      envTemplates: { aktif: boolean; skpi: boolean; izin: boolean; driveFolder: boolean };
    };
    expect(data.turnstileEnabled).toBe(false);
    expect(data.googleOAuthConfigured).toBe(true);
    expect(data.envTemplates.aktif).toBe(true);
    expect(data.envTemplates.skpi).toBe(false);
  });

  it('submits pending Surat Izin with Lampiran chunk to Firestore and notifies admin via Gmail', async () => {
    const fetchCalls: Array<{ url: string; method: string; body?: string }> = [];

    let gmailBodyText = '';
    let firestoreRequestBody = '';

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        const body = typeof init?.body === 'string' ? init.body : undefined;
        fetchCalls.push({ url, method, body });

        if (url.startsWith('https://challenges.cloudflare.com/turnstile')) {
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        }
        if (url.includes('/documents/letter_attachments/')) {
          return new Response(JSON.stringify({ name: url }), { status: 200 });
        }
        if (url.includes('/documents/letter_requests/')) {
          firestoreRequestBody = body ?? '';
          return new Response(JSON.stringify({ name: url }), { status: 200 });
        }
        if (url === 'https://oauth2.googleapis.com/token') {
          return new Response(JSON.stringify({ access_token: 'g-access-123' }), { status: 200 });
        }
        if (url.startsWith('https://gmail.googleapis.com/')) {
          const parsed = JSON.parse(body ?? '{}') as { raw?: string };
          const padded = (parsed.raw ?? '').replace(/-/g, '+').replace(/_/g, '/');
          gmailBodyText = atob(padded);
          return new Response(JSON.stringify({ id: 'msg-1' }), { status: 200 });
        }
        return new Response('Unexpected URL ' + url, { status: 500 });
      })
    );

    const res = await app.request(
      'https://gmunc.gmunc-itb.workers.dev/api/letters/submit',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          letterType: 'izin',
          requesterEmail: 'kazio@mahasiswa.itb.ac.id',
          nama: 'Kazio Raban',
          nim: '15025131',
          fakultas: '',
          programStudi: 'Teknik Sipil',
          roles: [],
          tujuanSurat: 'Panitia Kaderisasi HMS ITB',
          namaKompetisi: 'JMUN 2026',
          tanggalKompetisi: '21 Agustus 2026 - 23 Agustus 2026',
          namaKegiatanIzin: 'day 2 kaderisasi pasif',
          tanggalKegiatanIzin: '23 Agustus 2026',
          neededByDate: '2026-12-05',
          turnstileToken: 'tok-valid',
          attachment: {
            fileName: 'rundown.png',
            mimeType: 'image/png',
            base64Data: TINY_PNG_B64
          }
        })
      },
      {
        ADMIN_EMAIL: 'gmunc_itb@km.itb.ac.id',
        FIREBASE_PROJECT_ID: PROJECT_ID,
        TURNSTILE_SECRET_KEY: 'turnstile-sec',
        GOOGLE_CLIENT_ID: 'cid',
        GOOGLE_CLIENT_SECRET: 'csec',
        GOOGLE_REFRESH_TOKEN: 'rtok'
      } as unknown as Env
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      ok: boolean;
      requestId: string;
      adminEmailNotified: boolean;
    };
    expect(json.ok).toBe(true);
    expect(json.requestId).toMatch(/^ltr_[a-f0-9]{20}$/);
    expect(json.adminEmailNotified).toBe(true);
    expect(fetchCalls.some((c) => c.url.includes('letter_attachments/'))).toBe(true);
    expect(fetchCalls.some((c) => c.url.includes('letter_requests/ltr_'))).toBe(true);
    expect(fetchCalls.some((c) => c.url.includes('gmail.googleapis.com'))).toBe(true);
    expect(gmailBodyText).toContain('Needed By: 5 Desember 2026 (2026-12-05)');
    expect(firestoreRequestBody).not.toContain('neededByDate');
  });

  it('rejects unsigned or expired requests on /api/letters/assets/:mediaId', async () => {
    const res = await app.request(
      'http://localhost/api/letters/assets/letter_sig_secgen?exp=9999999999&sig=bad',
      {},
      { LETTER_ASSET_SECRET: 'sec' } as unknown as Env
    );
    expect(res.status).toBe(403);
  });

  it('approves request: increments counter >= 246, replaces Docs text & signature image, merges Lampiran PDF, uploads flat to Drive, and emails PDF', async () => {
    const { token, jwk } = await createMockAdminJwt();

    const samplePdf = await PDFDocument.create();
    samplePdf.addPage([595.28, 841.89]);
    const samplePdfBytes = new Uint8Array(await samplePdf.save());

    let capturedCopyPayload = '';
    let capturedBatchPayload = '';
    let uploadedDrivePdfLength = 0;
    let uploadedDriveMeta = '';
    let gmailRawMime = '';
    let tempDocDeleted = false;
    let patchedApproveFields: Record<string, unknown> = {};

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';

        if (url.includes('securetoken@system.gserviceaccount.com')) {
          return new Response(JSON.stringify({ keys: [jwk] }), { status: 200 });
        }
        if (url === 'https://oauth2.googleapis.com/token') {
          return new Response(JSON.stringify({ access_token: 'g-access-ok' }), { status: 200 });
        }
        if (url.endsWith('/documents/letter_requests/ltr_test1234567890') && method === 'GET') {
          return new Response(
            JSON.stringify({
              fields: {
                letterType: { stringValue: 'izin' },
                status: { stringValue: 'pending' },
                requesterEmail: { stringValue: 'kazio@mahasiswa.itb.ac.id' },
                nama: { stringValue: 'Kazio Raban' },
                nim: { stringValue: '15025131' },
                fakultas: { stringValue: '' },
                programStudi: { stringValue: 'Teknik Sipil' },
                roles: { arrayValue: { values: [] } },
                tujuanSurat: { stringValue: 'Panitia HMS ITB' },
                namaKompetisi: { stringValue: 'JMUN 2026' },
                tanggalKompetisi: { stringValue: '21-23 Agt 2026' },
                namaKegiatanIzin: { stringValue: 'day 2 kaderisasi' },
                tanggalKegiatanIzin: { stringValue: '23 Agustus 2026' },
                attachmentCount: { integerValue: '1' },
                attachmentMimeType: { stringValue: 'image/png' },
                attachmentFileName: { stringValue: 'rundown.png' },
                createdAt: { integerValue: '1700000000000' },
                updatedAt: { integerValue: '1700000000000' }
              }
            }),
            { status: 200 }
          );
        }
        if (url.endsWith('/documents/letter_settings/config')) {
          return new Response(
            JSON.stringify({
              fields: {
                secgenName: { stringValue: 'Christian Wilfredo Pakpahan' },
                secgenNim: { stringValue: '18224038' },
                kadivAcadsName: { stringValue: 'Samuel Lorenzo Simanjuntak' },
                kadivAcadsNim: { stringValue: '13424084' },
                secgenSignatureMediaId: { stringValue: 'letter_sig_secgen' },
                kadivAcadsSignatureMediaId: { stringValue: '' },
                stampMediaId: { stringValue: '' },
                templateDocIdAktif: { stringValue: 'doc-aktif-id-123' },
                templateDocIdSkpi: { stringValue: 'doc-skpi-id-123' },
                templateDocIdIzin: { stringValue: 'doc-izin-id-123' },
                driveFolderId: { stringValue: 'drive-flat-folder-123' },
                lastIssuedNumberFloor: { integerValue: '245' }
              }
            }),
            { status: 200 }
          );
        }
        if (url.endsWith(':runQuery')) {
          return new Response(
            JSON.stringify([
              {
                document: {
                  fields: {
                    chunkIndex: { integerValue: '0' },
                    base64Data: { stringValue: TINY_PNG_B64 }
                  }
                }
              }
            ]),
            { status: 200 }
          );
        }
        if (url.endsWith('/documents/letter_counters/ext')) {
          return new Response('Not found', { status: 404 });
        }
        if (url.endsWith(':commit')) {
          return new Response(JSON.stringify({ commitTime: new Date().toISOString() }), {
            status: 200
          });
        }
        if (url.includes('/drive/v3/files/doc-izin-id-123/copy')) {
          capturedCopyPayload = String(init?.body ?? '');
          return new Response(JSON.stringify({ id: 'tmp-doc-999' }), { status: 200 });
        }
        if (url === 'https://docs.googleapis.com/v1/documents/tmp-doc-999') {
          return new Response(
            JSON.stringify({
              positionedObjects: {
                'kix.sigsecgen': {
                  positionedObjectProperties: {
                    embeddedObject: {
                      title: 'SECGEN_SIGNATURE',
                      description: 'SECGEN_SIGNATURE',
                      size: { width: { magnitude: 112 }, height: { magnitude: 36.7 } }
                    }
                  }
                }
              }
            }),
            { status: 200 }
          );
        }
        if (url === 'https://docs.googleapis.com/v1/documents/tmp-doc-999:batchUpdate') {
          capturedBatchPayload = String(init?.body ?? '');
          return new Response(JSON.stringify({ documentId: 'tmp-doc-999' }), { status: 200 });
        }
        if (url === 'https://www.googleapis.com/drive/v3/files/tmp-doc-999/export?mimeType=application/pdf') {
          return new Response(samplePdfBytes, {
            status: 200,
            headers: { 'Content-Type': 'application/pdf' }
          });
        }
        if (url === 'https://www.googleapis.com/drive/v3/files/tmp-doc-999' && method === 'DELETE') {
          tempDocDeleted = true;
          return new Response(null, { status: 204 });
        }
        if (url.startsWith('https://www.googleapis.com/upload/drive/v3/files')) {
          const bodyBytes = init?.body as Uint8Array;
          uploadedDrivePdfLength = bodyBytes.byteLength;
          uploadedDriveMeta = new TextDecoder().decode(bodyBytes.slice(0, 350));
          return new Response(
            JSON.stringify({
              id: 'drive-pdf-777',
              webViewLink: 'https://drive.google.com/file/d/drive-pdf-777/view'
            }),
            { status: 200 }
          );
        }
        if (url.startsWith('https://gmail.googleapis.com/')) {
          const parsed = JSON.parse(String(init?.body)) as { raw: string };
          const padded = parsed.raw.replace(/-/g, '+').replace(/_/g, '/');
          gmailRawMime = atob(padded);
          return new Response(JSON.stringify({ id: 'sent-msg-1' }), { status: 200 });
        }
        if (url.endsWith('/documents/letter_requests/ltr_test1234567890') && method === 'PATCH') {
          const parsed = JSON.parse(String(init?.body)) as { fields?: Record<string, unknown> };
          patchedApproveFields = parsed.fields ?? {};
          return new Response(JSON.stringify({ name: url }), { status: 200 });
        }
        return new Response('Unhandled ' + method + ' ' + url, { status: 500 });
      })
    );

    const res = await app.request(
      'https://gmunc.gmunc-itb.workers.dev/api/letters/ltr_test1234567890/approve',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      },
      {
        ADMIN_EMAIL: 'gmunc_itb@km.itb.ac.id',
        FIREBASE_PROJECT_ID: PROJECT_ID,
        GOOGLE_CLIENT_ID: 'cid',
        GOOGLE_CLIENT_SECRET: 'csec',
        GOOGLE_REFRESH_TOKEN: 'rtok',
        LETTER_ASSET_SECRET: 'asset-hmac-sec'
      } as unknown as Env
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      letterNumber: string;
      driveFileId: string;
      pdfFileName: string;
    };
    expect(json.ok).toBe(true);
    expect(json.letterNumber).toMatch(/^246\/[IVX]+\/EXT\/GMUNC\/\d{4}$/);
    expect(json.driveFileId).toBe('drive-pdf-777');
    expect(json.pdfFileName).toBe('246_Surat_Izin_Kegiatan_Kazio_Raban.pdf');
    expect(tempDocDeleted).toBe(true);
    expect(uploadedDriveMeta).toContain('"parents":["drive-flat-folder-123"]');
    expect(uploadedDrivePdfLength).toBeGreaterThan(samplePdfBytes.byteLength);
    expect(gmailRawMime).toContain('application/pdf');
    expect(gmailRawMime).toContain('kazio@mahasiswa.itb.ac.id');
    expect('id' in patchedApproveFields).toBe(false);
    expect((patchedApproveFields.status as { stringValue?: string } | undefined)?.stringValue).toBe('approved');
    expect((patchedApproveFields.letterNumber as { stringValue?: string } | undefined)?.stringValue).toBe(
      json.letterNumber
    );
    expect(patchedApproveFields.updatedAt).toBeDefined();
    expect(patchedApproveFields.approvedAt).toBeDefined();
    expect((JSON.parse(capturedCopyPayload) as { mimeType?: string }).mimeType).toBe(
      'application/vnd.google-apps.document'
    );

    const docsBatchPayload = JSON.parse(capturedBatchPayload) as {
      requests?: Array<Record<string, unknown>>;
    };
    const replaceImageReq = docsBatchPayload.requests?.find((r) => 'replaceImage' in r) as
      | { replaceImage?: { imageObjectId?: string; uri?: string } }
      | undefined;
    expect(replaceImageReq?.replaceImage?.imageObjectId).toBe('kix.sigsecgen');
    expect(replaceImageReq?.replaceImage?.uri).toContain('/api/letters/assets/letter_sig_secgen?');
  });

  it('rejects pending letter request with optional note and sends notification email', async () => {
    const { token, jwk } = await createMockAdminJwt();
    let patchedStatus = '';
    let patchedRejectFields: Record<string, unknown> = {};

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';

        if (url.includes('securetoken@system.gserviceaccount.com')) {
          return new Response(JSON.stringify({ keys: [jwk] }), { status: 200 });
        }
        if (url === 'https://oauth2.googleapis.com/token') {
          return new Response(JSON.stringify({ access_token: 'g-access-ok' }), { status: 200 });
        }
        if (url.endsWith('/documents/letter_requests/ltr_reject123456') && method === 'GET') {
          return new Response(
            JSON.stringify({
              fields: {
                letterType: { stringValue: 'aktif' },
                status: { stringValue: 'pending' },
                requesterEmail: { stringValue: 'nadia@mahasiswa.itb.ac.id' },
                nama: { stringValue: 'Nadia Putri' },
                nim: { stringValue: '18224010' },
                fakultas: { stringValue: 'STEI-K' },
                programStudi: { stringValue: 'STI' },
                roles: { arrayValue: { values: [{ stringValue: 'Staff' }] } },
                createdAt: { integerValue: '1700000000000' },
                updatedAt: { integerValue: '1700000000000' }
              }
            }),
            { status: 200 }
          );
        }
        if (url.endsWith('/documents/letter_requests/ltr_reject123456') && method === 'PATCH') {
          const parsed = JSON.parse(String(init?.body)) as {
            fields?: Record<string, unknown> & { status?: { stringValue?: string } };
          };
          patchedRejectFields = parsed.fields ?? {};
          patchedStatus = parsed.fields?.status?.stringValue ?? '';
          return new Response(JSON.stringify({ name: url }), { status: 200 });
        }
        if (url.startsWith('https://gmail.googleapis.com/')) {
          return new Response(JSON.stringify({ id: 'reject-mail-1' }), { status: 200 });
        }
        return new Response('Unhandled ' + method + ' ' + url, { status: 500 });
      })
    );

    const res = await app.request(
      'https://gmunc.gmunc-itb.workers.dev/api/letters/ltr_reject123456/reject',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason: 'Please clarify role tenure year.' })
      },
      {
        ADMIN_EMAIL: 'gmunc_itb@km.itb.ac.id',
        FIREBASE_PROJECT_ID: PROJECT_ID,
        GOOGLE_CLIENT_ID: 'cid',
        GOOGLE_CLIENT_SECRET: 'csec',
        GOOGLE_REFRESH_TOKEN: 'rtok'
      } as unknown as Env
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as { status: string; rejectionReason: string };
    expect(json.status).toBe('rejected');
    expect(json.rejectionReason).toBe('Please clarify role tenure year.');
    expect(patchedStatus).toBe('rejected');
    expect('id' in patchedRejectFields).toBe(false);
    expect((patchedRejectFields.rejectionReason as { stringValue?: string } | undefined)?.stringValue).toBe(
      'Please clarify role tenure year.'
    );
    expect(patchedRejectFields.updatedAt).toBeDefined();
    expect(patchedRejectFields.rejectedAt).toBeDefined();
  });
});
