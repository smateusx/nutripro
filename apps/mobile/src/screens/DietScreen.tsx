import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { Prescription } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import { getActivePrescription } from '../lib/api';
import { colors } from '../theme';

export function DietScreen() {
  const { patient, logout } = useAuth();
  const [rx, setRx] = useState<Prescription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!patient) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const active = await getActivePrescription(patient.id);
      setRx(active);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dieta');
    } finally {
      setLoading(false);
    }
  }, [patient]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!patient) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Sem vínculo</Text>
        <Text style={styles.muted}>Peça um novo código ao nutricionista.</Text>
        <Pressable onPress={logout}>
          <Text style={styles.link}>Sair</Text>
        </Pressable>
      </View>
    );
  }

  if (loading && !rx) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.green700} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <Text style={styles.brand}>NutriPro</Text>
      <Text style={styles.title}>{rx?.title || 'Plano alimentar'}</Text>
      <Text style={styles.muted}>Olá, {patient.name}</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {rx ? (
        <>
          <View style={styles.macros}>
            <Macro label="kcal" value={String(rx.totals.kcal)} />
            <Macro label="Prot" value={`${rx.totals.protein}g`} />
            <Macro label="Carb" value={`${rx.totals.carbs}g`} />
            <Macro label="Gord" value={`${rx.totals.fat}g`} />
          </View>
          {rx.notes ? <Text style={styles.notes}>{rx.notes}</Text> : null}
          {rx.meals.map((meal) => (
            <View key={meal.id} style={styles.meal}>
              <View style={styles.mealHead}>
                <Text style={styles.mealName}>{meal.name}</Text>
                <Text style={styles.muted}>{meal.time}</Text>
              </View>
              {meal.items.length === 0 ? (
                <Text style={styles.muted}>Sem itens</Text>
              ) : (
                meal.items.map((item, idx) => (
                  <Text key={`${item.foodId}-${idx}`} style={styles.item}>
                    • {item.foodName} — {item.quantityGrams}g ({item.nutrients.kcal} kcal)
                  </Text>
                ))
              )}
            </View>
          ))}
        </>
      ) : (
        <Text style={styles.muted}>Nenhum plano ativo ainda.</Text>
      )}
    </ScrollView>
  );
}

function Macro({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.macro}>
      <Text style={styles.macroValue}>{value}</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream, padding: 24 },
  brand: { color: colors.green700, fontWeight: '700', marginBottom: 4 },
  title: { fontSize: 28, fontWeight: '700', color: colors.green900, marginBottom: 4 },
  muted: { color: colors.muted, marginBottom: 8 },
  notes: { backgroundColor: colors.green100, padding: 12, borderRadius: 12, marginVertical: 12, color: colors.ink },
  macros: { flexDirection: 'row', gap: 8, marginTop: 16, marginBottom: 8 },
  macro: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  macroValue: { fontWeight: '700', color: colors.green900 },
  macroLabel: { fontSize: 12, color: colors.muted },
  meal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
  },
  mealHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  mealName: { fontWeight: '700', color: colors.green900, fontSize: 16 },
  item: { color: colors.ink, marginBottom: 4, lineHeight: 20 },
  error: { color: '#b42318', marginVertical: 8 },
  link: { color: colors.green700, fontWeight: '600', marginTop: 12 },
});
