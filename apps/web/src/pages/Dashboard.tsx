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
import './Dashboard.css';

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

  const withApp = patients.filter((p) => p.patientUserId).length;
  const firstName = profile?.name?.split(' ')[0] || 'nutri';

  return (
    <div className="dash">
      <section className="dash-hero">
        <div>
          <p className="dash-kicker">Consultório</p>
          <h1>Olá, {firstName}</h1>
          <p className="dash-lead">
            {loading
              ? 'Carregando o resumo do dia…'
              : patients.length === 0
                ? 'Comece cadastrando seu primeiro paciente.'
                : `${patients.length} pacientes · ${upcoming.length} consultas à frente`}
          </p>
        </div>
        <div className="dash-hero-actions">
          <Link to="/app/pacientes/novo" className="btn btn-primary">
            Novo paciente
          </Link>
          <Link to="/app/agenda" className="btn btn-secondary">
            Agenda
          </Link>
        </div>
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

      <div className="dash-stats">
        <div className="dash-stat">
          <strong>{loading ? '…' : patients.length}</strong>
          <span>Pacientes</span>
        </div>
        <div className="dash-stat">
          <strong>{loading ? '…' : withApp}</strong>
          <span>Com app</span>
        </div>
        <div className="dash-stat">
          <strong>{loading ? '…' : upcoming.length}</strong>
          <span>Próximas</span>
        </div>
        <div className="dash-stat">
          <strong>{loading ? '…' : formatMoney(pendingTotal)}</strong>
          <span>Em aberto</span>
        </div>
      </div>

      <div className="dash-grid">
        <section className="dash-panel">
          <div className="dash-panel-head">
            <h2>Agenda</h2>
            <Link to="/app/agenda">Ver tudo</Link>
          </div>
          {loading ? (
            <p className="muted">Carregando…</p>
          ) : upcoming.length === 0 ? (
            <EmptyState
              title="Nada agendado"
              description="Marque a próxima consulta."
              actionLabel="Abrir agenda"
              actionTo="/app/agenda"
            />
          ) : (
            <ul className="dash-list">
              {upcoming.map((a) => (
                <li key={a.id}>
                  <div>
                    <strong>{a.patientName}</strong>
                    <span>
                      {a.title} · {formatWhen(a.startsAt)}
                    </span>
                  </div>
                  <Link to={`/app/pacientes/${a.patientId}`}>Ficha</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head">
            <h2>Financeiro</h2>
            <Link to="/app/financeiro">Ver tudo</Link>
          </div>
          {loading ? (
            <p className="muted">Carregando…</p>
          ) : pendingTotal <= 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              Nenhum valor em aberto.
            </p>
          ) : (
            <div className="dash-money">
              <strong>{formatMoney(pendingTotal)}</strong>
              <span>pendente de recebimento</span>
              <Link to="/app/financeiro" className="btn btn-secondary">
                Registrar pagamentos
              </Link>
            </div>
          )}
        </section>
      </div>

      <section className="dash-panel">
        <div className="dash-panel-head">
          <h2>Pacientes recentes</h2>
          <Link to="/app/pacientes">Ver lista</Link>
        </div>
        {loading ? (
          <p className="muted" aria-live="polite">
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
