import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import type { AppUser, Patient } from '@nutripro/shared';
import { auth } from './firebase';
import { acceptInvite, getPatientForUser, getUserProfile } from './api';

interface AuthValue {
  user: User | null;
  profile: AppUser | null;
  patient: Patient | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  registerWithInvite: (
    code: string,
    name: string,
    email: string,
    password: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshPatient: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshPatient = async () => {
    if (!auth.currentUser) {
      setPatient(null);
      return;
    }
    const p = await getPatientForUser(auth.currentUser.uid);
    setPatient(p);
  };

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const [prof, pat] = await Promise.all([
            getUserProfile(u.uid),
            getPatientForUser(u.uid),
          ]);
          setProfile(prof);
          setPatient(pat);
        } catch {
          setProfile(null);
          setPatient(null);
        }
      } else {
        setProfile(null);
        setPatient(null);
      }
      setLoading(false);
    });
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      profile,
      patient,
      loading,
      login: async (email, password) => {
        await signInWithEmailAndPassword(auth, email, password);
      },
      registerWithInvite: async (code, name, email, password) => {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const { profile: p } = await acceptInvite(code, cred.user.uid, email, name);
        setProfile(p);
        await refreshPatient();
      },
      logout: async () => signOut(auth),
      refreshPatient,
    }),
    [user, profile, patient, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
