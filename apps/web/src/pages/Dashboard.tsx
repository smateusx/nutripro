import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Appointment, Patient, Payment } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import {
  listAppointments,
  listPatients,
  listPayments,
  seedFoodsIfEmpty,
} from '../lib/api';
import { isFirebaseConfigured } from '../lib/firebase';
import { friendlyFirebaseError } from '../lib/errors';
import { EmptyState } from '../components/EmptyState';

function formatWhen(iso: string) {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

export function DashboardPage() {
  const { user, profile } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        if (isFirebaseConfigured) {
          await seedFoodsIfEmpty().catch(() => undefined);
          const [list, appts, pays] = await Promise.all([
            listPatients(user.uid),
            listAppointments(user.uid).catch(() => [] as Appointment[]),
            listPayments(user.uid).catch(() => [] as Payment[]),
          ]);
          if (!cancelled) {
            setPatients(list);
            setAppointments(appts);
            setPayments(pays);
          }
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

  const upcoming = useMemo(
    () =>
      appointments
        .filter(
          (a) =>
            a.status === 'scheduled' &&
            new Date(a.startsAt).getTime() >= Date.now() - 3600000,
        )
        .slice(0, 5),
    [appointments],
  );

  const pendingTotal = useMemo(
    () =>
      payments
        .filter((p) => p.status === 'pending')
        .reduce((sum, p) => sum + (p.amount || 0), 0),
    [payments],
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Olá, {profile?.name?.split(' ')[0] || 'nutri'}</h1>
          <p>Resumo do consultório: pacientes, agenda e valores em aberto.</p>
        </div>
        <Link to="/app/pacientes/novo" className="btn btn-primary">
          Novo paciente
        </Link>
      </div>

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
          <strong>{loading ? '…' : upcoming.length}</strong>
          <span>Próximas consultas</span>
        </div>
        <div className="macro-pill">
          <strong>{loading ? '…' : formatMoney(pendingTotal)}</strong>
          <span>Em aberto</span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gap: '1rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          marginBottom: '1rem',
        }}
      >
        <section className="card-panel">
          <div className="page-header" style={{ marginBottom: '0.75rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Agenda</h2>
            <Link to="/app/agenda" className="btn btn-ghost">
              Ver tudo
            </Link>
          </div>
          {loading ? (
            <p style={{ color: 'var(--np-muted)' }}>Carregando…</p>
          ) : upcoming.length === 0 ? (
            <EmptyState
              title="Nada agendado"
              description="Marque a próxima consulta."
              actionLabel="Abrir agenda"
              actionTo="/app/agenda"
            />
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.65rem' }}>
              {upcoming.map((a) => (
                <li key={a.id}>
                  <strong>{a.patientName}</strong>
                  <div style={{ color: 'var(--np-muted)', fontSize: '0.9rem' }}>
                    {a.title} · {formatWhen(a.startsAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card-panel">
          <div className="page-header" style={{ marginBottom: '0.75rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Financeiro</h2>
            <Link to="/app/financeiro" className="btn btn-ghost">
              Ver tudo
            </Link>
          </div>
          {loading ? (
            <p style={{ color: 'var(--np-muted)' }}>Carregando…</p>
          ) : pendingTotal <= 0 ? (
            <p style={{ color: 'var(--np-muted)', margin: 0 }}>Nenhum valor em aberto.</p>
          ) : (
            <p style={{ margin: 0 }}>
              Há <strong>{formatMoney(pendingTotal)}</strong> pendente.{' '}
              <Link to="/app/financeiro">Registrar pagamentos</Link>
            </p>
          )}
        </section>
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
