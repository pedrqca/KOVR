package br.dev.kovr.api.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile({"local", "dev", "test"})
public class LogPasswordResetMailer implements PasswordResetMailer {
    private static final Logger log = LoggerFactory.getLogger(LogPasswordResetMailer.class);

    @Override
    public void sendPasswordResetLink(String email, String resetLink) {
        log.info("Link local de redefinição de senha para {}: {}", email, resetLink);
    }
}
