import { describe, expect, it } from 'vitest';
import { ADMIN_EMAIL, isAuthorizedAdminUser } from '../../src/lib/firebase';
import { MAX_RAW_IMAGE_BYTES, validateImageFile } from '../../src/lib/imageCompression';

describe('single-account admin authorization', () => {
  it('allows only verified official GMUNC Google Workspace account', () => {
    expect(
      isAuthorizedAdminUser({
        email: ADMIN_EMAIL,
        emailVerified: true
      })
    ).toBe(true);

    expect(
      isAuthorizedAdminUser({
        email: '  GMUNC_ITB@KM.ITB.AC.ID ',
        emailVerified: true
      })
    ).toBe(true);
  });

  it('rejects unverified accounts, other emails, and signed-out users', () => {
    expect(isAuthorizedAdminUser(null)).toBe(false);
    expect(isAuthorizedAdminUser({ email: ADMIN_EMAIL, emailVerified: false })).toBe(false);
    expect(isAuthorizedAdminUser({ email: 'random.student@itb.ac.id', emailVerified: true })).toBe(
      false
    );
    expect(isAuthorizedAdminUser({ email: '', emailVerified: true })).toBe(false);
  });
});

describe('cabinet image file validation', () => {
  it('accepts valid JPEG, PNG, and WebP files under the 15 MB limit', () => {
    expect(validateImageFile({ type: 'image/jpeg', size: 512_000 })).toEqual({ ok: true });
    expect(validateImageFile({ type: 'image/png', size: 1_200_000 })).toEqual({ ok: true });
    expect(validateImageFile({ type: 'image/webp', size: 250_000 })).toEqual({ ok: true });
  });

  it('rejects unsupported MIME types, empty files, and oversized uploads', () => {
    expect(validateImageFile({ type: 'image/svg+xml', size: 1024 }).ok).toBe(false);
    expect(validateImageFile({ type: 'application/pdf', size: 2048 }).ok).toBe(false);
    expect(validateImageFile({ type: 'image/jpeg', size: 0 }).ok).toBe(false);
    expect(validateImageFile({ type: 'image/png', size: MAX_RAW_IMAGE_BYTES + 1 }).ok).toBe(false);
  });
});
