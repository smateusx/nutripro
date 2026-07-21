import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Appointment, Patient } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import {
  createAppointment,
  deleteAppointment,
  listAppointments,
  listPatients,
  updateAppointmentStatus,
} from '../lib/api';
import { friendlyFirebaseError } from '../lib/errors';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/EmptyState';
import { openWhatsApp } from '../lib/whatsapp';

function toLocalInputValue(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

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

export function AgendaPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function reload() {
    if (!user) return;
    const [p, a] = await Promise.all([listPatients(user.uid), listAppointments(user.uid)]);
    setPatients(p);
    setAppointments(a);
  }

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    reload()
      .catch((err) => setError(friendlyFirebaseError(err)))
      .finally(() => setLoading(false));
  }, [user]);

  const upcoming = useMemo(
    () =>
      appointments.filter(
        (a) => a.status === 'scheduled' && new Date(a.startsAt).getTime() >= Date.now() - 3600000,
      ),
    [appointments],
  );

  const past = useMemo(
    () =>
      appointments
        .filter((a) => !upcoming.includes(a))
        .sort((a, b) => (b.startsAt || '').localeCompare(a.startsAt || '')),
    [appointments, upcoming],
  );

  async function onCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError('');
    const fd = new FormData(e.currentTarget);
    const patientId = String(fd.get('patientId') || '');
    const patient = patients.find((p) => p.id === patientId);
    const startsLocal = String(fd.get('startsAt') || '');
    const durationMin = Number(fd.get('duration') || 60);
    if (!patient || !startsLocal) {
      setError('Escolha paciente e horário.');
      setSaving(false);
      return;
    }
    const startsAt = new Date(startsLocal).toISOString();
    const endsAt = new Date(new Date(startsLocal).getTime() + durationMin * 60000).toISOString();
    try {
      await createAppointment({
        nutritionistId: user.uid,
        patientId: patient.id,
        patientName: patient.name,
        title: String(fd.get('title') || 'Consulta') || 'Consulta',
        notes: String(fd.get('notes') || ''),
        startsAt,
        endsAt,
        status: 'scheduled',
      });
      e.currentTarget.reset();
      push('Consulta agendada.', 'success');
      await reload();
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(id: string, status: Appointment['status']) {
    try {
      await updateAppointmentStatus(id, status);
      push(status === 'done' ? 'Consulta concluída.' : 'Consulta cancelada.', 'info');
      await reload();
    } catch (err) {
      setError(friendlyFirebaseError(err));
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm('Excluir esta consulta?')) return;
    try {
      await deleteAppointment(id);
      push('Consulta excluída.', 'info');
      await reload();
    } catch (err) {
      setError(friendlyFirebaseError(err));
    }
  }

  function remindWhatsApp(a: Appointment) {
    const patient = patients.find((p) => p.id === a.patientId);
    openWhatsApp(
      patient?.phone,
      `Olá, ${a.patientName}!\n\nLembrete da sua consulta *${a.title}* em ${formatWhen(a.startsAt)}.\n\nAté lá!`,
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Agenda</h1>
          <p>Marque consultas e acompanhe o dia a dia do consultório.</p>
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
        <form className="card-panel form-grid" onSubmit={onCreate}>
          <h2 style={{ fontSize: '1.2rem' }}>Nova consulta</h2>
          <div className="field">
            <label htmlFor="patientId">Paciente</label>
            <select id="patientId" name="patientId" required defaultValue="">
              <option value="" disabled>
                Selecione…
              </option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="title">Título</label>
            <input id="title" name="title" defaultValue="Consulta nutricional" />
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="startsAt">Início</label>
              <input
                id="startsAt"
                name="startsAt"
                type="datetime-local"
                required
                defaultValue={toLocalInputValue(new Date(Date.now() + 3600000).toISOString())}
              />
            </div>
            <div className="field">
              <label htmlFor="duration">Duração (min)</label>
              <input id="duration" name="duration" type="number" min={15} step={15} defaultValue={60} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="notes">Observações</label>
            <textarea id="notes" name="notes" rows={3} />
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving || patients.length === 0}>
            {saving ? 'Salvando…' : 'Agendar'}
          </button>
          {patients.length === 0 && (
            <p className="field-hint">
              Cadastre um <Link to="/app/pacientes/novo">paciente</Link> antes de agendar.
            </p>
          )}
        </form>

        <section className="card-panel">
          <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>Próximas</h2>
          {loading ? (
            <p style={{ color: 'var(--np-muted)' }}>Carregando…</p>
          ) : upcoming.length === 0 ? (
            <EmptyState
              title="Nada na agenda"
              description="Agende a primeira consulta ao lado."
            />
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.75rem' }}>
              {upcoming.map((a) => (
                <li
                  key={a.id}
                  style={{
                    border: '1px solid rgba(20,32,26,0.08)',
                    borderRadius: 12,
                    padding: '0.85rem 1rem',
                  }}
                >
                  <strong>{a.title}</strong>
                  <div style={{ color: 'var(--np-muted)', fontSize: '0.9rem', marginTop: 4 }}>
                    {a.patientName} · {formatWhen(a.startsAt)}
                  </div>
                  {a.notes ? <p style={{ margin: '0.5rem 0 0', fontSize: '0.92rem' }}>{a.notes}</p> : null}
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.65rem' }}>
                    <Link className="btn btn-ghost" to={`/app/pacientes/${a.patientId}`}>
                      Ficha
                    </Link>
                    <button type="button" className="btn btn-secondary" onClick={() => remindWhatsApp(a)}>
                      WhatsApp
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setStatus(a.id, 'done')}>
                      Concluir
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setStatus(a.id, 'cancelled')}>
                      Cancelar
                    </button>
                    <button type="button" className="btn btn-danger" onClick={() => onDelete(a.id)}>
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {!loading && past.length > 0 && (
        <section className="card-panel" style={{ marginTop: '1rem' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>Histórico</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Paciente</th>
                  <th>Título</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {past.slice(0, 30).map((a) => (
                  <tr key={a.id}>
                    <td>{formatWhen(a.startsAt)}</td>
                    <td>
                      <Link to={`/app/pacientes/${a.patientId}`}>{a.patientName}</Link>
                    </td>
                    <td>{a.title}</td>
                    <td>
                      <span className={`badge ${a.status === 'scheduled' ? 'draft' : ''}`}>
                        {a.status === 'done' ? 'Concluída' : a.status === 'cancelled' ? 'Cancelada' : 'Agendada'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
