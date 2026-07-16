// db/postSyncConstraints.js — Restricciones de "reservas" que no puede crear
// Sequelize (FK + índice único parcial). Se ejecutan DESPUÉS de
// sequelize.sync() en index.js, momento en el que la tabla "reservas" ya
// existe sin importar si la instalación es nueva o ya traía datos
// (ADR-RV-03/ADR-RES-04, QA-01/QA-06 — Módulo 6).
const pool = require("./pool");

async function ensureReservasConstraints() {
  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'reservas_area_id_fkey'
      ) THEN
        ALTER TABLE "reservas"
          ADD CONSTRAINT reservas_area_id_fkey
          FOREIGN KEY ("areaId") REFERENCES common_areas(id);
      END IF;
    END $$;
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_area_horario_activo
      ON "reservas" ("areaId", "fecha", "horaInicio", "horaFin")
      WHERE estado = 'confirmada';
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_reservas_area_fecha ON "reservas" ("areaId", "fecha");
  `);
}

module.exports = { ensureReservasConstraints };
