package br.dev.kovr.api.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private final SecretKey signingKey;
    private final long accessTokenTtlMs;
    private final Clock clock;

    public JwtService(
            @Value("${kovr.security.jwt.secret}") String secret,
            @Value("${kovr.security.jwt.access-token-ttl-ms}") long accessTokenTtlMs,
            Clock clock) {
        this.signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        if (accessTokenTtlMs <= 0) {
            throw new IllegalArgumentException("O tempo de vida do access token deve ser positivo.");
        }
        this.accessTokenTtlMs = accessTokenTtlMs;
        this.clock = clock;
    }

    public String createAccessToken(UUID usuarioId) {
        var now = clock.instant();
        return Jwts.builder()
                .subject(usuarioId.toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusMillis(accessTokenTtlMs)))
                .signWith(signingKey)
                .compact();
    }

    public UUID parseSubject(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return UUID.fromString(claims.getSubject());
    }
}
