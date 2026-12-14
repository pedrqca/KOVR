package br.dev.kovr.api.workoutplan;

public final class PlanoTreinoMapper {
    private PlanoTreinoMapper() {}

    public static PlanDtos.PlanResponse toResponse(PlanoTreino plano) {
        var items = plano.getItens().stream()
                .map(item -> new PlanDtos.PlanItemResponse(
                        item.getId(),
                        item.getExercicio().getId(),
                        item.getExercicio().getNome(),
                        item.getExercicio().getGrupoMuscular(),
                        item.getOrdem(),
                        item.getSeriesAlvo(),
                        item.getRepeticoesAlvo(),
                        item.getDescansoSegOverride()))
                .toList();
        return new PlanDtos.PlanResponse(
                plano.getId(), plano.getNome(), plano.getDescricao(), plano.getCriadoEm(), plano.getAtualizadoEm(), items);
    }
}
