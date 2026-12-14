package br.dev.kovr.api.workoutplan;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlanoTreinoRepository extends JpaRepository<PlanoTreino, UUID> {
    @EntityGraph(attributePaths = {"itens", "itens.exercicio"})
    List<PlanoTreino> findAllByUsuarioIdOrderByNome(UUID usuarioId);

    @EntityGraph(attributePaths = {"itens", "itens.exercicio"})
    Optional<PlanoTreino> findByIdAndUsuarioId(UUID id, UUID usuarioId);
}
