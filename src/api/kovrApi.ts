import { apiClient } from './client';
import type {
  CreateExerciseRequest,
  CreateSetRequest,
  Exercise,
  PlanRequest,
  SessionDetail,
  SessionSummary,
  StartSessionRequest,
  UpdateExerciseRequest,
  UpdateSetRequest,
  UserProfile,
  WorkoutPlan,
  WorkoutSession,
  WorkoutSet,
} from '../types/api';

export const kovrApi = {
  getMe: () => apiClient.get<UserProfile>('/users/me'),
  updateMe: (patch: Partial<Pick<UserProfile, 'temaPreferido' | 'descansoPadraoSeg'>>) =>
    apiClient.patch<UserProfile>('/users/me', patch),
  deleteMe: (senhaAtual: string) => apiClient.delete('/users/me', { senhaAtual }),

  getExercises: () => apiClient.get<Exercise[]>('/exercises'),
  createExercise: (request: CreateExerciseRequest) =>
    apiClient.post<Exercise>('/exercises', request),
  updateExercise: (id: string, request: UpdateExerciseRequest) =>
    apiClient.put<Exercise>(`/exercises/${encodeURIComponent(id)}`, request),
  deleteExercise: (id: string) => apiClient.delete(`/exercises/${encodeURIComponent(id)}`),

  getPlans: () => apiClient.get<WorkoutPlan[]>('/workout-plans'),
  getPlan: (id: string) => apiClient.get<WorkoutPlan>(`/workout-plans/${encodeURIComponent(id)}`),
  createPlan: (request: PlanRequest) => apiClient.post<WorkoutPlan>('/workout-plans', request),
  updatePlan: (id: string, request: PlanRequest) =>
    apiClient.put<WorkoutPlan>(`/workout-plans/${encodeURIComponent(id)}`, request),
  deletePlan: (id: string) => apiClient.delete(`/workout-plans/${encodeURIComponent(id)}`),

  startSession: (request: StartSessionRequest = {}) =>
    apiClient.post<WorkoutSession>('/sessions', request),
  getSessions: (month?: number, year?: number) => {
    const query = month !== undefined && year !== undefined
      ? `?month=${month}&year=${year}`
      : '';
    return apiClient.get<WorkoutSession[]>(`/sessions${query}`);
  },
  getSession: (id: string) => apiClient.get<SessionDetail>(`/sessions/${encodeURIComponent(id)}`),
  deleteSession: (id: string) => apiClient.delete(`/sessions/${encodeURIComponent(id)}`),
  finishSession: (id: string) =>
    apiClient.patch<WorkoutSession>(`/sessions/${encodeURIComponent(id)}/finish`, {}),
  getSummary: () => apiClient.get<SessionSummary>('/sessions/summary'),

  addSet: (sessionId: string, request: CreateSetRequest) =>
    apiClient.post<WorkoutSet>(`/sessions/${encodeURIComponent(sessionId)}/sets`, request),
  updateSet: (sessionId: string, setId: string, request: UpdateSetRequest) =>
    apiClient.patch<WorkoutSet>(
      `/sessions/${encodeURIComponent(sessionId)}/sets/${encodeURIComponent(setId)}`,
      request,
    ),
  deleteSet: (sessionId: string, setId: string) =>
    apiClient.delete(`/sessions/${encodeURIComponent(sessionId)}/sets/${encodeURIComponent(setId)}`),
};
