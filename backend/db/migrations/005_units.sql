-- Módulo 2 — Mis Edificios: unidades (registro manual o importación Excel, hasta 80 por archivo)
CREATE TABLE IF NOT EXISTS units (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id           UUID NOT NULL REFERENCES buildings(id),
  piso                  VARCHAR(10),
  numero                VARCHAR(20) NOT NULL,
  tipo                  VARCHAR(50),
  propietario_nombre    VARCHAR(150),
  propietario_telefono  VARCHAR(20),
  propietario_correo    VARCHAR(255),
  inquilino_nombre      VARCHAR(150),
  is_active             BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (building_id, numero)
);
