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

## 3. Managing Award Certificates

Open the **Awards Manager** tab:

1. **Add a New Award:**
   - Fill in **Full Name (Delegate / Team)**, **Award Rank** (e.g., `Best Delegate`, `Outstanding Delegate`, `Honorable Mention`), **Country / Role in Council** (e.g., `Delegate of Japan`), **MUN Conference**, **Council** (optional), **Circuit Scope** (`International` / `National`), **Year**, and **Event Month (`YYYY-MM`)**.
   - Check the **Live Boilerplate Certificate Preview** on the right—no Canva or graphic design export is needed.
   - Click **Publish Award**. Newest awards appear first at the left of the Home Page carousel and in `/awards`.
2. **Edit or Delete an Award:**
   - Scroll to **Stored Award Certificates**, use the search box if needed, and click **Edit** to update fields or **Delete** -> **Confirm** to remove an entry.

---

## 4. Connecting the `@gmunc.itb` Instagram Feed (Behold.so)

The Home Page displays the 6 latest `@gmunc.itb` posts automatically without double-posting:

1. Ensure `@gmunc.itb` is set to an Instagram Business or Creator account.
2. Sign into [Behold.so](https://behold.so/) on the free plan, connect `@gmunc.itb`, and create a **JSON Feed** (`6` posts).
3. Copy the feed URL (format: `https://feeds.behold.so/<feed-id>`).
4. In `/admin`, open **Site Details & Gateway**, paste the URL into **Instagram Behold JSON Feed URL**, and click **Save Site Details & Links**.
   - The website caches the feed at the edge for 6 hours so it stays comfortably inside Behold's free monthly request quota.

---

## 5. Editing Site Details, Member Gateway & FAQs

Open the **Site Details & Gateway** tab:

- **Hero, Location & Contacts:** Edit the Hero title/subtitle, ITB Campus address and Google Maps URL, B2O partnership summary, public contact email, and Instagram/LinkedIn URLs, then click **Save Site Details & Links**.
- **Active Member Gateway Links:** Add, edit, or remove quick links (Notion Executive Hub, Delegation Forms, Club Asset Repository) shown in the site footer and `/contact`.
- **Beginner MUN FAQs:** Add, edit, or remove Q&A items and click **Save FAQ Items**.

---

## 6. Signing Out

Always click **Sign Out** in the top-right header or dashboard bar when finishing edits on a shared device.
