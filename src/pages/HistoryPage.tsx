import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, CalendarDays, ChevronLeft, ChevronRight, Clock3, Dumbbell, Pencil, Trash2, Weight } from 'lucide-react';
import { kovrApi } from '../api/kovrApi';
import { formatDate, formatTimestamp, localDateString, monthKey, parseLocalDate } from '../api/dates';
import { clearActiveSessionId, getActiveSessionId } from '../api/sessionStorage';
import { ConfirmWarningModal } from '../components/ConfirmWarningModal';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { FormFieldError } from '../components/FormFieldError';
import { LoadErrorState } from '../components/LoadErrorState';
import { HistoryDetailSkeleton, HistorySkeleton } from '../components/Skeleton';
import { useToast } from '../components/ToastProvider';
import { numericFieldError, setFieldError, type FieldErrors } from '../utils/formValidation';
import type { SessionDetail, WorkoutSession, WorkoutSet } from '../types/api';

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const WEEKDAYS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];

function volumeFromDetails(detail: SessionDetail): number {
  return detail.exercicios.reduce(
    (total, exercise) => total + exercise.series.reduce((sum, set) => sum + set.cargaKg * set.repeticoes, 0),
    0,
  );
}

function volumeLabel(value: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value);
}

export function HistoryPage() {
  const { notify } = useToast();
  const [searchParams] = useSearchParams();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [monthValue, setMonthValue] = useState(monthKey(new Date()));
  const [allTime, setAllTime] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<SessionDetail | null>(null);
  const [detailSessionId, setDetailSessionId] = useState<string | null>(null);
  const [detailLoadError, setDetailLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editingSet, setEditingSet] = useState<WorkoutSet | null>(null);
  const [savingSet, setSavingSet] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    const [yearText, monthText] = monthValue.split('-');
    const request = allTime
      ? kovrApi.getSessions()
      : kovrApi.getSessions(Number(monthText), Number(yearText));
    request
      .then(async (result) => {
        if (!active) return;
        const completed = result.filter((session) => session.finalizadoEm !== null);
        setSessions(completed);
        const requestedSession = searchParams.get('session');
        const fromQuery = requestedSession ? completed.find((entry) => entry.id === requestedSession) : undefined;
        const initialDate = fromQuery?.dataReferencia ?? completed[0]?.dataReferencia ?? null;
        setSelectedDate(initialDate);
        if (fromQuery) await openDetail(fromQuery.id);
        else if (requestedSession) {
          try {
            const detail = await kovrApi.getSession(requestedSession);
            setSelectedDate(detail.dataReferencia);
            setSelectedDetail(detail);
            setDetailSessionId(requestedSession);
            setDetailLoadError(false);
          } catch {
            setDetailSessionId(requestedSession);
            setDetailLoadError(true);
            notify('A sessão solicitada não está disponível no histórico.', 'info');
          }
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
        notify('Não foi possível carregar o histórico.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [allTime, monthValue, notify, retryAttempt, searchParams]);

  const sessionsByDate = useMemo(() => {
    const grouped = new Map<string, WorkoutSession[]>();
    for (const session of sessions) {
      const entries = grouped.get(session.dataReferencia) ?? [];
      entries.push(session);
      grouped.set(session.dataReferencia, entries);
    }
    return grouped;
  }, [sessions]);

  const calendarDays = useMemo(() => {
    if (allTime) return [];
    const [year, month] = monthValue.split('-').map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    const leadingBlanks = (firstDay.getDay() + 6) % 7;
    return [
      ...Array.from({ length: leadingBlanks }, () => null),
      ...Array.from({ length: daysInMonth }, (_, index) => {
        const day = index + 1;
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }),
    ];
  }, [allTime, monthValue]);

  const selectedSessions = selectedDate ? sessionsByDate.get(selectedDate) ?? [] : [];

  async function openDetail(sessionId: string) {
    setDetailSessionId(sessionId);
    setDetailLoading(true);
    setDetailLoadError(false);
    try {
      const detail = await kovrApi.getSession(sessionId);
      setSelectedDetail(detail);
      setDetailLoadError(false);
    } catch (error) {
      setSelectedDetail(null);
      setDetailLoadError(true);
      notify(error instanceof Error ? error.message : 'Não foi possível abrir os detalhes da sessão.', 'error');
    } finally {
      setDetailLoading(false);
    }
  }

  function clearDetail() {
    setSelectedDetail(null);
    setDetailSessionId(null);
    setDetailLoadError(false);
  }

  async function saveHistoricalSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedDetail || !editingSet) return;
    const form = new FormData(event.currentTarget);
    const weightValue = String(form.get('historyWeight') ?? '');
    const repsValue = String(form.get('historyReps') ?? '');
    const rpeValue = String(form.get('historyRpe') ?? '');
    const nextFieldErrors: FieldErrors = {};
    const weightError = numericFieldError(weightValue, 'Carga', { min: 0, step: 0.01 });
    if (weightError) nextFieldErrors.weight = weightError;
    const repsError = numericFieldError(repsValue, 'Repetições', { min: 1, integer: true });
    if (repsError) nextFieldErrors.reps = repsError;
    const rpeError = numericFieldError(rpeValue, 'RPE', { min: 0, max: 10, step: 0.5, optional: true });
    if (rpeError) nextFieldErrors.rpe = rpeError;
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length) return;
    setSavingSet(true);
    setEditError(null);
    try {
      const updatedSet = await kovrApi.updateSet(selectedDetail.id, editingSet.id, {
        cargaKg: Number(weightValue),
        repeticoes: Number(repsValue),
        ...(rpeValue !== '' ? { rpe: Number(rpeValue) } : {}),
        limparRpe: rpeValue === '',
      });
      const updatedExercises = selectedDetail.exercicios.map((exercise) => ({
        ...exercise,
        series: exercise.series.map((set) => set.id === updatedSet.id ? updatedSet : set),
      }));
      const nextDetail = { ...selectedDetail, exercicios: updatedExercises, volumeTotal: 0 };
      const updatedVolume = volumeFromDetails(nextDetail);
      setSelectedDetail({ ...nextDetail, volumeTotal: updatedVolume });
      setSessions((current) => current.map((entry) => entry.id === selectedDetail.id
        ? { ...entry, volumeTotal: updatedVolume }
        : entry));
      setEditingSet(null);
      setFieldErrors({});
      notify('Série atualizada e volume recalculado.', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível atualizar a série.';
      setEditError(message);
      notify(message, 'error');
    } finally {
      setSavingSet(false);
    }
  }

  async function deleteSelectedSession() {
    if (!selectedDetail) return;
    await kovrApi.deleteSession(selectedDetail.id);
    if (getActiveSessionId() === selectedDetail.id) clearActiveSessionId();
    setSessions((current) => current.filter((entry) => entry.id !== selectedDetail.id));
    clearDetail();
    setEditingSet(null);
    setDeleteDialogOpen(false);
    notify('Treino apagado. O calendário e os indicadores foram atualizados.', 'success');
  }

  function changeMonth(amount: number) {
    const firstOfMonth = parseLocalDate(`${monthValue}-01`);
    firstOfMonth.setMonth(firstOfMonth.getMonth() + amount);
    setMonthValue(monthKey(firstOfMonth));
    clearDetail();
  }

  const selectedMonthLabel = allTime
    ? 'Todo o período'
    : `${MONTHS[Number(monthValue.slice(5, 7)) - 1]} ${monthValue.slice(0, 4)}`;
  const trainedDays = sessionsByDate.size;
  const totalVolume = sessions.reduce((sum, session) => sum + session.volumeTotal, 0);

  if (loading) return <HistorySkeleton />;
  if (loadError) {
    return (
      <LoadErrorState
        title="Não foi possível carregar o histórico"
        description="Verifique sua conexão com a API e tente novamente."
        onRetry={() => setRetryAttempt((attempt) => attempt + 1)}
      />
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="page-kicker">CADA SESSÃO CONTA</div>
          <h1>Histórico<span className="brand-dot">.</span></h1>
          <p>Seu progresso registrado, treino após treino.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className={`btn ${allTime ? 'btn-primary' : 'btn-outline'}`} onClick={() => {
            setAllTime(true);
            clearDetail();
          }}>
            Todo o período
          </button>
        </div>
      </div>

      <div className="history-overview">
        <div className="history-overview-card">
          <span className="history-overview-icon"><CalendarDays size={16} /></span>
          <div><strong className="numeric">{trainedDays.toString().padStart(2, '0')}</strong><span>DIAS TREINADOS</span></div>
        </div>
        <div className="history-overview-card">
          <span className="history-overview-icon"><Activity size={16} /></span>
          <div><strong className="numeric">{sessions.length.toString().padStart(2, '0')}</strong><span>SESSÕES CONCLUÍDAS</span></div>
        </div>
        <div className="history-overview-card">
          <span className="history-overview-icon"><Weight size={16} /></span>
          <div><strong className="numeric">{volumeLabel(totalVolume)}</strong><span>VOLUME NO PERÍODO · KG</span></div>
        </div>
      </div>

      <div className="history-layout">
        {!allTime && (
          <section className="panel calendar-panel">
            <div className="calendar-heading">
              <div>
                <span className="eyebrow">CALENDÁRIO DE TREINO</span>
                <h2>{selectedMonthLabel}</h2>
              </div>
              <div className="calendar-controls">
                <button type="button" className="icon-button" aria-label="Mês anterior" title="Mês anterior" onClick={() => changeMonth(-1)}><ChevronLeft size={16} /></button>
                <button type="button" className="icon-button" aria-label="Próximo mês" title="Próximo mês" onClick={() => changeMonth(1)}><ChevronRight size={16} /></button>
              </div>
            </div>
            <div className="calendar-grid calendar-weekdays">
              {WEEKDAYS.map((day) => <span key={day}>{day}</span>)}
            </div>
            <div className="calendar-grid calendar-days">
              {calendarDays.map((date, index) => date ? (
                <button
                  type="button"
                  key={date}
                  className={`calendar-day ${sessionsByDate.has(date) ? 'calendar-trained' : ''} ${selectedDate === date ? 'calendar-selected' : ''} ${date === localDateString() ? 'calendar-today' : ''}`}
                  onClick={() => {
                    setSelectedDate(date);
                    clearDetail();
                  }}
                  aria-label={`${formatDate(date)}${sessionsByDate.has(date) ? ', treino concluído' : ''}`}
                >
                  <span>{Number(date.slice(-2))}</span>
                  {sessionsByDate.has(date) && <i />}
                </button>
              ) : <span className="calendar-blank" key={`blank-${index}`} />)}
            </div>
            <div className="calendar-legend"><span><i /> Dia com treino concluído</span><span>{trainedDays} {trainedDays === 1 ? 'dia' : 'dias'} neste período</span></div>
          </section>
        )}

        <section className={`panel history-list-panel ${allTime ? 'history-full-width' : ''}`}>
          <div className="panel-heading">
            <div>
              <h2>{allTime ? 'Todas as sessões' : selectedDate ? formatDate(selectedDate, { day: 'numeric', month: 'long' }) : 'Sessões do período'}</h2>
              <p>{allTime ? `${sessions.length} sessões concluídas` : `${selectedSessions.length} ${selectedSessions.length === 1 ? 'sessão' : 'sessões'} nesta data`}</p>
            </div>
            {allTime && (
              <button type="button" className="btn btn-outline btn-small" onClick={() => {
                setAllTime(false);
                setMonthValue(monthKey(new Date()));
              }}>Ver calendário</button>
            )}
          </div>
          {sessions.length === 0 ? (
            <EmptyState icon={<CalendarDays size={18} />} title="Sem sessões neste período" description="Treinos finalizados vão aparecer aqui, organizados por dia." />
          ) : allTime ? (
            <div className="history-session-list">
              {sessions.map((session) => (
                <button type="button" className={`history-session-row ${selectedDetail?.id === session.id ? 'history-row-active' : ''}`} key={session.id} onClick={() => {
                  setSelectedDate(session.dataReferencia);
                  void openDetail(session.id);
                }}>
                  <span className="history-row-date">{formatDate(session.dataReferencia, { day: '2-digit', month: 'short' })}</span>
                  <span className="history-row-name">{session.planoId ? 'Treino planejado' : 'Treino avulso'}</span>
                  <span className="history-row-volume">{volumeLabel(session.volumeTotal)} <small>kg</small></span>
                </button>
              ))}
            </div>
          ) : selectedSessions.length ? (
            <div className="history-session-list">
              {selectedSessions.map((session) => (
                <button type="button" className={`history-session-row ${selectedDetail?.id === session.id ? 'history-row-active' : ''}`} key={session.id} onClick={() => void openDetail(session.id)}>
                  <span className="history-row-time">{formatTimestamp(session.iniciadoEm).split(', ').at(-1)}</span>
                  <span className="history-row-name">{session.planoId ? 'Treino planejado' : 'Treino avulso'}</span>
                  <span className="history-row-volume">{volumeLabel(session.volumeTotal)} <small>kg</small></span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={<CalendarDays size={18} />} title="Dia de recuperação" description="Nenhuma sessão finalizada nesta data." />
          )}
        </section>
      </div>

      {(selectedDetail || detailLoading || detailLoadError) && (
        <section className="panel history-detail-panel">
          {detailLoading ? <HistoryDetailSkeleton /> : detailLoadError ? (
            <LoadErrorState
              title="Não foi possível abrir os detalhes"
              description="Tente carregar os dados desta sessão novamente."
              onRetry={() => {
                if (detailSessionId) void openDetail(detailSessionId);
              }}
            />
          ) : selectedDetail && (
            <>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">DETALHES DA SESSÃO</span>
                  <h2>{formatDate(selectedDetail.dataReferencia, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
                </div>
                <div className="history-detail-actions">
                  <div className="detail-session-volume"><Weight size={15} /> {volumeLabel(selectedDetail.volumeTotal)} kg</div>
                  <button
                    type="button"
                    className="icon-button action-icon-button danger"
                    aria-label={`Apagar treino de ${formatDate(selectedDetail.dataReferencia)}`}
                    title={`Apagar treino de ${formatDate(selectedDetail.dataReferencia)}`}
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="detail-session-meta">
                <span><Clock3 size={13} /> Início {formatTimestamp(selectedDetail.iniciadoEm)}</span>
                {selectedDetail.finalizadoEm && <span><Activity size={13} /> Fim {formatTimestamp(selectedDetail.finalizadoEm)}</span>}
              </div>
              {selectedDetail.exercicios.length ? (
                <div className="history-detail-exercises">
                  {selectedDetail.exercicios.map((exercise) => (
                    <div className="history-detail-exercise" key={exercise.exercicioId}>
                      <div className="history-exercise-heading"><Dumbbell size={14} /><strong>{exercise.exercicioNome}</strong><span>{exercise.grupoMuscular}</span></div>
                      <div className="history-detail-sets">
                        {exercise.series.map((set) => (
                          <div className="history-detail-set" key={set.id}>
                            <span>S{set.numeroSerie} · {set.cargaKg} kg × {set.repeticoes}{set.rpe !== null ? ` · RPE ${set.rpe}` : ''}</span>
                            {selectedDetail.finalizadoEm && (
                              <button type="button" className="icon-button action-icon-button history-set-action" aria-label={`Editar série ${set.numeroSerie}`} title={`Editar série ${set.numeroSerie}`} onClick={() => {
                                setEditingSet(set);
                                setEditError(null);
                                setFieldErrors({});
                              }}>
                                <Pencil size={15} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : <p className="history-no-details">Esta sessão não possui séries registradas.</p>}
              <div className="history-volume-foot">Volume calculado a partir das séries: <strong>{volumeLabel(volumeFromDetails(selectedDetail))} kg</strong></div>
            </>
          )}
        </section>
      )}
      {editingSet && selectedDetail && (
        <Dialog
          title={`Editar série ${editingSet.numeroSerie}`}
          description="Atualize a carga, as repetições ou o esforço percebido."
          onClose={() => setEditingSet(null)}
          className="dialog-history-set"
        >
          <form noValidate onSubmit={(event) => void saveHistoricalSet(event)}>
            <div className="history-set-edit-grid">
              <div className="form-field">
                <label htmlFor="history-weight">Carga (kg)</label>
                <input id="history-weight" name="historyWeight" className="form-control" type="number" required min="0" step="0.01" aria-invalid={Boolean(fieldErrors.weight)} aria-describedby={fieldErrors.weight ? 'history-weight-error' : undefined} defaultValue={editingSet.cargaKg} onChange={(event) => setFieldError(setFieldErrors, 'weight', numericFieldError(event.target.value, 'Carga', { min: 0, step: 0.01 }), true)} />
                <FormFieldError id="history-weight-error" message={fieldErrors.weight} />
              </div>
              <div className="form-field">
                <label htmlFor="history-reps">Repetições</label>
                <input id="history-reps" name="historyReps" className="form-control" type="number" required min="1" aria-invalid={Boolean(fieldErrors.reps)} aria-describedby={fieldErrors.reps ? 'history-reps-error' : undefined} defaultValue={editingSet.repeticoes} onChange={(event) => setFieldError(setFieldErrors, 'reps', numericFieldError(event.target.value, 'Repetições', { min: 1, integer: true }), true)} />
                <FormFieldError id="history-reps-error" message={fieldErrors.reps} />
              </div>
              <div className="form-field">
                <label htmlFor="history-rpe">RPE <span className="optional-label">OPCIONAL</span></label>
                <input id="history-rpe" name="historyRpe" className="form-control" type="number" min="0" max="10" step="0.5" aria-invalid={Boolean(fieldErrors.rpe)} aria-describedby={fieldErrors.rpe ? 'history-rpe-error' : undefined} defaultValue={editingSet.rpe ?? ''} onChange={(event) => setFieldError(setFieldErrors, 'rpe', numericFieldError(event.target.value, 'RPE', { min: 0, max: 10, step: 0.5, optional: true }), true)} />
                <FormFieldError id="history-rpe-error" message={fieldErrors.rpe} />
              </div>
            </div>
            {editError && <p className="form-error editor-error">{editError}</p>}
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditingSet(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={savingSet}>{savingSet ? 'Salvando...' : 'Salvar série'}</button>
            </div>
          </form>
        </Dialog>
      )}
      {deleteDialogOpen && selectedDetail && (
        <ConfirmWarningModal
          title="Apagar treino?"
          description="A sessão e todas as séries registradas serão removidas permanentemente."
          context={`${formatDate(selectedDetail.dataReferencia)} · ${selectedDetail.planoId ? 'Treino planejado' : 'Treino avulso'} · ${selectedDetail.exercicios.reduce((total, exercise) => total + exercise.series.length, 0)} séries`}
          contextLabel="SESSÃO"
          confirmLabel="Apagar treino"
          onConfirm={deleteSelectedSession}
          onClose={() => setDeleteDialogOpen(false)}
        />
      )}
    </>
  );
}
