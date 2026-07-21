import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import type { MealLog } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import { createMealLog, listMealLogs } from '../lib/api';
import { colors } from '../theme';

/** Comprime e gera data URL — grava no Firestore (sem Firebase Storage). */
async function compressToDataUrl(uri: string): Promise<string> {
  let quality = 0.55;
  let width = 720;
  let dataUrl = '';

  for (let attempt = 0; attempt < 4; attempt++) {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width } }],
      {
        compress: quality,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      },
    );
    if (!result.base64) {
      throw new Error('Não foi possível processar a foto.');
    }
    dataUrl = `data:image/jpeg;base64,${result.base64}`;
    if (dataUrl.length <= 650_000) return dataUrl;
    quality -= 0.12;
    width = Math.round(width * 0.75);
  }

  throw new Error('Foto muito grande mesmo comprimida. Tente outra imagem.');
}

export function DiaryScreen() {
  const { user, patient } = useAuth();
  const [logs, setLogs] = useState<MealLog[]>([]);
  const [notes, setNotes] = useState('');
  const [mealName, setMealName] = useState('Refeição');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!patient || !user) return;
    setLoading(true);
    try {
      setLogs(await listMealLogs(patient.id, user.uid));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar diário');
    } finally {
      setLoading(false);
    }
  }, [patient, user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function pickPhoto() {
    setError('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Permissão da galeria necessária para anexar foto.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (result.canceled || !result.assets[0]?.uri) return;

    setBusy(true);
    try {
      const dataUrl = await compressToDataUrl(result.assets[0].uri);
      setPhotoPreview(result.assets[0].uri);
      setPhotoDataUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar foto');
      setPhotoPreview(null);
      setPhotoDataUrl(null);
    } finally {
      setBusy(false);
    }
  }

  function clearPhoto() {
    setPhotoPreview(null);
    setPhotoDataUrl(null);
  }

  async function onSave() {
    if (!user || !patient || !notes.trim()) return;
    setBusy(true);
    setError('');
    try {
      await createMealLog({
        patientId: patient.id,
        nutritionistId: patient.nutritionistId,
        patientUserId: user.uid,
        date: new Date().toISOString().slice(0, 10),
        mealName,
        notes: notes.trim(),
        photoUrl: photoDataUrl,
      });
      setNotes('');
      clearPhoto();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setBusy(false);
    }
  }

  if (!patient) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Vincule-se a um nutricionista para registrar o diário.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 20 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <Text style={styles.title}>Diário alimentar</Text>
      <Text style={styles.muted}>Registre o que comeu — seu nutri acompanha no painel.</Text>

      <TextInput
        style={styles.input}
        placeholder="Refeição (ex: Almoço)"
        placeholderTextColor={colors.muted}
        value={mealName}
        onChangeText={setMealName}
      />
      <TextInput
        style={[styles.input, styles.area]}
        placeholder="O que você comeu?"
        placeholderTextColor={colors.muted}
        multiline
        value={notes}
        onChangeText={setNotes}
      />

      {photoPreview ? (
        <View style={styles.previewWrap}>
          <Image source={{ uri: photoPreview }} style={styles.preview} />
          <Pressable onPress={clearPhoto}>
            <Text style={styles.link}>Remover foto</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable style={styles.secondaryBtn} onPress={pickPhoto} disabled={busy}>
          <Text style={styles.secondaryText}>Anexar foto</Text>
        </Pressable>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.button} onPress={onSave} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Registrar</Text>}
      </Pressable>

      <Text style={styles.section}>Últimos registros</Text>
      {logs.length === 0 ? (
        <Text style={styles.muted}>Nada ainda.</Text>
      ) : (
        logs.map((log) => (
          <View key={log.id} style={styles.card}>
            <Text style={styles.cardTitle}>
              {log.mealName || 'Refeição'} · {log.date}
            </Text>
            <Text style={styles.cardBody}>{log.notes}</Text>
            {log.photoUrl ? (
              <Image source={{ uri: log.photoUrl }} style={styles.logPhoto} />
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.cream },
  title: { fontSize: 28, fontWeight: '700', color: colors.green900 },
  muted: { color: colors.muted, marginBottom: 16, marginTop: 4 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(20,32,26,0.1)',
    color: colors.ink,
  },
  area: { minHeight: 100, textAlignVertical: 'top' },
  button: {
    backgroundColor: colors.green700,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 24,
  },
  buttonText: { color: '#fff', fontWeight: '700' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.green700,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  secondaryText: { color: colors.green700, fontWeight: '700' },
  previewWrap: { marginBottom: 12 },
  preview: { width: '100%', height: 180, borderRadius: 14, marginBottom: 8 },
  link: { color: colors.green700, fontWeight: '600' },
  section: { fontSize: 18, fontWeight: '700', color: colors.green900, marginBottom: 10 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  cardTitle: { fontWeight: '700', color: colors.green900, marginBottom: 4 },
  cardBody: { color: colors.ink },
  logPhoto: { width: '100%', height: 160, borderRadius: 12, marginTop: 10 },
  error: { color: '#b42318', marginBottom: 8 },
});
