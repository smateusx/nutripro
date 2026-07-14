import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Anamnesis, Patient, Prescription } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import {
  createInvite,
  createPatient,
  deletePatient,
  getAnamnesisByPatient,
  getPatient,
  listPatients,
  listPrescriptions,
  saveAnamnesis,
} from '../lib/api';

export function PatientsPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    listPatients(user.uid)
      .then(setPatients)
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao listar'));
  }, [user]);

  const filtered = patients.filter((p) =>
    p.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Pacientes</h1>
          <p>Gerencie cadastros e acompanhe vínculos com o app.</p>
        </div>
        <Link to="/app/pacientes/novo" className="btn btn-primary">
          Novo paciente
        </Link>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="card-panel" style={{ marginBottom: '1rem' }}>
        <div className="field">
          <label htmlFor="search">Buscar</label>
          <input
            id="search"
            placeholder="Nome do paciente"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      <div className="card-panel">
        {filtered.length === 0 ? (
          <p style={{ color: 'var(--np-muted)' }}>Nenhum paciente encontrado.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Telefone</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.email || '—'}</td>
                  <td>{p.phone || '—'}</td>
                  <td>
                    <Link to={`/app/pacientes/${p.id}`}>Detalhes</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function PatientFormPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [sex, setSex] = useState<'F' | 'M' | 'O' | ''>('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      const id = await createPatient(user.uid, {
        name,
        email: email || undefined,
        phone: phone || undefined,
        birthDate: birthDate || undefined,
        sex: sex || undefined,
        notes: notes || undefined,
        patientUserId: null,
      });
      navigate(`/app/pacientes/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Novo paciente</h1>
          <p>Cadastro rápido para começar a avaliação.</p>
        </div>
      </div>
      <form className="card-panel form-grid" onSubmit={onSubmit} style={{ maxWidth: 720 }}>
        {error && <div className="alert error">{error}</div>}
        <div className="field">
          <label htmlFor="name">Nome</label>
          <input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="form-grid two">
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="phone">Telefone</label>
            <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </div>
        <div className="form-grid two">
          <div className="field">
            <label htmlFor="birthDate">Nascimento</label>
            <input
              id="birthDate"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="sex">Sexo</label>
            <select id="sex" value={sex} onChange={(e) => setSex(e.target.value as typeof sex)}>
              <option value="">—</option>
              <option value="F">Feminino</option>
              <option value="M">Masculino</option>
              <option value="O">Outro</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="notes">Observações</label>
          <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar'}
          </button>
          <button className="btn btn-secondary" type="button" onClick={() => navigate(-1)}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}

export function PatientDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [anamnesis, setAnamnesis] = useState<Anamnesis | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function reload() {
    if (!id) return;
    const [p, a, rx] = await Promise.all([
      getPatient(id),
      getAnamnesisByPatient(id),
      listPrescriptions(id),
    ]);
    setPatient(p);
    setAnamnesis(a);
    setPrescriptions(rx);
  }

  useEffect(() => {
    reload().catch((err) => setError(err instanceof Error ? err.message : 'Erro'));
  }, [id]);

  async function saveAnam(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || !patient) return;
    setSaving(true);
    setError('');
    const fd = new FormData(e.currentTarget);
    try {
      await saveAnamnesis(
        user.uid,
        patient.id,
        {
          chiefComplaint: String(fd.get('chiefComplaint') || ''),
          goals: String(fd.get('goals') || ''),
          medicalHistory: String(fd.get('medicalHistory') || ''),
          medications: String(fd.get('medications') || ''),
          allergies: String(fd.get('allergies') || ''),
          foodRestrictions: String(fd.get('foodRestrictions') || ''),
          lifestyle: String(fd.get('lifestyle') || ''),
          sleepHours: Number(fd.get('sleepHours') || 0) || undefined,
          activityLevel: (String(fd.get('activityLevel') || '') || undefined) as
            | Anamnesis['activityLevel']
            | undefined,
        },
        anamnesis?.id,
      );
      const a = await getAnamnesisByPatient(patient.id);
      setAnamnesis(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar anamnese');
    } finally {
      setSaving(false);
    }
  }

  async function onInvite() {
    if (!user || !patient) return;
    try {
      const invite = await createInvite(user.uid, patient.id, patient.name);
      setInviteCode(invite.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar convite');
    }
  }

  async function onDelete() {
    if (!patient || !confirm('Excluir este paciente?')) return;
    await deletePatient(patient.id);
    navigate('/app/pacientes');
  }

  if (!patient) {
    return <p style={{ color: 'var(--np-muted)' }}>{error || 'Carregando paciente…'}</p>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{patient.name}</h1>
          <p>
            {patient.email || 'Sem e-mail'} · {patient.phone || 'Sem telefone'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to={`/app/pacientes/${patient.id}/prescricao`} className="btn btn-primary">
            Nova prescrição
          </Link>
          <button type="button" className="btn btn-secondary" onClick={onInvite}>
            Convite app
          </button>
          <button type="button" className="btn btn-danger" onClick={onDelete}>
            Excluir
          </button>
        </div>
      </div>

      {error && <div className="alert error" style={{ marginBottom: '1rem' }}>{error}</div>}
      {inviteCode && (
        <div className="alert info" style={{ marginBottom: '1rem' }}>
          Código de convite: <strong>{inviteCode}</strong> — o paciente usa no app NutriPro.
        </div>
      )}

      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <form className="card-panel form-grid" onSubmit={saveAnam}>
          <h2 style={{ fontSize: '1.2rem' }}>Anamnese</h2>
          <div className="field">
            <label>Queixa principal</label>
            <textarea name="chiefComplaint" defaultValue={anamnesis?.chiefComplaint} />
          </div>
          <div className="field">
            <label>Objetivos</label>
            <textarea name="goals" defaultValue={anamnesis?.goals} />
          </div>
          <div className="field">
            <label>Histórico clínico</label>
            <textarea name="medicalHistory" defaultValue={anamnesis?.medicalHistory} />
          </div>
          <div className="field">
            <label>Medicamentos</label>
            <textarea name="medications" defaultValue={anamnesis?.medications} />
          </div>
          <div className="field">
            <label>Alergias</label>
            <textarea name="allergies" defaultValue={anamnesis?.allergies} />
          </div>
          <div className="field">
            <label>Restrições alimentares</label>
            <textarea name="foodRestrictions" defaultValue={anamnesis?.foodRestrictions} />
          </div>
          <div className="field">
            <label>Estilo de vida</label>
            <textarea name="lifestyle" defaultValue={anamnesis?.lifestyle} />
          </div>
          <div className="form-grid two">
            <div className="field">
              <label>Horas de sono</label>
              <input
                name="sleepHours"
                type="number"
                min={0}
                max={24}
                defaultValue={anamnesis?.sleepHours ?? ''}
              />
            </div>
            <div className="field">
              <label>Atividade</label>
              <select name="activityLevel" defaultValue={anamnesis?.activityLevel || ''}>
                <option value="">—</option>
                <option value="sedentary">Sedentário</option>
                <option value="light">Leve</option>
                <option value="moderate">Moderado</option>
                <option value="intense">Intenso</option>
              </select>
            </div>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar anamnese'}
          </button>
        </form>

        <section className="card-panel">
          <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>Prescrições</h2>
          {prescriptions.length === 0 ? (
            <p style={{ color: 'var(--np-muted)' }}>Nenhuma prescrição ainda.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Título</th>
                  <th>Status</th>
                  <th>Kcal</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {prescriptions.map((rx) => (
                  <tr key={rx.id}>
                    <td>{rx.title}</td>
                    <td>
                      <span className={`badge ${rx.status === 'draft' ? 'draft' : ''}`}>
                        {rx.status === 'active' ? 'Ativa' : 'Rascunho'}
                      </span>
                    </td>
                    <td>{rx.totals?.kcal ?? 0}</td>
                    <td>
                      <Link to={`/app/pacientes/${patient.id}/prescricao/${rx.id}`}>Editar</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
