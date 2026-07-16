-- Módulo 1 — Autenticación: alta de cuentas solo por invitación
CREATE TABLE IF NOT EXISTS invitations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  correo      VARCHAR(255) NOT NULL,
  rol         VARCHAR(20) NOT NULL CHECK (rol IN ('super_admin', 'admin')),
  token       VARCHAR(255) NOT NULL UNIQUE,
  expira_at   TIMESTAMPTZ NOT NULL,
  usado       BOOLEAN NOT NULL DEFAULT false,
  created_by  UUID REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invitations_correo ON invitations(correo);
