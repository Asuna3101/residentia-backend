-- Módulo 6 — Áreas Comunes y Reservas (ADR-RES-01..06 / ADR-RV-01..05)
-- Fase 1: único actor Administrador de edificio (HU-01..HU-06)

CREATE TABLE IF NOT EXISTS common_areas (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id     UUID NOT NULL REFERENCES buildings(id),
  nombre          VARCHAR(150) NOT NULL,
  tipo            VARCHAR(50) NOT NULL,
  aforo           INTEGER NOT NULL CHECK (aforo > 0),
  franja_inicio   VARCHAR(5) NOT NULL,
  franja_fin      VARCHAR(5) NOT NULL,
  estado          VARCHAR(10) NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'inactiva')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (building_id, nombre)
);

CREATE INDEX IF NOT EXISTS idx_common_areas_building ON common_areas(building_id);

CREATE TABLE IF NOT EXISTS cocheras (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id     UUID NOT NULL REFERENCES buildings(id),
  codigo          VARCHAR(20) NOT NULL,
  tipo            VARCHAR(50) NOT NULL,
  estado          VARCHAR(15) NOT NULL DEFAULT 'disponible' CHECK (estado IN ('disponible', 'asignada')),
  -- Fase 1: el frontend captura la unidad como texto libre (ej. "Apto 305"),
  -- no hay selector contra el maestro de unidades — por eso es texto, no FK.
  unidad_label    VARCHAR(150),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (building_id, codigo)
);

CREATE INDEX IF NOT EXISTS idx_cocheras_building ON cocheras(building_id);

-- NOTA: la tabla "reservas" NO se toca aquí. La gestiona Sequelize
-- (models/Reserva.js, sync({alter:true}) en index.js) y en una instalación
-- nueva todavía no existe en el momento en que corren las migraciones SQL
-- (`npm run migrate` va antes de `npm start` en el flujo documentado). El
-- FK hacia common_areas y el índice único de concurrencia se crean en
-- `index.js`, justo después de `sequelize.sync()`, cuando la tabla ya existe
-- seguro sin importar el orden de arranque (ver ensureReservasConstraints).
