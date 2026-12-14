package br.dev.kovr.api.workoutplan;

import br.dev.kovr.api.exercise.Exercicio;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "workout_plan_items")
public class ItemPlanoTreino {
    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "plano_id", nullable = false)
    private PlanoTreino plano;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercicio_id", nullable = false)
    private Exercicio exercicio;

    @Column(nullable = false)
    private int ordem;

    @Column(name = "series_alvo", nullable = false)
    private int seriesAlvo;

    @Column(name = "repeticoes_alvo", nullable = false, length = 40)
    private String repeticoesAlvo;

    @Column(name = "descanso_seg_override")
    private Integer descansoSegOverride;

    protected ItemPlanoTreino() {}

    ItemPlanoTreino(PlanoTreino plano, Exercicio exercicio, int ordem, int seriesAlvo,
                    String repeticoesAlvo, Integer descansoSegOverride) {
        this.id = UUID.randomUUID();
        this.plano = plano;
        this.exercicio = exercicio;
        this.ordem = ordem;
        this.seriesAlvo = seriesAlvo;
        this.repeticoesAlvo = repeticoesAlvo;
        this.descansoSegOverride = descansoSegOverride;
    }

    public UUID getId() { return id; }
    public Exercicio getExercicio() { return exercicio; }
    public int getOrdem() { return ordem; }
    public int getSeriesAlvo() { return seriesAlvo; }
    public String getRepeticoesAlvo() { return repeticoesAlvo; }
    public Integer getDescansoSegOverride() { return descansoSegOverride; }
}
