import { Hono } from 'hono';

const BEHOLD_HOST = 'feeds.behold.so';
const BEHOLD_PATH_RE = /^\/[a-zA-Z0-9_-]{4,64}$/;
const INSTAGRAM_CACHE_CONTROL =
  'public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400';

export interface NormalizedInstagramPost {
  id: string;
  permalink: string;
  mediaUrl: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  caption: string;
  timestamp: string;
}

interface BeholdRawPost {
  id?: unknown;
  permalink?: unknown;
  mediaUrl?: unknown;
  thumbnailUrl?: unknown;
  mediaType?: unknown;
  caption?: unknown;
  prunedCaption?: unknown;
  timestamp?: unknown;
  sizes?: {
    medium?: {
      mediaUrl?: unknown;
    };
  };
}

export function applySecurityHeaders(headers: Headers): void {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('X-Permitted-Cross-Domain-Policies', 'none');
}

function parseAllowedBeholdUrl(rawUrl: string | undefined): URL | null {
  if (!rawUrl || !rawUrl.trim()) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (
    parsed.protocol !== 'https:' ||
    parsed.hostname !== BEHOLD_HOST ||
    parsed.port !== '' ||
    parsed.username !== '' ||
    parsed.password !== '' ||
    !BEHOLD_PATH_RE.test(parsed.pathname)
  ) {
    return null;
  }
  return new URL(`https://${BEHOLD_HOST}${parsed.pathname}`);
}

function normalizeMediaType(raw: unknown): NormalizedInstagramPost['mediaType'] {
  if (raw === 'VIDEO' || raw === 'CAROUSEL_ALBUM' || raw === 'IMAGE') {
    return raw;
  }
  return 'IMAGE';
}

function normalizeBeholdPayload(
  payload: unknown,
  limit: 6 | 12 = 6
): NormalizedInstagramPost[] | null {
  let rawPosts: unknown[] | null = null;
  if (Array.isArray(payload)) {
    rawPosts = payload;
  } else if (
    payload &&
    typeof payload === 'object' &&
    Array.isArray((payload as { posts?: unknown }).posts)
  ) {
    rawPosts = (payload as { posts: unknown[] }).posts;
  }

  if (!rawPosts) {
    return null;
  }

  return rawPosts.slice(0, limit).map((item, idx) => {
    const post = (item && typeof item === 'object' ? item : {}) as BeholdRawPost;
    const mediumUrl =
      post.sizes && typeof post.sizes === 'object' && post.sizes.medium
        ? post.sizes.medium.mediaUrl
        : undefined;
    const resolvedMediaUrl = mediumUrl || post.mediaUrl || post.thumbnailUrl || '';
    const rawCaption =
      typeof post.caption === 'string'
        ? post.caption
        : typeof post.prunedCaption === 'string'
          ? post.prunedCaption
          : '';

    return {
      id: typeof post.id === 'string' ? post.id : String(post.id ?? idx),
      permalink: typeof post.permalink === 'string' ? post.permalink : '',
      mediaUrl: typeof resolvedMediaUrl === 'string' ? resolvedMediaUrl : '',
      mediaType: normalizeMediaType(post.mediaType),
      caption: rawCaption,
      timestamp: typeof post.timestamp === 'string' ? post.timestamp : ''
    };
  });
}

function getDefaultCache(): Cache | null {
  if (typeof caches !== 'undefined' && caches && 'default' in caches) {
    return (caches as unknown as { default: Cache }).default;
  }
  return null;
}

export const instagramRoutes = new Hono<{ Bindings: Env }>();

instagramRoutes.get('/instagram', async (c) => {
  const targetUrl = parseAllowedBeholdUrl(c.req.query('url'));
  if (!targetUrl) {
    return c.json(
      {
        error: 'Invalid or missing Behold feed URL. Expected https://feeds.behold.so/<feed-id>.'
      },
      400
    );
  }

  const defaultCache = getDefaultCache();
  const cacheKey = new Request(c.req.url, { method: 'GET' });
  if (defaultCache) {
    const cached = await defaultCache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      applySecurityHeaders(headers);
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers
      });
    }
  }

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(targetUrl.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    });
  } catch {
    return c.json({ error: 'Failed to reach Instagram Behold feed.' }, 502);
  }

  if (!upstreamResponse.ok) {
    return c.json({ error: 'Instagram Behold feed returned an error.' }, 502);
  }

  let rawPayload: unknown;
  try {
    rawPayload = await upstreamResponse.json();
  } catch {
    return c.json({ error: 'Instagram Behold feed returned invalid JSON.' }, 502);
  }

  const limitParam = c.req.query('limit');
  const limit: 6 | 12 = limitParam === '12' ? 12 : 6;
  const posts = normalizeBeholdPayload(rawPayload, limit);
  if (!posts) {
    return c.json({ error: 'Instagram Behold feed payload had unexpected structure.' }, 502);
  }

  const response = new Response(JSON.stringify({ posts }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': INSTAGRAM_CACHE_CONTROL
    }
  });
  applySecurityHeaders(response.headers);

  if (defaultCache) {
    try {
      c.executionCtx.waitUntil(defaultCache.put(cacheKey, response.clone()));
    } catch {
      await defaultCache.put(cacheKey, response.clone());
    }
  }

  return response;
});
