package br.dev.kovr.api.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.io.Encoders;
import io.jsonwebtoken.security.Keys;
import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {
    private static final String SECRET = Encoders.BASE64.encode(
            "kovr-test-signing-secret-with-at-least-256-bits".getBytes(java.nio.charset.StandardCharsets.UTF_8));

    @Test
    void parsesSubjectFromSignedToken() {
        var service = new JwtService(SECRET, 60_000, Clock.systemUTC());
        var usuarioId = UUID.randomUUID();

        assertEquals(usuarioId, service.parseSubject(service.createAccessToken(usuarioId)));
    }

    @Test
    void rejectsExpiredToken() {
        var key = Keys.hmacShaKeyFor(io.jsonwebtoken.io.Decoders.BASE64.decode(SECRET));
        var expiredToken = Jwts.builder()
                .subject(UUID.randomUUID().toString())
                .expiration(Date.from(Instant.now().minusSeconds(1)))
                .signWith(key)
                .compact();
        var service = new JwtService(SECRET, 60_000, Clock.systemUTC());

        assertThrows(JwtException.class, () -> service.parseSubject(expiredToken));
    }
}
