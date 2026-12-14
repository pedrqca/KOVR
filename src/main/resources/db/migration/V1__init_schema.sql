CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    tema_preferido VARCHAR(10) NOT NULL DEFAULT 'DARK' CHECK (tema_preferido IN ('DARK', 'LIGHT')),
    descanso_padrao_seg INTEGER NOT NULL DEFAULT 90 CHECK (descanso_padrao_seg BETWEEN 0 AND 3600),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE exercises (
    id UUID PRIMARY KEY,
    usuario_id UUID REFERENCES users(id) ON DELETE CASCADE,
    nome VARCHAR(120) NOT NULL,
    grupo_muscular VARCHAR(60) NOT NULL,
    descricao VARCHAR(1000),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_exercises_usuario_nome ON exercises(usuario_id, nome);

CREATE TABLE workout_plans (
    id UUID PRIMARY KEY,
    usuario_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    nome VARCHAR(120) NOT NULL,
    descricao VARCHAR(1000),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_workout_plans_usuario ON workout_plans(usuario_id);

CREATE TABLE workout_plan_items (
    id UUID PRIMARY KEY,
    plano_id UUID NOT NULL REFERENCES workout_plans(id) ON DELETE CASCADE,
    exercicio_id UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
    ordem INTEGER NOT NULL CHECK (ordem > 0),
    series_alvo INTEGER NOT NULL CHECK (series_alvo > 0),
    repeticoes_alvo VARCHAR(40) NOT NULL,
    descanso_seg_override INTEGER CHECK (descanso_seg_override BETWEEN 0 AND 3600),
    CONSTRAINT uq_workout_plan_item_ordem UNIQUE (plano_id, ordem)
);
CREATE INDEX idx_workout_plan_items_plano ON workout_plan_items(plano_id);

CREATE TABLE workout_sessions (
    id UUID PRIMARY KEY,
    usuario_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plano_id UUID REFERENCES workout_plans(id) ON DELETE SET NULL,
    data_referencia DATE NOT NULL,
    iniciado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finalizado_em TIMESTAMPTZ,
    observacoes VARCHAR(2000),
    volume_total NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (volume_total >= 0),
    CONSTRAINT ck_session_finished_after_start CHECK (finalizado_em IS NULL OR finalizado_em >= iniciado_em)
);
CREATE INDEX idx_sessions_usuario_data ON workout_sessions(usuario_id, data_referencia);

CREATE TABLE set_logs (
    id UUID PRIMARY KEY,
    sessao_id UUID NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercicio_id UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
    numero_serie INTEGER NOT NULL CHECK (numero_serie > 0),
    carga_kg NUMERIC(8, 2) NOT NULL CHECK (carga_kg >= 0),
    repeticoes INTEGER NOT NULL CHECK (repeticoes > 0),
    rpe NUMERIC(3, 1) CHECK (rpe BETWEEN 0 AND 10),
    concluida_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_set_logs_sessao_exercicio ON set_logs(sessao_id, exercicio_id);
