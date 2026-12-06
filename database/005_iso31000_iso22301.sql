-- IE 5170 DIGITAL: módulos de gestión de riesgos y continuidad operativa.
-- Migración aditiva e idempotente: no elimina ni reemplaza tablas existentes.

CREATE TABLE IF NOT EXISTS risks (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  process_name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  probability SMALLINT NOT NULL CHECK (probability BETWEEN 1 AND 5),
  impact SMALLINT NOT NULL CHECK (impact BETWEEN 1 AND 5),
  risk_score SMALLINT NOT NULL CHECK (risk_score BETWEEN 1 AND 25),
  treatment TEXT NOT NULL,
  responsible VARCHAR(150) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'IDENTIFICADO'
    CHECK (status IN ('IDENTIFICADO','EN_TRATAMIENTO','ACEPTADO','CERRADO')),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS risks_status_idx ON risks(status);
CREATE INDEX IF NOT EXISTS risks_score_idx ON risks(risk_score DESC);

CREATE TABLE IF NOT EXISTS continuity_plans (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  process_name VARCHAR(120) NOT NULL,
  scenario TEXT NOT NULL,
  impact TEXT NOT NULL,
  response_actions TEXT NOT NULL,
  recovery_actions TEXT NOT NULL,
  responsible VARCHAR(150) NOT NULL,
  recovery_time_hours INTEGER NOT NULL CHECK (recovery_time_hours BETWEEN 1 AND 720),
  status VARCHAR(30) NOT NULL DEFAULT 'PLANIFICADO'
    CHECK (status IN ('PLANIFICADO','ACTIVO','PROBADO','INACTIVO')),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS continuity_plans_status_idx ON continuity_plans(status);

-- Registra los módulos en auditoría si la tabla ya existe (forma parte del esquema base).
COMMENT ON TABLE risks IS 'Registro de riesgos institucionales basado en orientaciones de ISO 31000:2018; no implica certificación.';
COMMENT ON TABLE continuity_plans IS 'Planes y escenarios de continuidad inspirados en ISO 22301:2019; no implica certificación.';
