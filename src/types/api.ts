export type ThemePreference = 'DARK' | 'LIGHT';

export interface UserProfile {
  id: string;
  email: string;
  temaPreferido: ThemePreference;
  descansoPadraoSeg: number;
}

export interface Exercise {
  id: string;
  nome: string;
  grupoMuscular: string;
  descricao: string | null;
  global: boolean;
}

export interface CreateExerciseRequest {
  nome: string;
  grupoMuscular: string;
  descricao?: string | null;
}

export interface UpdateExerciseRequest {
  nome: string;
  grupoMuscular: string;
  descricao?: string | null;
}

export interface PlanItemRequest {
  exercicioId: string;
  ordem: number;
  seriesAlvo: number;
  repeticoesAlvo: string;
  descansoSegOverride: number | null;
}

export interface PlanRequest {
  nome: string;
  descricao: string | null;
  itens: PlanItemRequest[];
}

export interface PlanItem {
  id: string;
  exercicioId: string;
  exercicioNome: string;
  grupoMuscular: string;
  ordem: number;
  seriesAlvo: number;
  repeticoesAlvo: string;
  descansoSegOverride: number | null;
}

export interface WorkoutPlan {
  id: string;
  nome: string;
  descricao: string | null;
  criadoEm: string;
  atualizadoEm: string;
  itens: PlanItem[];
}

export interface StartSessionRequest {
  planoId?: string | null;
  dataReferencia?: string | null;
  observacoes?: string | null;
}

export interface SessionSummary {
  diasTreinados: number;
  sessoesConcluidas: number;
  sequenciaAtual: number;
  volumeTotal: number;
}

export interface WorkoutSession {
  id: string;
  planoId: string | null;
  dataReferencia: string;
  iniciadoEm: string;
  finalizadoEm: string | null;
  observacoes: string | null;
  volumeTotal: number;
}

export interface CreateSetRequest {
  exercicioId: string;
  numeroSerie: number;
  cargaKg: number;
  repeticoes: number;
  rpe?: number | null;
}

export interface UpdateSetRequest {
  cargaKg?: number;
  repeticoes?: number;
  rpe?: number;
  limparRpe?: boolean;
}

export interface WorkoutSet {
  id: string;
  numeroSerie: number;
  cargaKg: number;
  repeticoes: number;
  rpe: number | null;
  concluidaEm: string;
}

export interface SessionExercise {
  exercicioId: string;
  exercicioNome: string;
  grupoMuscular: string;
  series: WorkoutSet[];
}

export interface SessionDetail extends WorkoutSession {
  exercicios: SessionExercise[];
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  [extension: string]: unknown;
}
