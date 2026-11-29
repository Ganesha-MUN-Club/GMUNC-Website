import { Hono } from 'hono';
import { applySecurityHeaders, instagramRoutes, type NormalizedInstagramPost } from './instagramRoutes';
import { lettersRoutes } from './lettersApi';

export type { NormalizedInstagramPost };

const app = new Hono<{ Bindings: Env }>();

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

export default app;
