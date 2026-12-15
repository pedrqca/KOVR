package br.dev.kovr.api.exercise;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExercicioRepository extends JpaRepository<Exercicio, UUID> {
    @Query("select e from Exercicio e where e.usuarioId is null or e.usuarioId = :usuarioId order by e.grupoMuscular, e.nome")
    List<Exercicio> findCatalogoVisivel(@Param("usuarioId") UUID usuarioId);

    @Query("select e from Exercicio e where e.id = :id and (e.usuarioId is null or e.usuarioId = :usuarioId)")
    Optional<Exercicio> findVisibleById(@Param("id") UUID id, @Param("usuarioId") UUID usuarioId);

    @Modifying
    @Query("delete from Exercicio exercise where exercise.usuarioId = :usuarioId")
    int deleteCustomExercisesByUsuarioId(@Param("usuarioId") UUID usuarioId);
}
