package br.dev.kovr.api.auth;

public interface PasswordResetMailer {
    void sendPasswordResetLink(String email, String resetLink);
}
