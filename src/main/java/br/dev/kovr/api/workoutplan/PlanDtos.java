package br.dev.kovr.api.workoutplan;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class PlanDtos {
    private PlanDtos() {}

    public record PlanItemRequest(
            @NotNull UUID exercicioId,
            @Min(1) int ordem,
            @Min(1) int seriesAlvo,
            @NotBlank @Size(max = 40) String repeticoesAlvo,
            @Min(0) @Max(3600) Integer descansoSegOverride) {}

    public record PlanRequest(
            @NotBlank @Size(max = 120) String nome,
            @Size(max = 1000) String descricao,
            @NotEmpty List<@Valid PlanItemRequest> itens) {}

    public record PlanItemResponse(
            UUID id, UUID exercicioId, String exercicioNome, String grupoMuscular,
            int ordem, int seriesAlvo, String repeticoesAlvo, Integer descansoSegOverride) {}

    public record PlanResponse(
            UUID id, String nome, String descricao, Instant criadoEm, Instant atualizadoEm,
            List<PlanItemResponse> itens) {}
}
