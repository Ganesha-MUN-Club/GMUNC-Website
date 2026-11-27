# GMUNC ITB Website — Technical Handover Guide

This document covers infrastructure ownership, deployments, and annual cabinet transition steps for technical maintainers.

---

## 1. Production Infrastructure Inventory

| Component | Service / Identifier | Notes |
| :--- | :--- | :--- |
| **Source Repository** | `github.com/Ganesha-MUN-Club/GMUNC-Website` | Production branch: `main` |
| **Hosting & Edge API** | Cloudflare Workers (`gmunc-itb-website`) | Serves Vite SPA static assets + `/api/*` Hono routes (`wrangler.jsonc`); live preview worker: `gmunc.gmunc-itb.workers.dev` |
| **Database & Auth** | Firebase project **`gmunc-website`** | **Spark Free Tier** (no billing card). Cloud Firestore (`asia-southeast2`) + Firebase Auth locked to `gmunc_itb@km.itb.ac.id` |
| **Instagram Sync** | Behold.so JSON + `GET /api/instagram` | Proxied and edge-cached (`s-maxage=21600`, 6 hours) by the Cloudflare Worker |

---

## 2. Google Workspace & Account Ownership Transfer Checklist

Complete every item below during annual board handovers:

- [ ] **Google Workspace (`gmunc_itb@km.itb.ac.id`):** Transfer password, 2FA/authenticator backup codes, and recovery phone/email to the incoming Executive Board / IT Officer.
- [ ] **Firebase (`gmunc-website`):** Verify `gmunc_itb@km.itb.ac.id` (and incoming maintainer if separate) holds **Owner** role in Firebase Console -> *Project settings -> Users and permissions*.
- [ ] **Google Cloud OAuth Consent Screen:** In Google Cloud Console -> *APIs & Services -> OAuth consent screen* for `gmunc-website`, keep **Publishing status** in **Testing** and confirm `gmunc_itb@km.itb.ac.id` is listed under **Test users** (blocks unauthorized Google logins before Firebase creates user records).
- [ ] **Firebase Authorized Domains:** Under *Authentication -> Settings -> Authorized domains*, ensure `localhost`, `gmunc.gmunc-itb.workers.dev`, and any active custom domain are listed.
- [ ] **Cloudflare Account & DNS:** Transfer Cloudflare dashboard access (or add incoming maintainer as Admin) for `gmunc-itb-website` Workers & custom domain DNS.
- [ ] **GitHub Repository:** Grant Admin/Maintain access on `Ganesha-MUN-Club/GMUNC-Website` to incoming maintainers and remove graduated officers.
- [ ] **Behold.so Feed:** Transfer login credentials for the `@gmunc.itb` Behold.so feed in case the Instagram token ever needs re-authorization.

---

## 3. Deploying Application Changes

### Automatic Production Deploy (`main` Git Push)
Pushing or merging commits to the **`main`** branch on GitHub triggers Cloudflare Workers Builds to run the build and deploy static assets plus `worker/index.ts`.

Verify Cloudflare Workers build variables remain configured under **Workers & Pages -> `gmunc-itb-website` -> Settings -> Build -> Variables and secrets**:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MESSAGING_SENDER_ID` *(optional)*

### Local Verification & Manual Deploy
```bash
npm run typecheck
npm test
npm run build
npm run deploy
```

---

## 4. Deploying Firestore Security Rules

Whenever `firebase/firestore.rules` is modified, deploy the updated rules directly to `gmunc-website`:

```bash
npx -y firebase-tools@latest deploy --only firestore:rules --project gmunc-website
```

Confirm the active rules continue enforcing `request.auth != null && request.auth.token.email == 'gmunc_itb@km.itb.ac.id' && request.auth.token.email_verified == true` for all write operations.
