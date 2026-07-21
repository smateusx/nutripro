import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type {
  Anamnesis,
  BodyMeasurement,
  DietTemplate,
  MealLog,
  Patient,
  Prescription,
} from '@nutripro/shared';
import { bmiClassification, calcBmi } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import {
  createInvite,
  createMeasurement,
  createPatient,
  createPrescriptionFromTemplate,
  deleteMeasurement,
  deletePatient,
  duplicatePrescription,
  getAnamnesisByPatient,
  getPatient,
  listDietTemplates,
  listMealLogsForPatient,
  listMeasurements,
  listPatients,
  listPrescriptions,
  saveAnamnesis,
} from '../lib/api';
import { friendlyFirebaseError } from '../lib/errors';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/EmptyState';
import { inviteWhatsAppMessage, openWhatsApp } from '../lib/whatsapp';

export function PatientsPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    listPatients(user.uid)
      .then(setPatients)
      .catch((err) => setError(friendlyFirebaseError(err)))
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = patients.filter((p) =>
    p.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <div>
      <nav className="breadcrumbs" aria-label="Você está em">
        <Link to="/app">Início</Link>
        <span>/</span>
        <span>Pacientes</span>
      </nav>
      <div className="page-header">
        <div>
          <h1>Pacientes</h1>
          <p>Busque pelo nome e abra a ficha para anamnese e dieta.</p>
        </div>
        <Link to="/app/pacientes/novo" className="btn btn-primary">
          Novo paciente
        </Link>
      </div>
      {error && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}
      <div className="card-panel" style={{ marginBottom: '1rem' }}>
        <div className="field">
          <label htmlFor="search">Buscar por nome</label>
          <input
            id="search"
            placeholder="Ex.: Maria Silva"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-describedby="search-hint"
          />
          <span id="search-hint" className="field-hint">
            Digite para filtrar a lista em tempo real.
          </span>
        </div>
      </div>
      <div className="card-panel">
        {loading ? (
          <p style={{ color: 'var(--np-muted)' }} aria-live="polite">
            Carregando…
          </p>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={q ? 'Nenhum resultado' : 'Nenhum paciente'}
            description={
              q
                ? 'Tente outro nome ou limpe a busca.'
                : 'Cadastre o primeiro paciente para começar.'
            }
            actionLabel={q ? undefined : 'Novo paciente'}
            actionTo={q ? undefined : '/app/pacientes/novo'}
          />
        ) : (
          <div className="table-wrap">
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
                      <Link to={`/app/pacientes/${p.id}`}>Abrir ficha</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function PatientFormPage() {
  const { user } = useAuth();
  const { push } = useToast();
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
    if (!name.trim()) {
      setError('Informe o nome do paciente.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const id = await createPatient(user.uid, {
        name: name.trim(),
        email: email || undefined,
        phone: phone || undefined,
        birthDate: birthDate || undefined,
        sex: sex || undefined,
        notes: notes || undefined,
        patientUserId: null,
      });
      push('Paciente cadastrado.', 'success');
      navigate(`/app/pacientes/${id}`);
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
        <Link to="/app/pacientes">Pacientes</Link>
        <span>/</span>
        <span>Novo</span>
      </nav>
      <div className="page-header">
        <div>
          <h1>Novo paciente</h1>
          <p>Só o nome é obrigatório. O restante pode completar depois.</p>
        </div>
      </div>
      <form className="card-panel form-grid" onSubmit={onSubmit} style={{ maxWidth: 720 }} noValidate>
        {error && (
          <div className="alert error" role="alert">
            {error}
          </div>
        )}
        <div className="field">
          <label htmlFor="name">Nome *</label>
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
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>
            {busy ? 'Salvando…' : 'Salvar paciente'}
          </button>
          <button className="btn btn-secondary" type="button" onClick={() => navigate('/app/pacientes')}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}

export function PatientDetailPage() {
  const { id = '' } = useParams();
  const { user, profile } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [anamnesis, setAnamnesis] = useState<Anamnesis | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [templates, setTemplates] = useState<DietTemplate[]>([]);
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savingMeasure, setSavingMeasure] = useState(false);
  const [rxBusy, setRxBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function reload() {
    if (!id || !user) return;
    const p = await getPatient(id);
    setPatient(p);
    if (!p) return;
    const [a, rx, logs, measures, tpls] = await Promise.all([
      getAnamnesisByPatient(id, user.uid),
      listPrescriptions(id, user.uid),
      listMealLogsForPatient(id, user.uid),
      listMeasurements(id, user.uid),
      listDietTemplates(user.uid).catch(() => [] as DietTemplate[]),
    ]);
    setAnamnesis(a);
    setPrescriptions(rx);
    setMealLogs(logs);
    setMeasurements(measures);
    setTemplates(tpls);
  }

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    setError('');
    reload()
      .catch((err) => setError(friendlyFirebaseError(err)))
      .finally(() => setLoading(false));
  }, [id, user]);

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
      const a = await getAnamnesisByPatient(patient.id, user.uid);
      setAnamnesis(a);
      push('Anamnese salva.', 'success');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setSaving(false);
    }
  }

  async function onInvite() {
    if (!user || !patient) return;
    try {
      const invite = await createInvite(user.uid, patient.id, patient.name);
      setInviteCode(invite.code);
      push(`Código gerado: ${invite.code}`, 'success');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    }
  }

  function shareInviteWhatsApp(code: string) {
    if (!patient) return;
    openWhatsApp(
      patient.phone,
      inviteWhatsAppMessage(patient.name, code, profile?.name),
    );
  }

  async function onDelete() {
    if (!patient) return;
    const ok = window.confirm(
      `Excluir ${patient.name}? Esta ação não pode ser desfeita neste MVP.`,
    );
    if (!ok) return;
    try {
      await deletePatient(patient.id);
      push('Paciente excluído.', 'info');
      navigate('/app/pacientes');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    }
  }

  async function onSaveMeasurement(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || !patient) return;
    setSavingMeasure(true);
    setError('');
    const fd = new FormData(e.currentTarget);
    const weightKg = Number(fd.get('weightKg') || 0) || null;
    const heightCm = Number(fd.get('heightCm') || 0) || null;
    if (!weightKg && !heightCm && !Number(fd.get('waistCm')) && !Number(fd.get('hipCm'))) {
      setError('Informe ao menos peso, altura ou circunferência.');
      setSavingMeasure(false);
      return;
    }
    try {
      await createMeasurement({
        patientId: patient.id,
        nutritionistId: user.uid,
        patientUserId: patient.patientUserId ?? null,
        date: String(fd.get('date') || new Date().toISOString().slice(0, 10)),
        weightKg,
        heightCm,
        waistCm: Number(fd.get('waistCm') || 0) || null,
        hipCm: Number(fd.get('hipCm') || 0) || null,
        bodyFatPct: Number(fd.get('bodyFatPct') || 0) || null,
        notes: String(fd.get('measureNotes') || ''),
        recordedBy: 'nutritionist',
      });
      e.currentTarget.reset();
      push('Medidas registradas.', 'success');
      await reload();
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setSavingMeasure(false);
    }
  }

  async function onDeleteMeasurement(measureId: string) {
    if (!window.confirm('Excluir este registro de medidas?')) return;
    try {
      await deleteMeasurement(measureId);
      push('Registro excluído.', 'info');
      await reload();
    } catch (err) {
      setError(friendlyFirebaseError(err));
    }
  }

  async function onDuplicateRx(rxId: string) {
    if (!user || !patient) return;
    setRxBusy(true);
    setError('');
    try {
      const newId = await duplicatePrescription(rxId, user.uid, patient.id);
      push('Cópia criada como rascunho.', 'success');
      navigate(`/app/pacientes/${patient.id}/prescricao/${newId}`);
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setRxBusy(false);
    }
  }

  async function onApplyTemplate(templateId: string) {
    if (!user || !patient) return;
    setRxBusy(true);
    setError('');
    try {
      const newId = await createPrescriptionFromTemplate(templateId, patient.id, user.uid);
      push('Modelo aplicado como rascunho.', 'success');
      navigate(`/app/pacientes/${patient.id}/prescricao/${newId}`);
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setRxBusy(false);
    }
  }

  const latest = measurements[0];
  const latestBmi = calcBmi(latest?.weightKg, latest?.heightCm);

  if (loading) {
    return (
      <p style={{ color: 'var(--np-muted)' }} aria-live="polite">
        Carregando ficha…
      </p>
    );
  }

  if (!patient) {
    return (
      <EmptyState
        title="Paciente não encontrado"
        description={error || 'Volte à lista e escolha outro paciente.'}
        actionLabel="Ver pacientes"
        actionTo="/app/pacientes"
      />
    );
  }

  return (
    <div>
      <nav className="breadcrumbs" aria-label="Você está em">
        <Link to="/app">Início</Link>
        <span>/</span>
        <Link to="/app/pacientes">Pacientes</Link>
        <span>/</span>
        <span>{patient.name}</span>
      </nav>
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

      {error && (
        <div className="alert error" style={{ marginBottom: '1rem' }} role="alert">
          {error}
        </div>
      )}
      {inviteCode && (
        <div className="alert success" style={{ marginBottom: '1rem' }} role="status">
          Código de convite: <strong>{inviteCode}</strong> — envie ao paciente para entrar no app.
          <button
            type="button"
            className="btn btn-ghost"
            style={{ marginLeft: '0.5rem' }}
            onClick={() => {
              void navigator.clipboard?.writeText(inviteCode);
              push('Código copiado.', 'success');
            }}
          >
            Copiar
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginLeft: '0.5rem' }}
            onClick={() => shareInviteWhatsApp(inviteCode)}
          >
            WhatsApp
          </button>
          {!patient.phone && (
            <span className="field-hint" style={{ display: 'block', marginTop: '0.5rem' }}>
              Sem telefone na ficha: o WhatsApp abre sem número — escolha o contato manualmente.
            </span>
          )}
        </div>
      )}

      {latest && (
        <div className="macros" style={{ marginBottom: '1.25rem' }} aria-label="Últimas medidas">
          <div className="macro-pill">
            <strong>{latest.weightKg != null ? `${latest.weightKg} kg` : '—'}</strong>
            <span>Peso</span>
          </div>
          <div className="macro-pill">
            <strong>{latest.heightCm != null ? `${latest.heightCm} cm` : '—'}</strong>
            <span>Altura</span>
          </div>
          <div className="macro-pill">
            <strong>{latestBmi != null ? latestBmi : '—'}</strong>
            <span>IMC · {bmiClassification(latestBmi)}</span>
          </div>
          <div className="macro-pill">
            <strong>{latest.date}</strong>
            <span>Última aferição</span>
          </div>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gap: '1rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
        }}
      >
        <form className="card-panel form-grid" onSubmit={saveAnam}>
          <h2 style={{ fontSize: '1.2rem' }}>Anamnese</h2>
          <p className="field-hint">Preencha o que for relevante nesta consulta.</p>
          <div className="field">
            <label htmlFor="chiefComplaint">Queixa principal</label>
            <textarea
              id="chiefComplaint"
              name="chiefComplaint"
              defaultValue={anamnesis?.chiefComplaint}
            />
          </div>
          <div className="field">
            <label htmlFor="goals">Objetivos</label>
            <textarea id="goals" name="goals" defaultValue={anamnesis?.goals} />
          </div>
          <div className="field">
            <label htmlFor="medicalHistory">Histórico clínico</label>
            <textarea
              id="medicalHistory"
              name="medicalHistory"
              defaultValue={anamnesis?.medicalHistory}
            />
          </div>
          <div className="field">
            <label htmlFor="medications">Medicamentos</label>
            <textarea id="medications" name="medications" defaultValue={anamnesis?.medications} />
          </div>
          <div className="field">
            <label htmlFor="allergies">Alergias</label>
            <textarea id="allergies" name="allergies" defaultValue={anamnesis?.allergies} />
          </div>
          <div className="field">
            <label htmlFor="foodRestrictions">Restrições alimentares</label>
            <textarea
              id="foodRestrictions"
              name="foodRestrictions"
              defaultValue={anamnesis?.foodRestrictions}
            />
          </div>
          <div className="field">
            <label htmlFor="lifestyle">Estilo de vida</label>
            <textarea id="lifestyle" name="lifestyle" defaultValue={anamnesis?.lifestyle} />
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="sleepHours">Horas de sono</label>
              <input
                id="sleepHours"
                name="sleepHours"
                type="number"
                min={0}
                max={24}
                defaultValue={anamnesis?.sleepHours ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="activityLevel">Atividade</label>
              <select
                id="activityLevel"
                name="activityLevel"
                defaultValue={anamnesis?.activityLevel || ''}
              >
                <option value="">—</option>
                <option value="sedentary">Sedentário</option>
                <option value="light">Leve</option>
                <option value="moderate">Moderado</option>
                <option value="intense">Intenso</option>
              </select>
            </div>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving} aria-busy={saving}>
            {saving ? 'Salvando…' : 'Salvar anamnese'}
          </button>
        </form>

        <section className="card-panel">
          <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>Prescrições</h2>
          {templates.length > 0 && (
            <div className="field" style={{ marginBottom: '0.85rem' }}>
              <label htmlFor="applyTemplate">Usar modelo salvo</label>
              <select
                id="applyTemplate"
                defaultValue=""
                disabled={rxBusy}
                onChange={(e) => {
                  const value = e.target.value;
                  e.target.value = '';
                  if (value) void onApplyTemplate(value);
                }}
              >
                <option value="" disabled>
                  Escolher modelo…
                </option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} · {t.totals?.kcal ?? 0} kcal
                  </option>
                ))}
              </select>
            </div>
          )}
          {prescriptions.length === 0 ? (
            <EmptyState
              title="Nenhuma dieta ainda"
              description="Monte a primeira prescrição para este paciente."
              actionLabel="Nova prescrição"
              actionTo={`/app/pacientes/${patient.id}/prescricao`}
            />
          ) : (
            <div className="table-wrap">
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
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <Link to={`/app/pacientes/${patient.id}/prescricao/${rx.id}`}>Editar</Link>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            disabled={rxBusy}
                            onClick={() => onDuplicateRx(rx.id)}
                          >
                            Duplicar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="card-panel" style={{ marginTop: '1rem' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>Evolução antropométrica</h2>
        <form className="form-grid" onSubmit={onSaveMeasurement} style={{ marginBottom: '1rem' }}>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="date">Data</label>
              <input
                id="date"
                name="date"
                type="date"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
              />
            </div>
            <div className="field">
              <label htmlFor="weightKg">Peso (kg)</label>
              <input id="weightKg" name="weightKg" type="number" min={0} step="0.1" />
            </div>
            <div className="field">
              <label htmlFor="heightCm">Altura (cm)</label>
              <input id="heightCm" name="heightCm" type="number" min={0} step="0.1" />
            </div>
            <div className="field">
              <label htmlFor="waistCm">Cintura (cm)</label>
              <input id="waistCm" name="waistCm" type="number" min={0} step="0.1" />
            </div>
            <div className="field">
              <label htmlFor="hipCm">Quadril (cm)</label>
              <input id="hipCm" name="hipCm" type="number" min={0} step="0.1" />
            </div>
            <div className="field">
              <label htmlFor="bodyFatPct">% gordura</label>
              <input id="bodyFatPct" name="bodyFatPct" type="number" min={0} max={100} step="0.1" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="measureNotes">Observações</label>
            <input id="measureNotes" name="measureNotes" />
          </div>
          <button className="btn btn-primary" type="submit" disabled={savingMeasure}>
            {savingMeasure ? 'Salvando…' : 'Registrar medidas'}
          </button>
        </form>

        {measurements.length === 0 ? (
          <p style={{ color: 'var(--np-muted)', margin: 0 }}>Nenhum registro ainda.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Peso</th>
                  <th>Altura</th>
                  <th>IMC</th>
                  <th>Cintura</th>
                  <th>Por</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {measurements.map((m) => {
                  const bmi = calcBmi(m.weightKg, m.heightCm);
                  return (
                    <tr key={m.id}>
                      <td>{m.date}</td>
                      <td>{m.weightKg != null ? `${m.weightKg} kg` : '—'}</td>
                      <td>{m.heightCm != null ? `${m.heightCm} cm` : '—'}</td>
                      <td>
                        {bmi != null ? (
                          <>
                            {bmi} <span style={{ color: 'var(--np-muted)' }}>({bmiClassification(bmi)})</span>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{m.waistCm != null ? `${m.waistCm} cm` : '—'}</td>
                      <td>{m.recordedBy === 'patient' ? 'App' : 'Consultório'}</td>
                      <td>
                        <button type="button" className="btn btn-ghost" onClick={() => onDeleteMeasurement(m.id)}>
                          Excluir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card-panel" style={{ marginTop: '1rem' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>Diário do app</h2>
        {mealLogs.length === 0 ? (
          <p style={{ color: 'var(--np-muted)', margin: 0 }}>
            Ainda sem registros. Quando o paciente anotar refeições no app, elas aparecem aqui.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {mealLogs.map((log) => (
              <article
                key={log.id}
                style={{
                  border: '1px solid rgba(20,32,26,0.08)',
                  borderRadius: 12,
                  padding: '0.85rem 1rem',
                }}
              >
                <strong>
                  {log.mealName || 'Refeição'} · {log.date}
                </strong>
                <p style={{ margin: '0.4rem 0 0' }}>{log.notes}</p>
                {log.photoUrl ? (
                  <img
                    src={log.photoUrl}
                    alt={`Foto do diário: ${log.mealName || 'refeição'}`}
                    style={{
                      display: 'block',
                      marginTop: '0.65rem',
                      maxWidth: '100%',
                      width: 280,
                      borderRadius: 10,
                    }}
                  />
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
