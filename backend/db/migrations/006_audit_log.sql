-- Transversal — auditoría de acciones sensibles (login, CRUD de edificios, etc.)
CREATE TABLE IF NOT EXISTS audit_log (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id),
  building_id  UUID REFERENCES buildings(id),
  modulo       VARCHAR(50) NOT NULL,
  accion       VARCHAR(100) NOT NULL,
  detalle      JSONB,
  ip           VARCHAR(45),
  "timestamp"  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_user ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_building ON audit_log(building_id);
