package br.dev.kovr.api.session;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RegistroSerieRepository extends JpaRepository<RegistroSerie, UUID> {
    List<RegistroSerie> findAllBySessaoIdOrderByExercicioNomeAscNumeroSerieAsc(UUID sessaoId);

    List<RegistroSerie> findAllBySessaoId(UUID sessaoId);

    Optional<RegistroSerie> findByIdAndSessaoId(UUID id, UUID sessaoId);
}
