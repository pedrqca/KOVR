package br.dev.kovr.api.auth;

import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
@ConditionalOnProperty(name = "kovr.mail.provider", havingValue = "resend")
public class ResendPasswordResetMailer implements PasswordResetMailer {

    private static final Logger log = LoggerFactory.getLogger(ResendPasswordResetMailer.class);

    private final RestClient restClient;
    private final String from;

    public ResendPasswordResetMailer(
            @Value("${kovr.mail.resend-api-key:}") String apiKey,
            @Value("${kovr.mail.from:KOVR <onboarding@resend.dev>}") String from) {
        if (!StringUtils.hasText(apiKey)) {
            throw new IllegalStateException("KOVR_RESEND_API_KEY deve ser configurada quando kovr.mail.provider=resend");
        }
        this.from = from;
        this.restClient = RestClient.builder()
                .baseUrl("https://api.resend.com")
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey.trim())
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Override
    public void sendPasswordResetLink(String email, String resetLink) {
        String html = """
                <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background-color: #17171C; color: #F3EFF2; border-radius: 12px;">
                  <h2 style="margin: 0 0 12px; color: #F3EFF2;">Redefinição de senha — KOVR</h2>
                  <p style="margin: 0 0 20px; color: #C9CDD3; line-height: 1.5;">
                    Recebemos uma solicitação para redefinir a senha da sua conta no KOVR. Clique no botão abaixo para criar uma nova senha:
                  </p>
                  <a href="%s" style="display: inline-block; padding: 12px 24px; background-color: #713D59; color: #FFFFFF; text-decoration: none; font-weight: bold; border-radius: 8px;">
                    Redefinir minha senha
                  </a>
                  <p style="margin: 20px 0 0; font-size: 12px; color: #8E8E98; line-height: 1.5;">
                    Se você não solicitou essa alteração, ignore este e-mail. O link expira em 20 minutos.
                  </p>
                </div>
                """.formatted(resetLink);

        String text = "Redefinição de senha — KOVR\n\nAcesse o link para criar uma nova senha:\n" + resetLink;

        Map<String, Object> payload = Map.of(
                "from", from,
                "to", List.of(email),
                "subject", "Redefinição de senha — KOVR",
                "html", html,
                "text", text
        );

        try {
            restClient.post()
                    .uri("/emails")
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();
            log.info("E-mail de redefinição de senha enviado para {}", email);
        } catch (RestClientException ex) {
            log.error("Falha ao enviar e-mail de redefinição de senha via Resend para {}: {}", email, ex.getMessage());
            throw new IllegalStateException("Não foi possível enviar o e-mail de redefinição de senha.", ex);
        }
    }
}
