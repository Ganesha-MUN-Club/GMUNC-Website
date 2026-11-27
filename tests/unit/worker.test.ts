import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../../worker/index';

describe('Cloudflare Worker Hono API', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns healthy JSON and security headers from /api/health', async () => {
    const res = await app.request(
      'http://localhost/api/health',
      {},
      { ADMIN_EMAIL: 'gmunc_itb@km.itb.ac.id' } as unknown as Env
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');

    const body = (await res.json()) as {
      status: string;
      service: string;
      adminConfigured: boolean;
    };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('gmunc-itb-website');
    expect(body.adminConfigured).toBe(true);
  });

  it('returns 404 JSON with security headers for unknown /api routes', async () => {
    const res = await app.request('http://localhost/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('Not found');
  });

  it('rejects missing ?url= param on /api/instagram with 400', async () => {
    const res = await app.request('http://localhost/api/instagram');
    expect(res.status).toBe(400);
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');
    const body = (await res.json()) as { error: string };
    expect(body.error).toBeTruthy();
  });

  it('rejects SSRF and non-Behold URLs on /api/instagram with 400', async () => {
    const invalidUrls = [
      'https://evil.example/abcd1234',
      'http://feeds.behold.so/abcd1234',
      'https://169.254.169.254/latest/meta-data',
      'https://feeds.behold.so/abc',
      'https://feeds.behold.so/abcd/efgh',
      'https://user:pass@feeds.behold.so/abcd1234',
      'https://feeds.behold.so:8443/abcd1234',
      'not-a-valid-url'
    ];

    for (const candidate of invalidUrls) {
      const res = await app.request(
        `http://localhost/api/instagram?url=${encodeURIComponent(candidate)}`
      );
      expect(res.status).toBe(400);
    }
  });

  it('normalizes Behold top-level array JSON into max 6 posts with 6-hour cache headers', async () => {
    const mockPosts = Array.from({ length: 8 }, (_, idx) => ({
      id: `post-${idx + 1}`,
      permalink: `https://www.instagram.com/p/code${idx + 1}/`,
      mediaUrl: `https://cdn.example.com/full-${idx + 1}.jpg`,
      thumbnailUrl: `https://cdn.example.com/thumb-${idx + 1}.jpg`,
      sizes:
        idx === 0
          ? { medium: { mediaUrl: 'https://cdn.example.com/medium-1.jpg' } }
          : undefined,
      mediaType: idx === 1 ? 'VIDEO' : idx === 2 ? 'CAROUSEL_ALBUM' : 'IMAGE',
      caption: `GMUNC ITB update #${idx + 1}`,
      timestamp: '2026-11-20T09:00:00+0000'
    }));

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockPosts), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await app.request(
      `http://localhost/api/instagram?url=${encodeURIComponent('https://feeds.behold.so/abc123XYZ')}`
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400'
    );
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://feeds.behold.so/abc123XYZ');

    const body = (await res.json()) as {
      posts: Array<{
        id: string;
        permalink: string;
        mediaUrl: string;
        mediaType: string;
        caption: string;
        timestamp: string;
      }>;
    };
    expect(body.posts).toHaveLength(6);
    expect(body.posts[0]).toEqual({
      id: 'post-1',
      permalink: 'https://www.instagram.com/p/code1/',
      mediaUrl: 'https://cdn.example.com/medium-1.jpg',
      mediaType: 'IMAGE',
      caption: 'GMUNC ITB update #1',
      timestamp: '2026-11-20T09:00:00+0000'
    });
    expect(body.posts[1]?.mediaType).toBe('VIDEO');
    expect(body.posts[2]?.mediaType).toBe('CAROUSEL_ALBUM');
    expect(body.posts[1]?.mediaUrl).toBe('https://cdn.example.com/full-2.jpg');
  });

  it('normalizes Behold { posts: [...] } object payload and falls back to thumbnailUrl', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            posts: [
              {
                id: 'vid-1',
                permalink: 'https://www.instagram.com/reel/abc/',
                thumbnailUrl: 'https://cdn.example.com/reel-thumb.jpg',
                mediaType: 'VIDEO',
                prunedCaption: 'Weekly MUN training recap',
                timestamp: '2026-11-18T12:00:00+0000'
              }
            ]
          }),
          { status: 200 }
        )
      )
    );

    const res = await app.request(
      `http://localhost/api/instagram?url=${encodeURIComponent('https://feeds.behold.so/gmunc_feed')}`
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { posts: Array<{ mediaUrl: string; caption: string }> };
    expect(body.posts).toHaveLength(1);
    expect(body.posts[0]?.mediaUrl).toBe('https://cdn.example.com/reel-thumb.jpg');
    expect(body.posts[0]?.caption).toBe('Weekly MUN training recap');
  });

  it('returns 502 JSON when upstream Behold feed fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Upstream error', { status: 503 }))
    );

    const res = await app.request(
      `http://localhost/api/instagram?url=${encodeURIComponent('https://feeds.behold.so/abc123XYZ')}`
    );
    expect(res.status).toBe(502);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    const body = (await res.json()) as { error: string };
    expect(body.error).toBeTruthy();
  });
});
