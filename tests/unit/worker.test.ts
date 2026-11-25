import { describe, expect, it } from 'vitest';
import app from '../../worker/index';

describe('Cloudflare Worker Hono API', () => {
  it('returns healthy JSON from /api/health', async () => {
    const res = await app.request(
      'http://localhost/api/health',
      {},
      { ADMIN_EMAIL: 'gmunc_itb@km.itb.ac.id' } as unknown as Env
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      status: string;
      service: string;
      adminConfigured: boolean;
    };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('gmunc-itb-website');
    expect(body.adminConfigured).toBe(true);
  });

  it('returns 404 JSON for unknown /api routes', async () => {
    const res = await app.request('http://localhost/api/nonexistent');
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('Not found');
  });
});
