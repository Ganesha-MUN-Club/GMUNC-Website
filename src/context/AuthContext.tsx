import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Auth, Unsubscribe, User } from 'firebase/auth';
import {
  ADMIN_EMAIL,
  ADMIN_HOSTED_DOMAIN,
  getFirebaseAuth,
  isAuthorizedAdminUser,
  isFirebaseConfigured
} from '../lib/firebase';

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: User | null;
  isAdmin: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DENIED_MESSAGE = `Access denied. Only the official GMUNC Google Workspace account (${ADMIN_EMAIL}) is permitted to sign in.`;

function hasPersistedAuthUser(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.includes('firebase:authUser')) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

async function rejectUnauthorizedUser(auth: Auth, unauthorizedUser: User): Promise<void> {
  const { deleteUser, signOut } = await import('firebase/auth');
  try {
    await deleteUser(unauthorizedUser);
  } catch {
    await signOut(auth);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [loading, setLoading] = useState<boolean>(() => configured && hasPersistedAuthUser());
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const unsubscribeRef = useRef<Unsubscribe | null>(null);

  async function attachAuthListener(auth: Auth): Promise<void> {
    if (unsubscribeRef.current) {
      return;
    }
    const { onAuthStateChanged } = await import('firebase/auth');
    if (unsubscribeRef.current) {
      return;
    }
    unsubscribeRef.current = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !isAuthorizedAdminUser(nextUser)) {
        await rejectUnauthorizedUser(auth, nextUser);
        setUser(null);
        setAuthError(DENIED_MESSAGE);
        setLoading(false);
        return;
      }
      setUser(nextUser);
      setLoading(false);
    });
  }

  useEffect(() => {
    if (!configured || !hasPersistedAuthUser()) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    void (async () => {
      const auth = await getFirebaseAuth();
      if (!auth || cancelled) {
        if (!cancelled) {
          setLoading(false);
        }
        return;
      }
      await attachAuthListener(auth);
      if (cancelled && unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [configured]);

  async function signInWithGoogle() {
    const auth = await getFirebaseAuth();
    if (!auth) {
      setAuthError('Firebase configuration is not set in this environment.');
      return;
    }

    await attachAuthListener(auth);
    const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');

    setAuthError(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      hd: ADMIN_HOSTED_DOMAIN,
      login_hint: ADMIN_EMAIL,
      prompt: 'select_account'
    });

    try {
      const credential = await signInWithPopup(auth, provider);
      if (!isAuthorizedAdminUser(credential.user)) {
        await rejectUnauthorizedUser(auth, credential.user);
        setUser(null);
        setAuthError(DENIED_MESSAGE);
        return;
      }
      setUser(credential.user);
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String(err.code) : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing authentication.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'This domain is not listed in Firebase Authentication > Settings > Authorized domains.'
        );
      } else if (
        code === 'auth/admin-restricted-operation' ||
        code === 'auth/access-denied'
      ) {
        setAuthError(DENIED_MESSAGE);
      } else {
        setAuthError(err instanceof Error ? err.message : 'Unable to complete Google sign-in.');
      }
    }
  }

  async function signOutAdmin() {
    const auth = await getFirebaseAuth();
    if (!auth) return;
    const { signOut } = await import('firebase/auth');
    await signOut(auth);
    setUser(null);
    setAuthError(null);
  }

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        user,
        isAdmin: isAuthorizedAdminUser(user),
        authError,
        signInWithGoogle,
        signOutAdmin,
        clearAuthError: () => setAuthError(null)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
