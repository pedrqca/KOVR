package br.dev.kovr.api.workoutplan;

import br.dev.kovr.api.exercise.Exercicio;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.function.Function;

@Entity
@Table(name = "workout_plans")
public class PlanoTreino {
    @Id
    private UUID id;

    @Column(name = "usuario_id", nullable = false)
    private UUID usuarioId;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(length = 1000)
    private String descricao;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    @OneToMany(mappedBy = "plano", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("ordem ASC")
    private List<ItemPlanoTreino> itens = new ArrayList<>();

    protected PlanoTreino() {}

    public PlanoTreino(UUID usuarioId, String nome, String descricao) {
        this.id = UUID.randomUUID();
        this.usuarioId = usuarioId;
        this.nome = nome;
        this.descricao = descricao;
        this.criadoEm = Instant.now();
        this.atualizadoEm = this.criadoEm;
    }

    public void clearItems() {
        this.itens.clear();
        this.atualizadoEm = Instant.now();
    }

    public void update(String nome, String descricao, List<PlanDtos.PlanItemRequest> requests,
                       Function<UUID, Exercicio> exerciseLookup) {
        this.nome = nome;
        this.descricao = descricao;
        this.atualizadoEm = Instant.now();
        this.itens.clear();
        for (var item : requests) {
            this.itens.add(new ItemPlanoTreino(
                    this,
                    exerciseLookup.apply(item.exercicioId()),
                    item.ordem(),
                    item.seriesAlvo(),
                    item.repeticoesAlvo(),
                    item.descansoSegOverride()
            ));
        }
    }

    public UUID getId() { return id; }
    public UUID getUsuarioId() { return usuarioId; }
    public String getNome() { return nome; }
    public String getDescricao() { return descricao; }
    public Instant getCriadoEm() { return criadoEm; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
    public List<ItemPlanoTreino> getItens() { return itens; }
}
