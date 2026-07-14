import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  addDoc,
  updateDoc,
  setDoc,
  limit,
} from 'firebase/firestore';
import type { AppUser, Invite, MealLog, Patient, Prescription } from '@nutripro/shared';
import { db } from './firebase';

function nowIso() {
  return new Date().toISOString();
}

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as AppUser) : null;
}

export async function upsertPatientProfile(user: AppUser) {
  await setDoc(doc(db, 'users', user.uid), user, { merge: true });
}

export async function acceptInvite(code: string, uid: string, email: string, name: string) {
  const inviteRef = doc(db, 'invites', code.toUpperCase());
  const snap = await getDoc(inviteRef);
  if (!snap.exists()) throw new Error('Convite inválido');
  const invite = snap.data() as Invite;
  if (invite.status !== 'pending') throw new Error('Convite já utilizado');

  await updateDoc(inviteRef, {
    status: 'accepted',
    acceptedAt: nowIso(),
    acceptedByUid: uid,
  });

  await updateDoc(doc(db, 'patients', invite.patientId), {
    patientUserId: uid,
    updatedAt: nowIso(),
  });

  const profile: AppUser = {
    uid,
    email,
    name: name || invite.patientName,
    role: 'patient',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  await upsertPatientProfile(profile);
  return { invite, profile };
}

export async function getPatientForUser(uid: string): Promise<Patient | null> {
  const q = query(collection(db, 'patients'), where('patientUserId', '==', uid), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0]!;
  return { id: d.id, ...d.data() } as Patient;
}

export async function getActivePrescription(patientId: string): Promise<Prescription | null> {
  const q = query(
    collection(db, 'prescriptions'),
    where('patientId', '==', patientId),
    where('status', '==', 'active'),
    limit(1),
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0]!;
  return { id: d.id, ...d.data() } as Prescription;
}

export async function listMealLogs(patientId: string): Promise<MealLog[]> {
  const q = query(
    collection(db, 'mealLogs'),
    where('patientId', '==', patientId),
    orderBy('createdAt', 'desc'),
    limit(30),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MealLog);
}

export async function createMealLog(
  data: Omit<MealLog, 'id' | 'createdAt'>,
): Promise<string> {
  const ref = await addDoc(collection(db, 'mealLogs'), {
    ...data,
    createdAt: nowIso(),
  });
  return ref.id;
}
