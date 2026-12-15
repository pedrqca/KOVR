package br.dev.kovr.api.session;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class SessionDtos {
    private SessionDtos() {}

    public record StartSessionRequest(UUID planoId, LocalDate dataReferencia, @Size(max = 2000) String observacoes) {}

    public record CreateSetRequest(
            @NotNull UUID exercicioId,
            @Min(1) int numeroSerie,
            @NotNull @DecimalMin("0.00") @Digits(integer = 6, fraction = 2) BigDecimal cargaKg,
            @Min(1) int repeticoes,
            @DecimalMin("0.0") @DecimalMax("10.0") @Digits(integer = 2, fraction = 1) BigDecimal rpe) {}

    public record UpdateSetRequest(
            @DecimalMin("0.00") @Digits(integer = 6, fraction = 2) BigDecimal cargaKg,
            @Min(1) Integer repeticoes,
            @DecimalMin("0.0") @DecimalMax("10.0") @Digits(integer = 2, fraction = 1) BigDecimal rpe,
            Boolean limparRpe) {
        public boolean isEmpty() {
            return cargaKg == null && repeticoes == null && rpe == null && !Boolean.TRUE.equals(limparRpe);
        }
    }

    public record SetResponse(
            UUID id, int numeroSerie, BigDecimal cargaKg, int repeticoes, BigDecimal rpe, Instant concluidaEm) {}

    public record ExerciseSetsResponse(
            UUID exercicioId, String exercicioNome, String grupoMuscular, List<SetResponse> series) {}

    public record SessionResponse(
            UUID id, UUID planoId, LocalDate dataReferencia, Instant iniciadoEm, Instant finalizadoEm,
            String observacoes, BigDecimal volumeTotal) {}

    public record SessionDetailResponse(
            UUID id, UUID planoId, LocalDate dataReferencia, Instant iniciadoEm, Instant finalizadoEm,
            String observacoes, BigDecimal volumeTotal, List<ExerciseSetsResponse> exercicios) {}

    public record SummaryResponse(
            int diasTreinados, long sessoesConcluidas, int sequenciaAtual, BigDecimal volumeTotal) {}
}
