// repositories/ReservaRepository.js — Acceso a datos de reservas de áreas comunes (leído por el Chatbot RAG)
// NOTA: findAllByBuilding/findByArea usan el modelo Sequelize (contrato leído
// por RAGService, ADR-RAG-02, no tocar). El resto de métodos (Fase 1 del
// Módulo 6, HU-04..HU-06) usa `pg` directo sobre la misma tabla "reservas"
// porque necesitan control transaccional explícito (QA-01/QA-05/QA-06).
const BaseRepository = require("./BaseRepository");
const { normalize } = require("../utils/textNormalize");
const pool = require("../db/pool");

class ReservaRepository extends BaseRepository {
  async findAllByBuilding(buildingId) {
    return this.model.findAll({
      where: { buildingId },
      order: [["fecha", "ASC"]],
    });
  }

  async findByArea(buildingId, area) {
    const all = await this.findAllByBuilding(buildingId);
    const needle = normalize(area);
    if (!needle) return all;
    return all.filter((r) => normalize(r.area).includes(needle));
  }

  // NOTA: no filtra por `estado` en SQL — el estado externo ("activa" /
  // "completada" / "cancelada") se calcula en ReservasService a partir de la
  // fecha/hora de la reserva, no es un valor almacenado (el enum interno solo
  // tiene "confirmada"/"cancelada", ver ADR-RAG-02).
  async findFiltered(buildingId, { area } = {}) {
    const params = [buildingId];
    const conditions = [`r."buildingId" = $1`, `r."areaId" IS NOT NULL`];

    if (area) {
      params.push(area);
      conditions.push(`r."areaId" = $${params.length}`);
    }

    const { rows } = await pool.query(
      `SELECT r.*, ca.nombre AS area_nombre
       FROM "reservas" r
       LEFT JOIN common_areas ca ON ca.id = r."areaId"
       WHERE ${conditions.join(" AND ")}
       ORDER BY r.fecha ASC, r."horaInicio" ASC`,
      params
    );
    return rows;
  }

  async findByIdAndBuilding(buildingId, id) {
    const { rows } = await pool.query(
      `SELECT r.*, ca.nombre AS area_nombre
       FROM "reservas" r
       LEFT JOIN common_areas ca ON ca.id = r."areaId"
       WHERE r."buildingId" = $1 AND r.id = $2`,
      [buildingId, id]
    );
    return rows[0] || null;
  }

  async findActiveSlots(areaId, fecha) {
    const { rows } = await pool.query(
      `SELECT "horaInicio", "horaFin" FROM "reservas"
       WHERE "areaId" = $1 AND fecha = $2 AND estado = 'confirmada'`,
      [areaId, fecha]
    );
    return rows;
  }

  // ADR-RV-03/ADR-RES-04: se apoya en el índice único parcial
  // idx_reservas_area_horario_activo (Postgres) para el caso en que el lock
  // Redis se pierda (QA-01) o Redis esté caído (degradado, QA-05).
  async createConfirmed(buildingId, data) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // SELECT ... FOR UPDATE serializa transacciones concurrentes sobre el
      // mismo horario incluso antes de que el índice único intervenga.
      await client.query(
        `SELECT id FROM "reservas"
         WHERE "areaId" = $1 AND fecha = $2 AND "horaInicio" = $3 AND "horaFin" = $4 AND estado = 'confirmada'
         FOR UPDATE`,
        [data.areaId, data.fecha, data.horaInicio, data.horaFin]
      );

      const existing = await client.query(
        `SELECT id FROM "reservas"
         WHERE "areaId" = $1 AND fecha = $2 AND "horaInicio" = $3 AND "horaFin" = $4 AND estado = 'confirmada'`,
        [data.areaId, data.fecha, data.horaInicio, data.horaFin]
      );
      if (existing.rows.length > 0) {
        throw Object.assign(new Error("Este horario ya no está disponible"), { statusCode: 409 });
      }

      const { rows } = await client.query(
        `INSERT INTO "reservas" (id, "buildingId", "areaId", "unidadId", area, residente, fecha, "horaInicio", "horaFin", estado)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, 'confirmada')
         RETURNING *`,
        [buildingId, data.areaId, data.unidadId, data.area, data.residente, data.fecha, data.horaInicio, data.horaFin]
      );
      await client.query("COMMIT");
      return rows[0];
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      if (error.code === "23505") {
        throw Object.assign(new Error("Este horario ya no está disponible"), { statusCode: 409 });
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async updateConfirmed(buildingId, id, data) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const current = await client.query(
        `SELECT * FROM "reservas" WHERE "buildingId" = $1 AND id = $2 FOR UPDATE`,
        [buildingId, id]
      );
      if (current.rows.length === 0) {
        throw Object.assign(new Error("Reserva no encontrada"), { statusCode: 404 });
      }
      if (current.rows[0].estado !== "confirmada") {
        throw Object.assign(new Error("La reserva no está activa"), { statusCode: 400 });
      }

      const conflict = await client.query(
        `SELECT id FROM "reservas"
         WHERE "areaId" = $1 AND fecha = $2 AND "horaInicio" = $3 AND "horaFin" = $4
           AND estado = 'confirmada' AND id <> $5
         FOR UPDATE`,
        [current.rows[0].areaId, data.fecha, data.horaInicio, data.horaFin, id]
      );
      if (conflict.rows.length > 0) {
        throw Object.assign(new Error("Este horario ya no está disponible"), { statusCode: 409 });
      }

      const { rows } = await client.query(
        `UPDATE "reservas"
         SET fecha = $3, "horaInicio" = $4, "horaFin" = $5
         WHERE "buildingId" = $1 AND id = $2
         RETURNING *`,
        [buildingId, id, data.fecha, data.horaInicio, data.horaFin]
      );
      await client.query("COMMIT");
      return rows[0];
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      if (error.code === "23505") {
        throw Object.assign(new Error("Este horario ya no está disponible"), { statusCode: 409 });
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async cancel(buildingId, id) {
    const { rows } = await pool.query(
      `UPDATE "reservas" SET estado = 'cancelada'
       WHERE "buildingId" = $1 AND id = $2 AND estado = 'confirmada'
       RETURNING *`,
      [buildingId, id]
    );
    return rows[0] || null;
  }
}

module.exports = ReservaRepository;
