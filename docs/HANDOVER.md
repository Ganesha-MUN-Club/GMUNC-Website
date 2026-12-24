# GMUNC ITB Website — Public Technical Handover Guide

This public guide documents the architecture, build checks, and deployment sequence for technical maintainers. **All private credentials, account IDs, recovery procedures, and transition checklists are stored separately in the private `GMUNC-ITB-Cabinet-Transition-Secrets.pdf` inside GMUNC's Google Drive** and are never committed to this repository.

---

## 1. Architecture Summary

| Layer | Technology | Repository Location |
| :--- | :--- | :--- |
| **Frontend SPA** | React 19, TypeScript, Vite 6, Tailwind CSS 4, Three.js (lazy-loaded on `/`) | `src/`, `index.html`, `public/` |
| **Edge Worker API** | Cloudflare Workers + Hono (`/api/health`, `/api/instagram`, `/api/letters/*`) | `worker/`, `wrangler.jsonc` |
| **Database & Auth** | Firebase Auth (Google Workspace SSO) + Cloud Firestore (Spark Free Tier) | `firebase/firestore.rules`, `src/lib/firebase.ts` |
| **Automated Tests** | Vitest 5 | `tests/unit/` |

---

## 2. Environment Variables & Secrets (Names Only)

Configure these in Cloudflare Workers Settings (or `.env.local` for local Vite builds). Never commit real values to git.

### Build Variables (`VITE_*`, public client identifiers)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MESSAGING_SENDER_ID` *(optional)*
- `VITE_TURNSTILE_SITE_KEY` *(optional, enables Turnstile widget on `/letters`)*

### Encrypted Worker Runtime Secrets
- `GOOGLE_SERVICE_ACCOUNT_JSON` — GCP Service Account JSON with `roles/datastore.user` for server-side Firestore REST writes on `POST /api/letters/submit`.
- `LETTER_ASSET_SECRET` — Random 32+ character secret used for AES-256-GCM sealed asset tokens during PDF rendering.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` — Club Google Workspace OAuth2 credentials (Docs, Drive, Gmail APIs).
- `TURNSTILE_SECRET_KEY` — Paired with `VITE_TURNSTILE_SITE_KEY` when Turnstile is active.
- `PUBLIC_SITE_URL` *(optional)* — Canonical HTTPS origin (defaults to `https://gmuncitb.org`).

---

## 3. Local Verification & Deployment

### Verify Before Pushing
```bash
npm ci
npm run typecheck
npm test
npm run build
```

### Production Deployment
1. **Application & Worker:** Push or merge to `main` on GitHub to trigger Cloudflare Workers Builds automatically (or deploy manually with `npm run deploy`).
2. **Firestore Security Rules (Zero-Downtime Sequence):**
   - Deploy the Worker first and confirm `https://gmuncitb.org/api/letters/status` returns `"firestoreServiceAccountConfigured": true`.
   - Deploy `firebase/firestore.rules` via Firebase CLI:
     ```bash
     npx -y firebase-tools@latest deploy --only firestore:rules
     ```

---

## 4. Award Batch Preprocessing (Local CLI)

Verified awards are stored exclusively in Cloud Firestore and are never committed to source code. Use `.local/` (gitignored) when cleaning raw spreadsheets:

```bash
node scripts/awards-batch.mjs parse path/to/raw.csv --out .local/clean-awards.csv
node scripts/awards-batch.mjs check-live .local/clean-awards.csv
```

Import the cleaned CSV through `/admin?tab=awards` -> **Import .CSV / .XLSX**.
