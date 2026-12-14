package br.dev.kovr.api.session;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class SessaoMapper {
    private SessaoMapper() {}

    public static SessionDtos.SessionResponse toResponse(SessaoTreino sessao) {
        return new SessionDtos.SessionResponse(sessao.getId(), sessao.getPlanoId(), sessao.getDataReferencia(),
                sessao.getIniciadoEm(), sessao.getFinalizadoEm(), sessao.getObservacoes(), sessao.getVolumeTotal());
    }

    public static SessionDtos.SessionDetailResponse toDetail(SessaoTreino sessao, List<RegistroSerie> series) {
        Map<java.util.UUID, List<SessionDtos.SetResponse>> grouped = new LinkedHashMap<>();
        Map<java.util.UUID, br.dev.kovr.api.exercise.Exercicio> exercises = new LinkedHashMap<>();
        for (var serie : series) {
            var exercicio = serie.getExercicio();
            exercises.putIfAbsent(exercicio.getId(), exercicio);
            grouped.computeIfAbsent(exercicio.getId(), ignored -> new ArrayList<>())
                    .add(new SessionDtos.SetResponse(serie.getId(), serie.getNumeroSerie(), serie.getCargaKg(),
                            serie.getRepeticoes(), serie.getRpe(), serie.getConcluidaEm()));
        }
        var exerciseSets = grouped.entrySet().stream()
                .map(entry -> {
                    var exercise = exercises.get(entry.getKey());
                    return new SessionDtos.ExerciseSetsResponse(
                            exercise.getId(), exercise.getNome(), exercise.getGrupoMuscular(), entry.getValue());
                })
                .toList();
        return new SessionDtos.SessionDetailResponse(sessao.getId(), sessao.getPlanoId(), sessao.getDataReferencia(),
                sessao.getIniciadoEm(), sessao.getFinalizadoEm(), sessao.getObservacoes(), sessao.getVolumeTotal(),
                exerciseSets);
    }
}
