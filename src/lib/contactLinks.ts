export const DEFAULT_CLUB_EMAIL = 'gmunc_itb@km.itb.ac.id';
export const DEFAULT_INSTAGRAM_HANDLE = 'gmunc_itb';
export const DEFAULT_INSTAGRAM_PROFILE_URL = `https://www.instagram.com/${DEFAULT_INSTAGRAM_HANDLE}/`;

const HANDLE_PATTERN = /^[a-zA-Z0-9._]{1,30}$/;

/**
 * Normalizes any Instagram profile URL, DM URL, or `@handle` into the clean username,
 * upgrading legacy `@gmunc.itb` references to `gmunc_itb`.
 */
export function extractInstagramHandle(rawUrlOrHandle: string): string {
  const normalizedInput = (rawUrlOrHandle || '').trim().replace(/gmunc\.itb/gi, DEFAULT_INSTAGRAM_HANDLE);
  if (!normalizedInput) {
    return DEFAULT_INSTAGRAM_HANDLE;
  }

  let candidate = normalizedInput;
  if (/^https?:\/\//i.test(normalizedInput) || /(?:instagram\.com|ig\.me)\//i.test(normalizedInput)) {
    try {
      const withScheme = /^https?:\/\//i.test(normalizedInput)
        ? normalizedInput
        : `https://${normalizedInput}`;
      const parsed = new URL(withScheme);
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (parsed.hostname.toLowerCase().includes('ig.me') && segments[0]?.toLowerCase() === 'm' && segments[1]) {
        candidate = segments[1];
      } else {
        candidate = segments[0] ?? '';
      }
    } catch {
      candidate = '';
    }
  } else {
    candidate = normalizedInput.replace(/^@+/, '').split(/[/?#]/)[0] ?? '';
  }

  return HANDLE_PATTERN.test(candidate) ? candidate : DEFAULT_INSTAGRAM_HANDLE;
}

/**
 * Validates external links so only explicit `https://` URLs with a valid hostname render.
 * Rejects `javascript:`, `data:`, `vbscript:`, and unencrypted `http:` schemes.
 */
export function sanitizeExternalHttpsUrl(raw: unknown, fallback = ''): string {
  if (typeof raw !== 'string') {
    return fallback;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' && parsed.hostname) {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/**
 * Ensures stored or fallback Instagram URLs always point to `@gmunc_itb` when empty or legacy,
 * and rejects unsafe non-HTTPS URL schemes.
 */
export function normalizeInstagramProfileUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || /gmunc\.itb/i.test(trimmed)) {
    return DEFAULT_INSTAGRAM_PROFILE_URL;
  }
  if (trimmed.startsWith('@')) {
    return buildInstagramProfileUrl(trimmed);
  }
  return sanitizeExternalHttpsUrl(trimmed, DEFAULT_INSTAGRAM_PROFILE_URL);
}

export function buildInstagramProfileUrl(rawUrlOrHandle: string): string {
  return `https://www.instagram.com/${extractInstagramHandle(rawUrlOrHandle)}/`;
}

export function buildInstagramDmUrl(rawUrlOrHandle: string): string {
  return `https://ig.me/m/${extractInstagramHandle(rawUrlOrHandle)}`;
}

export function buildGmailComposeUrl(email: string): string {
  const cleanEmail = (email || '').trim() || DEFAULT_CLUB_EMAIL;
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: cleanEmail
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildMailtoUrl(email: string): string {
  const cleanEmail = (email || '').trim() || DEFAULT_CLUB_EMAIL;
  return `mailto:${cleanEmail}`;
}
