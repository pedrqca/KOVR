import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Dumbbell, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { kovrApi } from '../api/kovrApi';
import { ApiError } from '../api/client';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { SearchableSelect } from '../components/SearchableSelect';
import { useToast } from '../components/ToastProvider';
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

export function ExercisesPage() {
  const { notify } = useToast();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [selectedGroup, setSelectedGroup] = useState(MUSCLE_GROUPS[0]);
  const [saving, setSaving] = useState(false);
  const [exerciseToDelete, setExerciseToDelete] = useState<Exercise | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    kovrApi.getExercises()
      .then((result) => {
        if (active) setExercises(result);
      })
      .catch((error: unknown) => {
        notify(error instanceof Error ? error.message : 'Não foi possível carregar os exercícios.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [notify]);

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
    setEditorOpen(true);
  }

  function openEdit(exercise: Exercise) {
    setEditingExercise(exercise);
    setSelectedGroup(exercise.grupoMuscular);
    setEditorOpen(true);
  }

  async function saveExercise(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const request = {
      nome: String(form.get('exerciseName')).trim(),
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
    setDeleting(true);
    setDeleteError(null);
    try {
      await kovrApi.deleteExercise(exerciseToDelete.id);
      setExercises((current) => current.filter((entry) => entry.id !== exerciseToDelete.id));
      setExerciseToDelete(null);
      notify('Exercício removido.', 'success');
    } catch (error) {
      const message = error instanceof ApiError
        ? `${error.title}: ${error.message}`
        : error instanceof Error ? error.message : 'Não foi possível excluir o exercício.';
      setDeleteError(message);
      notify(message, 'error');
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <LoadingState label="Carregando exercícios" />;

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
        <label className="form-field">
          <span>Grupo muscular</span>
          <select className="form-control" value={groupFilter} onChange={(event) => setGroupFilter(event.target.value)}>
            <option value="Todos">Todos os grupos</option>
            {MUSCLE_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
          </select>
        </label>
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
                  <button type="button" className="btn btn-outline btn-small" onClick={() => openEdit(exercise)}>
                    <Edit3 size={13} /> Editar
                  </button>
                  <button type="button" className="btn btn-danger btn-small" onClick={() => {
                    setDeleteError(null);
                    setExerciseToDelete(exercise);
                  }}>
                    <Trash2 size={13} /> Excluir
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
          <form onSubmit={(event) => void saveExercise(event)}>
            <div className="form-field">
              <label htmlFor="exercise-name">Nome</label>
              <input
                id="exercise-name"
                name="exerciseName"
                className="form-control"
                required
                maxLength={120}
                defaultValue={editingExercise?.nome ?? ''}
                placeholder="Ex.: Remada unilateral"
              />
            </div>
            <SearchableSelect
              id="exercise-group"
              label="Grupo muscular"
              value={selectedGroup}
              options={editorGroupOptions}
              onChange={setSelectedGroup}
              placeholder="Selecionar grupo"
              className="form-field"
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
        <Dialog
          title="Excluir exercício?"
          description={`Você está prestes a excluir “${exerciseToDelete.nome}”.`}
          onClose={() => setExerciseToDelete(null)}
          className="dialog-exercise-delete"
        >
          <p className="exercise-delete-warning">
            Um exercício utilizado em planos ou treinos registrados não pode ser removido.
          </p>
          {deleteError && <p className="form-error editor-error" role="alert">{deleteError}</p>}
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setExerciseToDelete(null)}>Cancelar</button>
            <button type="button" className="btn btn-danger" disabled={deleting} onClick={() => void deleteExercise()}>
              {deleting ? 'Excluindo...' : 'Apagar exercício'}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
