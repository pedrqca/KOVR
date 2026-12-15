package br.dev.kovr.api.exercise;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "exercises")
public class Exercicio {
    @Id
    private UUID id;

    @Column(name = "usuario_id")
    private UUID usuarioId;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(name = "grupo_muscular", nullable = false, length = 60)
    private String grupoMuscular;

    @Column(length = 1000)
    private String descricao;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm;

    protected Exercicio() {}

    public Exercicio(UUID usuarioId, String nome, String grupoMuscular, String descricao) {
        this.id = UUID.randomUUID();
        this.usuarioId = usuarioId;
        this.nome = nome;
        this.grupoMuscular = grupoMuscular;
        this.descricao = descricao;
        this.criadoEm = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUsuarioId() { return usuarioId; }
    public String getNome() { return nome; }
    public String getGrupoMuscular() { return grupoMuscular; }
    public String getDescricao() { return descricao; }

    public void update(String nome, String grupoMuscular, String descricao) {
        this.nome = nome;
        this.grupoMuscular = grupoMuscular;
        this.descricao = descricao;
    }
}
