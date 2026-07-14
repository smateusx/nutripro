import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../lib/auth';
import { colors } from '../theme';

export function AuthScreen() {
  const { login, registerWithInvite } = useAuth();
  const [mode, setMode] = useState<'login' | 'invite'>('login');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await registerWithInvite(code.trim(), name.trim(), email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Text style={styles.brand}>NutriPro</Text>
      <Text style={styles.subtitle}>
        {mode === 'login' ? 'Acesse seu plano alimentar' : 'Ative com o código do nutricionista'}
      </Text>

      {mode === 'invite' && (
        <>
          <TextInput
            style={styles.input}
            placeholder="Seu nome"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Código do convite"
            autoCapitalize="characters"
            placeholderTextColor={colors.muted}
            value={code}
            onChangeText={setCode}
          />
        </>
      )}

      <TextInput
        style={styles.input}
        placeholder="E-mail"
        autoCapitalize="none"
        keyboardType="email-address"
        placeholderTextColor={colors.muted}
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Senha"
        secureTextEntry
        placeholderTextColor={colors.muted}
        value={password}
        onChangeText={setPassword}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={styles.button} onPress={onSubmit} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Continuar</Text>}
      </Pressable>

      <Pressable onPress={() => setMode(mode === 'login' ? 'invite' : 'login')}>
        <Text style={styles.switch}>
          {mode === 'login' ? 'Tenho um código de convite' : 'Já tenho conta — entrar'}
        </Text>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.cream,
  },
  brand: {
    fontSize: 40,
    fontWeight: '700',
    color: colors.green900,
    marginBottom: 8,
  },
  subtitle: {
    color: colors.muted,
    marginBottom: 24,
    fontSize: 16,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(20,32,26,0.1)',
    color: colors.ink,
  },
  button: {
    backgroundColor: colors.green700,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  switch: {
    textAlign: 'center',
    marginTop: 18,
    color: colors.green700,
    fontWeight: '600',
  },
  error: {
    color: '#b42318',
    marginBottom: 8,
  },
});
