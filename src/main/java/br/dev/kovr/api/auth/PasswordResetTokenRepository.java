package br.dev.kovr.api.auth;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {
    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("""
            update PasswordResetToken token
            set token.usedAt = :now
            where token.usuarioId = :usuarioId
              and token.usedAt is null
              and token.expiresAt > :now
            """)
    int markActiveAsUsedForUser(@Param("usuarioId") UUID usuarioId, @Param("now") Instant now);

    @Modifying
    @Query("""
            update PasswordResetToken token
            set token.usedAt = :now
            where token.tokenHash = :tokenHash
              and token.usedAt is null
              and token.expiresAt > :now
            """)
    int consumeIfActive(@Param("tokenHash") String tokenHash, @Param("now") Instant now);
}
