package br.dev.kovr.api.workoutplan;

import br.dev.kovr.api.common.ResourceNotFoundException;
import br.dev.kovr.api.config.CurrentUserProvider;
import br.dev.kovr.api.exercise.Exercicio;
import br.dev.kovr.api.exercise.ExercicioRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlanoTreinoService {
    private final PlanoTreinoRepository planoRepository;
    private final ExercicioRepository exercicioRepository;
    private final CurrentUserProvider currentUserProvider;

    public PlanoTreinoService(PlanoTreinoRepository planoRepository, ExercicioRepository exercicioRepository,
                              CurrentUserProvider currentUserProvider) {
        this.planoRepository = planoRepository;
        this.exercicioRepository = exercicioRepository;
        this.currentUserProvider = currentUserProvider;
    }

    @Transactional(readOnly = true)
    public List<PlanDtos.PlanResponse> list() {
        var userId = currentUserProvider.getCurrentUser().getId();
        return planoRepository.findAllByUsuarioIdOrderByNome(userId).stream()
                .map(PlanoTreinoMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PlanDtos.PlanResponse get(UUID id) {
        return PlanoTreinoMapper.toResponse(findOwned(id));
    }

    @Transactional
    public PlanDtos.PlanResponse create(PlanDtos.PlanRequest request) {
        var userId = currentUserProvider.getCurrentUser().getId();
        var plan = new PlanoTreino(userId, request.nome().trim(), request.descricao());
        plan.update(request.nome().trim(), request.descricao(), request.itens(), this::findVisibleExercise);
        return PlanoTreinoMapper.toResponse(planoRepository.save(plan));
    }

    @Transactional
    public PlanDtos.PlanResponse update(UUID id, PlanDtos.PlanRequest request) {
        var plan = findOwned(id);
        plan.clearItems();
        planoRepository.saveAndFlush(plan);

        plan.update(request.nome().trim(), request.descricao(), request.itens(), this::findVisibleExercise);
        return PlanoTreinoMapper.toResponse(planoRepository.saveAndFlush(plan));
    }

    @Transactional
    public void delete(UUID id) {
        planoRepository.delete(findOwned(id));
    }

    private PlanoTreino findOwned(UUID id) {
        var userId = currentUserProvider.getCurrentUser().getId();
        return planoRepository.findByIdAndUsuarioId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Plano de treino não encontrado."));
    }

    private Exercicio findVisibleExercise(UUID exerciseId) {
        var userId = currentUserProvider.getCurrentUser().getId();
        return exercicioRepository.findVisibleById(exerciseId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Exercício não encontrado."));
    }
}
