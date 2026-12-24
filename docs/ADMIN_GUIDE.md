# GMUNC ITB Website — Officer Admin Guide

This guide explains how incoming GMUNC ITB officers update website content through `/admin` without writing code.

---

## 1. Sign In (`/admin`)

1. Open `https://gmuncitb.org/` and select **Admin Login** in the top-right header (or open `/admin`).
2. Select **Sign in with Google Workspace**.
3. Sign in with the official club Google Workspace account (`gmunc_itb@km.itb.ac.id`). Personal accounts are blocked automatically.
4. *(First-time setup only)* If **Initialize Firestore with Defaults** appears in the header bar, select it once to seed starter documents.

---

## 2. Manage Current & Past Cabinets (`Administration & Photo`)

Each cabinet year defines its own vision headline, mission summary, portrait photograph, and up to 6 core commitments/values.

1. **Current Cabinet Photograph:**
   - Select **Choose New Cabinet Photo** and pick a `.jpg`, `.png`, or `.webp` image.
   - The browser automatically resizes and compresses the image to WebP (`<= 480 KB`) for free-tier Firestore storage.
   - Review the preview, then select **Publish Photo Live**.
2. **Current Cabinet Vision, Summary & Values:**
   - Edit **Tenure Label** (for example, `2027 / 2028 Administration`), **Headline**, and **Administration Summary**.
   - Add, edit, or remove up to 6 **Cabinet Commitments & Values** for the active tenure.
   - Always abbreviate the university name as **`ITB`** (full spelling belongs only in the Location section).
   - Select **Save Administration Details**.
3. **Previous Years' Cabinets Archive (`/about#cabinets`):**
   - Select **Add Previous Cabinet** to archive an older tenure (up to 10 entries).
   - Upload that cabinet's portrait, enter its tenure label, vision headline, summary, and optional **Values / Commitments for This Tenure**.
   - Select **Save Administration Details** above to publish text updates.

---

## 3. Manage Delegation Honours (`Awards Cabinet`)

All award records live exclusively in Cloud Firestore.

1. **Add a Single Award:** Enter full name, award rank, country/role, council, MUN conference, and sorting date (`YYYY-MM-DD` or `YYYY-MM`). If a similar delegate, council, and date already exist, review the duplicate warning before confirming.
2. **Bulk Import (`.csv` / `.xlsx`):** Select **Import .CSV / .XLSX**, review flagged duplicate matches, and select **Upload Selected to Firebase**.
3. **Export Backup:** Select **Export .CSV** or **Export .XLSX** to download a complete backup of all stored awards.
4. **Edit or Delete:** Use the search box to locate any certificate, then select **Edit** or **Delete**.

---

## 4. Manage Official Letters & Signatories (`Letters & Signatories`)

1. **Approve or Reject Requests:**
   - Member requests from `/letters` (`Surat Keterangan Aktif`, `SKPI`, `Surat Izin Kegiatan`) appear as `pending` in `/admin?tab=letters` and via direct email review links (`/letters/review?id=...`).
   - Selecting **Approve & Send PDF** issues the next external letter number, renders the signed PDF from the configured Google Doc template, saves the PDF to Google Drive, and emails it to the requester.
2. **Annual Officer Transition (Signatures & Templates):**
   - Update **Secretary General Name / NIM** and **Kadiv Academics Name / NIM**.
   - Upload transparent PNGs for both signatures and the GMUNC stamp.
   - Update the 3 Google Doc template URLs/IDs and the target Google Drive folder URL/ID as needed.

---

## 5. Update Site Details & Instagram Feed (`Site Details`)

- Edit Hero title/subtitle, ITB Campus address and Google Maps URL, B2O summary, public contact email, Instagram/LinkedIn URLs, and the optional **Behold.so JSON Feed URL** (`https://feeds.behold.so/<feed-id>`), then select **Save Site Details**.
- Always select **Sign Out** when finished on a shared computer.
