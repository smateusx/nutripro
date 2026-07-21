import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { BodyMeasurement } from '@nutripro/shared';
import { bmiClassification, calcBmi } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import { createMeasurement, listMeasurements } from '../lib/api';
import { colors } from '../theme';

export function ProfileScreen() {
  const { profile, patient, user, logout } = useAuth();
  const [measures, setMeasures] = useState<BodyMeasurement[]>([]);
  const [weight, setWeight] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const load = useCallback(async () => {
    if (!patient) return;
    setLoading(true);
    try {
      setMeasures(await listMeasurements(patient.id, patient.nutritionistId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar medidas');
    } finally {
      setLoading(false);
    }
  }, [patient]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const latest = measures[0];
  const lastHeight =
    measures.find((m) => m.heightCm != null && m.heightCm > 0)?.heightCm ?? null;
  const bmi = calcBmi(latest?.weightKg, latest?.heightCm ?? lastHeight);

  async function onSaveWeight() {
    if (!user || !patient) return;
    const weightKg = Number(weight.replace(',', '.'));
    if (!(weightKg > 0)) {
      setError('Informe um peso válido.');
      return;
    }
    setBusy(true);
    setError('');
    setOk('');
    try {
      await createMeasurement({
        patientId: patient.id,
        nutritionistId: patient.nutritionistId,
        patientUserId: user.uid,
        date: new Date().toISOString().slice(0, 10),
        weightKg,
        heightCm: lastHeight,
        waistCm: null,
        hipCm: null,
        bodyFatPct: null,
        notes: 'Registro pelo app',
        recordedBy: 'patient',
      });
      setWeight('');
      setOk('Peso registrado. Seu nutri vê na ficha.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar peso');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 20 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <Text style={styles.title}>Perfil</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Nome</Text>
        <Text style={styles.value}>{profile?.name || patient?.name || '—'}</Text>
        <Text style={styles.label}>E-mail</Text>
        <Text style={styles.value}>{profile?.email || '—'}</Text>
        <Text style={styles.label}>Nutricionista</Text>
        <Text style={styles.value}>
          {patient ? `Vinculado · paciente ${patient.name}` : 'Sem vínculo'}
        </Text>
      </View>

      {patient ? (
        <View style={styles.card}>
          <Text style={styles.section}>Meu peso</Text>
          {latest?.weightKg != null ? (
            <Text style={styles.highlight}>
              {latest.weightKg} kg
              {bmi != null ? ` · IMC ${bmi} (${bmiClassification(bmi)})` : ''}
            </Text>
          ) : (
            <Text style={styles.muted}>Ainda sem registro.</Text>
          )}
          <TextInput
            style={styles.input}
            placeholder="Peso atual (kg)"
            placeholderTextColor={colors.muted}
            keyboardType="decimal-pad"
            value={weight}
            onChangeText={setWeight}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {ok ? <Text style={styles.ok}>{ok}</Text> : null}
          <Pressable style={styles.primaryBtn} onPress={onSaveWeight} disabled={busy}>
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryText}>Registrar peso</Text>
            )}
          </Pressable>

          {measures.length > 0 ? (
            <View style={{ marginTop: 16 }}>
              <Text style={styles.label}>Histórico recente</Text>
              {measures.slice(0, 8).map((m) => (
                <Text key={m.id} style={styles.historyLine}>
                  {m.date} · {m.weightKg != null ? `${m.weightKg} kg` : '—'}
                  {m.recordedBy === 'patient' ? ' (app)' : ''}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      <Pressable style={styles.button} onPress={logout}>
        <Text style={styles.buttonText}>Sair</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  title: { fontSize: 28, fontWeight: '700', color: colors.green900, marginBottom: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  label: { color: colors.muted, fontSize: 12, marginTop: 8 },
  value: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  section: { fontSize: 18, fontWeight: '700', color: colors.green900, marginBottom: 8 },
  highlight: { fontSize: 20, fontWeight: '700', color: colors.green700, marginBottom: 12 },
  muted: { color: colors.muted, marginBottom: 12 },
  input: {
    backgroundColor: colors.cream,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(20,32,26,0.1)',
    color: colors.ink,
  },
  primaryBtn: {
    backgroundColor: colors.green700,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: { color: '#fff', fontWeight: '700' },
  historyLine: { color: colors.ink, marginTop: 6 },
  error: { color: '#b42318', marginBottom: 8 },
  ok: { color: colors.green700, marginBottom: 8 },
  button: {
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(20,32,26,0.12)',
    marginBottom: 40,
  },
  buttonText: { color: colors.green900, fontWeight: '700' },
});
