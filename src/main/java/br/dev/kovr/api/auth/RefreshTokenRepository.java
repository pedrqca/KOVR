package br.dev.kovr.api.auth;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("""
            update RefreshToken token
            set token.revokedAt = :now
            where token.tokenHash = :tokenHash
              and token.revokedAt is null
              and token.expiresAt > :now
            """)
    int revokeIfActive(@Param("tokenHash") String tokenHash, @Param("now") Instant now);

    @Modifying
    @Query("""
            update RefreshToken token
            set token.revokedAt = :now
            where token.tokenHash = :tokenHash
              and token.revokedAt is null
            """)
    int revokeIfNotRevoked(@Param("tokenHash") String tokenHash, @Param("now") Instant now);

    @Modifying
    @Query("""
            update RefreshToken token
            set token.revokedAt = :now
            where token.usuarioId = :usuarioId
              and token.revokedAt is null
              and token.expiresAt > :now
            """)
    int revokeAllActiveForUser(@Param("usuarioId") UUID usuarioId, @Param("now") Instant now);
}
