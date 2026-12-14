package br.dev.kovr.api.user;

public final class UsuarioMapper {
    private UsuarioMapper() {}

    public static UserDtos.UserResponse toResponse(Usuario usuario) {
        return new UserDtos.UserResponse(
                usuario.getId().toString(),
                usuario.getEmail(),
                usuario.getTemaPreferido(),
                usuario.getDescansoPadraoSeg());
    }
}
