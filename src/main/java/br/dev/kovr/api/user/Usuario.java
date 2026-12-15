package br.dev.kovr.api.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
public class Usuario {
    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 320)
    private String email;

    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "tema_preferido", nullable = false, length = 10)
    private TemaPreferido temaPreferido;

    @Column(name = "descanso_padrao_seg", nullable = false)
    private int descansoPadraoSeg;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm;

    protected Usuario() {
    }

    public static Usuario create(String email, String passwordHash) {
        var usuario = new Usuario();
        usuario.id = UUID.randomUUID();
        usuario.email = email;
        usuario.passwordHash = passwordHash;
        usuario.temaPreferido = TemaPreferido.DARK;
        usuario.descansoPadraoSeg = 90;
        usuario.criadoEm = Instant.now();
        return usuario;
    }

    public UUID getId() { return id; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public TemaPreferido getTemaPreferido() { return temaPreferido; }
    public int getDescansoPadraoSeg() { return descansoPadraoSeg; }
    public Instant getCriadoEm() { return criadoEm; }
    public void setTemaPreferido(TemaPreferido temaPreferido) { this.temaPreferido = temaPreferido; }
    public void setDescansoPadraoSeg(int descansoPadraoSeg) { this.descansoPadraoSeg = descansoPadraoSeg; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
}
