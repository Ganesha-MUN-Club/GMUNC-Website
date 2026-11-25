import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User
} from 'firebase/auth';
import {
  ADMIN_EMAIL,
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [loading, setLoading] = useState<boolean>(configured);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !isAuthorizedAdminUser(nextUser)) {
        await signOut(auth);
        setUser(null);
        setAuthError(DENIED_MESSAGE);
        setLoading(false);
        return;
      }
      setUser(nextUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  async function signInWithGoogle() {
    const auth = getFirebaseAuth();
    if (!auth) {
      setAuthError('Firebase configuration is not set in this environment.');
      return;
    }

    setAuthError(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: 'select_account',
      login_hint: ADMIN_EMAIL
    });

    try {
      const credential = await signInWithPopup(auth, provider);
      if (!isAuthorizedAdminUser(credential.user)) {
        await signOut(auth);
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
      } else {
        setAuthError(err instanceof Error ? err.message : 'Unable to complete Google sign-in.');
      }
    }
  }

  async function signOutAdmin() {
    const auth = getFirebaseAuth();
    if (!auth) return;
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
