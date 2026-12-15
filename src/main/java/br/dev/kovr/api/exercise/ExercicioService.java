package br.dev.kovr.api.exercise;

import br.dev.kovr.api.config.CurrentUserProvider;
import br.dev.kovr.api.common.BusinessRuleException;
import br.dev.kovr.api.common.ResourceNotFoundException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExercicioService {
    private final ExercicioRepository exercicioRepository;
    private final CurrentUserProvider currentUserProvider;

    public ExercicioService(ExercicioRepository exercicioRepository, CurrentUserProvider currentUserProvider) {
        this.exercicioRepository = exercicioRepository;
        this.currentUserProvider = currentUserProvider;
    }

    @Transactional(readOnly = true)
    public List<ExerciseDtos.ExerciseResponse> list() {
        var userId = currentUserProvider.getCurrentUser().getId();
        return exercicioRepository.findCatalogoVisivel(userId).stream().map(ExercicioMapper::toResponse).toList();
    }

    @Transactional
    public ExerciseDtos.ExerciseResponse create(ExerciseDtos.CreateExerciseRequest request) {
        var usuario = currentUserProvider.getCurrentUser();
        var exercicio = new Exercicio(usuario.getId(), request.nome().trim(), request.grupoMuscular().trim(),
                normalizeDescription(request.descricao()));
        return ExercicioMapper.toResponse(exercicioRepository.save(exercicio));
    }

    @Transactional
    public ExerciseDtos.ExerciseResponse update(UUID id, ExerciseDtos.UpdateExerciseRequest request) {
        var exercise = findOwnedCustomExercise(id);
        exercise.update(request.nome().trim(), request.grupoMuscular().trim(),
                normalizeDescription(request.descricao()));
        return ExercicioMapper.toResponse(exercise);
    }

    @Transactional
    public void delete(UUID id) {
        var exercise = findOwnedCustomExercise(id);
        exercicioRepository.delete(exercise);
        exercicioRepository.flush();
    }

    private Exercicio findOwnedCustomExercise(UUID id) {
        var exercise = exercicioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exercício não encontrado."));
        if (exercise.getUsuarioId() == null) {
            throw new BusinessRuleException("Exercícios globais do catálogo não podem ser editados ou excluídos.");
        }
        if (!exercise.getUsuarioId().equals(currentUserProvider.getCurrentUser().getId())) {
            throw new ResourceNotFoundException("Exercício não encontrado.");
        }
        return exercise;
    }

    private String normalizeDescription(String description) {
        if (description == null || description.isBlank()) return null;
        return description.trim();
    }
}
