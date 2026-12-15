package br.dev.kovr.api.session;

import br.dev.kovr.api.exercise.Exercicio;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "set_logs")
public class RegistroSerie {
    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sessao_id", nullable = false)
    private SessaoTreino sessao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercicio_id", nullable = false)
    private Exercicio exercicio;

    @Column(name = "numero_serie", nullable = false)
    private int numeroSerie;

    @Column(name = "carga_kg", nullable = false, precision = 8, scale = 2)
    private BigDecimal cargaKg;

    @Column(nullable = false)
    private int repeticoes;

    @Column(precision = 3, scale = 1)
    private BigDecimal rpe;

    @Column(name = "concluida_em", nullable = false)
    private Instant concluidaEm;

    protected RegistroSerie() {}

    public RegistroSerie(SessaoTreino sessao, Exercicio exercicio, int numeroSerie,
                         BigDecimal cargaKg, int repeticoes, BigDecimal rpe) {
        this.id = UUID.randomUUID();
        this.sessao = sessao;
        this.exercicio = exercicio;
        this.numeroSerie = numeroSerie;
        this.cargaKg = cargaKg;
        this.repeticoes = repeticoes;
        this.rpe = rpe;
        this.concluidaEm = Instant.now();
    }

    public UUID getId() { return id; }
    public SessaoTreino getSessao() { return sessao; }
    public Exercicio getExercicio() { return exercicio; }
    public int getNumeroSerie() { return numeroSerie; }
    public BigDecimal getCargaKg() { return cargaKg; }
    public int getRepeticoes() { return repeticoes; }
    public BigDecimal getRpe() { return rpe; }
    public Instant getConcluidaEm() { return concluidaEm; }

    public void update(BigDecimal cargaKg, Integer repeticoes, BigDecimal rpe, boolean limparRpe) {
        if (cargaKg != null) this.cargaKg = cargaKg;
        if (repeticoes != null) this.repeticoes = repeticoes;
        if (limparRpe) this.rpe = null;
        else if (rpe != null) this.rpe = rpe;
    }
}
