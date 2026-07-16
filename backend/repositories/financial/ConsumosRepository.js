// repositories/financial/ConsumosRepository.js — Módulo 4: Consumos individuales/comunes (Alejandro)
// Acceso a datos con `pg` explícito, sin ORM, consistente con el resto del backend (ADR-FIN-03)
const pool = require("../../db/pool");

class ConsumosRepository {
  _table(alcance) {
    return alcance === "comun" ? "consumos_comunes" : "consumos_individuales";
  }

  async findAll(buildingId, filters = {}) {
    const { servicio, periodo, alcance } = filters;
    const isIndividual = alcance !== "comun";
    const table = this._table(alcance);
    const params = [buildingId];
    const conditions = ["c.building_id = $1"];

    if (servicio) {
      params.push(servicio);
      conditions.push(`c.servicio = $${params.length}`);
    }
    if (periodo) {
      params.push(periodo);
      conditions.push(`c.periodo = $${params.length}`);
    }

    const whereClause = conditions.join(" AND ");
    const limit = filters.limit || 25;
    const offset = filters.offset || 0;
    const unitColumns = isIndividual ? ", u.numero AS depto, u.piso AS piso" : "";
    const unitJoin = isIndividual ? "LEFT JOIN units u ON u.id = c.unit_id" : "";

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM ${table} c WHERE ${whereClause}`,
      params
    );
    const result = await pool.query(
      `SELECT c.*${unitColumns}
       FROM ${table} c
       ${unitJoin}
       WHERE ${whereClause}
       ORDER BY c.periodo DESC, c.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    return { rows: result.rows, total: Number(countResult.rows[0]?.total || 0) };
  }

  async create(buildingId, data) {
    const table = this._table(data.alcance);
    const columns = data.alcance === "comun"
      ? ["building_id", "servicio", "periodo", "lectura_anterior", "lectura_actual", "consumo", "unidad", "monto"]
      : ["building_id", "unit_id", "servicio", "periodo", "lectura_anterior", "lectura_actual", "consumo", "unidad", "monto"];
    const values = data.alcance === "comun"
      ? [buildingId, data.servicio, data.periodo, data.lecturaAnterior, data.lecturaActual, data.consumo, data.unidad, data.monto]
      : [buildingId, data.unitId, data.servicio, data.periodo, data.lecturaAnterior, data.lecturaActual, data.consumo, data.unidad, data.monto];
    const placeholders = values.map((_, i) => `$${i + 1}`).join(", ");

    try {
      const { rows } = await pool.query(
        `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders}) RETURNING *`,
        values
      );
      return rows[0];
    } catch (error) {
      if (error.code === "23505") {
        throw Object.assign(
          new Error("Ya existe un consumo registrado para ese servicio y periodo. Usa 'Editar' para corregirlo."),
          { statusCode: 400 }
        );
      }
      throw error;
    }
  }

  async update(buildingId, id, data, adminId) {
    const table = this._table(data.alcance);
    const { rows } = await pool.query(
      `UPDATE ${table}
       SET lectura_anterior = $3, lectura_actual = $4, consumo = $5, monto = $6,
           motivo_correccion = $7, updated_by = $8, updated_at = now()
       WHERE building_id = $1 AND id = $2
       RETURNING *`,
      [buildingId, id, data.lecturaAnterior, data.lecturaActual, data.consumo, data.monto, data.motivoCorreccion, adminId]
    );
    return rows[0] || null;
  }
}

module.exports = ConsumosRepository;
