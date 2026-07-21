import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { friendlyFirebaseError } from '../lib/errors';
import { useToast } from '../components/Toast';
import { BrandLogo } from '../components/BrandLogo';
import './Auth.css';

export function LoginPage() {
  const { login, user, configured } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/app" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      push('Login realizado com sucesso.', 'success');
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
        <h1>Entrar</h1>
        <p>Acesse seu consultório digital.</p>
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
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            aria-describedby="email-hint"
          />
          <span id="email-hint" className="field-hint">
            Use o mesmo email do cadastro.
          </span>
        </div>
        <div className="field">
          <label htmlFor="password">Senha</label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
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
  const { register, user, configured } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [crn, setCrn] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/app" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      setError('Use uma senha com pelo menos 6 caracteres.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await register(name, email, password, crn);
      push('Conta criada. Bem-vindo ao NutriPro!', 'success');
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
        <h1>Começar grátis</h1>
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
        <div className="field">
          <label htmlFor="name">Nome completo</label>
          <input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="crn">CRN (opcional)</label>
          <input id="crn" value={crn} onChange={(e) => setCrn(e.target.value)} />
          <span className="field-hint">Pode preencher depois nas configurações.</span>
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Senha</label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby="password-hint"
          />
          <span id="password-hint" className="field-hint">
            Mínimo de 6 caracteres.
          </span>
        </div>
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
