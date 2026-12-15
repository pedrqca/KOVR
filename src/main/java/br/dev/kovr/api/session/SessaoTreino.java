package br.dev.kovr.api.session;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "workout_sessions")
public class SessaoTreino {
    @Id
    private UUID id;

    @Column(name = "usuario_id", nullable = false)
    private UUID usuarioId;

    @Column(name = "plano_id")
    private UUID planoId;

    @Column(name = "data_referencia", nullable = false)
    private LocalDate dataReferencia;

    @Column(name = "iniciado_em", nullable = false)
    private Instant iniciadoEm;

    @Column(name = "finalizado_em")
    private Instant finalizadoEm;

    @Column(length = 2000)
    private String observacoes;

    @Column(name = "volume_total", nullable = false, precision = 14, scale = 2)
    private BigDecimal volumeTotal;

    protected SessaoTreino() {}

    public SessaoTreino(UUID usuarioId, UUID planoId, LocalDate dataReferencia, String observacoes) {
        this.id = UUID.randomUUID();
        this.usuarioId = usuarioId;
        this.planoId = planoId;
        this.dataReferencia = dataReferencia;
        this.observacoes = observacoes;
        this.iniciadoEm = Instant.now();
        this.volumeTotal = BigDecimal.ZERO.setScale(2);
    }

    public UUID getId() { return id; }
    public UUID getUsuarioId() { return usuarioId; }
    public UUID getPlanoId() { return planoId; }
    public LocalDate getDataReferencia() { return dataReferencia; }
    public Instant getIniciadoEm() { return iniciadoEm; }
    public Instant getFinalizadoEm() { return finalizadoEm; }
    public String getObservacoes() { return observacoes; }
    public BigDecimal getVolumeTotal() { return volumeTotal; }
    public boolean isFinished() { return finalizadoEm != null; }

    public void finish(BigDecimal volumeTotal) {
        updateVolumeTotal(volumeTotal);
        this.finalizadoEm = Instant.now();
    }

    public void updateVolumeTotal(BigDecimal volumeTotal) {
        this.volumeTotal = volumeTotal;
    }
}
