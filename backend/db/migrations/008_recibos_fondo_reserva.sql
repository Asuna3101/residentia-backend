-- Módulo 4 — Recibos e Ingresos y Fondos de Reserva (ADR-REC-03)
CREATE TABLE IF NOT EXISTS recibos (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id        UUID NOT NULL REFERENCES buildings(id),
  unit_id            UUID NOT NULL REFERENCES units(id),
  periodo            VARCHAR(20) NOT NULL,
  monto              NUMERIC(12,2) NOT NULL,
  abonado            NUMERIC(12,2) NOT NULL DEFAULT 0,
  fecha_vencimiento  DATE NOT NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (unit_id, periodo)
);

CREATE INDEX IF NOT EXISTS idx_recibos_building ON recibos(building_id, periodo);

-- ADR-REC-03: movimientos inmutables (sin UPDATE/DELETE); el saldo se calcula
-- siempre como SUM(aportes) - SUM(retiros), nunca como un campo actualizado.
CREATE TABLE IF NOT EXISTS fondo_movimientos (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id    UUID NOT NULL REFERENCES buildings(id),
  tipo           VARCHAR(10) NOT NULL CHECK (tipo IN ('aporte', 'retiro')),
  monto          NUMERIC(12,2) NOT NULL CHECK (monto > 0),
  descripcion    VARCHAR(255) NOT NULL,
  fecha          DATE NOT NULL,
  url_respaldo   TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fondo_movimientos_building ON fondo_movimientos(building_id, fecha);
