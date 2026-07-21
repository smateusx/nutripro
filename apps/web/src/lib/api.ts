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
  addDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import type {
  Anamnesis,
  AppUser,
  Appointment,
  AppointmentStatus,
  BodyMeasurement,
  DietTemplate,
  Invite,
  MealLog,
  Patient,
  Payment,
  PaymentStatus,
  Prescription,
  FoodItem,
} from '@nutripro/shared';
import { SEED_FOODS, generateInviteCode } from '@nutripro/shared';
import { db } from './firebase';

function nowIso() {
  return new Date().toISOString();
}

/** Firestore rejects `undefined`; omit those keys (use null when intentional empty). */
function clean(data: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
}

// Firestore UpdateData is stricter than our cleaned plain objects
function asData(data: Record<string, unknown>) {
  return data as { [key: string]: string | number | boolean | null | object };
}

export async function upsertUserProfile(user: AppUser) {
  await setDoc(doc(db, 'users', user.uid), asData(clean({ ...user })), {
    merge: true,
  });
}

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as AppUser) : null;
}

export async function listPatients(nutritionistId: string): Promise<Patient[]> {
  // Sem orderBy no servidor enquanto o índice composto termina de construir
  const q = query(collection(db, 'patients'), where('nutritionistId', '==', nutritionistId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as Patient)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function getPatient(id: string): Promise<Patient | null> {
  const snap = await getDoc(doc(db, 'patients', id));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Patient) : null;
}

export async function createPatient(
  nutritionistId: string,
  data: Omit<Patient, 'id' | 'nutritionistId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const ref = await addDoc(
    collection(db, 'patients'),
    asData(
      clean({
        ...data,
        nutritionistId,
        patientUserId: null,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }),
    ),
  );
  return ref.id;
}

export async function updatePatient(id: string, data: Partial<Patient>) {
  await updateDoc(doc(db, 'patients', id), asData(clean({ ...data, updatedAt: nowIso() })));
}

export async function deletePatient(id: string) {
  await deleteDoc(doc(db, 'patients', id));
}

export async function getAnamnesisByPatient(
  patientId: string,
  nutritionistId: string,
): Promise<Anamnesis | null> {
  // Filtra por nutritionistId (bate com as rules) e depois pelo paciente no cliente
  const q = query(collection(db, 'anamneses'), where('nutritionistId', '==', nutritionistId));
  const snap = await getDocs(q);
  const d = snap.docs.find((docSnap) => docSnap.data().patientId === patientId);
  if (!d) return null;
  return { id: d.id, ...d.data() } as Anamnesis;
}

export async function saveAnamnesis(
  nutritionistId: string,
  patientId: string,
  data: Partial<Anamnesis>,
  existingId?: string,
): Promise<string> {
  if (existingId) {
    await updateDoc(
      doc(db, 'anamneses', existingId),
      asData(clean({ ...data, updatedAt: nowIso() })),
    );
    return existingId;
  }
  const ref = await addDoc(
    collection(db, 'anamneses'),
    asData(
      clean({
        patientId,
        nutritionistId,
        ...data,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }),
    ),
  );
  return ref.id;
}

export async function listPrescriptions(
  patientId: string,
  nutritionistId: string,
): Promise<Prescription[]> {
  const q = query(collection(db, 'prescriptions'), where('nutritionistId', '==', nutritionistId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as Prescription)
    .filter((p) => p.patientId === patientId)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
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
    await updateDoc(
      doc(db, 'prescriptions', id),
      asData(clean({ ...rest, updatedAt: nowIso() })),
    );
    return id;
  }
  const ref = await addDoc(
    collection(db, 'prescriptions'),
    asData(
      clean({
        ...rest,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }),
    ),
  );
  return ref.id;
}

export async function activatePrescription(
  prescriptionId: string,
  patientId: string,
  nutritionistId: string,
) {
  const patientSnap = await getDoc(doc(db, 'patients', patientId));
  const patientUserId = patientSnap.exists()
    ? ((patientSnap.data().patientUserId as string | null | undefined) ?? null)
    : null;

  const existing = await listPrescriptions(patientId, nutritionistId);
  await Promise.all(
    existing
      .filter((p) => p.status === 'active' && p.id !== prescriptionId)
      .map((p) =>
        updateDoc(doc(db, 'prescriptions', p.id), {
          status: 'draft',
          updatedAt: nowIso(),
        }),
      ),
  );
  await updateDoc(doc(db, 'prescriptions', prescriptionId), {
    status: 'active',
    nutritionistId,
    patientUserId,
    updatedAt: nowIso(),
  });
  await updateDoc(doc(db, 'patients', patientId), {
    activePrescriptionId: prescriptionId,
    updatedAt: nowIso(),
  });
}

export async function duplicatePrescription(
  sourceId: string,
  nutritionistId: string,
  patientId?: string,
): Promise<string> {
  const source = await getPrescription(sourceId);
  if (!source) throw new Error('Prescrição não encontrada.');
  if (source.nutritionistId !== nutritionistId) {
    throw new Error('Sem permissão para duplicar esta prescrição.');
  }
  const targetPatientId = patientId || source.patientId;
  return savePrescription({
    patientId: targetPatientId,
    nutritionistId,
    patientUserId: null,
    title: `${source.title} (cópia)`,
    status: 'draft',
    meals: source.meals || [],
    notes: source.notes || '',
    totals: source.totals,
  });
}

