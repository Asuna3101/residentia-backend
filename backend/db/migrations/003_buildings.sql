-- Módulo 2 — Mis Edificios
CREATE TABLE IF NOT EXISTS buildings (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre         VARCHAR(150) NOT NULL,
  direccion      VARCHAR(255) NOT NULL,
  distrito       VARCHAR(100) NOT NULL,
  ciudad         VARCHAR(100) NOT NULL DEFAULT 'Lima',
  ruc            CHAR(11),
  contact_name   VARCHAR(150),
  contact_phone  VARCHAR(20),
  admin_id       UUID NOT NULL REFERENCES users(id),
  is_active      BOOLEAN NOT NULL DEFAULT true,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (admin_id, nombre)
);
