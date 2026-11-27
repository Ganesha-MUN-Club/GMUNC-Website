# Product Requirements Document (PRD): GMUNC ITB Official Website (2026/2027 Tenure)

---

## 1. Document Control & Project Overview

| Attribute | Specification |
| :--- | :--- |
| **Project Name** | Ganesha Model United Nations Club ITB Official Website (2026/2027 Tenure) |
| **Official Naming** | **Ganesha Model United Nations Club ITB** (approved short forms: **GMUNC**, **Ganesha MUN**) |
| **Document Status** | **v1.7 — Instagram Option C Locked & Phase 3 Whole-System UI + Backend Audit Scoped** |
| **Sole Admin & Review Email** | `gmunc_itb@km.itb.ac.id` |
| **Application Stack** | **React + TypeScript + Vite + Tailwind CSS** (Frontend) + **Hono** (Cloudflare Worker API) |
| **Hosting & Domain** | Cloudflare Workers (Static Assets + API Routes) & Cloudflare DNS Custom Domain |
| **Media & Storage (Option A)** | **Cloud Firestore Spark Documents** (`site_media/cabinet_current` WebP `<= 480 KB` — zero credit card / no R2 / no Blaze) |
| **Database & Auth** | **Firebase** (Authentication + Cloud Firestore on Spark Free Tier) |
| **Platform Tooling** | Cloudflare & Firebase platform plugins active for Workers, R2, Auth, and Firestore Rules |
| **Delivery Model** | Phased rollout — Public Institutional Hub & Admin CMS first (v1); Automated Letter Engine in Phase 4; *GMUNC Status Quo* in Phase 5 |

### 1.1 Purpose & Vision
The **Ganesha Model United Nations Club ITB (GMUNC / Ganesha MUN)** official website serves as the club's **institutional credibility engine and public information hub**. Designed to outlast single-year visual shifts, the site provides an evergreen, authoritative home for external sponsors, incoming ITB freshmen, the national and international MUN circuit, and active members.

### 1.2 Core Pillars (2026/2027 Administration)
1. **Sanctuary (Community & Accessibility):** Welcoming to ITB students with zero prior MUN experience; frames diplomacy as an approachable, psychologically safe growth environment away from academic pressure.
2. **Substance (Geopolitical Depth):** Showcases GMUNC's verified track record of national and international conference awards and establishes the future home for *GMUNC Status Quo* publications.
3. **Agility (Frictionless Operations):** Lightweight, fast, low-cost, and maintainable by non-technical cabinet officers across annual leadership transitions without coding overhead.

---

## 2. Baseline Alignment & Scope Trade-Off Log

To ensure the expanding feature set remains true to the original institutional brief, the table below tracks every structural tension between the baseline strategy and the locked v1.3 requirements.

| # | Original Baseline Principle | Locked Requirement | Clash / Tension Risk | PRD Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Agility & Scope Guardrail:** *"Institutional credibility engine and public information hub, not an internal management tool."* | **Admin CMS (`/admin`)** + **Automated Letter Request, Secretary Email Approval & Private R2 PDF Archive**. | **High (on Letter System).** While an Admin CMS *supports* Agility (letting non-technical officers update photos and awards without code changes), the Letter Request system introduces internal administrative workflow logic (template substitution, email relays, approval tokens, sequential numbering, PDF archiving). | **Isolate Letter System into Phase 4** so public launch is never delayed. Keep CMS scoped strictly to public content (Administration photo/details, Awards, Site Settings). Limit letter automation to 3–4 fixed templates stored in a private R2 archive. |
| **2** | **Evergreen Editorial Aesthetic & Fast Load Times:** Clean, typography-first, monochrome institutional credibility. | **Variant B Compact Chair's-POV Diorama** + **Enlarged Shining Header Logo**. | **Low-to-Moderate.** Oversized or noisy hero scenes delay scrolling to club content; murky dark logo shadows dull the brand mark. | Build the Hero using the lightweight **`diorama` skill (`diorama.js`)** orthographic engine (pushed back slightly into a compact `~63vh` stage so Section 2 peeks cleanly at the fold to invite scrolling). Delegates are uniform 3D miniatures in navy half-zips + cream collars; cursor movement raises placards across the **adjacent cluster**. Style the enlarged centered logo (`58px`) with a crisp **sapphire-white luminous shine**. |
| **3** | **4 Audiences & Legacy Features:** *GMUNC Status Quo* archive, B2O Sponsor/CSR pitch, Beginner FAQs + toggleable Bridging banner, Active Member directory gateway. | **Streamlined Variant B Landing Page** + **Removal of Bridging Top Banner** + **Deferral of *Status Quo* to Phase 5**. | **Moderate.** Removing the Bridging registration strip and deferring *Status Quo* removes two baseline items from v1 launch. | Document both explicitly: Bridging banner is removed per user decision to keep the header clean; *Status Quo* moves to Phase 5 with a reserved left-nav slot (`About` -> `Status Quo`). House **B2O Partnerships, Beginner FAQs, and Active Member Gateway** cleanly in `/contact` and the footer for v1. |
| **4** | **Evergreen Identity:** Visual system must not clash with changing annual Visual Identity (GDV) themes of future cabinets. | Prominent showcase of the **2026/2027 Administration** group photo and tenure details on the home page. | **Low.** Hardcoding `2026/2027` copy or tenure colors creates annual maintenance debt. | All tenure-specific data (year label, cabinet photo in R2, executive summary) lives in Firestore and updates via `/admin`, keeping code and monochrome + navy design 100% tenure-agnostic. |
| **5** | **Standard Google Login for Club Admin:** Simple single-account SSO without multi-user role complexity. | Sole authorized admin account is **`gmunc_itb@km.itb.ac.id`**. | **Resolved.** Confirmed `gmunc_itb@km.itb.ac.id` uses **Google Workspace**. | Wire standard Firebase `GoogleAuthProvider` locked strictly to `gmunc_itb@km.itb.ac.id` across frontend, Firestore rules, and Cloudflare Worker JWKS checks. |

---

## 3. Target Audiences & Key User Journeys

| Audience | Primary Goals on the Site | Primary Touchpoints |
| :--- | :--- | :--- |
| **Corporate Sponsors, NGOs & External Partners (B2O)** | Verify institutional legitimacy, review conference achievements, understand CSR/partnership value, and initiate contact quickly. | Hero Section, Current Admin Overview, Awards Archive (`/awards`), B2O Partner Pitch & Inquiry (`/contact`). |
| **Prospective Members (ITB Freshmen)** | Discover what Ganesha MUN is, see that beginners are welcome (Sanctuary), and learn how to get involved. | Hero Section, Current Admin Overview, Beginner FAQ (`/contact#faq`), ITB Location Section. |
| **ITB Ecosystem & MUN Circuit** | Browse GMUNC's delegation track record, verify active leadership, and *(in Phase 5)* read *GMUNC Status Quo* publications. | Awards Highlights & `/awards`, Current Administration Section, *Status Quo* (Phase 5). |
| **Active GMUNC Members** | Quickly jump to external club workspaces (Notion Executive Hub, Google Forms, asset folders) and *(in Phase 4)* request official club letters. | Member Gateway (Footer & `/contact#members`), Letter Request Portal (`/letters`, Phase 4). |
| **Club Admins & Secretary (`gmunc_itb@km.itb.ac.id`)** | Update cabinet photos, text snippets, and awards without writing code; review, approve, and retrieve archived letters. | Top-right `Admin Login` -> `/admin`, Email Review Link -> `/letters/review`. |

