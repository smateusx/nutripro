import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  addDoc,
  updateDoc,
  setDoc,
  limit,
} from 'firebase/firestore';
import type { AppUser, BodyMeasurement, Invite, MealLog, Patient, Prescription } from '@nutripro/shared';
import { db } from './firebase';

function nowIso() {
  return new Date().toISOString();
}

function clean<T extends Record<string, unknown>>(data: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
}

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as AppUser) : null;
}

export async function upsertPatientProfile(user: AppUser) {
  await setDoc(doc(db, 'users', user.uid), clean({ ...user }), { merge: true });
}

export async function acceptInvite(code: string, uid: string, email: string, name: string) {
  const normalized = code.trim().toUpperCase();
  if (!normalized) throw new Error('Informe o código do convite.');

  const inviteRef = doc(db, 'invites', normalized);
  const snap = await getDoc(inviteRef);
  if (!snap.exists()) {
    throw new Error('Convite inválido. Confira o código ou gere um novo no painel.');
  }
  const invite = snap.data() as Invite;
  if (invite.status !== 'pending') {
    throw new Error('Este convite já foi usado. Peça um novo código ao nutricionista.');
  }

  const profile: AppUser = {
    uid,
    email,
    name: name || invite.patientName,
    role: 'patient',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  await upsertPatientProfile(profile);

  await updateDoc(inviteRef, {
    status: 'accepted',
    acceptedAt: nowIso(),
    acceptedByUid: uid,
  });

  await updateDoc(doc(db, 'patients', invite.patientId), {
    patientUserId: uid,
    updatedAt: nowIso(),
  });

  return { invite, profile };
}

export async function getPatientForUser(uid: string): Promise<Patient | null> {
  const q = query(collection(db, 'patients'), where('patientUserId', '==', uid), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0]!;
  return { id: d.id, ...d.data() } as Patient;
}

export async function getActivePrescription(patient: Patient): Promise<Prescription | null> {
  // 1) Documento direto (funciona com rules de get)
  if (patient.activePrescriptionId) {
    const snap = await getDoc(doc(db, 'prescriptions', patient.activePrescriptionId));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as Prescription;
    }
  }

  // 2) Query por patientUserId denormalizado (compatível com rules de list)
  if (patient.patientUserId) {
    const q = query(
      collection(db, 'prescriptions'),
      where('patientUserId', '==', patient.patientUserId),
      limit(20),
    );
    const snap = await getDocs(q);
    const active = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Prescription)
      .find((p) => p.patientId === patient.id && p.status === 'active');
    if (active) return active;
  }

  return null;
}

export async function listMealLogs(patientId: string, patientUserId: string): Promise<MealLog[]> {
  const q = query(
    collection(db, 'mealLogs'),
    where('patientUserId', '==', patientUserId),
    limit(40),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as MealLog)
    .filter((log) => log.patientId === patientId)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 30);
}

export async function createMealLog(
  data: Omit<MealLog, 'id' | 'createdAt'>,
): Promise<string> {
  const payload = clean({ ...data });
  // Firestore doc limit ~1MB — fotos vão comprimidas em data URL (sem Storage)
  const photo = typeof payload.photoUrl === 'string' ? payload.photoUrl : '';
  if (photo.length > 700_000) {
    throw new Error('Foto muito grande. Escolha outra ou recorte mais de perto.');
  }
  const refDoc = await addDoc(collection(db, 'mealLogs'), {
    ...payload,
    createdAt: nowIso(),
  });
  return refDoc.id;
}

export async function listMeasurements(
  patientId: string,
  nutritionistId: string,
): Promise<BodyMeasurement[]> {
  const q = query(
    collection(db, 'measurements'),
    where('nutritionistId', '==', nutritionistId),
    limit(60),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as BodyMeasurement)
    .filter((m) => m.patientId === patientId)
    .sort(
      (a, b) =>
        (b.date || '').localeCompare(a.date || '') ||
        (b.createdAt || '').localeCompare(a.createdAt || ''),
    )
    .slice(0, 30);
}

export async function createMeasurement(
  data: Omit<BodyMeasurement, 'id' | 'createdAt'>,
): Promise<string> {
  const refDoc = await addDoc(collection(db, 'measurements'), {
    ...clean({ ...data }),
    createdAt: nowIso(),
  });
  return refDoc.id;
}
