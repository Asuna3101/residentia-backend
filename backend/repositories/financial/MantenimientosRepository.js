// repositories/financial/MantenimientosRepository.js — Módulo 4: Gastos de mantenimiento (Alejandro)
const pool = require("../../db/pool");

class MantenimientosRepository {
  async findAll(buildingId, filters = {}) {
    const params = [buildingId];
    const conditions = ["building_id = $1"];

    if (filters.categoria && filters.categoria !== "Todas") {
      params.push(filters.categoria);
      conditions.push(`categoria = $${params.length}`);
    }

    const whereClause = conditions.join(" AND ");
    const limit = filters.limit || 25;
    const offset = filters.offset || 0;

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM gastos_mantenimiento WHERE ${whereClause}`,
      params
    );
    const result = await pool.query(
      `SELECT * FROM gastos_mantenimiento
       WHERE ${whereClause}
       ORDER BY fecha DESC, created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    return { rows: result.rows, total: Number(countResult.rows[0]?.total || 0) };
  }

  async create(buildingId, data) {
    const { rows } = await pool.query(
      `INSERT INTO gastos_mantenimiento (building_id, fecha, categoria, concepto, monto, observacion)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [buildingId, data.fecha, data.categoria, data.concepto, data.monto, data.observacion || ""]
    );
    return rows[0];
  }

  async update(buildingId, id, data, adminId) {
    const { rows } = await pool.query(
      `UPDATE gastos_mantenimiento
       SET fecha = $3, categoria = $4, concepto = $5, monto = $6, observacion = $7,
           motivo_correccion = $8, updated_by = $9, updated_at = now()
       WHERE building_id = $1 AND id = $2
       RETURNING *`,
      [buildingId, id, data.fecha, data.categoria, data.concepto, data.monto, data.observacion || "", data.motivoCorreccion, adminId]
    );
    return rows[0] || null;
  }
}

module.exports = MantenimientosRepository;
