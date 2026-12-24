# Product Requirements Document (PRD): GMUNC ITB Official Website (v1.0)

## 1. Overview & Institutional Scope

| Attribute | Specification |
| :--- | :--- |
| **Organization** | **Ganesha Model United Nations Club ITB** (approved short forms: **GMUNC**, **Ganesha MUN**) |
| **Founded** | **2011** (`Est. 2011`) |
| **Governance & Oversight** | Student-run UKM under **KM ITB** (`https://km.itb.ac.id/`) and **Direktorat Kemahasiswaan ITB (Ditmawa)** (`https://kemahasiswaan.itb.ac.id/`) |
| **Document Status** | **v1.0 — Production Architecture & Public Launch Baseline** |
| **Primary Domain** | `https://gmuncitb.org/` |
| **Frontend Stack** | React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7, Three.js (lazy-loaded on `/`) |
| **Edge Runtime** | Cloudflare Workers + Hono (`worker/index.ts`) |
| **Database & Auth** | Firebase Authentication (Google Workspace SSO) + Cloud Firestore (Spark Free Tier) |

### 1.1 Purpose
The GMUNC ITB website is an **evergreen public institutional hub and credibility engine** built for external sponsors, university officials, other student bodies, incoming ITB students, and active delegates requesting official letters. Internal club workspaces (Notion, internal forms, internal asset drives) are intentionally excluded from the public site.

### 1.2 Per-Cabinet Tenure Model
Each annual cabinet defines its own vision headline, mission summary, portrait photograph, and up to 6 core commitments/values (`pillars`). Values are never hardcoded as permanent club-wide commitments across tenures; they travel with their respective cabinet year in both the Home spotlight and the `/about#cabinets` archive.

### 1.3 Membership & Orientation Model ("Bridging")
- **Eligibility:** Open to undergraduates across **all ITB campuses** (Ganesha, Jatinangor, Cirebon) and **all undergraduate cohorts** (freshmen, sophomores, and older cohorts), across every faculty, with zero prior MUN or debate experience required.
- **Bridging Orientation:** Prospective members register during Open House Unit (**OHU ITB**, following OSKM ITB in August/September) and complete **Bridging** — a semester-long orientation teaching MUN fundamentals, speech and research skills, organizational skills, and evaluated council simulations. Passing Bridging is required for member inauguration and GMUNC half-zip jacket eligibility.
- **Conference Preparation & Circuits:** Inaugurated members join bi-weekly conference-specific simulations approaching national and international MUN circuits (`Harvard WorldMUN`, `Singapore MUN (SMUN)`, `JMUN`, `JOINMUN`, `IMUN`, `NTUMUN`) and GMUNC's flagship conference, **ITBMUN**.

---

## 2. Visual Design System & Editorial Rules

- **Canvas & Palette:** Single continuous page canvas morphing from diorama ivory (`#f8f7f3`) at the top to cool slate (`#e6ebf2`) at the bottom. Primary ink `#121824`, muted ink `#525b6c`, brand accent Midnight Navy `#14234a`.
- **Typography:** `Cormorant Garamond` for display headings paired with `Plus Jakarta Sans` for UI/body copy and `tabular-nums` for dates, years, coordinates, and reference numbers.
- **Divider Hierarchy (Option B — Modern Editorial Print):**
  - **Major section breaks:** Single full-width `border-navy/18` rule.
  - **Sub-block breaks:** Short `w-10` inset `bg-navy/35` accent bar.
  - **Mobile detail lists & grids:** Zero inner horizontal divider lines; hierarchy comes from whitespace, typography, and vertical left accents (`border-l-2 border-navy/20`).
- **Header & Footer Brand Mark:** Enlarged GMUNC monochrome crest with a hover/focus-only circular border (`.brand-shine`).
- **ITB Abbreviation Rule:** Abbreviate `Institut Teknologi Bandung` to `ITB` across all public UI except the Campus Location section, `universityFullName`, `index.html` JSON-LD `parentOrganization`, and formal Indonesian letters.

---

## 3. Information Architecture & Routes

