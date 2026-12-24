# Ganesha Model United Nations Club ITB — Official Website

Official public website, delegation honours archive, and Secretariat letter request portal for **Ganesha Model United Nations Club ITB (GMUNC ITB)**, established in 2011 and operating under **KM ITB** and **Direktorat Kemahasiswaan ITB (Ditmawa)**.

Live site: [https://gmuncitb.org/](https://gmuncitb.org/)

---

## Architecture Overview

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7, and lazily loaded Three.js for the Home 3D Hero Diorama (`src/features/hero/scene/`).
- **Edge API & Hosting:** Cloudflare Workers + Hono (`worker/index.ts`) serving static assets and `/api/*` endpoints (`wrangler.jsonc`).
- **Database & Admin Auth:** Firebase Authentication + Cloud Firestore on the Spark Free Tier, locked to the official club Google Workspace account.
- **Security Posture:** Public repository safe — all credentials, OAuth tokens, service account keys, and internal template IDs live exclusively in encrypted runtime secrets or admin-only Firestore documents, never in source code.

---

## Public & Admin Routes

| Route | Purpose |
| :--- | :--- |
| `/` | 3D Hero Diorama, club identity strip, delegation honours carousel, active cabinet spotlight, `@gmunc_itb` dispatches, and ITB Ganesha Campus location |
| `/about` | Institutional overview, 4-stage Bridging member timeline, interactive official crest, half-zip jacket, per-tenure Executive Cabinets Archive, and FAQs |
| `/awards` | Searchable delegation honours vitrine synced from Cloud Firestore |
| `/letters` | Official member letter request portal (`Surat Keterangan Aktif`, `SKPI`, `Surat Izin Kegiatan`) with live A4 draft preview |
| `/contact` | Partnerships, delegation & ITBMUN sponsorships, and official contact channels |
| `/admin` | Authorized Google Workspace CMS console (`noindex, nofollow`) |

---

## Local Development

### Prerequisites
- Node.js `>= 22` (tested on Node 24) and npm `>= 10`

### Setup & Commands
1. Install dependencies:
   ```bash
   npm ci
   ```
2. Copy `.env.example` to `.env.local` and supply your local Firebase Web App config (`VITE_FIREBASE_*`). Public fallback content still renders without local credentials.
3. Run development server:
   ```bash
   npm run dev
   ```
4. Run verification checks before committing:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

---

## Documentation

- [AGENTS.md](AGENTS.md) — Repository catalog and task routing
- [docs/PRD.md](docs/PRD.md) — Product Requirements Document (v1.0)
- [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) — Officer CMS guide for `/admin`
- [docs/HANDOVER.md](docs/HANDOVER.md) — Technical maintenance and deployment guide

*Private credentials, account IDs, and transition checklists are maintained separately in GMUNC's private Google Drive Transition Secrets PDF and are never committed to this repository.*
