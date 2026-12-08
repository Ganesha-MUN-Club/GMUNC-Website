# GMUNC ITB Website — Technical Handover Guide

This document covers infrastructure ownership, deployments, and annual cabinet transition steps for technical maintainers.

---

## 1. Production Infrastructure Inventory

| Component | Service / Identifier | Notes |
| :--- | :--- | :--- |
| **Source Repository** | `github.com/Ganesha-MUN-Club/GMUNC-Website` | Production branch: `main` |
| **Hosting & Edge API** | Cloudflare Workers (`gmunc`) | Serves Vite SPA static assets + `/api/*` Hono routes (`wrangler.jsonc`); live preview worker: `gmunc.gmunc-itb.workers.dev` |
| **Database & Auth** | Firebase project **`gmunc-website`** | **Spark Free Tier** (no billing card). Cloud Firestore (`asia-southeast2`) + Firebase Auth locked to `gmunc_itb@km.itb.ac.id` |
| **Instagram Sync** | Behold.so JSON + `GET /api/instagram` | Proxied and edge-cached (`s-maxage=21600`, 6 hours) by the Cloudflare Worker |

---

## 2. Google Workspace & Account Ownership Transfer Checklist

Complete every item below during annual board handovers:

- [ ] **Google Workspace (`gmunc_itb@km.itb.ac.id`):** Transfer password, 2FA/authenticator backup codes, and recovery phone/email to the incoming Executive Board / IT Officer.
- [ ] **Firebase (`gmunc-website`):** Verify `gmunc_itb@km.itb.ac.id` (and incoming maintainer if separate) holds **Owner** role in Firebase Console -> *Project settings -> Users and permissions*.
- [ ] **Google Cloud OAuth Consent Screen:** In Google Cloud Console -> *APIs & Services -> OAuth consent screen* for `gmunc-website`, keep **Publishing status** in **Testing** and confirm `gmunc_itb@km.itb.ac.id` is listed under **Test users** (blocks unauthorized Google logins before Firebase creates user records).
- [ ] **Firebase Authorized Domains:** Under *Authentication -> Settings -> Authorized domains*, ensure `localhost`, `gmunc.gmunc-itb.workers.dev`, and any active custom domain are listed.
- [ ] **Cloudflare Account & DNS:** Transfer Cloudflare dashboard access (or add incoming maintainer as Admin) for `gmunc` Workers & custom domain DNS.
- [ ] **GitHub Repository:** Grant Admin/Maintain access on `Ganesha-MUN-Club/GMUNC-Website` to incoming maintainers and remove graduated officers.
- [ ] **Behold.so Feed:** Transfer login credentials for the `@gmunc_itb` Behold.so feed in case the Instagram token ever needs re-authorization.

---

## 3. Deploying Application Changes

### Automatic Production Deploy (`main` Git Push)
Pushing or merging commits to the **`main`** branch on GitHub triggers Cloudflare Workers Builds to build and deploy static assets plus `worker/index.ts`.

1. Verify that these **Build variables** exist under **Workers & Pages -> `gmunc` -> Settings -> Build -> Variables and secrets**:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` *(optional)*
   - `VITE_TURNSTILE_SITE_KEY` *(recommended for `/letters` bot protection)*
2. Verify that these encrypted **Runtime secrets** exist under **Workers & Pages -> `gmunc` -> Settings -> Variables and secrets**:
   - `GOOGLE_SERVICE_ACCOUNT_JSON` — Full JSON key for a Google Cloud Service Account in `gmunc-website` with the **Cloud Datastore User** (`roles/datastore.user`) IAM role. Required so `POST /api/letters/submit` authenticates server-side to Firestore while direct unauthenticated Firestore REST writes remain blocked.
   - `LETTER_ASSET_SECRET` — Random secret string (32 or more characters) used to seal short-lived AES-256-GCM tokens for `/api/letters/assets/:mediaId` during Google Docs PDF rendering.
   - `TURNSTILE_SECRET_KEY` — Cloudflare Turnstile secret key paired with `VITE_TURNSTILE_SITE_KEY`.
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` — Google Workspace OAuth2 credentials for `gmunc_itb@km.itb.ac.id` (Docs, Drive, and Gmail APIs).
   - `PUBLIC_SITE_URL` *(optional)* — Canonical HTTPS origin (defaults to `https://gmuncitb.org`).
3. Protect the public GitHub repository and edge endpoints:
   - Enable **Branch protection / Ruleset** on `main` in GitHub (*block force pushes* and *restrict direct pushes / require pull request review*).
   - Enable **Secret scanning** and **Push protection** in GitHub repository security settings.
   - Keep a Cloudflare **WAF Rate Limiting rule** active on `POST /api/letters/*` (for example, 5 requests per 10 minutes per IP).

### Local Verification & Manual Deploy
```bash
npm run typecheck
npm test
npm run build
npm run deploy
```

---

## 4. Deploying Firestore Security Rules (Zero-Downtime Sequence)

Because `firebase/firestore.rules` blocks direct unauthenticated client writes to `letter_requests` and `letter_attachments` and restricts `site_media` public reads strictly to `cabinet_current`, always deploy in this order:

1. Configure `GOOGLE_SERVICE_ACCOUNT_JSON` (and `LETTER_ASSET_SECRET`) in Cloudflare Worker secrets and deploy the Worker first.
2. Open `https://gmuncitb.org/api/letters/status` and confirm `"firestoreServiceAccountConfigured": true`.
3. Deploy `firebase/firestore.rules` to `gmunc-website`:

```bash
npx -y firebase-tools@latest deploy --only firestore:rules --project gmunc-website
```

Confirm the active rules continue enforcing `request.auth != null && request.auth.token.email == 'gmunc_itb@km.itb.ac.id' && request.auth.token.email_verified == true` for all client write and private media operations.

---

## 5. Adding & Exporting Award Batches (Firebase-Only Storage)

Verified delegate award records live **exclusively in Cloud Firestore** (`gmunc-website` -> `awards` collection) and are **never hardcoded into source files or committed to GitHub**. Both `.local/` and `pictures/` are gitignored for local spreadsheet staging.

1. **Pre-Process Raw Multi-Table CSVs Locally:**
   - Extract clean rows and detect duplicates against live Firestore into `.local/`:
     ```bash
     node scripts/awards-batch.mjs parse path/to/raw.csv --out .local/clean-awards.csv
     node scripts/awards-batch.mjs check-live .local/clean-awards.csv
     ```
   - `parse` skips `Chair`/`Juri` entries, splits dual-award columns into separate certificates, parses natural date ranges into `YYYY-MM-DD`, and skips incomplete rows.
2. **Import & Duplicate Override in `/admin`:**
   - Open `/admin?tab=awards` as `gmunc_itb@km.itb.ac.id` and click **Import .CSV / .XLSX**.
   - Review any flagged similarity matches (same/similar delegate name + council + date) and toggle checkboxes as needed before clicking **Upload Selected to Firebase**.
3. **Full Backup Export:**
   - Click **Export .CSV** or **Export .XLSX** in `/admin?tab=awards` to download all stored fields (`ID`, `Full Name`, `Delegates`, `Award Rank`, `Country / Role`, `Council`, `MUN Conference`, `Sorting Date`, `Year`, `Order Weight`, `Created At`).
