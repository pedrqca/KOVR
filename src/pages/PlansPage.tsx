import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowDown, ArrowUp, ClipboardList, Dumbbell, Pencil, Plus, Trash2 } from 'lucide-react';
import { kovrApi } from '../api/kovrApi';
import { ApiError } from '../api/client';
import { ConfirmWarningModal } from '../components/ConfirmWarningModal';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { FormFieldError } from '../components/FormFieldError';
import { LoadErrorState } from '../components/LoadErrorState';
import { SearchableSelect } from '../components/SearchableSelect';
import { PlansSkeleton } from '../components/Skeleton';
import { useToast } from '../components/ToastProvider';
import { numericFieldError, setFieldError, type FieldErrors } from '../utils/formValidation';
import type { CreateExerciseRequest, Exercise, PlanItemRequest, PlanRequest, UserProfile, WorkoutPlan } from '../types/api';

const MUSCLE_GROUPS = ['Peito', 'Costas', 'Pernas', 'Ombros', 'Braços', 'Core / Abdômen', 'Cardio / Outro'];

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
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null | undefined>(undefined);
  const [deletingPlan, setDeletingPlan] = useState<WorkoutPlan | null>(null);

  async function loadData() {
    setLoading(true);
    setLoadError(false);
    try {
      const [nextPlans, nextExercises, nextProfile] = await Promise.all([
        kovrApi.getPlans(),
        kovrApi.getExercises(),
        kovrApi.getMe(),
      ]);
      setPlans(nextPlans);
      setExercises(nextExercises);
      setProfile(nextProfile);
    } catch (error) {
      setLoadError(true);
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
    await kovrApi.deletePlan(plan.id);
    setPlans((current) => current.filter((entry) => entry.id !== plan.id));
    notify('Plano removido. O histórico de treinos foi preservado.', 'success');
  }

  if (loading) return <PlansSkeleton />;
  if (loadError) {
    return (
      <LoadErrorState
        title="Não foi possível carregar os planos"
        description="Confirme sua conexão com a API e tente novamente."
        onRetry={() => void loadData()}
      />
    );
  }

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
                  <button type="button" className="icon-button action-icon-button" aria-label={`Editar plano ${plan.nome}`} title={`Editar plano ${plan.nome}`} onClick={() => setEditingPlan(plan)}>
                    <Pencil size={15} />
                  </button>
                  <button type="button" className="icon-button action-icon-button danger" aria-label={`Excluir plano ${plan.nome}`} title={`Excluir plano ${plan.nome}`} onClick={() => setDeletingPlan(plan)}>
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
                    <span className="plan-rest">{item.descansoSegOverride ?? profile?.descansoPadraoSeg ?? 90}s</span>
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
          defaultRestSeconds={profile?.descansoPadraoSeg ?? 90}
          onClose={() => setEditingPlan(undefined)}
          onSave={savePlan}
          onCreateExercise={createExercise}
        />
      )}
      {deletingPlan && (
        <ConfirmWarningModal
          title="Excluir plano?"
          description="O plano e seus itens serão removidos; o histórico dos treinos passados será preservado."
          context={deletingPlan.nome}
          contextLabel="PLANO"
          confirmLabel="Excluir plano"
          onConfirm={() => deletePlan(deletingPlan)}
          onClose={() => setDeletingPlan(null)}
        />
      )}
    </>
  );
}

