import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { updateProfile } from 'firebase/auth';
import { useAuth } from '../lib/auth';
import { upsertUserProfile } from '../lib/api';
import { auth } from '../lib/firebase';
import { friendlyFirebaseError } from '../lib/errors';
import { useToast } from '../components/Toast';

export function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { push } = useToast();
  const [name, setName] = useState('');
  const [crn, setCrn] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile) return;
    setName(profile.name || '');
    setCrn(profile.crn || '');
    setPhone(profile.phone || '');
  }, [profile]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!user || !profile) return;
    setBusy(true);
    setError('');
    try {
      const next = {
        ...profile,
        name: name.trim() || profile.name,
        crn: crn.trim() || undefined,
        phone: phone.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };
      await upsertUserProfile(next);
      if (auth.currentUser && next.name !== auth.currentUser.displayName) {
        await updateProfile(auth.currentUser, { displayName: next.name });
      }
      await refreshProfile();
      push('Perfil atualizado.', 'success');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <nav className="breadcrumbs" aria-label="Você está em">
        <Link to="/app">Início</Link>
        <span>/</span>
        <span>Configurações</span>
      </nav>
      <div className="page-header">
        <div>
          <h1>Configurações</h1>
          <p>Dados do consultório usados em impressão e WhatsApp.</p>
        </div>
      </div>

      {error && (
        <div className="alert error" style={{ marginBottom: '1rem' }} role="alert">
          {error}
        </div>
      )}

      <form className="card-panel form-grid" onSubmit={onSave} style={{ maxWidth: 520 }}>
        <div className="field">
          <label htmlFor="name">Nome profissional</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input id="email" value={profile?.email || user?.email || ''} disabled />
        </div>
        <div className="form-grid two">
          <div className="field">
            <label htmlFor="crn">CRN</label>
            <input id="crn" value={crn} onChange={(e) => setCrn(e.target.value)} placeholder="Ex.: 12345" />
          </div>
          <div className="field">
            <label htmlFor="phone">Telefone / WhatsApp</label>
            <input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ex.: 11999998888"
            />
          </div>
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar'}
        </button>
      </form>
    </div>
  );
}
