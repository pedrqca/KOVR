package br.dev.kovr.api.session;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SessaoTreinoRepository extends JpaRepository<SessaoTreino, UUID> {
    List<SessaoTreino> findAllByUsuarioIdOrderByDataReferenciaDescIniciadoEmDesc(UUID usuarioId);

    List<SessaoTreino> findAllByUsuarioIdAndDataReferenciaGreaterThanEqualAndDataReferenciaLessThanOrderByDataReferenciaDescIniciadoEmDesc(
            UUID usuarioId, LocalDate inicio, LocalDate fim);

    List<SessaoTreino> findAllByUsuarioIdAndFinalizadoEmIsNotNull(UUID usuarioId);

    Optional<SessaoTreino> findByIdAndUsuarioId(UUID id, UUID usuarioId);
}
