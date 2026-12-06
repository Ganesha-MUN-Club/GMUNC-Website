import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore/lite';

export const ADMIN_EMAIL = 'gmunc_itb@km.itb.ac.id';
export const ADMIN_HOSTED_DOMAIN = 'km.itb.ac.id';
export const CABINET_MEDIA_REF = 'firestore://site_media/cabinet_current';

interface MinimalFirebaseUser {
  email?: string | null;
  emailVerified?: boolean;
}

function readEnvString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getFirebaseConfig() {
  return {
    apiKey: readEnvString(import.meta.env?.VITE_FIREBASE_API_KEY),
    authDomain: readEnvString(import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN),
    projectId: readEnvString(import.meta.env?.VITE_FIREBASE_PROJECT_ID),
    appId: readEnvString(import.meta.env?.VITE_FIREBASE_APP_ID),
    messagingSenderId: readEnvString(import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID)
  };
}

export function isAuthorizedAdminUser(user: MinimalFirebaseUser | null): boolean {
  if (!user || !user.email) {
    return false;
  }
  return user.email.trim().toLowerCase() === ADMIN_EMAIL && user.emailVerified === true;
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);
}

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) {
    return null;
  }
  const existing = getApps();
  if (existing.length > 0) {
    return existing[0];
  }
  return initializeApp(getFirebaseConfig());
}

export async function getFirebaseAuth(): Promise<Auth | null> {
  const app = getFirebaseApp();
  if (!app) {
    return null;
  }
  const { getAuth } = await import('firebase/auth');
  return getAuth(app);
}

export function getFirebaseDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) {
    return null;
  }
  return getFirestore(app);
}
