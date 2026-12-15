package br.dev.kovr.api.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.dev.kovr.api.common.BusinessRuleException;
import br.dev.kovr.api.user.Usuario;
import br.dev.kovr.api.user.UsuarioRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Optional;
import java.net.URI;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-15T12:00:00Z");

    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock
    private PasswordResetMailer passwordResetMailer;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(usuarioRepository, refreshTokenRepository, passwordResetTokenRepository,
                passwordResetMailer, passwordEncoder, jwtService, Clock.fixed(NOW, ZoneOffset.UTC),
                30 * 24 * 60 * 60 * 1000L, 20 * 60 * 1000L, "http://localhost:5173");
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

    @Test
    void forgotPasswordForUnknownEmailDoesNotRevealAccount() {
        when(usuarioRepository.findByEmailIgnoreCase("unknown@kovr.dev")).thenReturn(Optional.empty());

        authService.forgotPassword(new AuthDtos.ForgotPasswordRequest("unknown@kovr.dev"));

        verify(passwordResetMailer, org.mockito.Mockito.never()).sendPasswordResetLink(any(), any());
        verify(passwordResetTokenRepository, org.mockito.Mockito.never()).save(any());
    }

    @Test
    void forgotPasswordStoresOnlyHashAndSendsResetLink() throws Exception {
        var usuario = Usuario.create("athlete@kovr.dev", "bcrypt-hash");
        when(usuarioRepository.findByEmailIgnoreCase("athlete@kovr.dev")).thenReturn(Optional.of(usuario));
        when(passwordResetTokenRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        org.mockito.Mockito.doNothing().when(passwordResetMailer).sendPasswordResetLink(any(), any());

        authService.forgotPassword(new AuthDtos.ForgotPasswordRequest("ATHLETE@KOVR.DEV"));

        var link = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(passwordResetMailer).sendPasswordResetLink(eq("athlete@kovr.dev"), link.capture());
        var token = URI.create(link.getValue()).getQuery().substring("resetToken=".length());
        var savedToken = org.mockito.ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(passwordResetTokenRepository).save(savedToken.capture());
        assertEquals(hash(token), savedToken.getValue().getTokenHash());
        assertEquals(NOW.plusSeconds(20 * 60), savedToken.getValue().getExpiresAt());
        assertNotEquals(token, savedToken.getValue().getTokenHash());
    }

    @Test
    void forgotPasswordSendsResetLinkOnlyAfterTransactionCommit() {
        var usuario = Usuario.create("athlete@kovr.dev", "bcrypt-hash");
        when(usuarioRepository.findByEmailIgnoreCase("athlete@kovr.dev")).thenReturn(Optional.of(usuario));
        TransactionSynchronizationManager.initSynchronization();

        try {
            authService.forgotPassword(new AuthDtos.ForgotPasswordRequest("athlete@kovr.dev"));

            verify(passwordResetMailer, org.mockito.Mockito.never())
                    .sendPasswordResetLink(any(), any());
            TransactionSynchronizationManager.getSynchronizations()
                    .forEach(TransactionSynchronization::afterCommit);
            verify(passwordResetMailer).sendPasswordResetLink(eq("athlete@kovr.dev"), any());
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void resetPasswordUpdatesHashAndRevokesActiveRefreshTokens() throws Exception {
        var usuario = Usuario.create("athlete@kovr.dev", "old-hash");
        var token = "A".repeat(43);
        var tokenHash = hash(token);
        when(passwordResetTokenRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(
                new PasswordResetToken(usuario.getId(), tokenHash, NOW.plusSeconds(60), NOW.minusSeconds(60))));
        when(passwordResetTokenRepository.consumeIfActive(tokenHash, NOW)).thenReturn(1);
        when(usuarioRepository.findById(usuario.getId())).thenReturn(Optional.of(usuario));
        when(passwordEncoder.encode("nova-senha-segura")).thenReturn("new-bcrypt-hash");

        authService.resetPassword(new AuthDtos.ResetPasswordRequest(token, "nova-senha-segura"));

        assertEquals("new-bcrypt-hash", usuario.getPasswordHash());
        verify(refreshTokenRepository).revokeAllActiveForUser(usuario.getId(), NOW);
    }

    @Test
    void resetPasswordRejectsUnknownToken() throws Exception {
        var tokenHash = hash("A".repeat(43));
        when(passwordResetTokenRepository.findByTokenHash(tokenHash)).thenReturn(Optional.empty());

        assertThrows(BusinessRuleException.class, () -> authService.resetPassword(
                new AuthDtos.ResetPasswordRequest("A".repeat(43), "nova-senha-segura")));
    }

    @Test
    void resetPasswordRejectsExpiredToken() throws Exception {
        var usuario = Usuario.create("athlete@kovr.dev", "old-hash");
        var token = "A".repeat(43);
        var tokenHash = hash(token);
        when(passwordResetTokenRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(
                new PasswordResetToken(usuario.getId(), tokenHash, NOW.minusSeconds(1), NOW.minusSeconds(60))));

        assertThrows(BusinessRuleException.class, () -> authService.resetPassword(
                new AuthDtos.ResetPasswordRequest(token, "nova-senha-segura")));
    }

    @Test
    void resetPasswordRejectsPreviouslyUsedToken() throws Exception {
        var usuario = Usuario.create("athlete@kovr.dev", "old-hash");
        var token = "A".repeat(43);
        var tokenHash = hash(token);
        when(passwordResetTokenRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(
                new PasswordResetToken(usuario.getId(), tokenHash, NOW.plusSeconds(60), NOW.minusSeconds(60),
                        NOW.minusSeconds(30))));

        assertThrows(BusinessRuleException.class, () -> authService.resetPassword(
                new AuthDtos.ResetPasswordRequest(token, "nova-senha-segura")));
    }

    private String hash(String token) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.UTF_8)));
    }
}
