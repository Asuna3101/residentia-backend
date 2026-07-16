-- Módulo 1/2 — Índices de rendimiento (TACT-03: incrementar eficiencia en consultas frecuentes)
CREATE INDEX IF NOT EXISTS idx_buildings_admin_id ON buildings(admin_id);
CREATE INDEX IF NOT EXISTS idx_units_building_id ON units(building_id);
