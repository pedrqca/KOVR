package br.dev.kovr.api.exercise;

import br.dev.kovr.api.config.CurrentUserProvider;
import java.util.List;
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
        var exercicio = new Exercicio(usuario.getId(), request.nome().trim(), request.grupoMuscular().trim(), request.descricao());
        return ExercicioMapper.toResponse(exercicioRepository.save(exercicio));
    }
}
