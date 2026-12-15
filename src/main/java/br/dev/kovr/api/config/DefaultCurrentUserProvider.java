package br.dev.kovr.api.config;

import br.dev.kovr.api.common.ResourceNotFoundException;
import br.dev.kovr.api.user.Usuario;
import br.dev.kovr.api.user.UsuarioRepository;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "kovr.security.enabled", havingValue = "false")
public class DefaultCurrentUserProvider implements CurrentUserProvider {
    private final UsuarioRepository usuarioRepository;
    private final UUID defaultUserId;

    public DefaultCurrentUserProvider(
            UsuarioRepository usuarioRepository,
            @Value("${kovr.default-user-id}") UUID defaultUserId) {
        this.usuarioRepository = usuarioRepository;
        this.defaultUserId = defaultUserId;
    }

    @Override
    public Usuario getCurrentUser() {
        return usuarioRepository.findById(defaultUserId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Usuário padrão não encontrado: " + defaultUserId));
    }
}
