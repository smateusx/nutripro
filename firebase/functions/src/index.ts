import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

initializeApp();
const db = getFirestore();

function inviteCode(length = 6): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export const createPatientInvite = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Login necessário');
  const { patientId, patientName } = request.data as {
    patientId?: string;
    patientName?: string;
  };
  if (!patientId || !patientName) {
    throw new HttpsError('invalid-argument', 'patientId e patientName são obrigatórios');
  }

  const patientSnap = await db.collection('patients').doc(patientId).get();
  if (!patientSnap.exists || patientSnap.data()?.nutritionistId !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'Paciente inválido');
  }

  const code = inviteCode();
  const invite = {
    code,
    patientId,
    nutritionistId: request.auth.uid,
    patientName,
    status: 'pending',
    createdAt: new Date().toISOString(),
    acceptedAt: null,
    acceptedByUid: null,
  };
  await db.collection('invites').doc(code).set(invite);
  return invite;
});

export const acceptPatientInvite = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Login necessário');
  const { code, name } = request.data as { code?: string; name?: string };
  if (!code) throw new HttpsError('invalid-argument', 'code é obrigatório');

  const ref = db.collection('invites').doc(code.toUpperCase());
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError('not-found', 'Convite inválido');
  const invite = snap.data()!;
  if (invite.status !== 'pending') {
    throw new HttpsError('failed-precondition', 'Convite já utilizado');
  }

  const uid = request.auth.uid;
  const email = request.auth.token.email || '';
  const now = new Date().toISOString();

  await ref.update({
    status: 'accepted',
    acceptedAt: now,
    acceptedByUid: uid,
  });

  await db.collection('patients').doc(invite.patientId).update({
    patientUserId: uid,
    updatedAt: now,
  });

  await db
    .collection('users')
    .doc(uid)
    .set(
      {
        uid,
        email,
        name: name || invite.patientName,
        role: 'patient',
        createdAt: now,
        updatedAt: now,
      },
      { merge: true },
    );

  return { ok: true, patientId: invite.patientId };
});

export const seedFoods = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Login necessário');
  const existing = await db.collection('foods').where('source', '==', 'seed').limit(1).get();
  if (!existing.empty) return { seeded: false, reason: 'already-seeded' };

  // Minimal seed to avoid huge payload; full seed is also available client-side from @nutripro/shared
  const basics = [
    {
      name: 'Arroz branco cozido',
      category: 'Cereais',
      servingLabel: '1 colher de sopa (25g)',
      servingGrams: 25,
      nutrientsPer100g: { kcal: 128, protein: 2.5, carbs: 28.1, fat: 0.2, fiber: 1.6 },
      source: 'seed',
      nutritionistId: null,
    },
    {
      name: 'Peito de frango grelhado',
      category: 'Carnes',
      servingLabel: '1 filé (120g)',
      servingGrams: 120,
      nutrientsPer100g: { kcal: 159, protein: 32, carbs: 0, fat: 2.5, fiber: 0 },
      source: 'seed',
      nutritionistId: null,
    },
  ];

  const batch = db.batch();
  basics.forEach((food) => {
    const ref = db.collection('foods').doc();
    batch.set(ref, { ...food, createdAt: FieldValue.serverTimestamp() });
  });
  await batch.commit();
  return { seeded: true, count: basics.length };
});
