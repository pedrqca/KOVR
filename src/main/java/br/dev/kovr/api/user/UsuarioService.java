package br.dev.kovr.api.user;

import br.dev.kovr.api.common.BusinessRuleException;
import br.dev.kovr.api.config.CurrentUserProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioService {
    private final CurrentUserProvider currentUserProvider;

    public UsuarioService(CurrentUserProvider currentUserProvider) {
        this.currentUserProvider = currentUserProvider;
    }

    @Transactional(readOnly = true)
    public UserDtos.UserResponse getMe() {
        return UsuarioMapper.toResponse(currentUserProvider.getCurrentUser());
    }

    @Transactional
    public UserDtos.UserResponse updateMe(UserDtos.UpdateUserRequest request) {
        if (request.isEmpty()) {
            throw new BusinessRuleException("Informe ao menos uma preferência para atualizar.");
        }
        var usuario = currentUserProvider.getCurrentUser();
        if (request.temaPreferido() != null) {
            usuario.setTemaPreferido(request.temaPreferido());
        }
        if (request.descansoPadraoSeg() != null) {
            usuario.setDescansoPadraoSeg(request.descansoPadraoSeg());
        }
        return UsuarioMapper.toResponse(usuario);
    }
}
