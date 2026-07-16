-- Módulo 4 — Financiero: consumos individuales/comunes y gastos de mantenimiento (ADR-FIN-03)
CREATE TABLE IF NOT EXISTS consumos_individuales (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id       UUID NOT NULL REFERENCES buildings(id),
  unit_id           UUID NOT NULL REFERENCES units(id),
  servicio          VARCHAR(20) NOT NULL,
  periodo           VARCHAR(7) NOT NULL,
  lectura_anterior  NUMERIC(12,2) NOT NULL,
  lectura_actual    NUMERIC(12,2) NOT NULL,
  consumo           NUMERIC(12,2) NOT NULL,
  unidad            VARCHAR(10) NOT NULL,
  monto             NUMERIC(12,2) NOT NULL,
  motivo_correccion TEXT,
  updated_by        UUID REFERENCES users(id),
  updated_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (unit_id, servicio, periodo)
);

CREATE TABLE IF NOT EXISTS consumos_comunes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id       UUID NOT NULL REFERENCES buildings(id),
  servicio          VARCHAR(20) NOT NULL,
  periodo           VARCHAR(7) NOT NULL,
  lectura_anterior  NUMERIC(12,2) NOT NULL,
  lectura_actual    NUMERIC(12,2) NOT NULL,
  consumo           NUMERIC(12,2) NOT NULL,
  unidad            VARCHAR(10) NOT NULL,
  monto             NUMERIC(12,2) NOT NULL,
  motivo_correccion TEXT,
  updated_by        UUID REFERENCES users(id),
  updated_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (building_id, servicio, periodo)
);

CREATE TABLE IF NOT EXISTS gastos_mantenimiento (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id       UUID NOT NULL REFERENCES buildings(id),
  fecha             DATE NOT NULL,
  categoria         VARCHAR(50) NOT NULL,
  concepto          VARCHAR(200) NOT NULL,
  monto             NUMERIC(12,2) NOT NULL,
  observacion       TEXT,
  motivo_correccion TEXT,
  updated_by        UUID REFERENCES users(id),
  updated_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consumos_individuales_building ON consumos_individuales(building_id, periodo);
CREATE INDEX IF NOT EXISTS idx_consumos_comunes_building ON consumos_comunes(building_id, periodo);
CREATE INDEX IF NOT EXISTS idx_gastos_mantenimiento_building ON gastos_mantenimiento(building_id, fecha);
