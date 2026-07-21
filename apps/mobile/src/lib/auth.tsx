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

function friendlyAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
  const message = err instanceof Error ? err.message : 'Falha na autenticação';

  if (code.includes('email-already-in-use')) {
    return 'Este e-mail já tem conta. Use “Já tenho conta — entrar”, ou outro e-mail.';
  }
  if (code.includes('invalid-email')) return 'E-mail inválido.';
  if (code.includes('weak-password')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (code.includes('wrong-password') || code.includes('invalid-credential')) {
    return 'E-mail ou senha incorretos.';
  }
  if (code.includes('permission-denied') || message.includes('insufficient permissions')) {
    return 'Sem permissão no banco. Peça um novo convite ou tente de novo em alguns segundos.';
  }
  if (message.includes('Convite')) return message;
  return message;
}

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
        try {
          await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
          throw new Error(friendlyAuthError(err));
        }
      },
      registerWithInvite: async (code, name, email, password) => {
        if (!code.trim()) throw new Error('Informe o código do convite.');
        if (!name.trim()) throw new Error('Informe seu nome.');
        if (password.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
        try {
          const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
          const { profile: p } = await acceptInvite(
            code.trim(),
            cred.user.uid,
            email.trim(),
            name.trim(),
          );
          setProfile(p);
          await refreshPatient();
        } catch (err) {
          throw new Error(friendlyAuthError(err));
        }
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
