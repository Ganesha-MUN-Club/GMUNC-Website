# GMUNC ITB Website — Admin Guide

This guide is written for incoming GMUNC ITB officers. **Zero coding or terminal work is needed** to update photos, awards, Instagram feeds, or club links.

---

## 1. Signing In (`/admin`)

1. Open the website and click **Admin Login** in the top-right corner (or visit `/admin` directly).
2. Click **Sign in with Google Workspace**.
3. Choose the official club account: **`gmunc_itb@km.itb.ac.id`**.
   - Any personal `@gmail.com` or other account is automatically blocked and signed out.
4. *(First-time setup only)* If the dashboard shows an **Initialize Firestore with Defaults** button at the top right, click it once to populate the database with starter records.

---

## 2. Replacing the Cabinet Portrait & Tenure Info

Open the **Administration & Photo** tab:

1. **Cabinet Group Photograph:**
   - Click **Choose New Cabinet Photo** and pick a `.jpg`, `.png`, or `.webp` image from your computer or phone.
   - The browser automatically resizes and compresses the image to WebP (`<= 480 KB`) so it fits inside the free Firebase Spark tier.
   - Review the preview, then click **Publish Photo Live**.
   - Click **Reset to Repo Photo** anytime to revert to the default cabinet portrait.
2. **Tenure Details & Core Pillars:**
   - Update **Tenure Label** (for example, `2027 / 2028 ADMINISTRATION`), **Headline**, **Administration Summary**, and the three pillars (`01`, `02`, `03`).
   - Keep university references abbreviated as **`ITB`** (full spelling is reserved for the Location section).
   - Click **Save Administration Details**.

---

## 3. Managing Award Certificates (`/awards` & Firebase Database)

Open the **Awards Cabinet** tab (or click **Manage Cabinet** while signed in on `/awards`). All award records are stored exclusively in Cloud Firestore (`gmunc-website`):

1. **Add a Single Award:**
   - Fill in **Full Name (Delegate / Team)**, **Award Rank** (e.g., `Best Delegate`, `Most Outstanding Delegate`, `Honorable Mention`), **Country / Role in Council** (e.g., `Delegate of Japan`), **Council** (printed directly on the certificate), **MUN Conference**, and **Conference Month & Year (Sorting Only)**.
   - The **Conference Month & Year** picker sorts the cabinet chronologically (newest at top-left, even when adding older historical entries) and is never printed on public certificates.
   - If an existing database record shares a similar **delegate name, council, and conference date**, the form displays a **Possible Duplicate or Dual-Award Entry Detected** alert showing the matched entry. Click **`Publish Anyway (Confirm Not a Mistake)`** to proceed (for example, when recording a second award such as *Best Position Paper* in the same council) or **`Cancel & Review`** to edit.
2. **Bulk Import (`.csv` or `.xlsx`):**
   - Click **Import .CSV / .XLSX**, select your spreadsheet, review any rows flagged with similarity warnings (exact duplicates default unchecked; you have final choice over every checkbox), and click **Upload Selected to Firebase**.
3. **Export Complete Database (`.csv` or `.xlsx`):**
   - Click **Export .CSV** or **Export .XLSX** above the Stored Award Certificates list to download the full database including document IDs, delegate lists, award ranks, roles, councils, conferences, sorting dates, and timestamps.
4. **Edit or Delete an Award:**
   - Search **Stored Award Certificates** and click **Edit** to update fields or **Delete** -> **Confirm** to remove an entry.

---

## 4. Connecting the `@gmunc_itb` Instagram Feed (Behold.so)

The Home Page displays the 6 latest `@gmunc_itb` posts automatically without double-posting:

1. Ensure `@gmunc_itb` is set to an Instagram Business or Creator account.
2. Sign into [Behold.so](https://behold.so/) on the free plan, connect `@gmunc_itb`, and create a **JSON Feed** (`6` posts).
3. Copy the feed URL (format: `https://feeds.behold.so/<feed-id>`).
4. In `/admin`, open **Site Details & Gateway**, paste the URL into **Instagram Behold JSON Feed URL**, and click **Save Site Details & Links**.
   - The website caches the feed at the edge for 6 hours so it stays comfortably inside Behold's free monthly request quota.

---

## 5. Editing Site Details & Member Gateway

Open the **Site Details & Gateway** tab:

- **Hero, Location & Contacts:** Edit the Hero title/subtitle, ITB Campus address and Google Maps URL, B2O partnership summary, public contact email, and Instagram/LinkedIn URLs, then click **Save Site Details & Links**.
- **Active Member Gateway Links:** Add, edit, or remove quick links (Notion Executive Hub, Delegation Forms, Club Asset Repository) shown in the site footer.

---

## 6. Official Letters Queue, Signatories & Google Drive Integration (`/letters` & `/admin`)

Open the **Letters & Signatories** tab (`?tab=letters`) or click a notification email link (`/letters/review?id=...`):

1. **Review & Issue Official Letters:**
   - All requests from `/letters` (`Surat Keterangan Aktif Organisasi`, `SKPI`, and `Surat Permohonan Izin Tidak Mengikuti Kegiatan`) arrive as `pending`.
   - Clicking **Approve & Send PDF** atomically issues the next external sequence number starting from `246` (`[Num]/[RomanMonth]/EXT/GMUNC/[YEAR]`), fills the matching Google Doc template, appends any `Lampiran` rundown to Page 2+, archives the PDF flat inside your configured Google Drive folder, and emails the PDF directly to the requester via `gmunc_itb@km.itb.ac.id`.
2. **Changing Officers, Signatures & GMUNC Stamp (No Code Needed):**
   - Update **Secretary General Name / NIM**, **Kadiv Academics Name / NIM**, or upload transparent PNGs for their signatures and the official GMUNC stamp in **Signatories, Stamp & Google Drive Configuration**.
   - Paste the 3 Google Doc template URLs/IDs and the flat target Google Drive folder URL/ID directly in the dashboard (or configure them as Worker secrets alongside `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REFRESH_TOKEN`).

---

## 7. Signing Out

Always click **Sign Out** in the top-right header or dashboard bar when finishing edits on a shared device.
