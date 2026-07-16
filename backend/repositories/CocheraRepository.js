// repositories/CocheraRepository.js — Módulo 6: Cocheras (HU-02)
// Acceso a datos con `pg` explícito, sin ORM, consistente con Buildings/Financial.
// unidad_label es texto libre (ej. "Apto 305"): el frontend no tiene selector
// contra el maestro de unidades en esta fase, así que no hay FK a `units`.
const pool = require("../db/pool");

class CocheraRepository {
  async findAllByBuilding(buildingId) {
    const { rows } = await pool.query(
      `SELECT * FROM cocheras WHERE building_id = $1 ORDER BY codigo`,
      [buildingId]
    );
    return rows;
  }

  async findById(buildingId, id) {
    const { rows } = await pool.query(
      `SELECT * FROM cocheras WHERE building_id = $1 AND id = $2`,
      [buildingId, id]
    );
    return rows[0] || null;
  }

  async create(buildingId, data) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO cocheras (building_id, codigo, tipo)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [buildingId, data.codigo, data.tipo]
      );
      return rows[0];
    } catch (error) {
      if (error.code === "23505") {
        throw Object.assign(
          new Error("Ya existe una cochera con ese código en este edificio"),
          { statusCode: 400 }
        );
      }
      throw error;
    }
  }

  async assign(buildingId, id, unidadLabel) {
    const { rows } = await pool.query(
      `UPDATE cocheras
       SET estado = CASE WHEN $3::text IS NULL THEN 'disponible' ELSE 'asignada' END,
           unidad_label = $3
       WHERE building_id = $1 AND id = $2
       RETURNING *`,
      [buildingId, id, unidadLabel || null]
    );
    return rows[0] || null;
  }
}

module.exports = CocheraRepository;
