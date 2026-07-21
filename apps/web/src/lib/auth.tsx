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
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import type { AppUser } from '@nutripro/shared';
import { auth, isFirebaseConfigured } from './firebase';
import { getUserProfile, upsertUserProfile } from './api';

interface AuthContextValue {
  user: User | null;
  profile: AppUser | null;
  loading: boolean;
  configured: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, crn?: string) => Promise<void>;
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

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          let p = await getUserProfile(u.uid);
          if (!p) {
            const now = new Date().toISOString();
            p = {
              uid: u.uid,
              email: u.email || '',
              name: u.displayName || 'Nutricionista',
              role: 'nutritionist',
              brandColor: '#1B6B4A',
              createdAt: now,
              updatedAt: now,
            };
            await upsertUserProfile(p);
          }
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
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string, crn?: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    const now = new Date().toISOString();
    const appUser: AppUser = {
      uid: cred.user.uid,
      email,
      name,
      role: 'nutritionist',
      crn: crn || undefined,
      brandColor: '#1B6B4A',
      createdAt: now,
      updatedAt: now,
    };
    await upsertUserProfile(appUser);
    setProfile(appUser);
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
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, profile, loading, login, register, logout, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