function PlanEditor({
  plan,
  exercises,
  defaultRestSeconds,
  onClose,
  onSave,
  onCreateExercise,
}: {
  plan: WorkoutPlan | null;
  exercises: Exercise[];
  defaultRestSeconds: number;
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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function updateItem(key: string, patch: Partial<DraftPlanItem>) {
    setItems((current) => current.map((item) => item.key === key ? { ...item, ...patch } : item));
    if ('exercicioId' in patch) {
      setFieldError(setFieldErrors, `${key}.exercise`, patch.exercicioId ? null : 'Selecione um exercício.', true);
    }
    if (patch.seriesAlvo !== undefined) {
      setFieldError(setFieldErrors, `${key}.series`, numericFieldError(patch.seriesAlvo, 'Séries', { min: 1, max: 30, integer: true }), true);
    }
    if (patch.repeticoesAlvo !== undefined) {
      setFieldError(setFieldErrors, `${key}.repetitions`, patch.repeticoesAlvo.trim() ? null : 'Informe as repetições alvo.', true);
    }
    if (patch.descansoSegOverride !== undefined) {
      setFieldError(setFieldErrors, `${key}.rest`, numericFieldError(patch.descansoSegOverride, 'Descanso', { min: 0, max: 3600, integer: true, optional: true }), true);
    }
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
    const nextFieldErrors: FieldErrors = {};
    if (!name.trim()) nextFieldErrors.name = 'Informe o nome do plano.';
    for (const item of items) {
      if (!item.exercicioId) nextFieldErrors[`${item.key}.exercise`] = 'Selecione um exercício.';
      const seriesError = numericFieldError(item.seriesAlvo, 'Séries', { min: 1, max: 30, integer: true });
      if (seriesError) nextFieldErrors[`${item.key}.series`] = seriesError;
      if (!item.repeticoesAlvo.trim()) nextFieldErrors[`${item.key}.repetitions`] = 'Informe as repetições alvo.';
      const restError = numericFieldError(item.descansoSegOverride, 'Descanso', { min: 0, max: 3600, integer: true, optional: true });
      if (restError) nextFieldErrors[`${item.key}.rest`] = restError;
    }
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length) return;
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
    setError(null);
    setCreatingExercise(false);
  }

  return (
    <>
      <Dialog
        title={plan ? 'Editar plano' : 'Novo plano'}
        description="Organize a sequência e as metas do seu treino."
        onClose={onClose}
        wide
        className="dialog-plan-editor"
      >
        <form noValidate onSubmit={(event) => void submit(event)}>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="plan-name">Nome do plano</label>
              <input id="plan-name" className="form-control" maxLength={120} required aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'plan-name-error' : undefined} value={name} onChange={(event) => {
                setName(event.target.value);
                setFieldError(setFieldErrors, 'name', event.target.value.trim() ? null : 'Informe o nome do plano.', true);
              }} placeholder="Ex.: Treino A · Superior" />
              <FormFieldError id="plan-name-error" message={fieldErrors.name} />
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
              <button type="button" className="btn btn-outline btn-small" onClick={() => {
                setError(null);
                setCreatingExercise(true);
              }}><Plus size={13} /> Novo exercício</button>
              <button type="button" className="btn btn-outline btn-small" onClick={() => {
                setError(null);
                setItems((current) => [...current, createDraftItem(exercises[0]?.id ?? '')]);
              }}><Plus size={13} /> Adicionar</button>
            </div>
          </div>

          <div className="editor-items">
            {items.map((item, index) => (
              <div className="editor-item" key={item.key}>
                <div className="editor-item-order">{String(index + 1).padStart(2, '0')}</div>
                <SearchableSelect
                  id={`exercise-${item.key}`}
                  label="Exercício"
                  value={item.exercicioId}
                  options={exercises.map((exercise) => ({
                    value: exercise.id,
                    label: exercise.nome,
                    description: exercise.grupoMuscular,
                    badge: exercise.global ? 'GLOBAL' : 'PERSONALIZADO',
                  }))}
                  onChange={(exercicioId) => updateItem(item.key, { exercicioId })}
                  placeholder="Buscar por nome ou grupo"
                  className="editor-exercise-select"
                  error={fieldErrors[`${item.key}.exercise`]}
                />
                <div className="form-field editor-number">
                  <label htmlFor={`series-${item.key}`}>Séries</label>
                  <input id={`series-${item.key}`} className="form-control" type="number" min="1" max="30" required aria-invalid={Boolean(fieldErrors[`${item.key}.series`])} aria-describedby={fieldErrors[`${item.key}.series`] ? `series-error-${item.key}` : undefined} value={item.seriesAlvo} onChange={(event) => updateItem(item.key, { seriesAlvo: event.target.value })} />
                  <FormFieldError id={`series-error-${item.key}`} message={fieldErrors[`${item.key}.series`]} />
                </div>
                <div className="form-field editor-reps">
                  <label htmlFor={`reps-${item.key}`}>Repetições</label>
                  <input id={`reps-${item.key}`} className="form-control" required maxLength={40} aria-invalid={Boolean(fieldErrors[`${item.key}.repetitions`])} aria-describedby={fieldErrors[`${item.key}.repetitions`] ? `reps-error-${item.key}` : undefined} value={item.repeticoesAlvo} onChange={(event) => updateItem(item.key, { repeticoesAlvo: event.target.value })} />
                  <FormFieldError id={`reps-error-${item.key}`} message={fieldErrors[`${item.key}.repetitions`]} />
                </div>
                <div className="form-field editor-rest">
                  <label htmlFor={`rest-${item.key}`}>Descanso s</label>
                  <input id={`rest-${item.key}`} className="form-control" type="number" min="0" max="3600" placeholder="Padrão" aria-invalid={Boolean(fieldErrors[`${item.key}.rest`])} aria-describedby={fieldErrors[`${item.key}.rest`] ? `rest-error-${item.key}` : undefined} value={item.descansoSegOverride} onChange={(event) => updateItem(item.key, { descansoSegOverride: event.target.value })} />
                  <FormFieldError id={`rest-error-${item.key}`} message={fieldErrors[`${item.key}.rest`]} />
                  <small className="editor-rest-hint">
                    {item.descansoSegOverride === '' ? `Usa o padrão · ${defaultRestSeconds}s` : `Configurado · ${item.descansoSegOverride}s`}
                  </small>
                </div>
                <div className="editor-row-actions">
                  <button type="button" className="icon-button action-icon-button" aria-label="Mover exercício para cima" title="Mover exercício para cima" disabled={index === 0} onClick={() => moveItem(index, -1)}><ArrowUp size={14} /></button>
                  <button type="button" className="icon-button action-icon-button" aria-label="Mover exercício para baixo" title="Mover exercício para baixo" disabled={index === items.length - 1} onClick={() => moveItem(index, 1)}><ArrowDown size={14} /></button>
                  <button
                    type="button"
                    className="icon-button action-icon-button danger"
                    aria-label={`Remover ${exercises.find((exercise) => exercise.id === item.exercicioId)?.nome ?? 'exercício'} do plano`}
                    title={`Remover ${exercises.find((exercise) => exercise.id === item.exercicioId)?.nome ?? 'exercício'} do plano`}
                    onClick={() => setItems((current) => current.filter((entry) => entry.key !== item.key))}
                  >
                    <Trash2 size={14} />
                  </button>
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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const groupOptions = MUSCLE_GROUPS.map((muscleGroup) => ({
    value: muscleGroup,
    label: muscleGroup,
  }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const nextFieldErrors: FieldErrors = {};
    if (!name.trim()) nextFieldErrors.name = 'Informe o nome do exercício.';
    if (!group.trim()) nextFieldErrors.group = 'Selecione um grupo muscular.';
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length) return;
    setSaving(true);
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
      <form noValidate onSubmit={(event) => void submit(event)}>
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="custom-exercise-name">Nome</label>
            <input id="custom-exercise-name" className="form-control" required maxLength={120} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'custom-exercise-name-error' : undefined} value={name} onChange={(event) => {
              setName(event.target.value);
              setFieldError(setFieldErrors, 'name', event.target.value.trim() ? null : 'Informe o nome do exercício.', true);
            }} placeholder="Ex.: Remada unilateral" />
            <FormFieldError id="custom-exercise-name-error" message={fieldErrors.name} />
          </div>
          <SearchableSelect
            id="custom-exercise-group"
            label="Grupo muscular"
            value={group}
            options={groupOptions}
            onChange={(value) => {
              setGroup(value);
              setFieldError(setFieldErrors, 'group', value ? null : 'Selecione um grupo muscular.', true);
            }}
            placeholder="Selecione um grupo"
            className="form-field-full"
            error={fieldErrors.group}
          />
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
