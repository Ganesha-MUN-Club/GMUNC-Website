import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  normalizeInstagramProfileUrl,
  sanitizeExternalHttpsUrl
} from '../../src/lib/contactLinks';
import {
  getSiteSettings,
  hydrateSiteSettings,
  serializeSiteSettingsPayload
} from '../../src/lib/contentRepo';
import app from '../../worker/index';
import {
  base64UrlToUint8Array,
  resetServiceAccountTokenCacheForTests,
  uint8ArrayToBase64
} from '../../worker/letters/firestoreRest';
import {
  sealMediaAssetToken,
  unsealMediaAssetToken
} from '../../worker/letters/lampiranPdf';
import {
  resetSubmitRateLimiterForTests,
  resolveTrustedOrigin
} from '../../worker/letters/lettersRoutes';

const PROJECT_ID = 'gmunc-website';
const TINY_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

async function createMockServiceAccount() {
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

  const pkcs8Buf = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
  const pkcs8B64 = uint8ArrayToBase64(new Uint8Array(pkcs8Buf));
  const pem = `-----BEGIN PRIVATE KEY-----\n${pkcs8B64}\n-----END PRIVATE KEY-----\n`;

  const serviceAccountJson = JSON.stringify({
    type: 'service_account',
    project_id: PROJECT_ID,
    client_email: `letters-writer@${PROJECT_ID}.iam.gserviceaccount.com`,
    private_key: pem,
    token_uri: 'https://oauth2.googleapis.com/token'
  });

  return { serviceAccountJson, publicKey: pair.publicKey };
}

