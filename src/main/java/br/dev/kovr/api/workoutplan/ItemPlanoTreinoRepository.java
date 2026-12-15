package br.dev.kovr.api.workoutplan;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ItemPlanoTreinoRepository extends JpaRepository<ItemPlanoTreino, UUID> {
    @Modifying
    @Query("""
            delete from ItemPlanoTreino item
            where item.plano.id in (
                select plano.id from PlanoTreino plano where plano.usuarioId = :usuarioId
            )
            """)
    int deleteAllByUsuarioId(@Param("usuarioId") UUID usuarioId);
}
