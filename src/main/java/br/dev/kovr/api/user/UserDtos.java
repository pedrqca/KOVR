package br.dev.kovr.api.user;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class UserDtos {
    private UserDtos() {}

    public record UserResponse(String id, String email, TemaPreferido temaPreferido, int descansoPadraoSeg) {}

    public record UpdateUserRequest(
            TemaPreferido temaPreferido,
            @Min(0) @Max(3600) Integer descansoPadraoSeg) {
        public boolean isEmpty() {
            return temaPreferido == null && descansoPadraoSeg == null;
        }
    }

    public record DeleteAccountRequest(@NotBlank @Size(max = 72) String senhaAtual) {}
}
