import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import type { AppUser } from '@nutripro/shared';
import { auth, isFirebaseConfigured } from './firebase';
import { getUserProfile, upsertUserProfile } from './api';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

async function ensureNutritionistProfile(user: User, extras?: { crn?: string; name?: string }) {
  const existing = await getUserProfile(user.uid);
  if (existing) {
    if (extras?.crn && !existing.crn) {
      const merged = {
        ...existing,
        crn: extras.crn,
        updatedAt: new Date().toISOString(),
      };
      await upsertUserProfile(merged);
      return merged;
    }
    return existing;
  }
  const now = new Date().toISOString();
  const profile: AppUser = {
    uid: user.uid,
    email: user.email || '',
    name: extras?.name || user.displayName || 'Nutricionista',
    role: 'nutritionist',
    crn: extras?.crn || undefined,
    brandColor: '#1B6B4A',
    createdAt: now,
    updatedAt: now,
  };
  await upsertUserProfile(profile);
  return profile;
}

interface AuthContextValue {
  user: User | null;
  profile: AppUser | null;
  loading: boolean;
  configured: boolean;
  emailVerified: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (name: string, email: string, password: string, crn?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      return;
    }
    const p = await getUserProfile(auth.currentUser.uid);
    setProfile(p);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    setUser(auth.currentUser);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const p = await ensureNutritionistProfile(u);
          setProfile(p);
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (!cred.user.emailVerified) {
      // mantém sessão para permitir reenvio / checagem, mas a rota protegida bloqueia o app
      return;
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await ensureNutritionistProfile(cred.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string, crn?: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    await sendEmailVerification(cred.user);
    const profile = await ensureNutritionistProfile(cred.user, {
      name: name.trim(),
      crn: crn?.trim() || undefined,
    });
    setProfile(profile);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Faça login novamente para reenviar o email.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      configured: isFirebaseConfigured,
      emailVerified: Boolean(user?.emailVerified),
      login,
      loginWithGoogle,
      register,
      resetPassword,
      resendVerification,
      refreshUser,
      logout,
      refreshProfile,
    }),
    [
      user,
      profile,
      loading,
      login,
      loginWithGoogle,
      register,
      resetPassword,
      resendVerification,
      refreshUser,
      logout,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
