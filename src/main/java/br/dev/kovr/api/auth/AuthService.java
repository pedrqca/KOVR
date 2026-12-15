package br.dev.kovr.api.auth;

import br.dev.kovr.api.common.BusinessRuleException;
import br.dev.kovr.api.user.UserDtos;
import br.dev.kovr.api.user.Usuario;
import br.dev.kovr.api.user.UsuarioMapper;
import br.dev.kovr.api.user.UsuarioRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.net.URLEncoder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UsuarioRepository usuarioRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordResetMailer passwordResetMailer;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final Clock clock;
    private final long refreshTokenTtlMs;
    private final long passwordResetTokenTtlMs;
    private final String frontendBaseUrl;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
            UsuarioRepository usuarioRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            PasswordResetMailer passwordResetMailer,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            Clock clock,
            @Value("${kovr.security.jwt.refresh-token-ttl-ms}") long refreshTokenTtlMs,
            @Value("${kovr.auth.password-reset-token-ttl-ms:1200000}") long passwordResetTokenTtlMs,
            @Value("${kovr.frontend.base-url:http://localhost:5173}") String frontendBaseUrl) {
        if (refreshTokenTtlMs <= 0) {
            throw new IllegalArgumentException("O tempo de vida do refresh token deve ser positivo.");
        }
        if (passwordResetTokenTtlMs <= 0) {
            throw new IllegalArgumentException("O tempo de vida do token de redefinição deve ser positivo.");
        }
        this.usuarioRepository = usuarioRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.passwordResetMailer = passwordResetMailer;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.clock = clock;
        this.refreshTokenTtlMs = refreshTokenTtlMs;
        this.passwordResetTokenTtlMs = passwordResetTokenTtlMs;
        this.frontendBaseUrl = frontendBaseUrl.replaceAll("/+$", "");
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        var email = normalizeEmail(request.email());
        validatePasswordLength(request.senha());
        if (usuarioRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException("Já existe uma conta com este email.");
        }
        var usuario = usuarioRepository.save(Usuario.create(email, passwordEncoder.encode(request.senha())));
        return issueTokens(usuario);
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        validatePasswordLength(request.senha());
        var usuario = usuarioRepository.findByEmailIgnoreCase(normalizeEmail(request.email()))
                .orElseThrow(AuthException::new);
        if (usuario.getPasswordHash() == null
                || !passwordEncoder.matches(request.senha(), usuario.getPasswordHash())) {
            throw new AuthException();
        }
        return issueTokens(usuario);
    }

    @Transactional
    public AuthDtos.AuthResponse refresh(AuthDtos.RefreshRequest request) {
        var now = clock.instant();
        var tokenHash = hashRefreshToken(request.refreshToken());
        var existing = refreshTokenRepository.findByTokenHash(tokenHash)
                .filter(token -> token.getRevokedAt() == null && token.getExpiresAt().isAfter(now))
                .orElseThrow(AuthException::new);
        if (refreshTokenRepository.revokeIfActive(tokenHash, now) != 1) {
            throw new AuthException();
        }
        var usuario = usuarioRepository.findById(existing.getUsuarioId())
                .orElseThrow(AuthException::new);
        return issueTokens(usuario);
    }

    @Transactional
    public void logout(AuthDtos.LogoutRequest request) {
        refreshTokenRepository.revokeIfNotRevoked(hashRefreshToken(request.refreshToken()), clock.instant());
    }

    @Transactional
    public void forgotPassword(AuthDtos.ForgotPasswordRequest request) {
        var usuario = usuarioRepository.findByEmailIgnoreCase(normalizeEmail(request.email()));
        if (usuario.isEmpty()) return;

        var now = clock.instant();
        var currentUser = usuario.get();
        passwordResetTokenRepository.markActiveAsUsedForUser(currentUser.getId(), now);

        var rawToken = createSecureToken();
        passwordResetTokenRepository.save(new PasswordResetToken(
                currentUser.getId(),
                hashToken(rawToken),
                now.plusMillis(passwordResetTokenTtlMs),
                now));
        var resetLink = frontendBaseUrl + "/login?resetToken="
                + URLEncoder.encode(rawToken, StandardCharsets.UTF_8);
        deliverPasswordResetLinkAfterCommit(currentUser.getEmail(), resetLink);
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest request) {
        validatePasswordLength(request.novaSenha());
        var now = clock.instant();
        var tokenHash = hashToken(request.token());
        var resetToken = passwordResetTokenRepository.findByTokenHash(tokenHash)
                .filter(token -> token.getUsedAt() == null && token.getExpiresAt().isAfter(now))
                .orElseThrow(() -> new BusinessRuleException(
                        "O link de redefinição é inválido, expirou ou já foi utilizado."));
        if (passwordResetTokenRepository.consumeIfActive(tokenHash, now) != 1) {
            throw new BusinessRuleException(
                    "O link de redefinição é inválido, expirou ou já foi utilizado.");
        }

        var usuario = usuarioRepository.findById(resetToken.getUsuarioId())
                .orElseThrow(() -> new BusinessRuleException(
                        "O link de redefinição é inválido, expirou ou já foi utilizado."));
        usuario.setPasswordHash(passwordEncoder.encode(request.novaSenha()));
        refreshTokenRepository.revokeAllActiveForUser(usuario.getId(), now);
    }

    private AuthDtos.AuthResponse issueTokens(Usuario usuario) {
        var now = clock.instant();
        var refreshToken = createSecureToken();
        refreshTokenRepository.save(new RefreshToken(
                usuario.getId(),
                hashRefreshToken(refreshToken),
                now.plusMillis(refreshTokenTtlMs),
                now));
        return new AuthDtos.AuthResponse(
                jwtService.createAccessToken(usuario.getId()),
                refreshToken,
                UsuarioMapper.toResponse(usuario));
    }

    private String createSecureToken() {
        var bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hashRefreshToken(String token) {
        return hashToken(token);
    }

    private String hashToken(String token) {
        try {
            var digest = MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (java.security.NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 indisponível para hash de refresh token.", exception);
        }
    }

    private void deliverPasswordResetLinkAfterCommit(String email, String resetLink) {
        Runnable delivery = () -> {
            try {
                passwordResetMailer.sendPasswordResetLink(email, resetLink);
            } catch (RuntimeException exception) {
                log.error("Falha ao entregar link de redefinição de senha para {}.", email, exception);
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    delivery.run();
                }
            });
        } else {
            delivery.run();
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private void validatePasswordLength(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("A senha deve ter no máximo 72 bytes em UTF-8.");
        }
    }
}
