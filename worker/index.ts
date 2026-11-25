import { Hono } from 'hono';

const app = new Hono<{ Bindings: Env }>();

app.use('/api/*', async (c, next) => {
  const start = Date.now();
  await next();
  console.log(
    JSON.stringify({
      message: 'api request',
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - start
    })
  );
});

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      message: 'api error',
      path: c.req.path,
      error: err instanceof Error ? err.message : String(err)
    })
  );
  return c.json({ error: 'Internal server error' }, 500);
});

app.get('/api/health', (c) => {
  return c.json({
    status: 'ok',
    service: 'gmunc-itb-website',
    adminConfigured: Boolean(c.env?.ADMIN_EMAIL),
    timestamp: new Date().toISOString()
  });
});

app.all('/api/*', (c) => {
  return c.json({ error: 'Not found' }, 404);
});

export default app;
