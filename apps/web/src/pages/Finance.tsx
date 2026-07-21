import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Patient, Payment } from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import {
  createPayment,
  deletePayment,
  listPatients,
  listPayments,
  updatePaymentStatus,
} from '../lib/api';
import { friendlyFirebaseError } from '../lib/errors';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/EmptyState';

function formatMoney(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

export function FinancePage() {
  const { user } = useAuth();
  const { push } = useToast();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function reload() {
    if (!user) return;
    const [p, pay] = await Promise.all([listPatients(user.uid), listPayments(user.uid)]);
    setPatients(p);
    setPayments(pay);
  }

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    reload()
      .catch((err) => setError(friendlyFirebaseError(err)))
      .finally(() => setLoading(false));
  }, [user]);

  const totals = useMemo(() => {
    const paid = payments.filter((p) => p.status === 'paid').reduce((s, p) => s + (p.amount || 0), 0);
    const pending = payments
      .filter((p) => p.status === 'pending')
      .reduce((s, p) => s + (p.amount || 0), 0);
    return { paid, pending };
  }, [payments]);

  async function onCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError('');
    const fd = new FormData(e.currentTarget);
    const patientId = String(fd.get('patientId') || '');
    const patient = patients.find((p) => p.id === patientId);
    const amount = Number(String(fd.get('amount') || '0').replace(',', '.'));
    if (!patient || !(amount > 0)) {
      setError('Informe paciente e valor válido.');
      setSaving(false);
      return;
    }
    try {
      await createPayment({
        nutritionistId: user.uid,
        patientId: patient.id,
        patientName: patient.name,
        description: String(fd.get('description') || 'Consulta') || 'Consulta',
        amount,
        status: (String(fd.get('status') || 'pending') as Payment['status']) || 'pending',
        paidAt: String(fd.get('status')) === 'paid' ? new Date().toISOString() : null,
      });
      e.currentTarget.reset();
      push('Lançamento criado.', 'success');
      await reload();
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(id: string, status: Payment['status']) {
    try {
      await updatePaymentStatus(id, status);
      push(status === 'paid' ? 'Marcado como pago.' : 'Atualizado.', 'success');
      await reload();
    } catch (err) {
      setError(friendlyFirebaseError(err));
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm('Excluir este lançamento?')) return;
    try {
      await deletePayment(id);
      push('Lançamento excluído.', 'info');
      await reload();
    } catch (err) {
      setError(friendlyFirebaseError(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Financeiro</h1>
          <p>Controle simples de recebimentos por paciente.</p>
        </div>
      </div>

      <div className="macros" style={{ marginBottom: '1.25rem' }}>
        <div className="macro-pill">
          <strong>{loading ? '…' : formatMoney(totals.paid)}</strong>
          <span>Recebido</span>
        </div>
        <div className="macro-pill">
          <strong>{loading ? '…' : formatMoney(totals.pending)}</strong>
          <span>Em aberto</span>
        </div>
        <div className="macro-pill">
          <strong>{loading ? '…' : payments.length}</strong>
          <span>Lançamentos</span>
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
          <h2 style={{ fontSize: '1.2rem' }}>Novo lançamento</h2>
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
            <label htmlFor="description">Descrição</label>
            <input id="description" name="description" defaultValue="Consulta" required />
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="amount">Valor (R$)</label>
              <input id="amount" name="amount" type="number" min={0} step="0.01" required />
            </div>
            <div className="field">
              <label htmlFor="status">Status</label>
              <select id="status" name="status" defaultValue="pending">
                <option value="pending">Em aberto</option>
                <option value="paid">Pago</option>
              </select>
            </div>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving || patients.length === 0}>
            {saving ? 'Salvando…' : 'Lançar'}
          </button>
        </form>

        <section className="card-panel">
          <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>Lançamentos</h2>
          {loading ? (
            <p style={{ color: 'var(--np-muted)' }}>Carregando…</p>
          ) : payments.length === 0 ? (
            <EmptyState title="Sem lançamentos" description="Registre o primeiro recebimento ao lado." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Paciente</th>
                    <th>Descrição</th>
                    <th>Valor</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link to={`/app/pacientes/${p.patientId}`}>{p.patientName}</Link>
                      </td>
                      <td>{p.description}</td>
                      <td>{formatMoney(p.amount)}</td>
                      <td>
                        <span className={`badge ${p.status === 'pending' ? 'draft' : ''}`}>
                          {p.status === 'paid' ? 'Pago' : p.status === 'cancelled' ? 'Cancelado' : 'Em aberto'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          {p.status !== 'paid' && (
                            <button type="button" className="btn btn-secondary" onClick={() => setStatus(p.id, 'paid')}>
                              Pagar
                            </button>
                          )}
                          <button type="button" className="btn btn-danger" onClick={() => onDelete(p.id)}>
                            Excluir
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
    </div>
  );
}