---

## 4. Visual Design System & Responsive Guidelines

### 4.1 Evergreen Color Palette
- **Primary Canvas:** Pure White (`#FFFFFF`)
- **Elevated / Subtle Surface:** Neutral Cool Gray (`#F7F7F8` / `#F1F2F4`)
- **Primary Ink (Headings & Body):** Deep Charcoal / Near-Black (`#111114`)
- **Secondary Ink (Metadata & Captions):** Muted Slate Gray (`#52525B`)
- **Hairline Borders & Dividers:** Neutral Light Gray (`#E4E4E7`)
- **Brand Accent (GMUNC Midnight Navy Half-Zip):** Primary `#14234A` for primary CTAs, active navigation states, focus rings, and award badges; Hover `#1E356B`; Deep Press `#0C1733`.
- **Collar Cream Highlight:** Warm Cream `#F4F1EA` (matching the updated GMUNC half-zip interior collar) used subtly in the Concept A council diorama and inner certificate framing.
- **Logo Shining Backlight Treatment:** Enlarged centered navbar emblem (`54px–60px` inside a `76px–86px` header) backed by a **luminous sapphire-white radial shine** (`#ffffff` core + soft sky-sapphire ring `rgba(96, 165, 250, 0.42)` + clean light-emitting drop glow)—engineered to look genuinely radiant rather than like a dark shadow.

### 4.2 Typography, Naming & Layout Hierarchy
- **Display / Editorial Headlines:** High-clarity editorial serif (e.g., *Newsreader* or *Instrument Serif*) or crisp institutional grotesque (e.g., *Plus Jakarta Sans* / *Inter Tight*), maintaining strong contrast against body copy.
- **Body & UI Copy:** Clean geometric/humanist sans-serif (*Inter* or *Plus Jakarta Sans*) at `16px` base size with `1.6` line-height and `tabular-nums` for award years, delegation counts, and letter reference numbers.
- **Strict Abbreviation Rule:** Always abbreviate `Institut Teknologi Bandung` to **`ITB`** across headers, Hero subtitle, certificates, administration copy, and footers. Spell out **`Institut Teknologi Bandung`** exclusively inside the Location section.
- **Editorial Grid:** Max content width `1200px–1280px` with generous vertical breathing room (`64px–112px` section spacing on desktop, `40px–64px` on mobile).

### 4.3 Mobile-First Responsive Design
- **Breakpoints:** Mobile (`360px–767px`), Tablet (`768px–1023px`), Desktop (`1024px–1279px`), Wide (`1280px+`).
- **Touch Accessibility:** All interactive buttons, nav links, accordion headers, and table/card actions maintain a minimum `44px x 44px` tap target.
- **Responsive Reflow Rules:**
  - Full-backdrop Hero diorama fills the viewport smoothly while the floating opening title scales cleanly and lets visitors hover (desktop) or tap (mobile) delegates behind it.
  - Multi-column award grids collapse from 3 columns (desktop) -> 2 columns (tablet) -> 1 column (mobile).
  - Admin Dashboard tables switch to compact stacked cards on screens under `768px`, allowing officers to manage content from a phone if needed.

---

## 5. Information Architecture & Navigation

### 5.1 Global Chrome: Sticky Horizontal Navigation (No Top Announcement Strip)
- **Sticky Horizontal Navigation Bar (`74px–86px` height, translucent monochrome blur backdrop):**
  - **Desktop Layout (Symmetric Left – Center – Right + Far-Right Utility):**
    - **Left Group:** `About` *(scrolls to Administration/About in v1; transitions to `Status Quo` in Phase 5)* | `Awards` (`/awards`)
    - **Center Anchor:** **Enlarged GMUNC Logo (`54px–60px`)** (links to `/` Home, featuring a bright luminous sapphire-white backlit shine)
    - **Right Group:** `Letter Request` (`/letters` — *launches Phase 4; slot can link to `Partners` `/contact#partners` during v1*) | `Contact Us` (`/contact`)
    - **Far Top-Right Corner:** `Admin Login` button (compact pill/outline button with lock icon clarifying officer-only access). When signed in as `gmunc_itb@km.itb.ac.id`, switches to `Dashboard` + `Sign Out`.
  - **Mobile Layout (`< 768px`):**
    - Left: Hamburger drawer toggle (`Menu`).
    - Center: **Enlarged GMUNC Logo (`48px`)** with luminous backlit shine, linking to `/`.
    - Top-Right Corner: Compact `Admin` icon/button linking to `/admin` login flow.
    - Slide-out Drawer: Full vertical list of active navigation links plus quick Member Gateway links.

