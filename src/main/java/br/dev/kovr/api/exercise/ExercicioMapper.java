package br.dev.kovr.api.exercise;

public final class ExercicioMapper {
    private ExercicioMapper() {}

    public static ExerciseDtos.ExerciseResponse toResponse(Exercicio exercicio) {
        return new ExerciseDtos.ExerciseResponse(
                exercicio.getId(),
                exercicio.getNome(),
                exercicio.getGrupoMuscular(),
                exercicio.getDescricao(),
                exercicio.getUsuarioId() == null);
    }
}
