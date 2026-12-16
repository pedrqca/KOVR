import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Dumbbell, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { kovrApi } from '../api/kovrApi';
import { ConfirmWarningModal } from '../components/ConfirmWarningModal';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { FormFieldError } from '../components/FormFieldError';
import { LoadErrorState } from '../components/LoadErrorState';
import { SearchableSelect } from '../components/SearchableSelect';
import { ExercisesSkeleton } from '../components/Skeleton';
import { useToast } from '../components/ToastProvider';
import { setFieldError, type FieldErrors } from '../utils/formValidation';
import type { Exercise } from '../types/api';

const MUSCLE_GROUPS = [
  'Peito',
  'Costas',
  'Pernas',
  'Ombros',
  'Braços',
  'Core / Abdômen',
  'Cardio / Outro',
];

const groupOptions = MUSCLE_GROUPS.map((group) => ({ value: group, label: group }));
const groupFilterOptions = [
  { value: 'Todos', label: 'Todos os grupos' },
  ...groupOptions,
];

export function ExercisesPage() {
  const { notify } = useToast();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [selectedGroup, setSelectedGroup] = useState(MUSCLE_GROUPS[0]);
  const [saving, setSaving] = useState(false);
  const [exerciseToDelete, setExerciseToDelete] = useState<Exercise | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    kovrApi.getExercises()
      .then((result) => {
        if (active) setExercises(result);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(true);
        notify(error instanceof Error ? error.message : 'Não foi possível carregar os exercícios.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [notify, retryAttempt]);

  const visibleExercises = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR');
    return exercises.filter((exercise) => {
      const matchesName = !query || exercise.nome.toLocaleLowerCase('pt-BR').includes(query);
      const matchesGroup = groupFilter === 'Todos' || exercise.grupoMuscular === groupFilter;
      return matchesName && matchesGroup;
    });
  }, [exercises, groupFilter, search]);
  const editorGroupOptions = useMemo(() => (
    editingExercise && !MUSCLE_GROUPS.includes(editingExercise.grupoMuscular)
      ? [{ value: editingExercise.grupoMuscular, label: editingExercise.grupoMuscular }, ...groupOptions]
      : groupOptions
  ), [editingExercise]);

  function openCreate() {
    setEditingExercise(null);
    setSelectedGroup(MUSCLE_GROUPS[0]);
    setFieldErrors({});
    setEditorOpen(true);
  }

  function openEdit(exercise: Exercise) {
    setEditingExercise(exercise);
    setSelectedGroup(exercise.grupoMuscular);
    setFieldErrors({});
    setEditorOpen(true);
  }

  async function saveExercise(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nome = String(form.get('exerciseName')).trim();
    const nextErrors: FieldErrors = {};
    if (!nome) nextErrors.name = 'Informe o nome do exercício.';
    if (!selectedGroup.trim()) nextErrors.group = 'Selecione um grupo muscular.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const request = {
      nome,
      grupoMuscular: selectedGroup,
      descricao: String(form.get('exerciseDescription') ?? '').trim() || null,
    };
    setSaving(true);
    try {
      const saved = editingExercise
        ? await kovrApi.updateExercise(editingExercise.id, request)
        : await kovrApi.createExercise(request);
      setExercises((current) => {
        const next = editingExercise
          ? current.map((entry) => entry.id === saved.id ? saved : entry)
          : [...current, saved];
        return next.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      });
      setEditorOpen(false);
      notify(editingExercise ? 'Exercício atualizado.' : 'Exercício adicionado ao catálogo.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível salvar o exercício.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function deleteExercise() {
    if (!exerciseToDelete) return;
    await kovrApi.deleteExercise(exerciseToDelete.id);
    setExercises((current) => current.filter((entry) => entry.id !== exerciseToDelete.id));
    notify('Exercício removido.', 'success');
  }

  if (loading) return <ExercisesSkeleton />;
  if (loadError) {
    return (
      <LoadErrorState
        title="Não foi possível carregar o catálogo"
        description="Verifique sua conexão com a API e tente novamente."
        onRetry={() => setRetryAttempt((attempt) => attempt + 1)}
      />
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="page-kicker">CATÁLOGO DE MOVIMENTOS</div>
          <h1>Exercícios<span className="brand-dot">.</span></h1>
          <p>Consulte o catálogo global e organize seus exercícios personalizados.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} /> Novo exercício
          </button>
        </div>
      </div>

      <section className="exercise-filters panel" aria-label="Filtros de exercícios">
        <label className="exercise-search">
          <span>Buscar por nome</span>
          <span className="exercise-search-control">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Ex.: agachamento"
            />
          </span>
        </label>
        <SearchableSelect
          id="exercise-group-filter"
          label="Grupo muscular"
          value={groupFilter}
          options={groupFilterOptions}
          onChange={setGroupFilter}
          placeholder="Todos os grupos"
          searchable={false}
          className="form-field"
        />
      </section>

      <div className="exercise-list-summary">
        <span>{visibleExercises.length} {visibleExercises.length === 1 ? 'exercício' : 'exercícios'}</span>
        <span>Catálogo global e personalizados</span>
      </div>

      {visibleExercises.length ? (
        <section className="exercise-catalog-grid" aria-label="Lista de exercícios">
          {visibleExercises.map((exercise) => (
            <article className="exercise-catalog-card panel" key={exercise.id}>
              <div className="exercise-catalog-heading">
                <span className="exercise-catalog-icon"><Dumbbell size={17} /></span>
                <span className={`badge ${exercise.global ? '' : 'badge-plum'}`}>
                  {exercise.global ? 'CATÁLOGO GLOBAL' : 'PERSONALIZADO'}
                </span>
              </div>
              <h2>{exercise.nome}</h2>
              <span className="exercise-muscle-group">{exercise.grupoMuscular}</span>
              <p>{exercise.descricao || 'Sem descrição adicional.'}</p>
              {!exercise.global && (
                <div className="exercise-card-actions">
                  <button
                    type="button"
                    className="icon-button action-icon-button"
                    aria-label={`Editar exercício ${exercise.nome}`}
                    title={`Editar exercício ${exercise.nome}`}
                    onClick={() => openEdit(exercise)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-button action-icon-button danger"
                    aria-label={`Excluir exercício ${exercise.nome}`}
                    title={`Excluir exercício ${exercise.nome}`}
                    onClick={() => setExerciseToDelete(exercise)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </section>
      ) : (
        <EmptyState
          icon={<Dumbbell size={18} />}
          title={exercises.length ? 'Nenhum resultado encontrado' : 'Catálogo vazio'}
          description={exercises.length
            ? 'Ajuste a busca ou o filtro de grupo muscular.'
            : 'Crie seu primeiro exercício personalizado para começar.'}
        />
      )}

      {editorOpen && (
        <Dialog
          title={editingExercise ? 'Editar exercício' : 'Novo exercício'}
          description="Exercícios personalizados ficam disponíveis nos seus planos e sessões."
          onClose={() => setEditorOpen(false)}
          className="dialog-exercise-editor"
        >
          <form noValidate onSubmit={(event) => void saveExercise(event)}>
            <div className="form-field">
              <label htmlFor="exercise-name">Nome</label>
              <input
                id="exercise-name"
                name="exerciseName"
                className="form-control"
                required
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'exercise-name-error' : undefined}
                maxLength={120}
                defaultValue={editingExercise?.nome ?? ''}
                placeholder="Ex.: Remada unilateral"
                onChange={(event) => setFieldError(setFieldErrors, 'name', event.target.value.trim() ? null : 'Informe o nome do exercício.', true)}
              />
              <FormFieldError id="exercise-name-error" message={fieldErrors.name} />
            </div>
            <SearchableSelect
              id="exercise-group"
              label="Grupo muscular"
              value={selectedGroup}
              options={editorGroupOptions}
              onChange={(value) => {
                setSelectedGroup(value);
                setFieldError(setFieldErrors, 'group', value.trim() ? null : 'Selecione um grupo muscular.', true);
              }}
              placeholder="Selecionar grupo"
              className="form-field"
              error={fieldErrors.group}
            />
            <div className="form-field">
              <label htmlFor="exercise-description">Descrição <span className="optional-label">OPCIONAL</span></label>
              <textarea
                id="exercise-description"
                name="exerciseDescription"
                className="form-control"
                rows={3}
                maxLength={1000}
                defaultValue={editingExercise?.descricao ?? ''}
                placeholder="Orientações ou observações sobre o movimento."
              />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditorOpen(false)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Salvando...' : editingExercise ? 'Salvar alterações' : 'Criar exercício'}
              </button>
            </div>
          </form>
        </Dialog>
      )}

      {exerciseToDelete && (
        <ConfirmWarningModal
          title="Excluir exercício?"
          description="O exercício será removido dos seus dados. Se estiver em uso em planos ou séries, a API impedirá a exclusão."
          context={exerciseToDelete.nome}
          contextLabel="EXERCÍCIO PERSONALIZADO"
          confirmLabel="Apagar exercício"
          onConfirm={deleteExercise}
          onClose={() => setExerciseToDelete(null)}
        />
      )}
    </>
  );
}
