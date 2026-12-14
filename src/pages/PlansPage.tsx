import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowDown, ArrowUp, ClipboardList, Dumbbell, Edit3, Plus, Trash2 } from 'lucide-react';
import { kovrApi } from '../api/kovrApi';
import { ApiError } from '../api/client';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { useToast } from '../components/ToastProvider';
import type { CreateExerciseRequest, Exercise, PlanItemRequest, PlanRequest, WorkoutPlan } from '../types/api';

interface DraftPlanItem {
  key: string;
  exercicioId: string;
  seriesAlvo: string;
  repeticoesAlvo: string;
  descansoSegOverride: string;
}

function createDraftItem(exercicioId = ''): DraftPlanItem {
  return {
    key: crypto.randomUUID(),
    exercicioId,
    seriesAlvo: '3',
    repeticoesAlvo: '8-12',
    descansoSegOverride: '',
  };
}

export function PlansPage() {
  const { notify } = useToast();
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null | undefined>(undefined);

  async function loadData() {
    setLoading(true);
    try {
      const [nextPlans, nextExercises] = await Promise.all([kovrApi.getPlans(), kovrApi.getExercises()]);
      setPlans(nextPlans);
      setExercises(nextExercises);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível carregar os planos.', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const totalItems = useMemo(() => plans.reduce((sum, plan) => sum + plan.itens.length, 0), [plans]);

  async function createExercise(request: CreateExerciseRequest): Promise<Exercise> {
    const exercise = await kovrApi.createExercise(request);
    setExercises((current) => [...current, exercise].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
    notify('Exercício personalizado adicionado ao catálogo.', 'success');
    return exercise;
  }

  async function savePlan(request: PlanRequest) {
    try {
      const saved = editingPlan
        ? await kovrApi.updatePlan(editingPlan.id, request)
        : await kovrApi.createPlan(request);
      setPlans((current) => editingPlan
        ? current.map((plan) => plan.id === saved.id ? saved : plan)
        : [...current, saved].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
      setEditingPlan(undefined);
      notify(editingPlan ? 'Plano atualizado.' : 'Plano criado.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível salvar o plano.', 'error');
      throw error;
    }
  }

  async function deletePlan(plan: WorkoutPlan) {
    if (!window.confirm(`Excluir o plano “${plan.nome}”?`)) return;
    try {
      await kovrApi.deletePlan(plan.id);
      setPlans((current) => current.filter((entry) => entry.id !== plan.id));
      notify('Plano removido.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível excluir o plano.', 'error');
    }
  }

  if (loading) return <LoadingState label="Carregando planos" />;

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="page-kicker">PLANEJE COM INTENÇÃO</div>
          <h1>Planos de treino<span className="brand-dot">.</span></h1>
          <p>Estruture sua rotina. A consistência transforma o plano em progresso.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-primary" onClick={() => setEditingPlan(null)}>
            <Plus size={15} /> Novo plano
          </button>
        </div>
      </div>

      <div className="plan-summary-strip">
        <div><span className="eyebrow">PLANOS ATIVOS</span><strong className="numeric">{plans.length.toString().padStart(2, '0')}</strong></div>
        <div className="strip-divider" />
        <div><span className="eyebrow">EXERCÍCIOS PROGRAMADOS</span><strong className="numeric">{totalItems.toString().padStart(2, '0')}</strong></div>
        <div className="strip-spacer" />
        <div className="strip-note"><Dumbbell size={15} /> Catálogo com {exercises.length} exercícios</div>
      </div>

      {plans.length ? (
        <section className="plans-grid">
          {plans.map((plan, index) => (
            <article className="plan-card" key={plan.id}>
              <div className="plan-card-top">
                <span className="plan-index">PLANO {String(index + 1).padStart(2, '0')}</span>
                <div className="plan-actions">
                  <button type="button" className="icon-button" aria-label={`Editar ${plan.nome}`} onClick={() => setEditingPlan(plan)}>
                    <Edit3 size={15} />
                  </button>
                  <button type="button" className="icon-button danger" aria-label={`Excluir ${plan.nome}`} onClick={() => void deletePlan(plan)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <h2>{plan.nome}</h2>
              <p className="plan-description">{plan.descricao || 'Rotina de treino sem descrição.'}</p>
              <div className="plan-meta">
                <span><Dumbbell size={13} /> {plan.itens.length} exercícios</span>
                <span><ClipboardList size={13} /> {plan.itens.reduce((sum, item) => sum + item.seriesAlvo, 0)} séries alvo</span>
              </div>
              <div className="plan-items-preview">
                {plan.itens.slice(0, 4).map((item) => (
                  <div className="plan-item-preview" key={item.id}>
                    <span className="plan-order">{String(item.ordem).padStart(2, '0')}</span>
                    <span className="plan-exercise-name">{item.exercicioNome}</span>
                    <span className="plan-target">{item.seriesAlvo} × {item.repeticoesAlvo}</span>
                  </div>
                ))}
                {plan.itens.length > 4 && <span className="plan-more">+{plan.itens.length - 4} exercícios</span>}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="panel plans-empty">
          <EmptyState
            icon={<Dumbbell size={20} />}
            title="Nenhum plano por enquanto"
            description="Crie sua primeira rotina com exercícios, séries-alvo e intervalos personalizados."
            action={<button type="button" className="btn btn-primary" onClick={() => setEditingPlan(null)}><Plus size={14} /> Criar primeiro plano</button>}
          />
        </section>
      )}

      {editingPlan !== undefined && (
        <PlanEditor
          plan={editingPlan}
          exercises={exercises}
          onClose={() => setEditingPlan(undefined)}
          onSave={savePlan}
          onCreateExercise={createExercise}
        />
      )}
    </>
  );
}

function PlanEditor({
  plan,
  exercises,
  onClose,
  onSave,
  onCreateExercise,
}: {
  plan: WorkoutPlan | null;
  exercises: Exercise[];
  onClose: () => void;
  onSave: (request: PlanRequest) => Promise<void>;
  onCreateExercise: (request: CreateExerciseRequest) => Promise<Exercise>;
}) {
  const [name, setName] = useState(plan?.nome ?? '');
  const [description, setDescription] = useState(plan?.descricao ?? '');
  const [items, setItems] = useState<DraftPlanItem[]>(() => plan?.itens
    .slice()
    .sort((a, b) => a.ordem - b.ordem)
    .map((item) => ({
      key: item.id,
      exercicioId: item.exercicioId,
      seriesAlvo: String(item.seriesAlvo),
      repeticoesAlvo: item.repeticoesAlvo,
      descansoSegOverride: item.descansoSegOverride === null ? '' : String(item.descansoSegOverride),
    })) ?? []);
  const [creatingExercise, setCreatingExercise] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateItem(key: string, patch: Partial<DraftPlanItem>) {
    setItems((current) => current.map((item) => item.key === key ? { ...item, ...patch } : item));
  }

  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const request: PlanRequest = {
      nome: name.trim(),
      descricao: description.trim() || null,
      itens: items.map((item, index): PlanItemRequest => ({
        exercicioId: item.exercicioId,
        ordem: index + 1,
        seriesAlvo: Number(item.seriesAlvo),
        repeticoesAlvo: item.repeticoesAlvo.trim(),
        descansoSegOverride: item.descansoSegOverride === '' ? null : Number(item.descansoSegOverride),
      })),
    };
    if (!request.itens.length) {
      setError('Adicione ao menos um exercício ao plano.');
      return;
    }
    if (request.itens.some((item) => !item.exercicioId || !item.seriesAlvo || !item.repeticoesAlvo)) {
      setError('Preencha exercício, séries e repetições em todos os itens.');
      return;
    }
    setSaving(true);
    try {
      await onSave(request);
    } catch (saveError) {
      if (saveError instanceof ApiError) setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function submitExercise(request: CreateExerciseRequest) {
    const exercise = await onCreateExercise(request);
    setItems((current) => [...current, createDraftItem(exercise.id)]);
    setCreatingExercise(false);
  }

  return (
    <>
      <Dialog
        title={plan ? 'Editar plano' : 'Novo plano'}
        description="Organize a sequência e as metas do seu treino."
        onClose={onClose}
        wide
      >
        <form onSubmit={(event) => void submit(event)}>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="plan-name">Nome do plano</label>
              <input id="plan-name" className="form-control" maxLength={120} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Treino A · Superior" />
            </div>
            <div className="form-field">
              <label htmlFor="plan-description">Descrição <span className="optional-label">OPCIONAL</span></label>
              <input id="plan-description" className="form-control" maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Foco e observações da rotina" />
            </div>
          </div>

          <div className="section-heading editor-section-heading">
            <div>
              <div className="section-title"><span className="section-index">01</span><h2>Sequência de exercícios</h2></div>
              <p>Use as setas para ajustar a ordem do treino.</p>
            </div>
            <div className="editor-actions">
              <button type="button" className="btn btn-outline btn-small" onClick={() => setCreatingExercise(true)}><Plus size={13} /> Novo exercício</button>
              <button type="button" className="btn btn-outline btn-small" onClick={() => setItems((current) => [...current, createDraftItem(exercises[0]?.id ?? '')])}><Plus size={13} /> Adicionar</button>
            </div>
          </div>

          <div className="editor-items">
            {items.map((item, index) => (
              <div className="editor-item" key={item.key}>
                <div className="editor-item-order">{String(index + 1).padStart(2, '0')}</div>
                <div className="form-field editor-exercise-select">
                  <label htmlFor={`exercise-${item.key}`}>Exercício</label>
                  <select id={`exercise-${item.key}`} className="form-control" required value={item.exercicioId} onChange={(event) => updateItem(item.key, { exercicioId: event.target.value })}>
                    <option value="" disabled>Selecione</option>
                    {exercises.map((exercise) => <option value={exercise.id} key={exercise.id}>{exercise.nome} · {exercise.grupoMuscular}</option>)}
                  </select>
                </div>
                <div className="form-field editor-number">
                  <label htmlFor={`series-${item.key}`}>Séries</label>
                  <input id={`series-${item.key}`} className="form-control" type="number" min="1" max="30" required value={item.seriesAlvo} onChange={(event) => updateItem(item.key, { seriesAlvo: event.target.value })} />
                </div>
                <div className="form-field editor-reps">
                  <label htmlFor={`reps-${item.key}`}>Repetições</label>
                  <input id={`reps-${item.key}`} className="form-control" required maxLength={40} value={item.repeticoesAlvo} onChange={(event) => updateItem(item.key, { repeticoesAlvo: event.target.value })} />
                </div>
                <div className="form-field editor-rest">
                  <label htmlFor={`rest-${item.key}`}>Descanso s</label>
                  <input id={`rest-${item.key}`} className="form-control" type="number" min="0" max="3600" placeholder="Padrão" value={item.descansoSegOverride} onChange={(event) => updateItem(item.key, { descansoSegOverride: event.target.value })} />
                </div>
                <div className="editor-row-actions">
                  <button type="button" className="icon-button" aria-label="Mover para cima" disabled={index === 0} onClick={() => moveItem(index, -1)}><ArrowUp size={14} /></button>
                  <button type="button" className="icon-button" aria-label="Mover para baixo" disabled={index === items.length - 1} onClick={() => moveItem(index, 1)}><ArrowDown size={14} /></button>
                  <button type="button" className="icon-button danger" aria-label="Remover exercício" onClick={() => setItems((current) => current.filter((entry) => entry.key !== item.key))}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
            {!items.length && <div className="editor-empty">Adicione um exercício para começar a estruturar o plano.</div>}
          </div>

          {error && <div className="form-error editor-error">{error}</div>}
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Salvando...' : plan ? 'Salvar alterações' : 'Criar plano'}</button>
          </div>
        </form>
      </Dialog>

      {creatingExercise && (
        <ExerciseDialog
          onClose={() => setCreatingExercise(false)}
          onSave={submitExercise}
        />
      )}
    </>
  );
}

function ExerciseDialog({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (request: CreateExerciseRequest) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [group, setGroup] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({ nome: name.trim(), grupoMuscular: group.trim(), descricao: description.trim() || null });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Não foi possível criar o exercício.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog title="Novo exercício" description="O rascunho do plano fica preservado." onClose={onClose}>
      <form onSubmit={(event) => void submit(event)}>
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="custom-exercise-name">Nome</label>
            <input id="custom-exercise-name" className="form-control" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Remada unilateral" />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="custom-exercise-group">Grupo muscular</label>
            <input id="custom-exercise-group" className="form-control" required maxLength={60} value={group} onChange={(event) => setGroup(event.target.value)} placeholder="Ex.: Costas" />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="custom-exercise-description">Descrição <span className="optional-label">OPCIONAL</span></label>
            <textarea id="custom-exercise-description" className="form-control" maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Notas sobre execução ou equipamento" />
          </div>
        </div>
        {error && <div className="form-error editor-error">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Salvando...' : 'Criar exercício'}</button>
        </div>
      </form>
    </Dialog>
  );
}
