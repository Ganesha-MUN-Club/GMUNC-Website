import { Hono } from 'hono';
import { applySecurityHeaders, instagramRoutes, type NormalizedInstagramPost } from './instagramRoutes';
import { lettersRoutes } from './lettersApi';
import { rewriteHtmlForRoute } from './seoEdge';

export type { NormalizedInstagramPost };

type WorkerBindings = Env & {
  ASSETS?: {
    fetch: (input: RequestInfo | URL) => Promise<Response>;
  };
};

const app = new Hono<{ Bindings: WorkerBindings }>();

app.use('*', async (c, next) => {
  const start = Date.now();
  await next();
  applySecurityHeaders(c.res.headers);
  if (c.req.path.startsWith('/api/')) {
    console.log(
      JSON.stringify({
        message: 'api request',
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        durationMs: Date.now() - start
      })
    );
  }
});

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      message: 'api error',
      path: c.req.path,
      error: err instanceof Error ? err.message : String(err)
    })
  );
  const res = c.json({ error: 'Internal server error' }, 500);
  applySecurityHeaders(res.headers);
  return res;
});

app.get('/api/health', (c) => {
  return c.json({
    status: 'ok',
    service: 'gmunc-itb-website',
    adminConfigured: Boolean(c.env?.ADMIN_EMAIL),
    timestamp: new Date().toISOString()
  });
});

app.route('/api', instagramRoutes);
app.route('/api/letters', lettersRoutes);

app.all('/api/*', (c) => {
  return c.json({ error: 'Not found' }, 404);
});

const SPA_HTML_PATHS = ['/', '/about', '/awards', '/contact', '/letters', '/admin', '/letters/review'];

for (const routePath of SPA_HTML_PATHS) {
  app.get(routePath, async (c) => {
    if (!c.env?.ASSETS) {
      return c.text('Assets binding unavailable', 503);
    }
    const indexUrl = new URL('/', c.req.url);
    const assetRes = await c.env.ASSETS.fetch(new Request(indexUrl, { method: 'GET' }));
    const contentType = assetRes.headers.get('Content-Type') ?? '';
    if (!assetRes.ok || !contentType.includes('text/html')) {
      return assetRes;
    }
    return rewriteHtmlForRoute(assetRes, c.req.path);
  });
}

export default app;
