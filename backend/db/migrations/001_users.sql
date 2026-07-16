-- Módulo 1 — Autenticación
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre               VARCHAR(100),
  apellido             VARCHAR(100),
  correo               VARCHAR(255) NOT NULL UNIQUE,
  password             VARCHAR(255) NOT NULL,
  rol                  VARCHAR(20) NOT NULL DEFAULT 'admin' CHECK (rol IN ('super_admin', 'admin')),
  intentos_fallidos    INT NOT NULL DEFAULT 0,
  bloqueado_hasta      TIMESTAMPTZ,
  is_active            BOOLEAN NOT NULL DEFAULT true,
  reset_token          VARCHAR(255),
  reset_token_expires  TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