describe('Public-repository security hardening', () => {
  afterEach(() => {
    resetSubmitRateLimiterForTests();
    resetServiceAccountTokenCacheForTests();
    vi.unstubAllGlobals();
  });

  it('seals and unseals letter media tokens with AES-256-GCM bound to mediaId and fails closed without secrets', async () => {
    const expFuture = Math.floor(Date.now() / 1000) + 300;
    const env = { LETTER_ASSET_SECRET: 'super-secret-32-char-asset-sealing-key' };

    // Fail closed when neither LETTER_ASSET_SECRET nor GOOGLE_CLIENT_SECRET is set
    await expect(
      sealMediaAssetToken('letter_sig_secgen', expFuture, 'admin-jwt-token', {})
    ).rejects.toThrow(/Missing LETTER_ASSET_SECRET or GOOGLE_CLIENT_SECRET/);
    expect(await unsealMediaAssetToken('letter_sig_secgen', 'anything', {})).toBeNull();

    const sealed = await sealMediaAssetToken(
      'letter_sig_secgen',
      expFuture,
      'admin-firebase-bearer-token',
      env
    );
    expect(sealed).not.toContain('admin-firebase-bearer-token');

    // Valid unseal for matching mediaId
    const unsealed = await unsealMediaAssetToken('letter_sig_secgen', sealed, env);
    expect(unsealed).toEqual({
      bearerToken: 'admin-firebase-bearer-token',
      expEpochSec: expFuture
    });

    // Rejects AAD mismatch (token minted for secgen signature used on club stamp)
    expect(await unsealMediaAssetToken('letter_stamp_gmunc', sealed, env)).toBeNull();

    // Rejects tampered ciphertext
    const flipped =
      sealed.slice(0, -2) + (sealed.endsWith('A') ? 'B' : 'A') + (sealed.endsWith('x') ? 'y' : 'x');
    expect(await unsealMediaAssetToken('letter_sig_secgen', flipped, env)).toBeNull();

    // Rejects expired token
    const expiredSeal = await sealMediaAssetToken(
      'letter_sig_secgen',
      Math.floor(Date.now() / 1000) - 10,
      'admin-firebase-bearer-token',
      env
    );
    expect(await unsealMediaAssetToken('letter_sig_secgen', expiredSeal, env)).toBeNull();
  });

  it('authenticates Firestore site_media reads on /api/letters/assets/:mediaId using the sealed bearer token', async () => {
    const env = {
      FIREBASE_PROJECT_ID: PROJECT_ID,
      LETTER_ASSET_SECRET: 'asset-seal-secret-key-2026'
    };
    const expFuture = Math.floor(Date.now() / 1000) + 300;
    const seal = await sealMediaAssetToken(
      'letter_sig_secgen',
      expFuture,
      'admin-id-token-xyz',
      env
    );

    let capturedAuthHeader = '';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/documents/site_media/letter_sig_secgen')) {
          const headers = init?.headers as Record<string, string> | undefined;
          capturedAuthHeader = headers?.Authorization ?? '';
          return new Response(
            JSON.stringify({
              fields: {
                dataUrl: { stringValue: `data:image/png;base64,${TINY_PNG_B64}` }
              }
            }),
            { status: 200 }
          );
        }
        return new Response('Unexpected ' + url, { status: 500 });
      })
    );

    const okRes = await app.request(
      `https://gmuncitb.org/api/letters/assets/letter_sig_secgen?seal=${encodeURIComponent(seal)}`,
      {},
      env as unknown as Env
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('Content-Type')).toBe('image/png');
    expect(okRes.headers.get('Cache-Control')).toBe('no-store');
    expect(capturedAuthHeader).toBe('Bearer admin-id-token-xyz');

    // Replay of the same seal against letter_stamp_gmunc fails closed with 403
    const replayRes = await app.request(
      `https://gmuncitb.org/api/letters/assets/letter_stamp_gmunc?seal=${encodeURIComponent(seal)}`,
      {},
      env as unknown as Env
    );
    expect(replayRes.status).toBe(403);

    // Missing secret fails closed with 403
    const noSecretRes = await app.request(
      `https://gmuncitb.org/api/letters/assets/letter_sig_secgen?seal=${encodeURIComponent(seal)}`,
      {},
      {} as unknown as Env
    );
    expect(noSecretRes.status).toBe(403);
  });

  it('mints RS256 Service Account OAuth token, binds Turnstile remoteip, and pins spoofed Host headers on POST /api/letters/submit', async () => {
    const { serviceAccountJson, publicKey } = await createMockServiceAccount();

    let turnstileFormBody = '';
    let saAssertionJwt = '';
    let firestoreAuthHeader = '';
    let gmailBodyText = '';

    const env = {
      ADMIN_EMAIL: 'gmunc_itb@km.itb.ac.id',
      FIREBASE_PROJECT_ID: PROJECT_ID,
      TURNSTILE_SECRET_KEY: 'turnstile-secret',
      GOOGLE_SERVICE_ACCOUNT_JSON: serviceAccountJson,
      GOOGLE_CLIENT_ID: 'cid',
      GOOGLE_CLIENT_SECRET: 'csec',
      GOOGLE_REFRESH_TOKEN: 'rtok'
    };

    // Status endpoint reports firestoreServiceAccountConfigured without leaking credentials
    const statusRes = await app.request(
      'https://gmuncitb.org/api/letters/status',
      {},
      env as unknown as Env
    );
    expect(statusRes.status).toBe(200);
    const statusJson = (await statusRes.json()) as {
      firestoreServiceAccountConfigured: boolean;
      turnstileEnabled: boolean;
    };
    expect(statusJson.firestoreServiceAccountConfigured).toBe(true);
    expect(statusJson.turnstileEnabled).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('https://challenges.cloudflare.com/turnstile')) {
          turnstileFormBody =
            init?.body instanceof URLSearchParams ? init.body.toString() : String(init?.body ?? '');
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        }
        if (url === 'https://oauth2.googleapis.com/token') {
          const bodyParams =
            init?.body instanceof URLSearchParams
              ? init.body
              : new URLSearchParams(String(init?.body ?? ''));
          if (bodyParams.get('grant_type') === 'urn:ietf:params:oauth:grant-type:jwt-bearer') {
            saAssertionJwt = bodyParams.get('assertion') ?? '';
            return new Response(
              JSON.stringify({ access_token: 'sa-datastore-token-999', expires_in: 3600 }),
              { status: 200 }
            );
          }
          return new Response(JSON.stringify({ access_token: 'gmail-oauth-token-111' }), {
            status: 200
          });
        }
        if (url.includes('/documents/letter_requests/')) {
          const headers = init?.headers as Record<string, string> | undefined;
          firestoreAuthHeader = headers?.Authorization ?? '';
          return new Response(JSON.stringify({ name: url }), { status: 200 });
        }
        if (url.startsWith('https://gmail.googleapis.com/')) {
          const parsed = JSON.parse(String(init?.body ?? '{}')) as { raw?: string };
          const padded = (parsed.raw ?? '').replace(/-/g, '+').replace(/_/g, '/');
          gmailBodyText = atob(padded);
          return new Response(JSON.stringify({ id: 'msg-sa-1' }), { status: 200 });
        }
        return new Response('Unexpected ' + url, { status: 500 });
      })
    );

    // Send request with spoofed untrusted Host origin (https://evil-phish.example)
    const submitRes = await app.request(
      'https://evil-phish.example/api/letters/submit',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.42'
        },
        body: JSON.stringify({
          letterType: 'aktif',
          requesterEmail: 'delegate@mahasiswa.itb.ac.id',
          nama: 'Alya Pratama',
          nim: '18224099',
          fakultas: 'STEI-K',
          programStudi: 'Sistem dan Teknologi Informasi',
          roles: ['Staff of Academics (2025/2026)'],
          tujuanSurat: '',
          namaKompetisi: '',
          tanggalKompetisi: '',
          namaKegiatanIzin: '',
          tanggalKegiatanIzin: '',
          turnstileToken: 'turnstile-tok-ok'
        })
      },
      env as unknown as Env
    );

    expect(submitRes.status).toBe(201);

    // 1. Verify Turnstile received remoteip
    const turnstileParams = new URLSearchParams(turnstileFormBody);
    expect(turnstileParams.get('remoteip')).toBe('198.51.100.42');

    // 2. Verify RS256 JWT assertion signature and claims
    const jwtParts = saAssertionJwt.split('.');
    expect(jwtParts).toHaveLength(3);
    const sigValid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      publicKey,
      base64UrlToUint8Array(jwtParts[2]),
      new TextEncoder().encode(`${jwtParts[0]}.${jwtParts[1]}`)
    );
    expect(sigValid).toBe(true);
    const claims = JSON.parse(
      new TextDecoder().decode(base64UrlToUint8Array(jwtParts[1]))
    ) as Record<string, unknown>;
    expect(claims.iss).toBe(`letters-writer@${PROJECT_ID}.iam.gserviceaccount.com`);
    expect(claims.scope).toBe('https://www.googleapis.com/auth/datastore');

    // 3. Verify Firestore write carried Service Account bearer token
    expect(firestoreAuthHeader).toBe('Bearer sa-datastore-token-999');

    // 4. Verify spoofed Host header was replaced with canonical https://gmuncitb.org
    expect(gmailBodyText).toContain('https://gmuncitb.org/letters/review?id=ltr_');
    expect(gmailBodyText).not.toContain('evil-phish.example');

    // Also verify resolveTrustedOrigin directly
    expect(resolveTrustedOrigin('https://evil.example/api', {})).toBe('https://gmuncitb.org');
    expect(resolveTrustedOrigin('http://localhost:5173/api', {})).toBe('http://localhost:5173');
    expect(
      resolveTrustedOrigin('https://evil.example/api', {
        PUBLIC_SITE_URL: 'https://portal.gmuncitb.org/path'
      })
    ).toBe('https://portal.gmuncitb.org');
  });

  it('enforces per-IP rate limiting (5 submissions / 10 min) on POST /api/letters/submit', async () => {
    let firestoreCalls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/documents/letter_requests/')) {
          firestoreCalls += 1;
          return new Response(JSON.stringify({ name: url }), { status: 200 });
        }
        return new Response('Unexpected ' + url, { status: 500 });
      })
    );

    const payload = JSON.stringify({
      letterType: 'aktif',
      requesterEmail: 'delegate@mahasiswa.itb.ac.id',
      nama: 'Raka Putra',
      nim: '13524001',
      fakultas: 'STEI-K',
      programStudi: 'Teknik Informatika',
      roles: ['Member (2025/2026)'],
      tujuanSurat: '',
      namaKompetisi: '',
      tanggalKompetisi: '',
      namaKegiatanIzin: '',
      tanggalKegiatanIzin: ''
    });

    for (let i = 0; i < 5; i += 1) {
      const res = await app.request(
        'https://gmuncitb.org/api/letters/submit',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CF-Connecting-IP': '203.0.113.77'
          },
          body: payload
        },
        { FIREBASE_PROJECT_ID: PROJECT_ID } as unknown as Env
      );
      expect(res.status).toBe(201);
    }

    const sixthRes = await app.request(
      'https://gmuncitb.org/api/letters/submit',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '203.0.113.77'
        },
        body: payload
      },
      { FIREBASE_PROJECT_ID: PROJECT_ID } as unknown as Env
    );
    expect(sixthRes.status).toBe(429);
    expect(Number(sixthRes.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(firestoreCalls).toBe(5);
  });

  it('rejects javascript:, data:, and http: external URLs in contactLinks and contentRepo', () => {
    expect(sanitizeExternalHttpsUrl('https://gmuncitb.org/about')).toBe(
      'https://gmuncitb.org/about'
    );
    expect(sanitizeExternalHttpsUrl('javascript:alert(document.cookie)', 'fallback')).toBe(
      'fallback'
    );
    expect(sanitizeExternalHttpsUrl('data:text/html,<script>alert(1)</script>', '')).toBe('');
    expect(sanitizeExternalHttpsUrl('http://insecure.example.com', '')).toBe('');

    expect(normalizeInstagramProfileUrl('javascript:alert(1)')).toBe(
      'https://www.instagram.com/gmunc_itb/'
    );
    expect(normalizeInstagramProfileUrl('@gmunc_future')).toBe(
      'https://www.instagram.com/gmunc_future/'
    );

    const hydrated = hydrateSiteSettings({
      locationMapUrl: 'javascript:alert(1)',
      instagramFeedUrl: 'https://evil.example/ssrf',
      socialLinks: {
        instagram: 'data:text/html,evil',
        linkedin: 'javascript:void(0)'
      },
      memberGatewayLinks: [
        {
          id: 'bad',
          label: 'Malicious Link',
          url: 'javascript:alert(1)',
          description: 'Should be stripped'
        },
        {
          id: 'good',
          label: 'Notion Hub',
          url: 'https://www.notion.so/gmunc',
          description: 'Safe link'
        }
      ]
    });

    expect(hydrated.locationMapUrl).toBe(getSiteSettings().locationMapUrl);
    expect(hydrated.instagramFeedUrl).toBe('');
    expect(hydrated.socialLinks.instagram).toBe('https://www.instagram.com/gmunc_itb/');
    expect(hydrated.socialLinks.linkedin).toBe('');
    expect(hydrated.memberGatewayLinks[0]?.url).toBe('');
    expect(hydrated.memberGatewayLinks[1]?.url).toBe('https://www.notion.so/gmunc');

    const serialized = serializeSiteSettingsPayload(
      {
        ...getSiteSettings(),
        locationMapUrl: 'javascript:alert(1)',
        instagramFeedUrl: 'javascript:alert(2)',
        socialLinks: {
          instagram: 'javascript:alert(3)',
          linkedin: 'http://plain-http.example'
        }
      },
      1700000000000
    );
    expect(serialized.locationMapUrl).toBe('');
    expect(serialized.instagramFeedUrl).toBe('');
    expect(serialized.socialLinks.instagram).toBe('https://www.instagram.com/gmunc_itb/');
    expect(serialized.socialLinks.linkedin).toBe('');
  });

  it('sets hardened browser headers without COOP same-origin (preserving Firebase signInWithPopup) and locks Firestore rules', async () => {
    const res = await app.request('http://localhost/api/health');
    expect(res.headers.get('Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=()');
    expect(res.headers.get('X-Permitted-Cross-Domain-Policies')).toBe('none');
    expect(res.headers.get('Cross-Origin-Opener-Policy')).toBeNull();

    const staticHeaders = readFileSync(resolve(process.cwd(), 'public/_headers'), 'utf8');
    expect(staticHeaders).toContain('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    expect(staticHeaders).toContain('X-Permitted-Cross-Domain-Policies: none');
    expect(staticHeaders).not.toContain('Cross-Origin-Opener-Policy: same-origin');

    const rules = readFileSync(resolve(process.cwd(), 'firebase/firestore.rules'), 'utf8');
    expect(rules).toContain("allow read: if mediaId == 'cabinet_current'");
    expect(rules).toMatch(
      /match \/letter_requests\/\{requestId\}[\s\S]*?allow create: if requestId\.matches\([^\n]+\)\s*&& isGmuncAdmin\(\)/
    );
    expect(rules).toMatch(
      /match \/letter_attachments\/\{chunkId\}[\s\S]*?allow create: if chunkId\.matches\([^\n]+\)\s*&& isGmuncAdmin\(\)/
    );
  });
});
