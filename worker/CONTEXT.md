# `worker/` Context Contract

## Role
Cloudflare Worker entrypoint (`worker/index.ts`) using Hono to serve `/api/*` endpoints and edge-rewritten per-route SEO HTML (`worker/seoEdge.ts`) alongside the Vite SPA static bundle configured in `wrangler.jsonc`.

## Endpoints
- `GET /, /about, /awards, /contact, /letters, /admin, /letters/review` — Edge `HTMLRewriter` (`worker/seoEdge.ts`) injecting route-specific `<title>`, `<meta>`, canonical, JSON-LD (`FAQPage`, `BreadcrumbList`), and non-JS crawlable fallback content while letting static assets (`/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/assets/*`, `/images/*`) bypass the Worker.
- `GET /api/health` — Public service status check.
- `GET /api/instagram` — Proxies and edge-caches (`s-maxage=21600`) a validated Behold.so JSON feed URL.
- `GET /api/letters/status` — Reports non-sensitive boolean readiness flags (never exposes secret values).
- `POST /api/letters/submit` — Public member letter intake with optional Turnstile verification, per-IP rate limiting, and server-side Firestore REST writes via GCP Service Account IAM (`GOOGLE_SERVICE_ACCOUNT_JSON`).
- `POST /api/letters/:id/approve` & `reject` — Firebase Auth JWKS-verified admin-only actions (`gmunc_itb@km.itb.ac.id`), atomic letter numbering, Google Docs PDF rendering, Drive archival, and Gmail notification.
- `GET /api/letters/assets/:mediaId` — AES-256-GCM sealed short-lived asset proxy (`LETTER_ASSET_SECRET`) for signatory images during Docs rendering.

## Inputs & Secrets
Runtime secrets are bound in Cloudflare Workers Settings (never committed to git). See `.env.example` for variable names and the private Cabinet Transition Secrets PDF for provisioning.

## Check
Run `npm run typecheck`, `npm test` (covering `worker.test.ts`, `lettersWorker.test.ts`, `securityHardening.test.ts`), and `npm run build`.
