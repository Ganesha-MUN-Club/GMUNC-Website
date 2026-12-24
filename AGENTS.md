# GMUNC ITB Website — Repository Catalog

Official public website, awards archive, and Secretariat letter portal for **Ganesha Model United Nations Club ITB (GMUNC ITB)** (`https://gmuncitb.org/`).

## Where Everything Lives

| Path | Role | Start Here |
| :--- | :--- | :--- |
| `src/` | React + TypeScript + Vite + Tailwind CSS frontend SPA | `src/App.tsx`, `src/pages/HomePage.tsx` |
| `worker/` | Cloudflare Worker + Hono API (`/api/health`, `/api/instagram`, `/api/letters/*`) | `worker/CONTEXT.md`, `worker/index.ts` |
| `firebase/` | Cloud Firestore Security Rules & indexes | `firebase/firestore.rules` |
| `public/` | Static assets, WebP photography, `robots.txt`, `sitemap.xml`, `_headers` | `public/_headers` |
| `scripts/` | Local CLI utilities (award CSV preprocessing) | `scripts/awards-batch.mjs` |
| `tests/unit/` | Vitest unit & security test suites | `npm test` |
| `docs/` | Public-safe product, admin, and architecture documentation | `docs/CONTEXT.md` |

## Task Routing

- **UI / Page / Copy edits:** Inspect `src/features/<domain>/` and `src/lib/defaultContent.ts`. Always abbreviate `Institut Teknologi Bandung` to `ITB` outside `LocationSection.tsx`, `universityFullName`, `index.html` JSON-LD, and Indonesian formal letters.
- **API / Security / Letters backend:** Read `worker/CONTEXT.md` first.
- **Firestore Security Rules:** Edit `firebase/firestore.rules` only with full schema validation and deploy via `npx -y firebase-tools@latest deploy --only firestore:rules`.
- **Private credentials & cabinet transition secrets:** Never commit to git. Store exclusively in the private Transition Secrets PDF in GMUNC Google Drive (generated locally in gitignored `.local/`).

## Verification Gate

Every change must pass all three commands before committing:

```bash
npm run typecheck
npm test
npm run build
```
