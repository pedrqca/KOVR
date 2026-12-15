package br.dev.kovr.api.exercise;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public final class ExerciseDtos {
    private ExerciseDtos() {}

    public record CreateExerciseRequest(
            @NotBlank @Size(max = 120) String nome,
            @NotBlank @Size(max = 60) String grupoMuscular,
            @Size(max = 1000) String descricao) {}

    public record UpdateExerciseRequest(
            @NotBlank @Size(max = 120) String nome,
            @NotBlank @Size(max = 60) String grupoMuscular,
            @Size(max = 1000) String descricao) {}

    public record ExerciseResponse(UUID id, String nome, String grupoMuscular, String descricao, boolean global) {}
}
