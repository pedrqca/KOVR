package br.dev.kovr.api.auth;

public class AuthException extends RuntimeException {
    public AuthException() {
        super("Credenciais inválidas ou token de atualização expirado/revogado.");
    }
}
