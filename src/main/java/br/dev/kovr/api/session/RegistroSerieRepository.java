package br.dev.kovr.api.session;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RegistroSerieRepository extends JpaRepository<RegistroSerie, UUID> {
    @EntityGraph(attributePaths = "exercicio")
    List<RegistroSerie> findAllBySessaoIdOrderByExercicioNomeAscNumeroSerieAsc(UUID sessaoId);

    List<RegistroSerie> findAllBySessaoId(UUID sessaoId);

    Optional<RegistroSerie> findByIdAndSessaoId(UUID id, UUID sessaoId);

    @Modifying
    @Query("""
            delete from RegistroSerie registro
            where registro.sessao.id in (
                select sessao.id from SessaoTreino sessao where sessao.usuarioId = :usuarioId
            )
            """)
    int deleteAllByUsuarioId(@Param("usuarioId") UUID usuarioId);
}
