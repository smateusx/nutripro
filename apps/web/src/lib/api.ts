import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  addDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import type {
  Anamnesis,
  AppUser,
  Invite,
  Patient,
  Prescription,
  FoodItem,
} from '@nutripro/shared';
import { SEED_FOODS, generateInviteCode } from '@nutripro/shared';
import { db } from './firebase';

function nowIso() {
  return new Date().toISOString();
}

export async function upsertUserProfile(user: AppUser) {
  await setDoc(doc(db, 'users', user.uid), user, { merge: true });
}

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as AppUser) : null;
}

export async function listPatients(nutritionistId: string): Promise<Patient[]> {
  const q = query(
    collection(db, 'patients'),
    where('nutritionistId', '==', nutritionistId),
    orderBy('updatedAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Patient);
}

export async function getPatient(id: string): Promise<Patient | null> {
  const snap = await getDoc(doc(db, 'patients', id));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Patient) : null;
}

export async function createPatient(
  nutritionistId: string,
  data: Omit<Patient, 'id' | 'nutritionistId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const ref = await addDoc(collection(db, 'patients'), {
    ...data,
    nutritionistId,
    patientUserId: null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  return ref.id;
}

export async function updatePatient(id: string, data: Partial<Patient>) {
  await updateDoc(doc(db, 'patients', id), { ...data, updatedAt: nowIso() });
}

export async function deletePatient(id: string) {
  await deleteDoc(doc(db, 'patients', id));
}

export async function getAnamnesisByPatient(patientId: string): Promise<Anamnesis | null> {
  const q = query(collection(db, 'anamneses'), where('patientId', '==', patientId));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0]!;
  return { id: d.id, ...d.data() } as Anamnesis;
}

export async function saveAnamnesis(
  nutritionistId: string,
  patientId: string,
  data: Partial<Anamnesis>,
  existingId?: string,
): Promise<string> {
  if (existingId) {
    await updateDoc(doc(db, 'anamneses', existingId), { ...data, updatedAt: nowIso() });
    return existingId;
  }
  const ref = await addDoc(collection(db, 'anamneses'), {
    patientId,
    nutritionistId,
    ...data,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  return ref.id;
}

export async function listPrescriptions(patientId: string): Promise<Prescription[]> {
  const q = query(
    collection(db, 'prescriptions'),
    where('patientId', '==', patientId),
    orderBy('updatedAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Prescription);
}

export async function getPrescription(id: string): Promise<Prescription | null> {
  const snap = await getDoc(doc(db, 'prescriptions', id));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Prescription) : null;
}

export async function savePrescription(
  data: Omit<Prescription, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<string> {
  const { id, ...rest } = data;
  if (id) {
    await updateDoc(doc(db, 'prescriptions', id), { ...rest, updatedAt: nowIso() });
    return id;
  }
  const ref = await addDoc(collection(db, 'prescriptions'), {
    ...rest,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  return ref.id;
}

export async function activatePrescription(
  prescriptionId: string,
  patientId: string,
  nutritionistId: string,
) {
  const existing = await listPrescriptions(patientId);
  await Promise.all(
    existing
      .filter((p) => p.status === 'active' && p.id !== prescriptionId)
      .map((p) => updateDoc(doc(db, 'prescriptions', p.id), { status: 'draft', updatedAt: nowIso() })),
  );
  await updateDoc(doc(db, 'prescriptions', prescriptionId), {
    status: 'active',
    nutritionistId,
    updatedAt: nowIso(),
  });
}

export async function listFoods(nutritionistId: string): Promise<FoodItem[]> {
  const seedQ = query(collection(db, 'foods'), where('source', '==', 'seed'));
  const customQ = query(
    collection(db, 'foods'),
    where('nutritionistId', '==', nutritionistId),
  );
  const [seedSnap, customSnap] = await Promise.all([getDocs(seedQ), getDocs(customQ)]);
  const foods = [
    ...seedSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as FoodItem),
    ...customSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as FoodItem),
  ];
  if (foods.length === 0) {
    return SEED_FOODS.map((f, i) => ({ ...f, id: `local-seed-${i}` }));
  }
  return foods.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export async function seedFoodsIfEmpty() {
  const snap = await getDocs(query(collection(db, 'foods'), where('source', '==', 'seed')));
  if (!snap.empty) return;
  await Promise.all(
    SEED_FOODS.map((food) =>
      addDoc(collection(db, 'foods'), {
        ...food,
        createdAt: nowIso(),
      }),
    ),
  );
}

export async function createInvite(
  nutritionistId: string,
  patientId: string,
  patientName: string,
): Promise<Invite> {
  const code = generateInviteCode();
  const invite: Invite = {
    code,
    patientId,
    nutritionistId,
    patientName,
    status: 'pending',
    createdAt: nowIso(),
    acceptedAt: null,
    acceptedByUid: null,
  };
  await setDoc(doc(db, 'invites', code), invite);
  return invite;
}

export async function getInvite(code: string): Promise<Invite | null> {
  const snap = await getDoc(doc(db, 'invites', code.toUpperCase()));
  return snap.exists() ? (snap.data() as Invite) : null;
}

export { serverTimestamp, Timestamp };
