import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Patient } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import { listPatients, seedFoodsIfEmpty } from '../lib/api';
import { isFirebaseConfigured } from '../lib/firebase';
import { friendlyFirebaseError } from '../lib/errors';
import { EmptyState } from '../components/EmptyState';

export function DashboardPage() {
  const { user, profile } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        if (isFirebaseConfigured) {
          await seedFoodsIfEmpty().catch(() => undefined);
          const list = await listPatients(user.uid);
          if (!cancelled) setPatients(list);
        }
      } catch (err) {
        if (!cancelled) setError(friendlyFirebaseError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Olá, {profile?.name?.split(' ')[0] || 'nutri'}</h1>
          <p>Fluxo do dia: paciente → anamnese → dieta → convite do app.</p>
        </div>
        <Link to="/app/pacientes/novo" className="btn btn-primary">
          Novo paciente
        </Link>
      </div>

      <section className="card-panel" style={{ marginBottom: '1rem' }} aria-label="Próximos passos">
        <ol className="help-steps" style={{ margin: 0 }}>
          <li>Cadastre o paciente e preencha a anamnese</li>
          <li>Ative a dieta e envie o código do app</li>
          <li>
            Use <Link to="/app/agenda">Agenda</Link> e <Link to="/app/financeiro">Financeiro</Link>
          </li>
        </ol>
      </section>

      {!isFirebaseConfigured && (
        <div className="alert info" style={{ marginBottom: '1rem' }} role="status">
          Firebase ainda não configurado. Copie <code>apps/web/.env.example</code> para{' '}
          <code>.env</code> e preencha as chaves do projeto.
        </div>
      )}

      {error && (
        <div className="alert error" style={{ marginBottom: '1rem' }} role="alert">
          {error}
        </div>
      )}

      <div className="macros" style={{ marginBottom: '1.25rem' }}>
        <div className="macro-pill">
          <strong>{loading ? '…' : patients.length}</strong>
          <span>Pacientes</span>
        </div>
        <div className="macro-pill">
          <strong>{loading ? '…' : patients.filter((p) => p.patientUserId).length}</strong>
          <span>Com app</span>
        </div>
        <div className="macro-pill">
          <strong>MVP</strong>
          <span>Núcleo clínico</span>
        </div>
        <div className="macro-pill">
          <strong>
            <Link to="/app/ajuda">Ajuda</Link>
          </strong>
          <span>Como usar</span>
        </div>
      </div>

      <section className="card-panel">
        <h2 style={{ marginBottom: '0.75rem', fontSize: '1.25rem' }}>Pacientes recentes</h2>
        {loading ? (
          <p style={{ color: 'var(--np-muted)' }} aria-live="polite">
            Carregando pacientes…
          </p>
        ) : patients.length === 0 ? (
          <EmptyState
            title="Nenhum paciente ainda"
            description="Cadastre o primeiro para montar anamnese e dieta."
            actionLabel="Novo paciente"
            actionTo="/app/pacientes/novo"
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Contato</th>
                  <th>App</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {patients.slice(0, 8).map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.email || p.phone || '—'}</td>
                    <td>{p.patientUserId ? <span className="badge">Vinculado</span> : '—'}</td>
                    <td>
                      <Link to={`/app/pacientes/${p.id}`}>Abrir</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
