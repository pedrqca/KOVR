import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Activity, Check, Clock3, Dumbbell, Flag, Minus, Pencil, Play, Plus, SkipForward, Trash2, Weight } from 'lucide-react';
import { kovrApi } from '../api/kovrApi';
import { getActiveSessionId, clearActiveSessionId, setActiveSessionId } from '../api/sessionStorage';
import { localDateString } from '../api/dates';
import { ConfirmWarningModal } from '../components/ConfirmWarningModal';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { FormFieldError } from '../components/FormFieldError';
import { LoadErrorState } from '../components/LoadErrorState';
import { SearchableSelect } from '../components/SearchableSelect';
import { SessionSkeleton } from '../components/Skeleton';
import { useToast } from '../components/ToastProvider';
import { numericFieldError, setFieldError, type FieldErrors } from '../utils/formValidation';
import type { Exercise, SessionDetail, SessionExercise, UserProfile, WorkoutPlan, WorkoutSet } from '../types/api';

const REST_TIMER_KEY = 'kovr.restTimer';

interface StoredRestTimer {
  restEndsAt: number;
  duration: number;
}

function readRestTimer(): StoredRestTimer | null {
  const raw = localStorage.getItem(REST_TIMER_KEY);
  if (!raw) return null;
  try {
    const timer = JSON.parse(raw) as StoredRestTimer;
    return typeof timer.restEndsAt === 'number' && typeof timer.duration === 'number' ? timer : null;
  } catch {
    localStorage.removeItem(REST_TIMER_KEY);
    return null;
  }
}

function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainder = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function volumeLabel(value: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value);
}

function nextSetNumber(series: WorkoutSet[] | undefined): number {
  if (!series?.length) return 1;
  const maxNumber = series.reduce((max, item) => Math.max(max, item.numeroSerie), 0);
  return maxNumber + 1;
}

function appendSetToSession(current: SessionDetail, exerciseId: string, exerciseMeta: { nome: string; grupoMuscular: string }, added: WorkoutSet): SessionDetail {
  let matched = false;
  const exercicios = current.exercicios.map((entry) => {
    if (entry.exercicioId !== exerciseId) return entry;
    matched = true;
    const exists = entry.series.some((set) => set.id === added.id);
    return {
      ...entry,
      series: exists ? entry.series : [...entry.series, added],
    };
  });

  if (!matched) {
    exercicios.push({
      exercicioId: exerciseId,
      exercicioNome: exerciseMeta.nome,
      grupoMuscular: exerciseMeta.grupoMuscular,
      series: [added],
    });
  }

  return {
    ...current,
    exercicios,
    volumeTotal: current.volumeTotal + added.cargaKg * added.repeticoes,
  };
}

