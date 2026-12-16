import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, CalendarCheck2, Flame, Plus, Weight, Zap } from 'lucide-react';
import { kovrApi } from '../api/kovrApi';
import { formatDate, localDateString } from '../api/dates';
import { getActiveSessionId, setActiveSessionId } from '../api/sessionStorage';
import { useToast } from '../components/ToastProvider';
import { EmptyState } from '../components/EmptyState';
import { LoadErrorState } from '../components/LoadErrorState';
import { SearchableSelect } from '../components/SearchableSelect';
import { DashboardSkeleton } from '../components/Skeleton';
import type { SessionSummary, WorkoutPlan, WorkoutSession } from '../types/api';

const EMPTY_SUMMARY: SessionSummary = {
  diasTreinados: 0,
  sessoesConcluidas: 0,
  sequenciaAtual: 0,
  volumeTotal: 0,
};

function volumeLabel(value: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(value);
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [summary, setSummary] = useState<SessionSummary>(EMPTY_SUMMARY);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [activeSessionId, setActiveSession] = useState<string | null>(getActiveSessionId);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    Promise.all([kovrApi.getSummary(), kovrApi.getSessions(), kovrApi.getPlans()])
      .then(([nextSummary, nextSessions, nextPlans]) => {
        if (!active) return;
        setSummary(nextSummary);
        setSessions(nextSessions);
        setPlans(nextPlans);
        if (!getActiveSessionId()) {
          const current = nextSessions.find((session) => session.finalizadoEm === null);
          if (current) {
            setActiveSession(current.id);
            setActiveSessionId(current.id);
          }
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
        notify('Não foi possível carregar o painel. Confirme se a API está em execução.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [notify, retryAttempt]);

  const recentSessions = useMemo(
    () => sessions.filter((session) => session.finalizadoEm).slice(0, 5),
    [sessions],
  );
  const planOptions = useMemo(() => [
    { value: '', label: 'Treino avulso', description: 'Escolher exercícios durante a sessão' },
    ...plans.map((plan) => ({
      value: plan.id,
      label: plan.nome,
      description: `${plan.itens.length} exercícios`,
      badge: 'PLANO',
    })),
  ], [plans]);

  async function startWorkout() {
    setStarting(true);
    try {
      const session = await kovrApi.startSession({
        planoId: selectedPlanId || null,
        dataReferencia: localDateString(),
      });
      setActiveSession(session.id);
      setActiveSessionId(session.id);
      notify('Treino iniciado. Bom trabalho.', 'success');
      navigate('/session');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível iniciar o treino.', 'error');
    } finally {
      setStarting(false);
    }
  }

  const formattedToday = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
  const todayLabel = formattedToday.charAt(0).toLocaleUpperCase('pt-BR') + formattedToday.slice(1);

  if (loading) return <DashboardSkeleton />;
  if (loadError) {
    return (
      <LoadErrorState
        title="Não foi possível carregar o painel"
        description="Confirme sua conexão com a API e tente novamente."
        onRetry={() => setRetryAttempt((attempt) => attempt + 1)}
      />
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="page-kicker">SEM RUÍDO. SÓ TREINO.</div>
          <h1>Bom treino<span className="brand-dot">.</span></h1>
          <p>{todayLabel} · Um passo consistente vale mais que um plano perfeito.</p>
        </div>
        <div className="heading-actions">
          {activeSessionId && (
            <button type="button" className="btn btn-primary" onClick={() => navigate('/session')}>
              <Activity size={15} /> Retomar treino <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      <section className="metric-grid" aria-label="Resumo de progresso">
        <MetricCard icon={<Flame size={17} />} label="SEQUÊNCIA ATUAL" value={summary.sequenciaAtual} suffix="dias" foot="Um dia de cada vez" highlight />
        <MetricCard icon={<CalendarCheck2 size={17} />} label="DIAS TREINADOS" value={summary.diasTreinados} suffix="dias" foot="Dias com sessão concluída" />
        <MetricCard icon={<Zap size={17} />} label="SESSÕES" value={summary.sessoesConcluidas} suffix="treinos" foot="Sessões finalizadas" />
        <MetricCard icon={<Weight size={17} />} label="VOLUME TOTAL" value={volumeLabel(summary.volumeTotal)} suffix="kg" foot="Carga × repetições" />
      </section>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Atividade recente</h2>
              <p>Seu trabalho aparece em cada sessão.</p>
            </div>
            <button type="button" className="btn btn-outline btn-small" onClick={() => navigate('/history')}>
              Ver histórico <ArrowRight size={13} />
            </button>
          </div>
          {recentSessions.length ? (
            <div className="activity-list">
              {recentSessions.map((session) => (
                <button type="button" className="activity-row activity-button" key={session.id} onClick={() => navigate(`/history?session=${session.id}`)}>
                  <div className="activity-date">
                    <strong>{formatDate(session.dataReferencia, { day: '2-digit' })}</strong>
                    <span>{formatDate(session.dataReferencia, { month: 'short' }).replace('.', '')}</span>
                  </div>
                  <div className="activity-info">
                    <strong>{session.planoId ? plans.find((plan) => plan.id === session.planoId)?.nome ?? 'Treino planejado' : 'Treino avulso'}</strong>
                    <span>{session.finalizadoEm ? 'Finalizado' : 'Em andamento'}</span>
                  </div>
                  <div className="activity-volume">{volumeLabel(session.volumeTotal)} <small>kg</small></div>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<CalendarCheck2 size={19} />}
              title="Sua jornada começa aqui"
              description="Finalize seu primeiro treino para acompanhar a evolução neste painel."
              action={<button type="button" className="btn btn-outline btn-small" onClick={() => navigate('/history')}>Ver histórico</button>}
            />
          )}
        </section>

        <section className="panel quick-panel">
          <div className="quick-panel-content">
            <span className="eyebrow">PRONTO PARA A PRÓXIMA SÉRIE?</span>
            <h2>{activeSessionId ? 'Seu treino está esperando.' : 'Faça acontecer hoje.'}</h2>
            <p>{activeSessionId ? 'Retome de onde parou. Seu progresso está salvo.' : 'Escolha um plano ou comece um treino livre.'}</p>
            {activeSessionId ? (
              <button type="button" className="btn btn-primary" onClick={() => navigate('/session')}>
                Retomar sessão <ArrowRight size={14} />
              </button>
            ) : (
              <>
                <SearchableSelect
                  id="dashboard-plan"
                  label="PLANO DE TREINO"
                  value={selectedPlanId}
                  options={planOptions}
                  onChange={setSelectedPlanId}
                  placeholder="Buscar um plano"
                  className="dashboard-plan-select"
                />
                <div className="quick-panel-actions">
                  <button type="button" className="btn btn-primary" disabled={starting} onClick={() => void startWorkout()}>
                    <Plus size={14} /> {starting ? 'Iniciando...' : 'Iniciar treino'}
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => navigate('/plans')}>Ver planos</button>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

function MetricCard({
  icon,
  label,
  value,
  suffix,
  foot,
  highlight = false,
}: {
  icon: ReactNode;
  label: string;
  value: number | string;
  suffix: string;
  foot: string;
  highlight?: boolean;
}) {
  return (
    <article className={`metric-card ${highlight ? 'metric-highlight' : ''}`}>
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">{icon}</span>
      </div>
      <div className="metric-value">{value}<span>{suffix}</span></div>
      <div className="metric-foot">{foot}</div>
    </article>
  );
}