### 5.2 Primary Landing Page (`/`) — Current Variant B Scroll Order *(Flexible)*
*Note: Section order remains subject to refinement as additional content streams or Phase 3 UI polish sweeps are evaluated.*
1. **Section 1 — Hero Section (Compact Scroll-Guiding Chair's-POV Diorama + Floating Title):**
   - Built with the official **`diorama` skill (`diorama.js`)** engine in Chair's-POV (`az: 16`, `el: 27`, pushed back cleanly) looking out over three ascending curved tiers of 21 simple, uniform miniature GMUNC delegates wearing midnight-navy half-zips (`#14234A`) with cream collars (`#F4F1EA`) and left-chest crests.
   - Compact desktop height (`~63vh`, max `565px`) so **Section 2 (`2026/2027 Administration`) peeks cleanly above the bottom fold**, naturally guiding visitors to scroll toward useful content.
   - Floating opening title (`Ganesha Model United Nations Club` with `ITB` directly underneath) turns translucent on cursor hover (`pointer-events: none` so the cursor passes through to trigger the adjacent-area placard wave).
2. **Section 2 — Current Administration (`2026/2027` — Variant B Side-by-Side Split):**
   - High-resolution cabinet group portrait (stored on Firebase Spark via `site_media/cabinet_current`) alongside dynamic tenure label (`2026 / 2027 ADMINISTRATION`), mission summary, and the three pillars (Sanctuary, Substance, Agility). Uses `ITB` abbreviated.
3. **Section 3 — Latest from `@gmunc_itb` (Option C Compact Single-Row Instagram Strip):**
   - Positioned directly after the Administration section (`Hero -> Administration -> Instagram -> Awards Carousel -> Location`, with layout order remaining flexible).
   - Displays the 6 latest synced `@gmunc_itb` posts in a compact single-row horizontal strip without invented category labels or custom titles—showing each post's media visual, compact ~3-line original Instagram caption (`11–12px`), and direct click-through link to the post on Instagram.
   - Powered by **Integration 1 (Behold.so Free JSON Feed + Cloudflare Worker 6-hour cache)** with **Integration 2 (Direct Meta Instagram Graph API + Worker Cron refresh)** retained as a backup.
4. **Section 4 — Compact Shifting Awards Carousel (All Database Records):**
   - Vertically compact band showcasing **all awards** stored in Cloud Firestore as slimmer **Boilerplate MUN Award Certificates** (Full Name, centered prominent Award Rank, Country/Role in Council, MUN Conference, `GMUNC ITB` + Year footer).
   - Continuously shifts slowly left starting from the **newest award at the left** to reveal older records (pauses smoothly on hover/focus; falls back to accessible horizontal scroll under `prefers-reduced-motion`), with a compact `View All Certificates ->` header action to `/awards`.
5. **Section 5 — Location & ITB Campus Presence:**
   - Official secretariat/campus address at **Institut Teknologi Bandung (Ganesha Campus)** *(the only section spelling out the full university name)*, stylized monochrome map embed + `Open in Google Maps` CTA.
6. **Global Footer (Directly Following Location):**
   - Institutional copyright (`Ganesha Model United Nations Club ITB`), quick navigation links, **Active Member External Gateway** (Notion Executive Hub, Google Forms, Asset Repositories), B2O partnership email, and official social links.

### 5.3 Dedicated Secondary Pages
- **`/awards` — Awards Archive (v1):** Complete filterable directory of GMUNC delegation achievements (filter by Year, Conference, Award Category/Tier; keyword search).
- **`/contact` — Contact & Partnerships Outreach Portal (Phase 4):**
  - Option A Two-Channel Split prioritizing direct external outreach via Email (`gmunc_itb@km.itb.ac.id`) and Instagram (`@gmunc_itb`) with both handles always shown on a single line before redirecting visitors to Gmail compose or Instagram Direct DM.
  - Secondary horizontal strip linking Secretariat location and LinkedIn profile (outreach channels only).
- **`/admin` — Protected Admin Dashboard (v1 + Phase 4 Queue):** Single-account authenticated CMS console (`gmunc_itb@km.itb.ac.id`).
- **`/letters` — Letter Request Portal (Phase 4):** Step-based template selector, dynamic input form, live summary preview, Cloudflare Turnstile verification, and confirmation receipt.
- **`/letters/review` — Secretary Approval Screen (Phase 4):** Signed token verification view allowing the Secretary to inspect the request and explicitly click **Approve & Send PDF** or **Reject with Reason**.
- **`/status-quo` — GMUNC Status Quo Archive (Phase 5 — Final Phase):** Editorial publication index and reader view, integrated once content structure and publication workflow are finalized.

---

## 6. Functional Requirements

### FR-1: Public Landing Page & Responsive Rendering
- **FR-1.1:** Landing page currently renders sections in the order: `Hero` -> `Current Administration (2026/2027)` -> `Latest from @gmunc_itb (Instagram)` -> `Awards Carousel` -> `Location` -> `Footer` *(order remains flexible for future adjustments)*.
- **FR-1.2:** Administration photo, tenure label, bio details, awards, FAQs, and location metadata must hydrate dynamically from Cloud Firestore Spark documents using static defaults as instant fallback if Firestore is momentarily unreachable.
- **FR-1.3:** All pages must adapt cleanly across mobile (`360px`), tablet (`768px`), and desktop (`1280px+`) without horizontal overflow (`scrollWidth <= innerWidth`).

### FR-2: Interactive Chair's-POV `diorama` Chamber & Area-Wave Reactivity
- **FR-2.1:** Build the Hero backdrop using the dependency-free **`diorama` skill (`diorama.js`)** orthographic engine (`gmunc-chamber-pov`) viewed from the Chair's Dais looking outward across three ascending curved tiers of simple, uniform miniature GMUNC delegates wearing midnight-navy (`#14234A`) half-zips with cream collars (`#F4F1EA`) and left-chest crests. Retain **Concepts B & C** as documented fallback options.
- **FR-2.2 (Adjacent-Area Proximity Wave):** Keep delegates **calm and lowered at rest**. Moving the pointer across any area of the chamber smoothly raises placards across the **entire adjacent cluster of delegates** within the cursor's proximity radius and lowers them smoothly when the cursor moves away (tap any tier on mobile for a clean tier wave).
- **FR-2.3:** Frame the Hero at a compact scroll-guiding height (`~63vh`, max `565px` desktop) so Section 2 peeks cleanly into view at the bottom of the screen. Float the opening title (`Ganesha Model United Nations Club` / `ITB`) over the backdrop at rest and fade it cleanly to translucent when the cursor explores the chamber. Respect `prefers-reduced-motion: reduce`.

### FR-3: Dedicated Awards Cabinet & Auto-Filled Boilerplate Certificates (`/awards`)
- **FR-3.1:** Display all awards stored in Firestore `awards` collection inside an architectural **Option C Modular Cubby Vitrine**, ordered newest-first by `eventDate` / `year` (top-left slot flowing left-to-right across rows, procedurally expanding as new certificates are published or older historical records auto-sort into place). Desktop displays `4` enlarged certificates per row (`3` on tablet `sm`/`md`, `2` per row on mobile `>= 360px`).
- **FR-3.2:** Provide client-side free-text search across delegate, award rank, country/role, council, and conference names (without displaying National/International distinctions or month/year badges publicly).
- **FR-3.3:** `/awards` acts as the canonical archive updated via `/admin?tab=awards`, while the compact continuously left-shifting Home Page carousel syncs directly from `/awards` (newest first at left).
- **FR-3.4 (Boilerplate MUN Award Certificate Rendering):** Every award entry automatically populates a compact institutional **Boilerplate MUN Award Certificate** using structured Firestore fields—**Full Name** (`fullName` / `delegates`), **Award Rank** (`awardTitle`, centered directly beneath Full Name), **Country or Role in Council** (`countryOrRole`), **Council** (`council`, rendered directly on the certificate sheet), and **MUN Conference** (`conference`) inside monochrome paper (`#FFFFFF`), Collar Cream (`#FCFBF8`) inner mat, and Midnight Navy (`#14234A`) borders with the GMUNC crest seal (no `GMUNC ITB` or year footer bar).

### FR-3B: Auto-Syncing Instagram Feed (`@gmunc_itb` — Planned Phase 3 Integration)
- **FR-3B.1 (Primary Architecture — Behold.so JSON + Worker Edge Cache):** Connect `@gmunc_itb` (switched to a free Business/Creator account) to a Behold.so free feed (`6` latest posts, zero card required). Store the JSON feed URL in `/admin` (`site_settings/general`) and proxy it through `GET /api/instagram` on Cloudflare Workers with a 6-hour edge cache TTL (`~120` requests/month total, staying safely inside Behold's `1,200/month` free cap) so the team never publishes content twice.
- **FR-3B.2 (Option C Direct Strip Rendering):** Render as a compact horizontal row without artificial category labels or invented titles—showing each post's thumbnail (with subtle Reel/Carousel indicator), date, and compact small-font text (~3 lines of the original Instagram caption, `line-clamp-3`). Clicking any post opens its original `@gmunc_itb` Instagram URL directly (`target="_blank" rel="noopener noreferrer"`).
- **FR-3B.3 (Backup Architecture — Direct Meta Graph API):** Retain direct Meta Instagram Graph API + Cloudflare Worker Cron token auto-refresh (`60`-day long-lived tokens) as a documented fallback if third-party free JSON tier limits change.

### FR-4: Contact & Partnerships Direct Outreach (`/contact`)
- **FR-4.1 (Option A Two-Channel Split):** Display two architectural hairline panels showcasing the club email (`gmunc_itb@km.itb.ac.id`) and Instagram (`@gmunc_itb`) on **strictly 1 single line** (`whitespace-nowrap` with fluid typography across all viewports) so partners always see exact credentials before leaving the site.
- **FR-4.2 (Direct Gmail & Mailto Actions):** Primary email button links directly to Gmail Web Compose (`https://mail.google.com/mail/?view=cm&fs=1&to=gmunc_itb%40km.itb.ac.id`) alongside a one-click `Copy address` button and `Other mail app` (`mailto:`) link.
- **FR-4.3 (Direct Instagram DM & Profile Fallback):** Primary Instagram button opens Direct DM (`https://ig.me/m/gmunc_itb`) alongside a one-click `Copy handle` button and `View profile` (`https://www.instagram.com/gmunc_itb/`) fallback link.
- **FR-4.4 (Secondary Outreach Strip):** Display only Secretariat map link and LinkedIn below the split (outreach channels only).

### FR-5: Single-Account Google Workspace Admin Authentication (`gmunc_itb@km.itb.ac.id`)
- **FR-5.1:** Clicking the top-right `Admin Login` button opens `/admin` and initiates standard Firebase Google Sign-In (`GoogleAuthProvider` with `prompt: 'select_account'`), backed by the confirmed Google Workspace account `gmunc_itb@km.itb.ac.id`.
- **FR-5.2:** **Strict Single-Account Enforcement:** Only `gmunc_itb@km.itb.ac.id` is permitted access.
  - **Client Check:** If a user authenticates with any other account, immediately call `signOut(auth)` and show: *"Access denied. Please sign in using the official GMUNC club account (`gmunc_itb@km.itb.ac.id`)."*
  - **Firestore Security Rules:** Verify `request.auth != null && request.auth.token.email == 'gmunc_itb@km.itb.ac.id' && request.auth.token.email_verified == true`.
  - **Cloudflare Worker API Verification:** Every `/api/admin/*` endpoint verifies the Firebase ID Token signature against Google's public JWKS and confirms `email === env.ADMIN_EMAIL && email_verified === true`.
- **FR-5.3:** Admin session persists across reloads via Firebase Auth until the user clicks `Sign Out`.

### FR-6: Admin Dashboard CMS (`/admin`)
Built for non-technical cabinet officers with zero coding experience:
- **FR-6.1 (Administration Tab):**
  - Edit tenure title (e.g., `2026/2027`), section headline, and cabinet description/summary.
  - Upload/replace the administration group photograph via authenticated Worker API (`POST /api/admin/upload`) into Cloudflare R2 `gmunc-public-media` (validates `.jpg/.png/.webp`, enforces max upload size e.g. `5 MB`, previews aspect ratio, and updates `groupPhotoUrl` in Firestore).
- **FR-6.2 (Awards Cabinet Tab):**
  - Stored exclusively in Cloud Firestore (zero award records hardcoded in source control).
  - Add new award entries via simple form fields—**Full Name** (`fullName` / `delegates`), **Award Rank** (`awardTitle`), **Country / Role in Council** (`countryOrRole`), **Council** (`council`, rendered on the certificate), **MUN Conference** (`conference`), and **Conference Month & Year (Sorting Only)** (`YYYY-MM`, used strictly for chronological ordering in `/awards` and never shown publicly). Zero graphic design is required: the system previews and auto-renders the **Boilerplate MUN Award Certificate** directly from these fields and syncs `/awards` to the Home Page carousel.
  - Display a live **duplicate / similarity warning** when an existing database record matches a similar delegate name, council, and conference date—allowing the admin final choice to publish anyway (e.g., for dual-award winners) or cancel/edit.
  - Support full database export to **`.csv`** or **`.xlsx`** (including all database metadata) and batch **`.csv` / `.xlsx` import** with per-row similarity review.
  - Edit or delete existing award records with a confirmation modal before deletion.
- **FR-6.3 (Site Details Tab):**
  - Edit Hero subtitle/tagline, ITB Location description & Google Maps URL, Contact email/social links, and Active Member Gateway URLs (Notion, Forms, Assets).
- **FR-6.4 (Letter Requests & Archive Tab — Added in Phase 4):**
  - View table of letter requests filtered by status (`Pending`, `Approved`, `Rejected`), inspect submitted field values, approve/reject directly in-dashboard, and click **Download Archived PDF** to retrieve any approved letter from private R2 (`GET /api/admin/letters/:id/pdf`).

### FR-7: Letter Request Portal — Template Selection & Form (`/letters`, Phase 4)
- **FR-7.1:** Present 3–4 clearly named official GMUNC letter types as selectable cards (exact templates supplied by the Club Secretary; e.g., *Surat Tugas / Delegation Assignment Letter*, *Surat Keterangan Aktif / Active Membership Certificate*, *Academic/Class Dispensation Letter*, *Official Endorsement / Partnership Intro Letter*).
- **FR-7.2:** Selecting a template dynamically renders only the fields required for that letter type (e.g., Full Name, NIM, Faculty/Major, Requester Email, Conference/Event Name, Event Dates, Recipient/Institution Name, Purpose), with inline schema validation.
- **FR-7.3:** Display a live non-binding preview of how the auto-filled text will read before submission.
- **FR-7.4:** Require passing a **Cloudflare Turnstile** challenge before submission is enabled.

### FR-8: Automated Template Population & Pending Persistence (Phase 4)
- **FR-8.1:** On valid form submission, client calls `POST /api/letters/request` on the Cloudflare Worker.
- **FR-8.2:** Worker re-verifies the Turnstile token with Cloudflare's `siteverify` API, sanitizes inputs, maps form values into the selected template definition, and writes a new `letter_requests` document in Firestore (`status: 'pending'`).
- **FR-8.3:** Worker generates a cryptographically random 32-byte approval token, stores only its SHA-256 hash (`tokenHash`) and expiration timestamp (`+7 days`) in Firestore, and never exposes the raw token publicly.

### FR-9: Secretary Email Notification & Safe Approval Mechanism (Phase 4)
- **FR-9.1:** Worker sends a formatted review email to `gmunc_itb@km.itb.ac.id` containing:
  - Letter type, timestamp, and requester identity (Name, NIM, Email).
  - Complete table of submitted parameters and rendered letter body preview.
  - A prominent **`Review & Decide Request`** CTA link routing to `https://<domain>/letters/review?id=<reqId>&token=<rawToken>`.
- **FR-9.2 (Anti-Scanner Security Safeguard):** Visiting the email link via `GET` **must never** auto-approve or mutate state (email security scanners prefetch `GET` URLs automatically). `/letters/review` displays the full preview and requires clicking an explicit **`Approve & Send Official Letter`** or **`Reject Request`** button (`POST /api/letters/decision`).
- **FR-9.3:** Tokens are strictly **single-use**; reusing an expired or already-processed token displays the finalized status cleanly without duplicate actions.

### FR-10: Final Letter Generation, Private R2 Archival & Dispatch (Phase 4)
- **FR-10.1:** Upon Secretary approval (`decision: 'approve'`):
  - Atomically increment the annual letter sequence counter in Firestore (`letter_counters/{year}`) to generate an official formatted reference number (e.g., `014/GMUNC-ITB/EXT/XI/2026`).
  - Render the official formatted **PDF document** inside the Cloudflare Worker using `pdf-lib` (embedding official GMUNC letterhead graphics, body copy, reference number, issue date, and Secretary/President signature block & stamp loaded from `gmunc-private-letters`).
  - Store the generated PDF permanently in private Cloudflare R2 (`gmunc-private-letters`, key `letters/{year}/{refNumberSlug}.pdf`) and save `r2ObjectKey` on the Firestore `letter_requests` document.
  - Email the final PDF as an attachment to the requester's email address and send an archival copy to `gmunc_itb@km.itb.ac.id`.
  - Update the Firestore document to `status: 'approved'`, record `refNumber` and `reviewedAt`, and invalidate `tokenHash`.
- **FR-10.2:** Upon Secretary rejection (`decision: 'reject'`):
  - Record an optional/recommended short rejection note from the Secretary.
  - Email a clear status notification to the requester including the feedback so they can correct and resubmit.
  - Update Firestore document to `status: 'rejected'` and invalidate `tokenHash`.

---

## 7. Technical Architecture & Stack Specification

### 7.1 Hosting, Edge Routing & Domain
- **Platform:** **Cloudflare Workers with Static Assets** (`wrangler.jsonc` serving built Vite static assets and handling `/api/*` Worker routes).
- **Domain & DNS:** Custom domain purchased and managed in Cloudflare DNS, providing automatic SSL/TLS, HTTP/3, edge caching, and native Cloudflare Turnstile protection.

### 7.2 Locked Application Stack
- **Frontend:** **React + TypeScript + Vite + Tailwind CSS**.
  - *Why this fits GMUNC:* Fast SPA builds, zero framework adapter fragility on Cloudflare Workers, widely familiar to ITB student developers, and lightweight maintenance across cabinet transitions.
- **Backend Edge API:** **Hono** running inside the same Cloudflare Worker project (`/api/*`) to handle R2 media uploads/serving, Firebase JWT checks, and Phase 4 letter workflows.
- **Hero Visual Stack:** Lightweight dependency-free **`diorama` skill SVG projection engine (`diorama.js`)** (`~30–35 KB` gzipped, zero WebGL, sleeps offscreen, honours `prefers-reduced-motion`).

### 7.3 Database & Authentication (Firebase — Spark Free Tier)
- **Authentication:** Firebase Authentication (`gmunc_itb@km.itb.ac.id` single-account lock).
- **Database:** Cloud Firestore (Native Mode).

#### Proposed Firestore Data Model
```text
site_settings/
  └── general (doc)
        ├── heroTitle: string
        ├── heroSubtitle: string
        ├── locationName: string
        ├── locationAddress: string
        ├── locationMapUrl: string
        ├── contactEmail: string
        ├── socialLinks: { instagram: string, linkedin: string }
        └── memberGatewayLinks: Array<{ label: string, url: string, description: string }>

administration/
  └── current (doc)
        ├── tenureLabel: string            // e.g., "2026/2027"
        ├── headline: string
        ├── summary: string
        ├── groupPhotoUrl: string          // Public R2 URL (gmunc-public-media)
        └── updatedAt: timestamp

awards/ (collection)
  └── {awardId} (doc)
        ├── fullName: string               // Primary recipient display name on boilerplate certificate
        ├── delegates: Array<string>       // Optional co-delegate list for double-del awards
        ├── awardTitle: string             // Award Rank (centered directly below fullName)
        ├── countryOrRole: string          // Country or Role in Council (e.g., "Delegate of Japan")
        ├── conference: string             // MUN Conference name (e.g., "Harvard WorldMUN 2026")
        ├── year: number
        ├── eventDate: string              // YYYY-MM
        ├── council: string
        ├── scope: "National" | "International"
        ├── featured: boolean              // true => displayed on Home Page
        ├── orderWeight: number
        └── createdAt: timestamp

letter_requests/ (collection — Phase 4, Private)
  └── {requestId} (doc)
        ├── templateId: string
        ├── requesterName: string
        ├── requesterEmail: string
        ├── formData: map<string, string>
        ├── status: "pending" | "approved" | "rejected"
        ├── tokenHash: string | null       // SHA-256 of approval token
        ├── tokenExpiresAt: timestamp
        ├── refNumber: string | null
        ├── r2ObjectKey: string | null     // Private R2 key (gmunc-private-letters)
        ├── rejectionReason: string | null
        ├── reviewedAt: timestamp | null
        └── createdAt: timestamp

letter_counters/ (collection — Phase 4, Private)
  └── {year} (doc)
        └── lastSequence: number

publications/ (collection — Phase 5: Status Quo)
  └── {slug} (doc)
        ├── title: string
        ├── issueNumber: string
        ├── publishedDate: string
        ├── summary: string
        ├── bodyMarkdown: string
        ├── coverImageUrl: string
        └── published: boolean
```

### 7.4 Integration Pattern: Cloudflare Workers + Firebase + R2
Because Cloudflare Workers execute in V8 Isolates (not full Node.js), the architecture avoids Node-heavy `firebase-admin` gRPC packages:
1. **Browser <-> Firebase (v1 Public Reads & CMS Writes):**
   - React client uses modular **Firebase Web SDK (`v11+`)** for Google Workspace Auth and Firestore reads/writes locked down by Firestore Security Rules.
2. **Browser <-> Cloudflare Worker <-> R2 `gmunc-public-media` (v1 Admin Image Uploads):**
   - Admin uploads an image in `/admin` -> sends multipart file + Firebase ID Token (`Authorization: Bearer <idToken>`) to `POST /api/admin/upload` -> Hono verifies the ID token against Google's JWKS and checks `email === "gmunc_itb@km.itb.ac.id"` -> writes to R2 `gmunc-public-media` and returns the public image URL to save in Firestore.
3. **Cloudflare Worker <-> Firestore REST + R2 `gmunc-private-letters` (Phase 4 Letter Engine):**
   - Worker communicates with the **Firestore REST API** using a Google Service Account JWT signed via Web Crypto (`crypto.subtle` / `jose`).
   - Approved PDFs rendered via `pdf-lib` are stored in `gmunc-private-letters` via native Wrangler R2 bindings (`env.PRIVATE_LETTERS_BUCKET.put(...)`) and retrieved in `/admin` via authenticated proxy (`GET /api/admin/letters/:id/pdf`).

### 7.5 Media & Letter Storage: Two-Bucket Cloudflare R2 Architecture
Using **Cloudflare R2** instead of Firebase Storage eliminates Firebase billing upgrades (keeping Firebase on the **Spark Free Tier**) and provides `10 GB/month` free storage with **zero egress fees** inside the same Cloudflare dashboard *(note: Cloudflare requires a payment method on file to activate R2 even while staying at zero cost inside the free tier)*.

| Bucket Name | Access Model | Contents Stored | Read / Write Path |
| :--- | :--- | :--- | :--- |
| **`gmunc-public-media`** | **Public Read** (Custom CDN subdomain or `/media/*` Worker route) | 2026/2027 administration group photos, award/event images, public site assets. | Public read via CDN; Admin upload/delete exclusively via `/api/admin/upload` & `/api/admin/media` after JWKS token check. |
| **`gmunc-private-letters`** | **Strictly Private** (Zero public bucket URLs) | Official letterhead/signature/stamp assets (`templates/*`) and archived generated letter PDFs (`letters/{year}/{refNumberSlug}.pdf`). | Worker reads/writes via internal R2 binding; Admin downloads archived PDFs exclusively via authenticated `/api/admin/letters/:id/pdf` proxy. |

### 7.6 Transactional Email Service (Phase 4)
- Cloudflare Workers cannot open raw outbound TCP/SMTP connections (`port 465/587`).
- **Selected Solution:** **Resend** (HTTP REST API, `3,000 emails/month` & `100 emails/day` free tier) authenticated via **SPF, DKIM, and DMARC** DNS records on the Cloudflare custom domain, with `Reply-To` pointed to `gmunc_itb@km.itb.ac.id`.

---

## 8. Security, Privacy & Operational Guardrails

### 8.1 Single-Account Access Control Matrix

| Resource / Bucket | Public Visitor | Authenticated (Other Account) | Authenticated (`gmunc_itb@km.itb.ac.id`) | Cloudflare Worker (Service Account / Binding) |
| :--- | :--- | :--- | :--- | :--- |
| Firestore `site_settings/*` | Read | Read | Read & Write | Read |
| Firestore `administration/*` | Read | Read | Read & Write | Read |
| Firestore `awards/*` | Read | Read | Read & Write | Read |
| Firestore `letter_requests/*` | **Deny All** | **Deny All** | Read (via Worker API) | Read & Write |
| Firestore `letter_counters/*` | **Deny All** | **Deny All** | **Deny All** | Read & Write (Atomic) |
| **R2 `gmunc-public-media`** | Public Read | Public Read | Read & Write (via Worker) | Read & Write |
| **R2 `gmunc-private-letters`** | **Deny All** | **Deny All** | Read (via Worker Proxy) | Read & Write |

### 8.2 Privacy, Token & Abuse Controls
1. **PII Protection:** Letter request data (NIM, student emails, event details) and generated PDFs in `gmunc-private-letters` are never accessible via public Firestore queries or public R2 URLs.
2. **Token Safety:** Approval tokens are hashed with SHA-256 before storage, expire after 7 days, are invalidated immediately upon use, and require explicit `POST` confirmation on `/letters/review` so automated email scanners cannot trigger approvals.
3. **Abuse Prevention:** Public letter submissions are guarded by **Cloudflare Turnstile** and basic Cloudflare rate limiting rules.
4. **Secrets Hygiene:** `ADMIN_EMAIL`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, and `LETTER_SIGNING_SECRET` are stored exclusively in Cloudflare Worker Secrets (`wrangler secret put`) and local `.dev.vars` (gitignored). R2 bucket bindings live in `wrangler.jsonc`. Public Firebase web config keys (`apiKey`, `projectId`) are safe to embed client-side when backed by strict Firestore Rules.

---

## 9. Non-Functional Requirements & Quality Targets

| Category | Target Specification |
| :--- | :--- |
| **Performance (Desktop)** | Lighthouse Performance `>= 92`, First Contentful Paint `< 1.2s`, Largest Contentful Paint `< 2.0s`, Cumulative Layout Shift `< 0.05`. |
| **Performance (Mobile)** | Lighthouse Performance `>= 85`, Largest Contentful Paint `< 2.5s` on 4G throttling (enforced via lazy-loaded diorama/3D chunk and compressed WebP images). |
| **Accessibility** | Lighthouse Accessibility `>= 95`; WCAG 2.1 AA color contrast (`>= 4.5:1` body text); semantic landmarks, keyboard navigation, and `prefers-reduced-motion` support. |
| **SEO & Social Sharing** | Proper OpenGraph & Twitter meta tags, semantic headings (`h1`–`h3`), `sitemap.xml`, and `robots.txt` (`/admin` and `/letters/review` marked `noindex`). |
| **Browser Support** | Latest 2 major releases of Chrome, Safari (macOS & iOS), Firefox, and Edge; graceful fallback on low-power mobile devices. |
| **Tenure Handover Agility** | Include a plain-English `ADMIN_GUIDE.md` & `HANDOVER.md` explaining how incoming cabinets update photos, site details, and awards without touching code or Cloudflare settings. |

---

## 10. Phased Delivery Roadmap

### Phase 0: Asset Intake, Variant B Lock & Chair's-POV `diorama` Prototype *(Current Stage)*
- Confirmed `gmunc_itb@km.itb.ac.id` uses Google Workspace for standard Google Sign-In.
- Brand and cabinet assets received in `pictures/` (`logo transparent gmunc.png`, `Half Zip Revisi.png`, `cabinet photo.JPG`), establishing `#14234A` midnight navy and `#F4F1EA` collar cream tokens.
- Built and verified the Chair's-POV tiered council diorama (`prototypes/gmunc-chamber-pov.js`) using the `diorama` skill with adjacent-area proximity placard waves, compact scroll-guiding Variant B framing (`prototypes/phase0-variant-b-v3.html`), enlarged shining logo, removed Bridging banner, and updated Boilerplate MUN Award Certificate (centered Award Rank + Country/Role).

### Phase 1: Repository Scaffolding & Public Landing Page
- Initialize repository with **React + TypeScript + Vite + Tailwind CSS + Hono + Wrangler (`wrangler.jsonc`)**.
- Implement monochrome + GMUNC jacket navy design system and strict `ITB` abbreviation rules.
- Build global Header (enlarged centered logo with luminous sapphire-white shine, symmetric left/right links, top-right `Admin Login` button, mobile drawer) and Footer (including CMS-driven Member Gateway section).
- Build the Variant B 4-section Landing Page (`Hero [Chair's-POV Reactive Diorama Backdrop]` -> `2026/2027 Administration` -> `Awards Certificates Preview` -> `ITB Location`).

### Phase 2: Firebase Auth, R2 Public Media CMS & Core Secondary Pages
- Provision Firebase project (Spark Free Tier: Auth + Firestore) and Cloudflare R2 (`gmunc-public-media` + `gmunc-private-letters` bindings).
- Deploy strict Firestore Security Rules and Worker JWKS token validation locked to `gmunc_itb@km.itb.ac.id`.
- Build `/admin` CMS dashboard (Administration text + R2 photo upload, Awards CRUD with Country/Role + Boilerplate Certificate preview + featured toggle, Site Details editor).
- Build `/awards` searchable/filterable archive and `/contact` (Contact info, B2O Sponsor/Partner pitch, Beginner FAQ accordion, Active Member Gateway).

### Phase 3: Whole-System Audit — Full UI Revamp, Diorama Upgrade & Backend Sweep
- **Frontend UI Revamp & Instagram Launch:**
  - Execute the chosen Phase 3 UI revamp direction across all routes (`unslop`, `design-taste-frontend`, `impeccable`, `ui-ux-pro-max`) and upgrade the Hero council diorama visuals (`diorama` / `diorama-worlds`).
  - Build `@gmunc_itb` **Option C** compact single-row Instagram strip directly after Administration (3-line original caption, no category tags/titles, direct link to original IG post).
- **Backend, Security & Performance Sweep:**
  - Whole-repo quality audit (`ponytail-audit`, `workers-best-practices`, `firebase-security-rules-auditor`, `web-perf`).
  - Add Hono Worker `GET /api/instagram` edge proxy (6h cache TTL, schema sanitization, safe error handling).
  - Route-split Firebase & `/admin` chunks out of the initial public landing bundle, verify Firestore Security Rules & unauthorized-account rejection, clean dead code, and ship `docs/ADMIN_GUIDE.md` & `docs/HANDOVER.md`.
- **QA & Custom Domain Launch:** Cross-device verification (`1440px` desktop, `390px` mobile) and Cloudflare custom domain cutover.

### Phase 4 (Later Phase): Automated Letter Request, Secretary Approval & Private R2 Archive
- Finalize the 3–4 exact letter templates, official numbering convention, letterhead PNG/PDF template, and signature/stamp assets (uploaded to `gmunc-private-letters`).
- Build `/letters` dynamic form + live preview + Cloudflare Turnstile verification.
- Build Worker endpoints (`POST /api/letters/request`, `GET /api/letters/review-info`, `POST /api/letters/decision`, `GET /api/admin/letters`, `GET /api/admin/letters/:id/pdf`).
- Integrate Resend transactional emails for `gmunc_itb@km.itb.ac.id` review notices, `pdf-lib` PDF generation, permanent storage in private R2 (`gmunc-private-letters`), and automated requester PDF delivery.
- Enable Letter Request Queue & PDF Archive tab inside `/admin`.

### Phase 5 (Final Phase): *GMUNC Status Quo* Publication Integration
- Define final content format and reader UX for *GMUNC Status Quo* once integration approach is decided.
- Build `/status-quo` publication index & article reader, promote left-nav slot from `About` to `Status Quo`, and add publication management to `/admin`.

---

## 11. Appendix A: Hero Section Creative Brainstorm

### Selected Primary Direction: Chair's-POV `diorama` Chamber Backdrop (Variant B)
- **Concept:** Built with the **`diorama` skill (`diorama.js`)** orthographic 3D projection engine from the Chair's Dais POV looking out across three ascending curved tiers of 21 simple, uniform miniature GMUNC delegates wearing the **midnight-navy (`#14234A`) half-zip jacket with warm cream (`#F4F1EA`) interior collar and left-chest crest**, pushed slightly back for clean spatial breathing room.
- **Adjacent-Area Reactivity & Scroll Guidance:** Delegates remain calmly lowered at rest; moving the cursor over any part of the chamber smoothly raises placards across the **entire adjacent area of delegates** and lowers them when the cursor leaves. The Hero height (`~63vh`, max `565px`) intentionally reveals Section 2 at the bottom fold to guide scrolling toward club content.
- **Phase 0 Deliverable:** Verified in `prototypes/gmunc-chamber-pov.js` and integrated into `prototypes/phase0-variant-b-v3.html`.

### Documented Backup Directions *(If Concept A Needs Replacement)*

| Option | Visual Concept | Pillars Highlighted | Mobile Profile | When to Switch to Backup |
| :--- | :--- | :--- | :--- | :--- |
| **B. 3D Diplomatic Globe & Circuit Arcs** *(Backup 1)* | Monochrome frosted/architectural 3D globe rotating slowly with faint meridians and **navy-blue glowing beacons/arcs** linking Bandung (ITB) to conference cities. | **Substance + Reach** (Executive B2O credibility) | Ultra-lightweight (`~45 KB`), effortless 60fps on low-end mobile. | If the isometric council room feels visually busy on compact mobile viewports. |
| **C. Kinetic 3D Sculpted GMUNC Emblem** *(Backup 2)* | The official GMUNC emblem rendered as a tactile brushed-silver and **matte navy-blue** 3D medallion in studio lighting, reacting subtly to cursor/tilt. | **Timelessness + Prestige** (Evergreen brand authority) | Low-to-medium complexity; uses official vector `.svg`. | If ultra-minimal editorial restraint is preferred over illustrative storytelling. |

---

## 12. Appendix B: Locked Decisions & Remaining Checklist

### Locked Project Decisions (v1.7)

| Area | Locked Decision |
| :--- | :--- |
| **Official Naming** | **Ganesha Model United Nations Club ITB** (short forms: **GMUNC**, **Ganesha MUN**; `ITB` always abbreviated outside Location) |
| **Layout & Hero Direction** | **Variant B (`Monumental Gallery`)** with compact (`~63vh`) **Chair's-POV `diorama` Skill Chamber** (uniform miniature delegates, adjacent-area placard waves, hover-translucent floating title); Concepts B & C kept as backups. *(Section order remains flexible.)* |
| **Header & Bridging** | **Enlarged luminous shining logo** (`58px` with sapphire-white backlight); **Bridging top banner removed** |
| **Tech Stack** | **React + TypeScript + Vite + Tailwind CSS** + **Hono** on Cloudflare Workers |
| **Admin Auth & Email** | **`gmunc_itb@km.itb.ac.id`** (confirmed **Google Workspace** -> standard Firebase `GoogleAuthProvider` + Google account deletion/sign-out lock) |
| **Database & Storage (Option A)** | **100% Firebase Spark Free Tier** (`STANDARD` Firestore in `asia-southeast2`, zero credit card / no Cloudflare R2 / no Blaze; cabinet photos auto-compressed in-browser to WebP `<= 480 KB`) |
| **Instagram Feed (`@gmunc_itb`)** | Placed after Administration section as **Option C Compact Single Row** (small 3-line original caption, no invented category tags/titles, direct link to IG post); **Primary:** Behold.so Free JSON + Worker 6h cache; **Backup:** Direct Meta Graph API |
| **Awards Format** | Canonical `/awards` **Option C Modular Cubby Vitrine** (`4`/row desktop -> `3`/row tablet -> `2`/row mobile, chronological newest top-left) synced to the left-shifting Home Page carousel; enlarged **Boilerplate MUN Award Certificates** include Full Name, centered Award Rank, Country/Role, **Council on card**, and **2-line wrapping MUN Conference** (zero certificate footer, zero National/International labels, and Month/Year strictly admin-only for sorting) |
| ***Status Quo* Timing** | Deferred to **Phase 5 (Final Phase)** until integration structure is decided *(Phase 3 = Whole-System Audit: full UI revamp + hero diorama upgrade + backend/security/perf sweep)* |

### Received Assets & Remaining Items
1. **Received Brand & Cabinet Assets (`pictures/`):**
   - `pictures/logo transparent gmunc.png` — Official monochrome GMUNC crest on transparent background.
   - `pictures/Half Zip Revisi.png` — Midnight-navy (`#14234A`) half-zip jacket reference.
   - `pictures/cabinet photo.JPG` — 2026/2027 18-member cabinet portrait showing the updated white/cream interior collar (`#F4F1EA`). *(Note: includes a bottom-right `© Jonas Photo 2026 Unedited File` watermark; replaceable anytime via `/admin`.)*
2. **Implemented in Phases 1–2 (`gmunc-website`):**
   - Live Variant B public hub + compact shifting awards carousel + `/admin` Google Workspace CMS + Firebase Spark Firestore (`asia-southeast2`) + `gmunc.gmunc-itb.workers.dev`.
3. **Upcoming Content & Configuration Inputs:**
   - Behold.so JSON feed URL from `@gmunc_itb` *(Business/Creator account)* for the Instagram section in Phase 3.
   - Exact ITB secretariat address / Google Maps link and Active Member Gateway URLs (editable directly in `/admin`).
4. *(Later — Before Phase 4)* Supply the 3–4 exact letter templates, reference numbering rules, letterhead file, and authorized signature/stamp assets.
5. *(Final — Before Phase 5)* Decide the editorial format and integration approach for *GMUNC Status Quo* *(candidate Firebase project `status-quo-1be9b` observed)*.

---

## 13. Document Changelog

| Version | Date | Summary of Changes & Baseline Trade-Offs |
| :--- | :--- | :--- |
| **v1.0** | 2026-11-24 | Initial institutional PRD covering the 2026/2027 pillars (**Sanctuary, Substance, Agility**), 4 core audiences, monochrome + midnight-navy visual identity, Firebase + Cloudflare Workers hosting, and *Status Quo* archive vision. |
| **v1.1–v1.3** | 2026-11-24 | Locked React + TypeScript + Vite + Tailwind + Hono stack; adopted Variant B gallery layout; confirmed `gmunc_itb@km.itb.ac.id` Google Workspace SSO; added **Boilerplate MUN Award Certificates** (centered prominent rank + Country/Role); enlarged header logo with luminous shine; removed top Bridging banner; enforced strict `ITB` abbreviation outside Location; deferred *Status Quo* to Phase 5 and Letter Request Automation to Phase 4. |
| **v1.4** | 2026-11-25 | Replaced early 2D illustration with **`diorama` skill (`diorama.js`)** Chair's-POV 3-tier council chamber (`gmunc-chamber-pov`) featuring uniform navy half-zip delegates and adjacent-area proximity placard waves inside a compact (`~63vh`) hero. Archived Phase 0 prototypes (`prototypes/phase-0`) and scaffolded Phase 1 on `main`. |
| **v1.5** | 2026-11-25–26 | **Option A Storage Pivot:** Moved from Cloudflare R2 to **100% Firebase Spark Free Tier** (`STANDARD` Firestore `asia-southeast2`, zero credit card, browser-side `<= 480 KB` WebP cabinet photo compression). Converted Home Page Section 3 into a vertically compact, continuously **left-shifting carousel** of all database awards (newest at left). Completed Phase 2 live Admin CMS, hardened single-account login (`deleteUser` + `signOut`), and provisioned Firebase Auth/Firestore rules (`gmunc-website`). |
| **v1.6** | 2026-11-27 | Added auto-syncing **`@gmunc_itb` Instagram feed** after the Administration section (layout order kept flexible; **Primary:** Behold.so Free JSON + Cloudflare Worker 6h cache; **Backup:** Direct Meta Instagram Graph API + Cron refresh). Added this Changelog and logged Phase 3 UI visual polish sweep + hero diorama visual upgrade. |
| **v1.7** | 2026-11-27 | Locked Instagram **Option C** compact horizontal strip (small 3-line original caption, no category tags or custom titles, direct click-through to original Instagram post). Expanded Phase 3 into a **Whole-System Audit** pairing full UI revamp (`phase3-ui-revamp-mockups.html`) and Hero diorama upgrade with a comprehensive backend, security, code-splitting, and performance sweep. |
| **v1.8** | 2026-11-27 | Completed Phase 3 Whole-System Audit: applied the **Refined Option 2 Monochrome-Editorial** aesthetic (`#FFFFFF` / `#F7F7F8` surfaces, restrained `#14234A` accents, `1px` architectural hairlines, de-carded layout); zoomed and enriched the Hero diorama with an integrated `/brand/gmunc-logo.png` crest seal and de-carded floating typography; launched the dedicated `/about` page (institutional statement, Three Pillars, crest breakdown, `/images/gmunc-halfzip.png` jacket showcase, and cabinet portrait); removed UI status indicators, eyebrow dots, record counts, and HUD instruction pills; simplified `/awards`, `/contact`, and `/letters` into clean monochrome-editorial placeholders pending Phase 4/5; shipped `GET /api/instagram` proxy, bundle code-splitting, `docs/ADMIN_GUIDE.md`, and `docs/HANDOVER.md`. |
| **v1.9** | 2026-11-27 | Phase 4 Step 1 (`/awards`): Implemented **Option C Modular Cubby Vitrine** display cabinet (`6`/row wide desktop down to `2`/row mobile) ordered chronologically newest-first at top-left, with smaller Boilerplate MUN Certificates incorporating `Council` inside the card, removing `GMUNC ITB` / year footers and National/International labels, converting Admin Conference Month & Year into a pure sorting input, and making `/awards` the canonical archive synced directly to the Home Page carousel. |
| **v1.10** | 2026-11-27 | Moved award records **exclusively to Firebase Firestore** (removed hardcoded starter/batch arrays from source control/GitHub, `DEFAULT_AWARDS = []`); added zero-dependency complete database **`.csv` / `.xlsx` export & batch import** in `/admin` plus live fuzzy duplicate/similarity warnings (matching delegate name, council, and date) with admin override control. |
| **v1.11** | 2026-11-27 | Revised certificate sizing (`4`/row desktop, `3`/row tablet, `2`/row mobile; `268px` Home carousel width) and enabled clean multi-line wrapping (`line-clamp-2 text-balance`) so long MUN competition names, delegate names, and award ranks fit without single-line truncation. |
| **v1.12** | 2026-11-27 | Built `/contact` **Option A Two-Channel Split** focused strictly on outreach channels with single-line handles, direct Gmail compose (`mail.google.com/?view=cm&to=...`) + `mailto:` fallback, and direct Instagram DM (`ig.me/m/gmunc_itb`) + profile fallback; migrated all `@gmunc.itb` references across UI, settings hydration, and docs to **`@gmunc_itb`**. |
