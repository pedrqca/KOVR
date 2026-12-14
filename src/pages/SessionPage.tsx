import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Activity, Check, ChevronDown, Clock3, Dumbbell, Flag, Minus, Play, Plus, SkipForward, Trash2, Weight } from 'lucide-react';
import { kovrApi } from '../api/kovrApi';
import { getActiveSessionId, clearActiveSessionId, setActiveSessionId } from '../api/sessionStorage';
import { localDateString } from '../api/dates';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { useToast } from '../components/ToastProvider';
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
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('10');
  const [rpe, setRpe] = useState('');
  const [restTimer, setRestTimer] = useState<StoredRestTimer | null>(readRestTimer);
  const [remaining, setRemaining] = useState(() => {
    const timer = readRestTimer();
    return timer ? Math.max(0, Math.ceil((timer.restEndsAt - Date.now()) / 1000)) : 0;
  });
  const [editingSet, setEditingSet] = useState<WorkoutSet | null>(null);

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
  }, [loadSession, notify]);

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
  const availableExercises = selectedPlan?.itens.map((item) => ({
    id: item.exercicioId,
    name: item.exercicioNome,
    group: item.grupoMuscular,
  })) ?? exercises.map((exercise) => ({
    id: exercise.id,
    name: exercise.nome,
    group: exercise.grupoMuscular,
  }));
  const selectedPlanItem = plan?.itens.find((item) => item.exercicioId === selectedExerciseId);
  const sessionIsActive = session !== null && session.finalizadoEm === null;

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
      setActiveSessionId(created.id);
      await loadSession(created.id);
      notify('Treino iniciado. Faça sua primeira série.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível iniciar o treino.', 'error');
    }
  }

  async function addSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !selectedExerciseId) return;
    setSavingSet(true);
    try {
      const added = await kovrApi.addSet(session.id, {
        exercicioId: selectedExerciseId,
        numeroSerie: (session.exercicios.find((entry) => entry.exercicioId === selectedExerciseId)?.series.length ?? 0) + 1,
        cargaKg: Number(weight),
        repeticoes: Number(reps),
        ...(rpe !== '' ? { rpe: Number(rpe) } : {}),
      });
      await loadSession(session.id);
      setWeight('');
      setRpe('');
      const restSeconds = selectedPlanItem?.descansoSegOverride ?? profile?.descansoPadraoSeg ?? 90;
      startRest(restSeconds);
      notify(`Série ${added.numeroSerie} registrada.`, 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível registrar a série.', 'error');
    } finally {
      setSavingSet(false);
    }
  }

  async function updateSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !editingSet) return;
    const form = new FormData(event.currentTarget);
    try {
      await kovrApi.updateSet(session.id, editingSet.id, {
        cargaKg: Number(form.get('editWeight')),
        repeticoes: Number(form.get('editReps')),
        ...(form.get('editRpe') !== '' ? { rpe: Number(form.get('editRpe')) } : {}),
      });
      setEditingSet(null);
      await loadSession(session.id);
      notify('Série atualizada.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível atualizar a série.', 'error');
    }
  }

  async function deleteSet(set: WorkoutSet) {
    if (!session || !window.confirm(`Remover a série ${set.numeroSerie}?`)) return;
    try {
      await kovrApi.deleteSet(session.id, set.id);
      await loadSession(session.id);
      notify('Série removida.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível remover a série.', 'error');
    }
  }

  async function finishWorkout() {
    if (!session || !window.confirm('Finalizar este treino? Você não poderá editar as séries depois.')) return;
    setFinishing(true);
    try {
      const finished = await kovrApi.finishSession(session.id);
      setSession((current) => current ? { ...current, ...finished } : current);
      clearActiveSessionId();
      skipRest();
      notify(`Treino finalizado · volume ${volumeLabel(finished.volumeTotal)} kg.`, 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível finalizar o treino.', 'error');
    } finally {
      setFinishing(false);
    }
  }

  if (loading) return <LoadingState label="Preparando seu treino" />;
  if (loadError && !session) {
    return <EmptyState icon={<Activity size={20} />} title="API indisponível" description="Inicie o backend Spring Boot e tente carregar esta tela novamente." />;
  }

  if (!session) {
    return (
      <>
        <div className="page-heading">
          <div>
            <div className="page-kicker">EM MOVIMENTO</div>
            <h1>Comece seu treino<span className="brand-dot">.</span></h1>
            <p>Escolha uma rotina ou registre uma sessão avulsa.</p>
          </div>
        </div>
        <section className="panel session-start-panel">
          <div className="session-start-mark"><Dumbbell size={23} /></div>
          <span className="eyebrow">SESSÃO DE TREINO</span>
          <h2>O próximo passo é seu.</h2>
          <p>Você pode começar sem plano e escolher exercícios durante a sessão.</p>
          <div className="form-field session-start-select">
            <label htmlFor="start-plan">PLANO DE TREINO</label>
            <select id="start-plan" className="form-control" value={selectedPlanId} onChange={(event) => {
              const nextPlanId = event.target.value;
              setSelectedPlanId(nextPlanId);
              const nextExerciseId = plans.find((entry) => entry.id === nextPlanId)?.itens[0]?.exercicioId;
              if (nextExerciseId) setSelectedExerciseId(nextExerciseId);
            }}>
              <option value="">Treino avulso</option>
              {plans.map((entry) => <option value={entry.id} key={entry.id}>{entry.nome}</option>)}
            </select>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => void beginSession()}><Play size={15} /> Iniciar treino</button>
        </section>
      </>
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
        <div className="session-live-badge"><span /> SESSÃO ATIVA</div>
      </div>

      <div className="session-progress panel">
        <div className="progress-copy">
          <div><strong>{String(totalSets).padStart(2, '0')}</strong><span>SÉRIES REGISTRADAS</span></div>
          {expectedSets !== undefined && <div><strong>{String(expectedSets).padStart(2, '0')}</strong><span>SÉRIES PLANEJADAS</span></div>}
        </div>
        {expectedSets !== undefined && <div className="progress-track"><span style={{ width: `${Math.min(100, (totalSets / Math.max(1, expectedSets)) * 100)}%` }} /></div>}
        <button type="button" className="btn btn-danger btn-small" disabled={finishing} onClick={() => void finishWorkout()}>
          <Flag size={14} /> {finishing ? 'Finalizando...' : 'Finalizar treino'}
        </button>
      </div>

      {restTimer && remaining > 0 && (
        <section className="rest-timer panel" aria-live="polite">
          <div className="rest-timer-intro">
            <div className="rest-icon"><Clock3 size={19} /></div>
            <div><span className="eyebrow">INTERVALO DE DESCANSO</span><p>Recupere. A próxima série espera.</p></div>
          </div>
          <div className="timer-number">{formatClock(remaining)}</div>
          <div className="rest-controls">
            <button type="button" className="icon-button" aria-label="Diminuir 15 segundos" onClick={() => adjustRest(-15)}><Minus size={15} /></button>
            <button type="button" className="icon-button" aria-label="Adicionar 15 segundos" onClick={() => adjustRest(15)}><Plus size={15} /></button>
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
          <form onSubmit={(event) => void addSet(event)}>
            <div className="form-field">
              <label htmlFor="set-exercise">Exercício</label>
              <select id="set-exercise" className="form-control" required value={selectedExerciseId} onChange={(event) => setSelectedExerciseId(event.target.value)}>
                <option value="" disabled>Selecione um exercício</option>
                {availableExercises.map((exercise) => <option value={exercise.id} key={exercise.id}>{exercise.name} · {exercise.group}</option>)}
              </select>
            </div>
            <div className="set-form-numbers">
              <div className="form-field">
                <label htmlFor="set-weight">Carga <span>(kg)</span></label>
                <input id="set-weight" className="form-control numeric" required type="number" min="0" max="999999" step="0.01" value={weight} onChange={(event) => setWeight(event.target.value)} placeholder="0.00" />
              </div>
              <div className="form-field">
                <label htmlFor="set-reps">Repetições</label>
                <input id="set-reps" className="form-control numeric" required type="number" min="1" step="1" value={reps} onChange={(event) => setReps(event.target.value)} />
              </div>
              <div className="form-field">
                <label htmlFor="set-rpe">RPE <span>(opcional)</span></label>
                <input id="set-rpe" className="form-control numeric" type="number" min="0" max="10" step="0.5" value={rpe} onChange={(event) => setRpe(event.target.value)} placeholder="—" />
              </div>
            </div>
            {selectedPlanItem && (
              <div className="set-target-hint">
                <span>ALVO</span> {selectedPlanItem.seriesAlvo} séries × {selectedPlanItem.repeticoesAlvo} reps
                <span className="target-rest">{selectedPlanItem.descansoSegOverride ?? profile?.descansoPadraoSeg ?? 90}s descanso</span>
              </div>
            )}
            <button type="submit" className="btn btn-primary submit-set-btn" disabled={savingSet || !selectedExerciseId}>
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
                            <button type="button" className="icon-button set-edit-action" aria-label={`Editar série ${set.numeroSerie}`} onClick={() => setEditingSet(set)}><ChevronDown size={14} /></button>
                            <button type="button" className="icon-button danger set-edit-action" aria-label={`Excluir série ${set.numeroSerie}`} onClick={() => void deleteSet(set)}><Trash2 size={13} /></button>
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
          <form onSubmit={(event) => void updateSet(event)}>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="edit-weight">Carga (kg)</label>
                <input id="edit-weight" name="editWeight" className="form-control" type="number" required min="0" step="0.01" defaultValue={editingSet.cargaKg} />
              </div>
              <div className="form-field">
                <label htmlFor="edit-reps">Repetições</label>
                <input id="edit-reps" name="editReps" className="form-control" type="number" required min="1" defaultValue={editingSet.repeticoes} />
              </div>
              <div className="form-field form-field-full">
                <label htmlFor="edit-rpe">RPE <span className="optional-label">OPCIONAL</span></label>
                <input id="edit-rpe" name="editRpe" className="form-control" type="number" min="0" max="10" step="0.5" defaultValue={editingSet.rpe ?? ''} />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditingSet(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary">Salvar série</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