export async function listDietTemplates(nutritionistId: string): Promise<DietTemplate[]> {
  const q = query(collection(db, 'dietTemplates'), where('nutritionistId', '==', nutritionistId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as DietTemplate)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function saveDietTemplate(
  data: Omit<DietTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<string> {
  const now = nowIso();
  const { id, ...rest } = data;
  if (id) {
    await updateDoc(doc(db, 'dietTemplates', id), asData(clean({ ...rest, updatedAt: now })));
    return id;
  }
  const ref = await addDoc(
    collection(db, 'dietTemplates'),
    asData(clean({ ...rest, createdAt: now, updatedAt: now })),
  );
  return ref.id;
}

export async function deleteDietTemplate(id: string) {
  await deleteDoc(doc(db, 'dietTemplates', id));
}

export async function createPrescriptionFromTemplate(
  templateId: string,
  patientId: string,
  nutritionistId: string,
): Promise<string> {
  const snap = await getDoc(doc(db, 'dietTemplates', templateId));
  if (!snap.exists()) throw new Error('Modelo não encontrado.');
  const tpl = snap.data() as DietTemplate;
  if (tpl.nutritionistId !== nutritionistId) {
    throw new Error('Sem permissão para usar este modelo.');
  }
  return savePrescription({
    patientId,
    nutritionistId,
    patientUserId: null,
    title: tpl.title,
    status: 'draft',
    meals: tpl.meals || [],
    notes: tpl.notes || '',
    totals: tpl.totals,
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

export async function createCustomFood(
  nutritionistId: string,
  data: {
    name: string;
    category?: string;
    servingLabel?: string;
    servingGrams?: number;
    nutrientsPer100g: FoodItem['nutrientsPer100g'];
  },
): Promise<FoodItem> {
  const payload = {
    name: data.name.trim(),
    category: data.category?.trim() || 'Personalizado',
    servingLabel: data.servingLabel?.trim() || '100 g',
    servingGrams: data.servingGrams || 100,
    nutrientsPer100g: data.nutrientsPer100g,
    source: 'custom' as const,
    nutritionistId,
  };
  const ref = await addDoc(collection(db, 'foods'), asData(clean({ ...payload })));
  return { id: ref.id, ...payload };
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

  // Garante que o app do paciente consiga achar a dieta ativa por ID
  try {
    const rxs = await listPrescriptions(patientId, nutritionistId);
    const active = rxs.find((p) => p.status === 'active');
    if (active) {
      const patientSnap = await getDoc(doc(db, 'patients', patientId));
      const patientUserId = patientSnap.exists()
        ? ((patientSnap.data().patientUserId as string | null | undefined) ?? null)
        : null;
      await updateDoc(doc(db, 'patients', patientId), {
        activePrescriptionId: active.id,
        updatedAt: nowIso(),
      });
      await updateDoc(doc(db, 'prescriptions', active.id), {
        patientUserId,
        updatedAt: nowIso(),
      });
    }
  } catch {
    // não bloqueia o convite
  }

  return invite;
}

export async function getInvite(code: string): Promise<Invite | null> {
  const snap = await getDoc(doc(db, 'invites', code.toUpperCase()));
  return snap.exists() ? (snap.data() as Invite) : null;
}

export async function listMealLogsForPatient(
  patientId: string,
  nutritionistId: string,
): Promise<MealLog[]> {
  const q = query(
    collection(db, 'mealLogs'),
    where('nutritionistId', '==', nutritionistId),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as MealLog)
    .filter((log) => log.patientId === patientId)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 40);
}

export async function listAppointments(nutritionistId: string): Promise<Appointment[]> {
  const q = query(collection(db, 'appointments'), where('nutritionistId', '==', nutritionistId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as Appointment)
    .sort((a, b) => (a.startsAt || '').localeCompare(b.startsAt || ''));
}

export async function createAppointment(
  data: Omit<Appointment, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const now = nowIso();
  const ref = await addDoc(
    collection(db, 'appointments'),
    asData(clean({ ...data, createdAt: now, updatedAt: now })),
  );
  return ref.id;
}

export async function updateAppointmentStatus(id: string, status: AppointmentStatus) {
  await updateDoc(doc(db, 'appointments', id), {
    status,
    updatedAt: nowIso(),
  });
}

export async function deleteAppointment(id: string) {
  await deleteDoc(doc(db, 'appointments', id));
}

export async function listPayments(nutritionistId: string): Promise<Payment[]> {
  const q = query(collection(db, 'payments'), where('nutritionistId', '==', nutritionistId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as Payment)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function createPayment(
  data: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const now = nowIso();
  const ref = await addDoc(
    collection(db, 'payments'),
    asData(clean({ ...data, createdAt: now, updatedAt: now })),
  );
  return ref.id;
}

export async function updatePaymentStatus(id: string, status: PaymentStatus) {
  await updateDoc(doc(db, 'payments', id), {
    status,
    paidAt: status === 'paid' ? nowIso() : null,
    updatedAt: nowIso(),
  });
}

export async function deletePayment(id: string) {
  await deleteDoc(doc(db, 'payments', id));
}

export async function listMeasurements(
  patientId: string,
  nutritionistId: string,
): Promise<BodyMeasurement[]> {
  const q = query(collection(db, 'measurements'), where('nutritionistId', '==', nutritionistId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as BodyMeasurement)
    .filter((m) => m.patientId === patientId)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function createMeasurement(
  data: Omit<BodyMeasurement, 'id' | 'createdAt'>,
): Promise<string> {
  const ref = await addDoc(
    collection(db, 'measurements'),
    asData(clean({ ...data, createdAt: nowIso() })),
  );
  return ref.id;
}

export async function deleteMeasurement(id: string) {
  await deleteDoc(doc(db, 'measurements', id));
}

export { serverTimestamp, Timestamp };
