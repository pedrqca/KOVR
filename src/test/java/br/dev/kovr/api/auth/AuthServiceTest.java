package br.dev.kovr.api.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.dev.kovr.api.user.Usuario;
import br.dev.kovr.api.user.UsuarioRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-15T12:00:00Z");

    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(usuarioRepository, refreshTokenRepository, passwordEncoder, jwtService,
                Clock.fixed(NOW, ZoneOffset.UTC), 30 * 24 * 60 * 60 * 1000L);
    }

    @Test
    void registerStoresPasswordHashAndRefreshTokenHash() throws Exception {
        when(usuarioRepository.existsByEmailIgnoreCase("new@kovr.dev")).thenReturn(false);
        when(passwordEncoder.encode("segredo-forte")).thenReturn("bcrypt-hash");
        when(usuarioRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(refreshTokenRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.createAccessToken(any())).thenReturn("signed-access");

        var response = authService.register(new AuthDtos.RegisterRequest(" New@Kovr.dev ", "segredo-forte"));

        var userCaptor = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarioRepository).save(userCaptor.capture());
        assertEquals("new@kovr.dev", userCaptor.getValue().getEmail());
        assertEquals("bcrypt-hash", userCaptor.getValue().getPasswordHash());
        assertEquals("signed-access", response.accessToken());
        assertEquals("new@kovr.dev", response.usuario().email());

        var refreshCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(refreshCaptor.capture());
        assertEquals(hash(response.refreshToken()), refreshCaptor.getValue().getTokenHash());
        assertNotEquals(response.refreshToken(), refreshCaptor.getValue().getTokenHash());
    }

    @Test
    void refreshRevokesOldTokenAndIssuesNewTokenPair() throws Exception {
        var usuario = Usuario.create("athlete@kovr.dev", "bcrypt-hash");
        var oldToken = "old-refresh-token";
        var oldHash = hash(oldToken);
        when(refreshTokenRepository.findByTokenHash(oldHash)).thenReturn(Optional.of(
                new RefreshToken(usuario.getId(), oldHash, NOW.plusSeconds(60), NOW.minusSeconds(60))));
        when(refreshTokenRepository.revokeIfActive(oldHash, NOW)).thenReturn(1);
        when(usuarioRepository.findById(usuario.getId())).thenReturn(Optional.of(usuario));
        when(refreshTokenRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.createAccessToken(usuario.getId())).thenReturn("new-access");

        var response = authService.refresh(new AuthDtos.RefreshRequest(oldToken));

        verify(refreshTokenRepository).revokeIfActive(oldHash, NOW);
        assertEquals("new-access", response.accessToken());
        assertNotEquals(oldToken, response.refreshToken());
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void refreshRejectsPreviouslyRevokedToken() throws Exception {
        var usuario = Usuario.create("athlete@kovr.dev", "bcrypt-hash");
        var oldToken = "old-refresh-token";
        var oldHash = hash(oldToken);
        when(refreshTokenRepository.findByTokenHash(oldHash)).thenReturn(Optional.of(
                new RefreshToken(usuario.getId(), oldHash, NOW.plusSeconds(60), NOW.minusSeconds(60))));
        when(refreshTokenRepository.revokeIfActive(oldHash, NOW)).thenReturn(0);

        assertThrows(AuthException.class, () -> authService.refresh(new AuthDtos.RefreshRequest(oldToken)));
    }

    private String hash(String token) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.UTF_8)));
    }
}
