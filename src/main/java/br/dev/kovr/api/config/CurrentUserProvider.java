package br.dev.kovr.api.config;

import br.dev.kovr.api.user.Usuario;

public interface CurrentUserProvider {
    Usuario getCurrentUser();
}
