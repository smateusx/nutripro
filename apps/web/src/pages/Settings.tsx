import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { updateProfile } from 'firebase/auth';
import type { DietTemplate } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import { deleteDietTemplate, listDietTemplates, upsertUserProfile } from '../lib/api';
import { auth } from '../lib/firebase';
import { friendlyFirebaseError } from '../lib/errors';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/EmptyState';

export function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { push } = useToast();
  const [name, setName] = useState('');
  const [crn, setCrn] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [templates, setTemplates] = useState<DietTemplate[]>([]);

  const loadTemplates = useCallback(async () => {
    if (!user) return;
    try {
      setTemplates(await listDietTemplates(user.uid));
    } catch {
      setTemplates([]);
    }
  }, [user]);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name || '');
    setCrn(profile.crn || '');
    setPhone(profile.phone || '');
  }, [profile]);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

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

  async function onDeleteTemplate(id: string, title: string) {
    if (!window.confirm(`Excluir o modelo "${title}"?`)) return;
    try {
      await deleteDietTemplate(id);
      push('Modelo excluído.', 'info');
      await loadTemplates();
    } catch (err) {
      setError(friendlyFirebaseError(err));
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
          <p>Dados do consultório e modelos de dieta salvos.</p>
        </div>
      </div>

      {error && (
        <div className="alert error" style={{ marginBottom: '1rem' }} role="alert">
          {error}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gap: '1rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
        }}
      >
        <form className="card-panel form-grid" onSubmit={onSave}>
          <h2 style={{ fontSize: '1.15rem' }}>Perfil profissional</h2>
          <div className="field">
            <label htmlFor="name">Nome profissional</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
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

        <section className="card-panel">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>Modelos de dieta</h2>
          {templates.length === 0 ? (
            <EmptyState
              title="Nenhum modelo ainda"
              description="Na prescrição, use Salvar modelo para reutilizar planos."
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Kcal</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {templates.map((t) => (
                    <tr key={t.id}>
                      <td>{t.title}</td>
                      <td>{t.totals?.kcal ?? 0}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => onDeleteTemplate(t.id, t.title)}
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
