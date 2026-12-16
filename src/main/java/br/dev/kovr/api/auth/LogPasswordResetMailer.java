package br.dev.kovr.api.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "kovr.mail.provider", havingValue = "log", matchIfMissing = true)
public class LogPasswordResetMailer implements PasswordResetMailer {
    private static final Logger log = LoggerFactory.getLogger(LogPasswordResetMailer.class);

    @Override
    public void sendPasswordResetLink(String email, String resetLink) {
        log.info("Link local de redefinição de senha para {}: {}", email, resetLink);
    }
}
