ALTER TABLE set_logs
    ADD CONSTRAINT uq_set_logs_sessao_exercicio_numero
        UNIQUE (sessao_id, exercicio_id, numero_serie);
