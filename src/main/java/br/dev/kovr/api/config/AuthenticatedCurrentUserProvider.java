package br.dev.kovr.api.config;

import br.dev.kovr.api.common.ResourceNotFoundException;
import br.dev.kovr.api.user.Usuario;
import br.dev.kovr.api.user.UsuarioRepository;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "kovr.security.enabled", havingValue = "true", matchIfMissing = true)
public class AuthenticatedCurrentUserProvider implements CurrentUserProvider {
    private final UsuarioRepository usuarioRepository;

    public AuthenticatedCurrentUserProvider(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    public Usuario getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalStateException("Não há usuário autenticado no contexto de segurança.");
        }
        var usuarioId = UUID.fromString(authentication.getName());
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado."));
    }
}
