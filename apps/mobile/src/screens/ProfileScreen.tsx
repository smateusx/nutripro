import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { colors } from '../theme';

export function ProfileScreen() {
  const { profile, patient, logout } = useAuth();

  return (
    <View style={styles.container}>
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
      <Pressable style={styles.button} onPress={logout}>
        <Text style={styles.buttonText}>Sair</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream, padding: 20 },
  title: { fontSize: 28, fontWeight: '700', color: colors.green900, marginBottom: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  label: { color: colors.muted, fontSize: 12, marginTop: 8 },
  value: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  button: {
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(20,32,26,0.12)',
  },
  buttonText: { color: colors.green900, fontWeight: '700' },
});
