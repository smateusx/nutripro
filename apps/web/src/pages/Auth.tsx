import { FormEvent, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { auth } from '../lib/firebase';
import { friendlyFirebaseError, isValidEmail } from '../lib/errors';
import { useToast } from '../components/Toast';
import { BrandLogo } from '../components/BrandLogo';
import './Auth.css';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 5.1 29.3 3 24 3 12.3 3 3 12.3 3 24s9.3 21 21 21c10.5 0 20-7.6 20-21 0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 5.1 29.3 3 24 3 16.1 3 9.2 7.5 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 45c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36.2 26.7 37 24 37c-5.3 0-9.7-3.4-11.3-8.1l-6.5 5C9.1 40.5 16 45 24 45z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l.1.1 6.2 5.2C39.2 37.1 44 32 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
  required = true,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  hint?: string;
  required?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password-wrap">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          required={required}
          minLength={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
        >
          {show ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      {hint ? (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

function AuthDivider() {
  return (
    <div className="auth-divider" role="separator">
      <span>ou</span>
    </div>
  );
}

export function LoginPage() {
  const { login, loginWithGoogle, user, emailVerified, configured } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/app';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user && emailVerified) return <Navigate to={from} replace />;
  if (user && !emailVerified) return <Navigate to="/verificar-email" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Digite um email válido.');
      return;
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      if (auth.currentUser && !auth.currentUser.emailVerified) {
        push('Confirme seu email para entrar no consultório.', 'info');
        navigate('/verificar-email');
        return;
      }
      push('Login realizado.', 'success');
      navigate(from);
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setBusy(true);
    setError('');
    try {
      await loginWithGoogle();
      push('Login com Google realizado.', 'success');
      navigate(from);
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <Link to="/" aria-label="NutriPro início">
          <BrandLogo size={34} />
        </Link>
        <h1>Entrar</h1>
        <p>Acesse seu consultório NutriPro.</p>
        {!configured && (
          <div className="alert info" role="status">
            Configure o Firebase no arquivo <code>.env</code> (veja <code>.env.example</code>).
          </div>
        )}
        {error && (
          <div className="alert error" role="alert">
            {error}
          </div>
        )}

        <button
          type="button"
          className="btn btn-google"
          onClick={onGoogle}
          disabled={busy || !configured}
        >
          <GoogleIcon />
          Continuar com Google
        </button>

        <AuthDivider />

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            inputMode="email"
            placeholder="seu@email.com"
          />
        </div>
        <PasswordField
          id="password"
          label="Senha"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        <div className="auth-row">
          <Link to="/recuperar-senha" className="auth-link">
            Esqueci a senha
          </Link>
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="auth-switch">
          Ainda não tem conta? <Link to="/cadastro">Criar conta</Link>
        </p>
      </form>
    </div>
  );
}

export function RegisterPage() {
  const { register, loginWithGoogle, user, emailVerified, configured } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [crn, setCrn] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user && emailVerified) return <Navigate to="/app" replace />;
  if (user && !emailVerified) return <Navigate to="/verificar-email" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Informe seu nome completo.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Digite um email válido.');
      return;
    }
    if (password.length < 6) {
      setError('Use uma senha com pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('As senhas não coincidem.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await register(name, email, password, crn);
      push('Conta criada. Verifique seu email para continuar.', 'success');
      navigate('/verificar-email');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setBusy(true);
    setError('');
    try {
      await loginWithGoogle();
      push('Conta Google conectada.', 'success');
      navigate('/app');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <Link to="/" aria-label="NutriPro início">
          <BrandLogo size={34} />
        </Link>
        <h1>Criar conta</h1>
        <p>Cadastre-se e atenda seu primeiro paciente em minutos.</p>
        {!configured && (
          <div className="alert info" role="status">
            Configure o Firebase no arquivo <code>.env</code> antes de criar contas reais.
          </div>
        )}
        {error && (
          <div className="alert error" role="alert">
            {error}
          </div>
        )}

        <button
          type="button"
          className="btn btn-google"
          onClick={onGoogle}
          disabled={busy || !configured}
        >
          <GoogleIcon />
          Continuar com Google
        </button>

        <AuthDivider />

        <div className="field">
          <label htmlFor="name">Nome completo</label>
          <input
            id="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            placeholder="Como aparece no consultório"
          />
        </div>
        <div className="field">
          <label htmlFor="crn">CRN (opcional)</label>
          <input id="crn" value={crn} onChange={(e) => setCrn(e.target.value)} placeholder="Ex.: 12345" />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            inputMode="email"
            placeholder="seu@email.com"
          />
          <span className="field-hint">Enviaremos um link para confirmar este email.</span>
        </div>
        <PasswordField
          id="password"
          label="Senha"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint="Mínimo de 6 caracteres."
        />
        <PasswordField
          id="confirm"
          label="Confirmar senha"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
        />
        <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>
          {busy ? 'Criando…' : 'Criar conta'}
        </button>
        <p className="auth-switch">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </form>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { resetPassword, user, emailVerified, configured } = useAuth();
  const { push } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (user && emailVerified) return <Navigate to="/app" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Digite um email válido.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await resetPassword(email);
      setSent(true);
      push('Email de recuperação enviado.', 'success');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <Link to="/" aria-label="NutriPro início">
          <BrandLogo size={34} />
        </Link>
        <h1>Recuperar senha</h1>
        <p>Enviaremos um link para redefinir sua senha.</p>
        {!configured && (
          <div className="alert info" role="status">
            Configure o Firebase no arquivo <code>.env</code>.
          </div>
        )}
        {error && (
          <div className="alert error" role="alert">
            {error}
          </div>
        )}
        {sent ? (
          <div className="alert success" role="status">
            Se existir uma conta com <strong>{email}</strong>, você receberá o email em instantes.
            Confira também a caixa de spam.
          </div>
        ) : (
          <>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="seu@email.com"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? 'Enviando…' : 'Enviar link'}
            </button>
          </>
        )}
        <p className="auth-switch">
          <Link to="/login">Voltar ao login</Link>
        </p>
      </form>
    </div>
  );
}

export function VerifyEmailPage() {
  const { user, emailVerified, resendVerification, refreshUser, logout, loading } = useAuth();
  const { push } = useToast();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (!user || emailVerified) return;
    const interval = window.setInterval(() => {
      void refreshUser();
    }, 4000);
    return () => window.clearInterval(interval);
  }, [user, emailVerified, refreshUser]);

  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <p>Carregando…</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (emailVerified) return <Navigate to="/app" replace />;

  async function onResend() {
    setBusy(true);
    setError('');
    try {
      await resendVerification();
      setCooldown(60);
      push('Email de verificação reenviado.', 'success');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  async function onCheck() {
    setBusy(true);
    setError('');
    try {
      await refreshUser();
      push('Status atualizado.', 'info');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" aria-label="NutriPro início">
          <BrandLogo size={34} />
        </Link>
        <h1>Confirme seu email</h1>
        <p>
          Enviamos um link para <strong>{user.email}</strong>. Abra o email, confirme e volte aqui.
        </p>
        {error && (
          <div className="alert error" role="alert">
            {error}
          </div>
        )}
        <div className="alert info" role="status">
          Não encontrou? Olhe a pasta de spam. O link pode levar alguns minutos.
        </div>
        <button type="button" className="btn btn-primary" onClick={onCheck} disabled={busy}>
          Já confirmei, continuar
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onResend}
          disabled={busy || cooldown > 0}
        >
          {cooldown > 0 ? `Reenviar em ${cooldown}s` : 'Reenviar email'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => logout()}>
          Sair e usar outra conta
        </button>
      </div>
    </div>
  );
}