### 3.1 Home Page (`/`)
1. **3D Hero Diorama (`CouncilChamberHero`):** Lazily loaded Three.js ITB Labtek Kembar x MUN Council scene seamlessly blended into `#f8f7f3`, topped by `Ganesha Model United Nations Club`, `ITB`, and `Est. 2011`.
2. **Club Identity Strip (`ClubIdentityStrip`):** One-sentence UKM overview + 4-metric bar (`Established: 2011`, `Training cadence: Bi-weekly prep`, `Campuses: All ITB campuses`, `Open to: Freshmen to seniors`) + links to `/about` and `/about#faq`.
3. **Delegation Honours Carousel (`AwardsPreviewSection`):** Continuous left-shifting marquee of engraved award certificates synced live from Firestore, newest-first.
4. **Current Administration Spotlight (`AdministrationSection`):** Active cabinet photograph, tenure vision/mission, its tenure-specific core values strip, and a direct link to `/about#cabinets`.
5. **Dispatches from `@gmunc_itb` (`InstagramSection`):** 6-post horizontal strip synced via `GET /api/instagram` (6-hour edge cache) with graceful curated fallback.
6. **ITB Ganesha Campus Location (`LocationSection`):** Full university spelling, secretariat details, optimized responsive WebP aerial campus photograph, Google Maps CTA, `/contact` CTA, and `/about#faq` link.
7. **Global Footer (`SiteFooter`):** Enlarged hover-ring crest, Navigation (`About`, `Awards`, `FAQ`, `Letter Request`), Outreach (`Contact & Partnerships`, `@gmunc_itb`, club email), and Governance & Oversight (`KM ITB`, `Ditmawa ITB`).

### 3.2 Secondary Routes
- **`/about` (`AboutPage`):** Institutional intro + quick facts, **How We Train & Compete** + 4-stage interactive **Member Journey Timeline** (`MemberJourneySection`), interactive **Official Crest** anatomy callouts (`01`–`03`), **GMUNC Half-Zip Jacket** showcase (earned by passing Bridging), **Executive Cabinets Archive** (`#cabinets` horizontal slider with per-tenure photos, visions, and values), **FAQs** (`#faq` + `FAQPage` JSON-LD), and dual-audience next steps.
- **`/awards` (`AwardsPage`):** Searchable modular cubby vitrine cabinet (up to 5 columns on wide screens) with architectural `<CornerJoinery />` ticks and lightbox certificate inspection.
- **`/letters` (`LettersPage`):** Member portal for `Surat Keterangan Aktif Organisasi`, `SKPI`, and `Surat Permohonan Izin Tidak Mengikuti Kegiatan` with live Indonesian A4 `Kop Surat` draft preview, optional `Lampiran` rundown upload, and optional Turnstile verification.
- **`/contact` (`ContactPage`):** Open two-channel outreach portal (Direct Gmail compose + copy, Instagram DM + copy) highlighting national/international delegation sponsorships and ITBMUN partnerships.
- **`/admin` & `/letters/review`:** Private admin routes (`noindex, nofollow`, blocked in `robots.txt` and `_headers`), restricted exclusively to the verified club Google Workspace account.

---

## 4. Security, Privacy & SEO Architecture

- **Public-Repository Safety:** Zero secrets, OAuth tokens, service account keys, or internal Drive/template IDs exist in source code. Public `/letters` submissions write to Firestore exclusively through the Cloudflare Worker using GCP Service Account IAM (`GOOGLE_SERVICE_ACCOUNT_JSON`) with per-IP rate limiting and optional Turnstile checks; direct unauthenticated Firestore writes to `letter_requests` and `letter_attachments` are blocked in `firebase/firestore.rules`.
- **Private Media Isolation:** `site_media` allows public read only for `cabinet_current` and `cabinet_*` slots; signatory signatures and the GMUNC stamp require admin authentication or short-lived AES-256-GCM sealed Worker tokens (`LETTER_ASSET_SECRET`).
- **SEO & Crawl Hygiene:** Route-aware `<title>`, meta descriptions, canonical links, Open Graph & Twitter cards (`src/lib/seo.ts`), `Organization` + `WebSite` JSON-LD (`index.html`), `FAQPage` JSON-LD (`/about`), `public/robots.txt`, `public/sitemap.xml`, and `X-Robots-Tag: noindex, nofollow` on `/admin`, `/letters/review`, and `/api/*`.
- **Excluded Scope:** *GMUNC Status Quo* and public Member Gateway links are permanently excluded from v1.0.
