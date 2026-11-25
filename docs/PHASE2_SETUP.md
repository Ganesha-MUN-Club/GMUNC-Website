# Phase 2 Setup Guide: 100% Firebase Spark Free Tier (Zero Credit Card)

This website runs authentication, dynamic content, award certificates, and administration portrait updates purely on the **Firebase Spark Free Tier** (**Google Sign-In + Cloud Firestore**), with **zero Cloudflare R2 buckets** and **zero billing setup required**.

---

## 1. Create a Free Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/) signed in with `gmunc_itb@km.itb.ac.id` (or your maintainer account).
2. Click **Add project** -> name it e.g. `gmunc-itb-website` -> keep the default **Spark (No-cost)** plan (Analytics optional).

---

## 2. Enable Google Workspace Sign-In
1. In the left sidebar open **Build -> Authentication -> Get started**.
2. Under **Sign-in method**, enable **Google**.
   - Set **Project support email** to `gmunc_itb@km.itb.ac.id`.
3. Open **Authentication -> Settings -> Authorized domains** and make sure all domains where you will sign into `/admin` are listed (hostnames only, no `https://` or ports):
   - `localhost` *(usually present by default)*
   - `<your-worker>.workers.dev`
   - Your custom domain once purchased (e.g., `gmuncitb.org`)

### Step 2b: Hard-Lock Google Login to ONLY `gmunc_itb@km.itb.ac.id` (Free on Spark)
By default, Firebase allows any Google account to click "Sign in with Google" before our app rejects it. To prevent every other Google account from even completing Google OAuth (so Firebase Auth never creates a user entry for anyone else, completely free on Spark):
1. Open **Google Cloud Console -> APIs & Services -> OAuth consent screen** (or **Google Auth Platform -> Audience**) for your Firebase project.
2. Keep **Publishing status** set to **Testing** *(do NOT click "Publish App")*.
3. Under **Test users**, add **only** `gmunc_itb@km.itb.ac.id`.
4. With Testing mode active, Google itself blocks any other Google account with `403 access_denied` during login, while `gmunc_itb@km.itb.ac.id` signs in normally—and you don't need to verify the OAuth app with Google either.

---

## 3. Create Cloud Firestore & Deploy Security Rules
1. Open **Build -> Firestore Database -> Create database**.
2. Choose **Standard edition** in a close region (e.g. `asia-southeast2` Jakarta or `asia-southeast1` Singapore) and start in **Production mode**.
3. Open the **Rules** tab in Firestore and paste the contents of `firebase/firestore.rules` (or deploy via CLI: `npx firebase-tools deploy --only firestore:rules`).
   - Only `gmunc_itb@km.itb.ac.id` with a verified email can write to `administration`, `site_media`, `awards`, `site_settings`, and `faqs`. Public visitors get read-only access.

---

## 4. Register a Web App & Add Environment Variables
1. In **Project settings -> Your apps**, click the Web icon (`</>`), register `gmunc-itb-web` (Firebase Hosting not needed), and copy the config values:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` *(optional)*
2. **Local Development:** Copy `.env.example` to `.env.local` and fill in those values. Run `npm run dev`.
3. **Cloudflare Workers Production:** In Cloudflare Dashboard -> **Workers & Pages -> `gmunc-itb-website` -> Settings -> Build -> Variables and secrets**, add the `VITE_FIREBASE_*` variables (plain build variables; Firebase web config keys are safe public client identifiers locked by Firestore Rules) and trigger a redeploy.

---

## 5. Initialize Content & Replace Cabinet Photo
1. Visit `/admin` and click **Sign in with Google Workspace**, choosing `gmunc_itb@km.itb.ac.id`.
2. Click **Initialize Firestore with Defaults** once to copy all initial awards, cabinet info, site links, and FAQs into Firestore.
3. Under **Administration & Photo**, upload the final unwatermarked 2026/2027 cabinet photo (compressed automatically in the browser under `480 KB` for Firestore Spark storage).