export function SessionPage() {
  const { notify } = useToast();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingSet, setSavingSet] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('10');
  const [rpe, setRpe] = useState('');
  const [setEntryErrors, setSetEntryErrors] = useState<FieldErrors>({});
  const [restTimer, setRestTimer] = useState<StoredRestTimer | null>(readRestTimer);
  const [remaining, setRemaining] = useState(() => {
    const timer = readRestTimer();
    return timer ? Math.max(0, Math.ceil((timer.restEndsAt - Date.now()) / 1000)) : 0;
  });
  const [editingSet, setEditingSet] = useState<WorkoutSet | null>(null);
  const [editSetErrors, setEditSetErrors] = useState<FieldErrors>({});
  const [completionDismissed, setCompletionDismissed] = useState(false);
  const [setToDelete, setSetToDelete] = useState<WorkoutSet | null>(null);
  const [deleteSessionDialogOpen, setDeleteSessionDialogOpen] = useState(false);
  const [finishDialogOpen, setFinishDialogOpen] = useState(false);

  const loadSession = useCallback(async (id: string) => {
    const detail = await kovrApi.getSession(id);
    setSession(detail);
    if (detail.finalizadoEm) {
      clearActiveSessionId();
    } else {
      setActiveSessionId(detail.id);
    }
    if (detail.planoId) {
      const selectedPlan = await kovrApi.getPlan(detail.planoId).catch(() => null);
      setPlan(selectedPlan);
    } else {
      setPlan(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function initialize() {
      setLoading(true);
      setLoadError(false);
      try {
        const [nextPlans, nextExercises, nextProfile] = await Promise.all([
          kovrApi.getPlans(),
          kovrApi.getExercises(),
          kovrApi.getMe(),
        ]);
        if (!active) return;
        setPlans(nextPlans);
        setExercises(nextExercises);
        setProfile(nextProfile);
        setSelectedExerciseId(nextExercises[0]?.id ?? '');
        let currentId = getActiveSessionId();
        if (currentId) {
          try {
            await loadSession(currentId);
          } catch {
            clearActiveSessionId();
            currentId = null;
          }
        }
        if (!currentId) {
          const sessions = await kovrApi.getSessions();
          const unfinished = sessions.find((entry) => entry.finalizadoEm === null);
          if (unfinished) await loadSession(unfinished.id);
        }
      } catch {
        if (active) {
          setLoadError(true);
          notify('Não foi possível conectar à API para carregar o treino.', 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, [loadSession, notify, retryAttempt]);

  useEffect(() => {
    if (!restTimer) return undefined;
    const update = () => {
      const secondsLeft = Math.max(0, Math.ceil((restTimer.restEndsAt - Date.now()) / 1000));
      setRemaining(secondsLeft);
      if (secondsLeft === 0) {
        localStorage.removeItem(REST_TIMER_KEY);
        setRestTimer(null);
      }
    };
    update();
    const intervalId = window.setInterval(update, 500);
    return () => window.clearInterval(intervalId);
  }, [restTimer]);

  const groupedExercises = useMemo(() => {
    const groups = new Map<string, SessionExercise>();
    for (const entry of session?.exercicios ?? []) groups.set(entry.exercicioId, entry);
    for (const item of plan?.itens ?? []) {
      if (!groups.has(item.exercicioId)) {
        groups.set(item.exercicioId, {
          exercicioId: item.exercicioId,
          exercicioNome: item.exercicioNome,
          grupoMuscular: item.grupoMuscular,
          series: [],
        });
      }
    }
    return [...groups.values()];
  }, [plan, session]);

  const selectedPlan = plans.find((entry) => entry.id === selectedPlanId);
  const availableExercises = useMemo(() => {
    const activePlan = session?.planoId ? plan : selectedPlan;
    if (activePlan) {
      return activePlan.itens.map((item) => ({
        id: item.exercicioId,
        label: item.exercicioNome,
        group: item.grupoMuscular,
        badge: 'DO PLANO',
      }));
    }
    if (session?.planoId) return [];
    return exercises.map((exercise) => ({
      id: exercise.id,
      label: exercise.nome,
      group: exercise.grupoMuscular,
      badge: exercise.global ? 'GLOBAL' : 'PERSONALIZADO',
    }));
  }, [exercises, plan, selectedPlan, session?.planoId]);
  const startPlanOptions = useMemo(() => [
    { value: '', label: 'Treino avulso', description: 'Escolher exercícios durante a sessão' },
    ...plans.map((entry) => ({
      value: entry.id,
      label: entry.nome,
      description: `${entry.itens.length} exercícios`,
      badge: 'PLANO',
    })),
  ], [plans]);
  const selectedPlanItem = plan?.itens.find((item) => item.exercicioId === selectedExerciseId);
  const sessionIsActive = session !== null && session.finalizadoEm === null;

  useEffect(() => {
    if (!availableExercises.some((exercise) => exercise.id === selectedExerciseId)) {
      setSelectedExerciseId(availableExercises[0]?.id ?? '');
    }
  }, [availableExercises, selectedExerciseId]);

  useEffect(() => {
    if (!session || !selectedExerciseId) return;
    const lastSet = session.exercicios
      .find((entry) => entry.exercicioId === selectedExerciseId)
      ?.series.at(-1);
    setWeight(lastSet ? String(lastSet.cargaKg) : '');
    setReps(lastSet ? String(lastSet.repeticoes) : '10');
  }, [session?.exercicios, selectedExerciseId]);

  function startRest(seconds: number) {
    if (seconds <= 0) return;
    const timer = { restEndsAt: Date.now() + seconds * 1000, duration: seconds };
    localStorage.setItem(REST_TIMER_KEY, JSON.stringify(timer));
    setRestTimer(timer);
    setRemaining(seconds);
  }

  function adjustRest(delta: number) {
    if (!restTimer) return;
    const next = { ...restTimer, restEndsAt: restTimer.restEndsAt + delta * 1000 };
    if (next.restEndsAt <= Date.now()) {
      skipRest();
      return;
    }
    localStorage.setItem(REST_TIMER_KEY, JSON.stringify(next));
    setRestTimer(next);
  }

  function skipRest() {
    localStorage.removeItem(REST_TIMER_KEY);
    setRestTimer(null);
    setRemaining(0);
  }

  async function beginSession() {
    try {
      const created = await kovrApi.startSession({
        planoId: selectedPlanId || null,
        dataReferencia: localDateString(),
      });
      setCompletionDismissed(false);
      setActiveSessionId(created.id);
      await loadSession(created.id);
      notify('Treino iniciado. Faça sua primeira série.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível iniciar o treino.', 'error');
    }
  }

  async function addSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    if (!selectedExerciseId) nextErrors.exercise = 'Selecione um exercício.';
    const weightError = numericFieldError(weight, 'Carga', { min: 0, max: 999999, step: 0.01 });
    if (weightError) nextErrors.weight = weightError;
    const repsError = numericFieldError(reps, 'Repetições', { min: 1, integer: true });
    if (repsError) nextErrors.reps = repsError;
    const rpeError = numericFieldError(rpe, 'RPE', { min: 0, max: 10, step: 0.5, optional: true });
    if (rpeError) nextErrors.rpe = rpeError;
    setSetEntryErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    if (!session || !selectedExerciseId) return;

    const currentExerciseGroup = groupedExercises.find((entry) => entry.exercicioId === selectedExerciseId);
    const numeroSerie = nextSetNumber(currentExerciseGroup?.series);

    setSavingSet(true);
    let added: WorkoutSet;
    try {
      added = await kovrApi.addSet(session.id, {
        exercicioId: selectedExerciseId,
        numeroSerie,
        cargaKg: Number(weight),
        repeticoes: Number(reps),
        ...(rpe !== '' ? { rpe: Number(rpe) } : {}),
      });
    } catch (error) {
      setSavingSet(false);
      notify(error instanceof Error ? error.message : 'Não foi possível registrar a série.', 'error');
      return;
    }

    setSavingSet(false);
    setRpe('');

    const catalogMatch = exercises.find((exercise) => exercise.id === selectedExerciseId);
    const exerciseMeta = {
      nome: currentExerciseGroup?.exercicioNome ?? catalogMatch?.nome ?? 'Exercício',
      grupoMuscular: currentExerciseGroup?.grupoMuscular ?? catalogMatch?.grupoMuscular ?? '',
    };
    setSession((current) => (current ? appendSetToSession(current, selectedExerciseId, exerciseMeta, added) : current));

    const restSeconds = selectedPlanItem?.descansoSegOverride ?? profile?.descansoPadraoSeg ?? 90;
    startRest(restSeconds);
    notify(`Série ${added.numeroSerie} registrada.`, 'success');

    try {
      await loadSession(session.id);
    } catch {
      // A série já foi salva no backend e refletida no estado local.
    }
  }

  async function updateSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !editingSet) return;
    const form = new FormData(event.currentTarget);
    const weightValue = String(form.get('editWeight') ?? '');
    const repsValue = String(form.get('editReps') ?? '');
    const rpeValue = String(form.get('editRpe') ?? '');
    const nextErrors: FieldErrors = {};
    const weightError = numericFieldError(weightValue, 'Carga', { min: 0, step: 0.01 });
    if (weightError) nextErrors.weight = weightError;
    const repsError = numericFieldError(repsValue, 'Repetições', { min: 1, integer: true });
    if (repsError) nextErrors.reps = repsError;
    const rpeError = numericFieldError(rpeValue, 'RPE', { min: 0, max: 10, step: 0.5, optional: true });
    if (rpeError) nextErrors.rpe = rpeError;
    setEditSetErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    try {
      await kovrApi.updateSet(session.id, editingSet.id, {
        cargaKg: Number(weightValue),
        repeticoes: Number(repsValue),
        ...(rpeValue !== '' ? { rpe: Number(rpeValue) } : {}),
        limparRpe: rpeValue === '',
      });
      setEditingSet(null);
      await loadSession(session.id);
      notify('Série atualizada.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível atualizar a série.', 'error');
    }
  }

  async function deleteSet(set: WorkoutSet) {
    if (!session) return;
    await kovrApi.deleteSet(session.id, set.id);
    await loadSession(session.id);
    notify('Série removida.', 'success');
  }

  async function finishWorkout() {
    if (!session) return;
    setFinishing(true);
    try {
      const finished = await kovrApi.finishSession(session.id);
      setSession((current) => current ? { ...current, ...finished } : current);
      clearActiveSessionId();
      skipRest();
      notify(`Treino finalizado · volume ${volumeLabel(finished.volumeTotal)} kg.`, 'success');
    } finally {
      setFinishing(false);
    }
  }

  async function deleteWorkout() {
    if (!session) return;
    await kovrApi.deleteSession(session.id);
    if (getActiveSessionId() === session.id) clearActiveSessionId();
    skipRest();
    setSession(null);
    setPlan(null);
    setDeleteSessionDialogOpen(false);
    notify('Treino apagado. O histórico e os indicadores serão atualizados.', 'success');
  }

  if (loading) return <SessionSkeleton />;
  if (loadError && !session) {
    return (
      <LoadErrorState
        title="API indisponível"
        description="Confirme se o backend está em execução e tente carregar esta tela novamente."
        onRetry={() => setRetryAttempt((attempt) => attempt + 1)}
      />
    );
  }

  if (!session) {
    return (
      <div className="session-start-page">
        <section className="panel session-start-panel">
          <div className="session-start-mark"><Dumbbell size={23} /></div>
          <span className="eyebrow">SESSÃO DE TREINO</span>
          <h2>O próximo passo é seu.</h2>
          <p>Você pode começar sem plano e escolher exercícios durante a sessão.</p>
          <div className="session-start-select">
            <SearchableSelect
              id="start-plan"
              label="PLANO DE TREINO"
              value={selectedPlanId}
              options={startPlanOptions}
              onChange={(nextPlanId) => {
                setSelectedPlanId(nextPlanId);
                const nextExerciseId = plans.find((entry) => entry.id === nextPlanId)?.itens[0]?.exercicioId;
                if (nextExerciseId) setSelectedExerciseId(nextExerciseId);
              }}
              placeholder="Buscar um plano"
            />
          </div>
          <button type="button" className="btn btn-primary" onClick={() => void beginSession()}><Play size={15} /> Iniciar treino</button>
        </section>
      </div>
    );
  }

  if (!sessionIsActive) {
    return (
      <>
        <div className="page-heading">
          <div>
            <div className="page-kicker">TREINO CONCLUÍDO</div>
            <h1>Trabalho feito<span className="brand-dot">.</span></h1>
            <p>Consistência é o que transforma esforço em progresso.</p>
          </div>
        </div>
        <section className="finish-summary panel">
          <div className="finish-check"><Check size={23} /></div>
          <span className="eyebrow">SESSÃO FINALIZADA</span>
          <h2>{session.volumeTotal ? volumeLabel(session.volumeTotal) : '0'} <small>kg</small></h2>
          <p>Volume total · carga multiplicada por repetições</p>
          <button type="button" className="btn btn-outline" onClick={() => setSession(null)}>Iniciar outra sessão</button>
        </section>
      </>
    );
  }

  const totalSets = session.exercicios.reduce((sum, entry) => sum + entry.series.length, 0);
  const expectedSets = plan?.itens.reduce((sum, item) => sum + item.seriesAlvo, 0);

  return (
    <>
      <div className="page-heading session-heading">
        <div>
          <div className="page-kicker">EM MOVIMENTO · {session.dataReferencia}</div>
          <h1>{plan?.nome ?? 'Treino avulso'}<span className="brand-dot">.</span></h1>
          <p>Série por série. Registre o que fez e mantenha o ritmo.</p>
        </div>
      </div>

      <div className="session-progress panel">
        <div className="progress-copy">
          <div><strong>{String(totalSets).padStart(2, '0')}</strong><span>SÉRIES REGISTRADAS</span></div>
          {expectedSets !== undefined && <div><strong>{String(expectedSets).padStart(2, '0')}</strong><span>SÉRIES PLANEJADAS</span></div>}
        </div>
        {expectedSets !== undefined && <div className="progress-track"><span style={{ width: `${Math.min(100, (totalSets / Math.max(1, expectedSets)) * 100)}%` }} /></div>}
        <div className="session-progress-actions">
          <button type="button" className="btn btn-danger btn-small" disabled={finishing} onClick={() => setFinishDialogOpen(true)}>
            <Flag size={14} /> {finishing ? 'Finalizando...' : 'Finalizar treino'}
          </button>
          <button
            type="button"
            className="icon-button action-icon-button danger"
            aria-label="Apagar treino ativo"
            title="Apagar treino ativo"
            onClick={() => setDeleteSessionDialogOpen(true)}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {plan?.itens.length && !completionDismissed && plan.itens.every((item) => {
        const targetForExercise = plan.itens
          .filter((plannedItem) => plannedItem.exercicioId === item.exercicioId)
          .reduce((sum, plannedItem) => sum + plannedItem.seriesAlvo, 0);
        const recorded = session.exercicios.find((entry) => entry.exercicioId === item.exercicioId)?.series.length ?? 0;
        return recorded >= targetForExercise;
      }) && (
        <section className="plan-complete-card panel">
          <div>
            <span className="eyebrow">METAS DO PLANO CONCLUÍDAS</span>
            <h2>Treino completo. Finalizar agora?</h2>
            <p>Você atingiu as séries planejadas. Pode finalizar ou continuar adicionando séries extras.</p>
          </div>
          <div className="plan-complete-actions">
            <button type="button" className="btn btn-primary" disabled={finishing} onClick={() => setFinishDialogOpen(true)}>
              <Flag size={14} /> {finishing ? 'Finalizando...' : 'Finalizar treino'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setCompletionDismissed(true)}>
              Continuar adicionando
            </button>
          </div>
        </section>
      )}

      {restTimer && remaining > 0 && (
        <section className="rest-timer panel" aria-live="polite">
          <div className="rest-timer-intro">
            <div className="rest-icon"><Clock3 size={19} /></div>
            <div><span className="eyebrow">INTERVALO DE DESCANSO</span><p>Recupere. A próxima série espera.</p></div>
          </div>
          <div className="timer-number">{formatClock(remaining)}</div>
          <div className="rest-controls">
            <button type="button" className="icon-button" aria-label="Diminuir 15 segundos" title="Diminuir 15 segundos" onClick={() => adjustRest(-15)}><Minus size={15} /></button>
            <button type="button" className="icon-button" aria-label="Adicionar 15 segundos" title="Adicionar 15 segundos" onClick={() => adjustRest(15)}><Plus size={15} /></button>
            <button type="button" className="btn btn-outline btn-small" onClick={skipRest}><SkipForward size={14} /> Pular</button>
          </div>
          <div className="timer-progress"><span style={{ width: `${Math.min(100, Math.max(0, remaining / Math.max(1, restTimer.duration) * 100))}%` }} /></div>
        </section>
      )}

      <div className="active-session-grid">
        <section className="panel set-entry-panel">
          <div className="panel-heading">
            <div><h2>Registrar série</h2><p>Os dados ficam salvos na sessão.</p></div>
            <span className="badge badge-ice"><Activity size={12} /> ATIVO</span>
          </div>
          <form noValidate onSubmit={(event) => void addSet(event)}>
            <SearchableSelect
              id="set-exercise"
              label="Exercício"
              value={selectedExerciseId}
              options={availableExercises.map((exercise) => ({
                value: exercise.id,
                label: exercise.label,
                description: exercise.group,
                badge: exercise.badge,
              }))}
              onChange={(value) => {
                setSelectedExerciseId(value);
                setFieldError(setSetEntryErrors, 'exercise', value ? null : 'Selecione um exercício.', true);
              }}
              placeholder="Buscar por nome ou grupo"
              className="form-field"
              error={setEntryErrors.exercise}
            />
            <div className="set-form-numbers">
              <div className="form-field">
                <label htmlFor="set-weight">Carga <span>(kg)</span></label>
                <input id="set-weight" className="form-control numeric" required type="number" min="0" max="999999" step="0.01" aria-invalid={Boolean(setEntryErrors.weight)} aria-describedby={setEntryErrors.weight ? 'set-weight-error' : undefined} value={weight} onChange={(event) => {
                  setWeight(event.target.value);
                  setFieldError(setSetEntryErrors, 'weight', numericFieldError(event.target.value, 'Carga', { min: 0, max: 999999, step: 0.01 }), true);
                }} placeholder="0.00" />
                <div className="set-error-slot"><FormFieldError id="set-weight-error" message={setEntryErrors.weight} /></div>
              </div>
              <div className="form-field">
                <label htmlFor="set-reps">Repetições</label>
                <input id="set-reps" className="form-control numeric" required type="number" min="1" step="1" aria-invalid={Boolean(setEntryErrors.reps)} aria-describedby={setEntryErrors.reps ? 'set-reps-error' : undefined} value={reps} onChange={(event) => {
                  setReps(event.target.value);
                  setFieldError(setSetEntryErrors, 'reps', numericFieldError(event.target.value, 'Repetições', { min: 1, integer: true }), true);
                }} />
                <div className="set-error-slot"><FormFieldError id="set-reps-error" message={setEntryErrors.reps} /></div>
              </div>
              <div className="form-field">
                <label htmlFor="set-rpe">RPE <span>(opcional)</span></label>
                <input id="set-rpe" className="form-control numeric" type="number" min="0" max="10" step="0.5" aria-invalid={Boolean(setEntryErrors.rpe)} aria-describedby={setEntryErrors.rpe ? 'set-rpe-error' : undefined} value={rpe} onChange={(event) => {
                  setRpe(event.target.value);
                  setFieldError(setSetEntryErrors, 'rpe', numericFieldError(event.target.value, 'RPE', { min: 0, max: 10, step: 0.5, optional: true }), true);
                }} placeholder="—" />
                <div className="set-error-slot"><FormFieldError id="set-rpe-error" message={setEntryErrors.rpe} /></div>
              </div>
            </div>
            {selectedPlanItem && (
              <div className="set-target-hint">
                <span>ALVO</span> {selectedPlanItem.seriesAlvo} séries × {selectedPlanItem.repeticoesAlvo} reps
                <span className="target-rest">{selectedPlanItem.descansoSegOverride ?? profile?.descansoPadraoSeg ?? 90}s descanso</span>
              </div>
            )}
            <button type="submit" className="btn btn-primary submit-set-btn" disabled={savingSet}>
              <Plus size={15} /> {savingSet ? 'Salvando série...' : 'Concluir série'}
            </button>
          </form>
        </section>

        <section className="panel exercise-log-panel">
          <div className="panel-heading">
            <div><h2>Registro do treino</h2><p>{groupedExercises.length} exercícios nesta sessão</p></div>
            <span className="badge">{totalSets} séries</span>
          </div>
          {groupedExercises.length ? (
            <div className="session-exercise-list">
              {groupedExercises.map((entry) => {
                const planItem = plan?.itens.find((item) => item.exercicioId === entry.exercicioId);
                return (
                  <div className="session-exercise" key={entry.exercicioId}>
                    <div className="session-exercise-head">
                      <div className="exercise-mini-icon"><Dumbbell size={15} /></div>
                      <div className="session-exercise-title">
                        <strong>{entry.exercicioNome}</strong>
                        <span>{entry.grupoMuscular} {planItem ? `· alvo ${planItem.seriesAlvo} × ${planItem.repeticoesAlvo}` : ''}</span>
                      </div>
                      <span className="badge">{entry.series.length} / {planItem?.seriesAlvo ?? '—'}</span>
                    </div>
                    {entry.series.length ? (
                      <div className="set-log-list">
                        {entry.series.map((set) => (
                          <div className="set-log-row" key={set.id}>
                            <span className="set-number">S{String(set.numeroSerie).padStart(2, '0')}</span>
                            <span className="set-load">{set.cargaKg}<small> kg</small></span>
                            <span className="set-rep-count">× {set.repeticoes} reps</span>
                            {set.rpe !== null && <span className="set-rpe">RPE {set.rpe}</span>}
                            <span className="set-time">{new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' }).format(new Date(set.concluidaEm))}</span>
                            <button type="button" className="icon-button action-icon-button set-edit-action" aria-label={`Editar série ${set.numeroSerie}`} title={`Editar série ${set.numeroSerie}`} onClick={() => {
                              setEditSetErrors({});
                              setEditingSet(set);
                            }}><Pencil size={15} /></button>
                            <button type="button" className="icon-button action-icon-button danger set-edit-action" aria-label={`Excluir série ${set.numeroSerie}`} title={`Excluir série ${set.numeroSerie}`} onClick={() => setSetToDelete(set)}><Trash2 size={15} /></button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="no-sets-yet">Nenhuma série registrada ainda.</div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={<Weight size={18} />} title="Sua primeira série" description="Registre um exercício para começar a preencher o treino." />
          )}
        </section>
      </div>

      {editingSet && (
        <Dialog title={`Editar série ${editingSet.numeroSerie}`} description="Atualize a carga, as repetições ou o esforço percebido." onClose={() => setEditingSet(null)}>
          <form noValidate onSubmit={(event) => void updateSet(event)}>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="edit-weight">Carga (kg)</label>
                <input id="edit-weight" name="editWeight" className="form-control" type="number" required min="0" step="0.01" aria-invalid={Boolean(editSetErrors.weight)} aria-describedby={editSetErrors.weight ? 'edit-weight-error' : undefined} defaultValue={editingSet.cargaKg} onChange={(event) => setFieldError(setEditSetErrors, 'weight', numericFieldError(event.target.value, 'Carga', { min: 0, step: 0.01 }), true)} />
                <FormFieldError id="edit-weight-error" message={editSetErrors.weight} />
              </div>
              <div className="form-field">
                <label htmlFor="edit-reps">Repetições</label>
                <input id="edit-reps" name="editReps" className="form-control" type="number" required min="1" aria-invalid={Boolean(editSetErrors.reps)} aria-describedby={editSetErrors.reps ? 'edit-reps-error' : undefined} defaultValue={editingSet.repeticoes} onChange={(event) => setFieldError(setEditSetErrors, 'reps', numericFieldError(event.target.value, 'Repetições', { min: 1, integer: true }), true)} />
                <FormFieldError id="edit-reps-error" message={editSetErrors.reps} />
              </div>
              <div className="form-field form-field-full">
                <label htmlFor="edit-rpe">RPE <span className="optional-label">OPCIONAL</span></label>
                <input id="edit-rpe" name="editRpe" className="form-control" type="number" min="0" max="10" step="0.5" aria-invalid={Boolean(editSetErrors.rpe)} aria-describedby={editSetErrors.rpe ? 'edit-rpe-error' : undefined} defaultValue={editingSet.rpe ?? ''} onChange={(event) => setFieldError(setEditSetErrors, 'rpe', numericFieldError(event.target.value, 'RPE', { min: 0, max: 10, step: 0.5, optional: true }), true)} />
                <FormFieldError id="edit-rpe-error" message={editSetErrors.rpe} />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditingSet(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary">Salvar série</button>
            </div>
          </form>
        </Dialog>
      )}
      {setToDelete && session && (
        <ConfirmWarningModal
          title="Remover série?"
          description="A série registrada será removida desta sessão."
          context={`${groupedExercises.find((entry) => entry.series.some((set) => set.id === setToDelete.id))?.exercicioNome ?? 'Exercício'} · Série ${setToDelete.numeroSerie} · ${setToDelete.cargaKg} kg × ${setToDelete.repeticoes}`}
          contextLabel="SÉRIE"
          confirmLabel="Remover série"
          onConfirm={() => deleteSet(setToDelete)}
          onClose={() => setSetToDelete(null)}
        />
      )}
      {deleteSessionDialogOpen && session && (
        <ConfirmWarningModal
          title="Apagar treino?"
          description="A sessão em andamento e todas as séries registradas serão removidas permanentemente."
          context={`${session.dataReferencia} · ${plan?.nome ?? 'Treino avulso'} · ${totalSets} séries`}
          contextLabel="SESSÃO"
          confirmLabel="Apagar treino"
          onConfirm={deleteWorkout}
          onClose={() => setDeleteSessionDialogOpen(false)}
        />
      )}
      {finishDialogOpen && session && (
        <ConfirmWarningModal
          title="Finalizar treino?"
          description="O volume total será consolidado. Depois, você ainda poderá editar séries, mas não adicionar nem remover."
          context={`${plan?.nome ?? 'Treino avulso'} · ${session.dataReferencia} · ${totalSets} séries`}
          contextLabel="SESSÃO"
          confirmLabel="Finalizar treino"
          onConfirm={finishWorkout}
          onClose={() => setFinishDialogOpen(false)}
        />
      )}
    </>
  );
}
