import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  MEAL_TEMPLATES,
  scaleNutrients,
  prescriptionTotals,
  type FoodItem,
  type Meal,
  type Patient,
  type PrescriptionItem,
} from '@nutripro/shared';
import { useAuth } from '../lib/auth';
import {
  activatePrescription,
  createCustomFood,
  getPatient,
  getPrescription,
  listDietTemplates,
  listFoods,
  saveDietTemplate,
  savePrescription,
} from '../lib/api';
import { friendlyFirebaseError } from '../lib/errors';
import { useToast } from '../components/Toast';
import { dietWhatsAppMessage, openWhatsApp } from '../lib/whatsapp';
import type { DietTemplate } from '@nutripro/shared';
import './Prescription.css';

function emptyMeals(): Meal[] {
  return MEAL_TEMPLATES.slice(0, 5).map((t) => ({
    id: t.id,
    name: t.name,
    time: t.time,
    items: [],
  }));
}

export function PrescriptionEditorPage() {
  const { id: patientId = '', prescriptionId } = useParams();
  const { user, profile } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [title, setTitle] = useState('Plano alimentar');
  const [notes, setNotes] = useState('');
  const [meals, setMeals] = useState<Meal[]>(emptyMeals);
  const [search, setSearch] = useState('');
  const [activeMealId, setActiveMealId] = useState(MEAL_TEMPLATES[0]!.id);
  const [savedId, setSavedId] = useState<string | undefined>(prescriptionId);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [showCustomFood, setShowCustomFood] = useState(false);
  const [savingFood, setSavingFood] = useState(false);
  const [templates, setTemplates] = useState<DietTemplate[]>([]);

  const totals = useMemo(() => prescriptionTotals(meals), [meals]);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return foods.slice(0, 40);
    return foods.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 40);
  }, [foods, search]);

  async function reloadFoods() {
    if (!user) return;
    setFoods(await listFoods(user.uid));
  }

  useEffect(() => {
    if (!user) return;
    reloadFoods().catch((err) => setError(friendlyFirebaseError(err)));
    listDietTemplates(user.uid)
      .then(setTemplates)
      .catch(() => setTemplates([]));
  }, [user]);

  useEffect(() => {
    if (!patientId) return;
    getPatient(patientId).then(setPatient).catch(() => setPatient(null));
  }, [patientId]);

  useEffect(() => {
    if (!prescriptionId) return;
    getPrescription(prescriptionId).then((rx) => {
      if (!rx) return;
      setTitle(rx.title);
      setNotes(rx.notes || '');
      setMeals(rx.meals?.length ? rx.meals : emptyMeals());
      setSavedId(rx.id);
    });
  }, [prescriptionId]);

  function shareDietWhatsApp() {
    const name = patient?.name || 'paciente';
    openWhatsApp(
      patient?.phone,
      dietWhatsAppMessage(name, { title, meals, totals, notes }, profile?.name),
    );
  }

  function addFood(food: FoodItem) {
    const grams = food.servingGrams || 100;
    const item: PrescriptionItem = {
      foodId: food.id,
      foodName: food.name,
      quantityGrams: grams,
      nutrients: scaleNutrients(food.nutrientsPer100g, grams),
    };
    setMeals((prev) =>
      prev.map((m) => (m.id === activeMealId ? { ...m, items: [...m.items, item] } : m)),
    );
  }

  async function onCreateCustomFood(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    setSavingFood(true);
    setError('');
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('foodName') || '').trim();
    if (!name) {
      setError('Informe o nome do alimento.');
      setSavingFood(false);
      return;
    }
    try {
      const food = await createCustomFood(user.uid, {
        name,
        servingLabel: String(fd.get('servingLabel') || '100 g'),
        servingGrams: Number(fd.get('servingGrams') || 100) || 100,
        nutrientsPer100g: {
          kcal: Number(fd.get('kcal') || 0) || 0,
          protein: Number(fd.get('protein') || 0) || 0,
          carbs: Number(fd.get('carbs') || 0) || 0,
          fat: Number(fd.get('fat') || 0) || 0,
          fiber: Number(fd.get('fiber') || 0) || 0,
        },
      });
      await reloadFoods();
      addFood(food);
      e.currentTarget.reset();
      setShowCustomFood(false);
      push(`Alimento “${food.name}” salvo e adicionado.`, 'success');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setSavingFood(false);
    }
  }

  function updateItemGrams(mealId: string, index: number, grams: number) {
    setMeals((prev) =>
      prev.map((m) => {
        if (m.id !== mealId) return m;
        const items = m.items.map((it, i) => {
          if (i !== index) return it;
          const food = foods.find((f) => f.id === it.foodId);
          const per100 = food?.nutrientsPer100g ?? {
            kcal: (it.nutrients.kcal / it.quantityGrams) * 100,
            protein: (it.nutrients.protein / it.quantityGrams) * 100,
            carbs: (it.nutrients.carbs / it.quantityGrams) * 100,
            fat: (it.nutrients.fat / it.quantityGrams) * 100,
            fiber: ((it.nutrients.fiber ?? 0) / it.quantityGrams) * 100,
          };
          return {
            ...it,
            quantityGrams: grams,
            nutrients: scaleNutrients(per100, grams),
          };
        });
        return { ...m, items };
      }),
    );
  }

  function removeItem(mealId: string, index: number) {
    setMeals((prev) =>
      prev.map((m) =>
        m.id === mealId ? { ...m, items: m.items.filter((_, i) => i !== index) } : m,
      ),
    );
  }

  async function save(asActive = false) {
    if (!user || !patientId) return;
    setBusy(true);
    setError('');
    try {
      const id = await savePrescription({
        id: savedId,
        patientId,
        nutritionistId: user.uid,
        title,
        status: 'draft',
        meals,
        notes,
        totals,
      });
      setSavedId(id);
      if (asActive) {
        await activatePrescription(id, patientId, user.uid);
        push('Plano ativado para o paciente.', 'success');
      } else {
        push('Rascunho salvo.', 'success');
      }
      navigate(`/app/pacientes/${patientId}`);
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  async function onSaveAsTemplate() {
    if (!user) return;
    if (meals.every((m) => m.items.length === 0)) {
      setError('Monte ao menos um item antes de salvar o modelo.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await saveDietTemplate({
        nutritionistId: user.uid,
        title: title.trim() || 'Modelo de dieta',
        notes,
        meals,
        totals,
      });
      setTemplates(await listDietTemplates(user.uid));
      push('Modelo salvo. Você pode reutilizar na ficha do paciente.', 'success');
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  function applyTemplateLocal(tpl: DietTemplate) {
    setTitle(tpl.title);
    setNotes(tpl.notes || '');
    setMeals(tpl.meals?.length ? tpl.meals : emptyMeals());
    push(`Modelo “${tpl.title}” carregado. Salve para gravar neste paciente.`, 'info');
  }

  return (
    <div className="rx-page">
      <nav className="breadcrumbs" aria-label="Você está em">
        <Link to="/app">Início</Link>
        <span>/</span>
        <Link to="/app/pacientes">Pacientes</Link>
        <span>/</span>
        <Link to={`/app/pacientes/${patientId}`}>Ficha</Link>
        <span>/</span>
        <span>Prescrição</span>
      </nav>
      <div className="page-header">
        <div>
          <h1>Prescrição alimentar</h1>
          <p>
            Monte as refeições à esquerda e busque alimentos à direita. Rascunho não aparece para o
            paciente até ativar.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }} className="no-print">
          <button type="button" className="btn btn-secondary" onClick={() => setPreview((v) => !v)}>
            {preview ? 'Editar' : 'Preview paciente'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setPreview(true);
              window.setTimeout(() => window.print(), 150);
            }}
          >
            Imprimir
          </button>
          <button type="button" className="btn btn-secondary" onClick={shareDietWhatsApp}>
            WhatsApp dieta
          </button>
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void onSaveAsTemplate()}>
            Salvar modelo
          </button>
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => save(false)}>
            Salvar rascunho
          </button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save(true)}>
            Ativar plano
          </button>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {!preview && templates.length > 0 && (
        <div className="card-panel no-print" style={{ marginBottom: '1rem' }}>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="loadTemplate">Carregar modelo nesta edição</label>
            <select
              id="loadTemplate"
              defaultValue=""
              onChange={(e) => {
                const tpl = templates.find((t) => t.id === e.target.value);
                e.target.value = '';
                if (tpl) applyTemplateLocal(tpl);
              }}
            >
              <option value="" disabled>
                Escolher…
              </option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} · {t.totals?.kcal ?? 0} kcal
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="macros" style={{ marginBottom: '1rem' }}>
        <div className="macro-pill">
          <strong>{totals.kcal}</strong>
          <span>kcal</span>
        </div>
        <div className="macro-pill">
          <strong>{totals.protein}g</strong>
          <span>Proteína</span>
        </div>
        <div className="macro-pill">
          <strong>{totals.carbs}g</strong>
          <span>Carboidrato</span>
        </div>
        <div className="macro-pill">
          <strong>{totals.fat}g</strong>
          <span>Gordura</span>
        </div>
      </div>

      {preview ? (
        <section className="card-panel patient-preview print-sheet">
          <header className="print-only print-brand">
            <strong>NutriPro</strong>
            {profile?.name ? <span>{profile.name}{profile.crn ? ` · CRN ${profile.crn}` : ''}</span> : null}
            {patient ? <span>Paciente: {patient.name}</span> : null}
          </header>
          <h2>{title}</h2>
          {notes && <p className="preview-notes">{notes}</p>}
          {meals.map((meal) => (
            <div key={meal.id} className="preview-meal">
              <div className="preview-meal-head">
                <strong>{meal.name}</strong>
                <span>{meal.time}</span>
              </div>
              {meal.items.length === 0 ? (
                <p>Sem itens</p>
              ) : (
                <ul>
                  {meal.items.map((it, idx) => (
                    <li key={`${it.foodId}-${idx}`}>
                      {it.foodName} · {it.quantityGrams}g · {it.nutrients.kcal} kcal
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          <p className="print-macros">
            Totais: {totals.kcal} kcal · P {totals.protein}g · C {totals.carbs}g · G {totals.fat}g
          </p>
        </section>
      ) : (
        <div className="rx-layout">
          <section className="card-panel">
            <div className="field" style={{ marginBottom: '1rem' }}>
              <label>Título do plano</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="meal-tabs">
              {meals.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={m.id === activeMealId ? 'active' : ''}
                  onClick={() => setActiveMealId(m.id)}
                >
                  {m.name}
                  <small>{m.items.length}</small>
                </button>
              ))}
            </div>

            {meals
              .filter((m) => m.id === activeMealId)
              .map((meal) => (
                <div key={meal.id} className="meal-editor">
                  {meal.items.length === 0 ? (
                    <p style={{ color: 'var(--np-muted)' }}>
                      Selecione alimentos à direita para montar esta refeição.
                    </p>
                  ) : (
                    <ul className="item-list">
                      {meal.items.map((it, idx) => (
                        <li key={`${it.foodId}-${idx}`}>
                          <div>
                            <strong>{it.foodName}</strong>
                            <span>
                              {it.nutrients.kcal} kcal · P {it.nutrients.protein}g · C{' '}
                              {it.nutrients.carbs}g · G {it.nutrients.fat}g
                            </span>
                          </div>
                          <div className="item-actions">
                            <input
                              type="number"
                              min={1}
                              value={it.quantityGrams}
                              onChange={(e) =>
                                updateItemGrams(meal.id, idx, Number(e.target.value) || 1)
                              }
                            />
                            <span>g</span>
                            <button type="button" className="btn btn-ghost" onClick={() => removeItem(meal.id, idx)}>
                              Remover
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}

            <div className="field" style={{ marginTop: '1rem' }}>
              <label>Notas para o paciente</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </section>

          <aside className="card-panel food-picker">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Alimentos</h2>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowCustomFood((v) => !v)}
              >
                {showCustomFood ? 'Fechar' : '+ Novo'}
              </button>
            </div>
            {showCustomFood && (
              <form className="form-grid" onSubmit={onCreateCustomFood} style={{ margin: '0.75rem 0' }}>
                <div className="field">
                  <label htmlFor="foodName">Nome</label>
                  <input id="foodName" name="foodName" required placeholder="Ex.: Pão caseiro" />
                </div>
                <div className="form-grid two">
                  <div className="field">
                    <label htmlFor="servingGrams">Porção (g)</label>
                    <input id="servingGrams" name="servingGrams" type="number" min={1} defaultValue={100} />
                  </div>
                  <div className="field">
                    <label htmlFor="servingLabel">Rótulo</label>
                    <input id="servingLabel" name="servingLabel" defaultValue="100 g" />
                  </div>
                </div>
                <p className="field-hint">Valores nutricionais por 100 g</p>
                <div className="form-grid two">
                  <div className="field">
                    <label htmlFor="kcal">kcal</label>
                    <input id="kcal" name="kcal" type="number" min={0} step="0.1" defaultValue={0} />
                  </div>
                  <div className="field">
                    <label htmlFor="protein">Proteína</label>
                    <input id="protein" name="protein" type="number" min={0} step="0.1" defaultValue={0} />
                  </div>
                  <div className="field">
                    <label htmlFor="carbs">Carboidrato</label>
                    <input id="carbs" name="carbs" type="number" min={0} step="0.1" defaultValue={0} />
                  </div>
                  <div className="field">
                    <label htmlFor="fat">Gordura</label>
                    <input id="fat" name="fat" type="number" min={0} step="0.1" defaultValue={0} />
                  </div>
                </div>
                <input type="hidden" name="fiber" value="0" />
                <button className="btn btn-secondary" type="submit" disabled={savingFood}>
                  {savingFood ? 'Salvando…' : 'Salvar e adicionar'}
                </button>
              </form>
            )}
            <div className="field">
              <label htmlFor="food-search">Buscar</label>
              <input
                id="food-search"
                placeholder="Ex: frango, aveia…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <ul className="food-list">
              {filteredFoods.map((food) => (
                <li key={food.id}>
                  <div>
                    <strong>
                      {food.name}
                      {food.source === 'custom' ? ' · seu' : ''}
                    </strong>
                    <span>
                      {food.servingLabel} · {food.nutrientsPer100g.kcal} kcal/100g
                    </span>
                  </div>
                  <button type="button" className="btn btn-secondary" onClick={() => addFood(food)}>
                    +
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
