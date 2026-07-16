-- Módulo 2 — Mis Edificios: visibilidad adicional de un super_admin sobre edificios
-- registrados originalmente por otra cuenta (además de admin_id en buildings)
CREATE TABLE IF NOT EXISTS building_assignments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id),
  building_id  UUID NOT NULL REFERENCES buildings(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, building_id)
);
