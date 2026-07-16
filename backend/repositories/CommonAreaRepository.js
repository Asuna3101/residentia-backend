// repositories/CommonAreaRepository.js — Módulo 6: Áreas comunes (HU-01)
// Acceso a datos con `pg` explícito, sin ORM, consistente con Buildings/Financial.
const pool = require("../db/pool");

class CommonAreaRepository {
  async findAllByBuilding(buildingId) {
    const { rows } = await pool.query(
      `SELECT * FROM common_areas WHERE building_id = $1 ORDER BY nombre`,
      [buildingId]
    );
    return rows;
  }

  async findById(buildingId, id) {
    const { rows } = await pool.query(
      `SELECT * FROM common_areas WHERE building_id = $1 AND id = $2`,
      [buildingId, id]
    );
    return rows[0] || null;
  }

  async findByName(buildingId, nombre, excludeId = null) {
    const { rows } = await pool.query(
      `SELECT * FROM common_areas
       WHERE building_id = $1 AND nombre = $2 AND ($3::uuid IS NULL OR id <> $3)`,
      [buildingId, nombre, excludeId]
    );
    return rows[0] || null;
  }

  async create(buildingId, data) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO common_areas (building_id, nombre, tipo, aforo, franja_inicio, franja_fin)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [buildingId, data.nombre, data.tipo, data.aforo, data.franjaInicio, data.franjaFin]
      );
      return rows[0];
    } catch (error) {
      if (error.code === "23505") {
        throw Object.assign(
          new Error("Ya existe un área común con ese nombre en este edificio"),
          { statusCode: 400 }
        );
      }
      throw error;
    }
  }

  async update(buildingId, id, data) {
    try {
      const { rows } = await pool.query(
        `UPDATE common_areas
         SET nombre = COALESCE($3, nombre),
             tipo = COALESCE($4, tipo),
             aforo = COALESCE($5, aforo),
             franja_inicio = COALESCE($6, franja_inicio),
             franja_fin = COALESCE($7, franja_fin),
             estado = COALESCE($8, estado)
         WHERE building_id = $1 AND id = $2
         RETURNING *`,
        [buildingId, id, data.nombre, data.tipo, data.aforo, data.franjaInicio, data.franjaFin, data.estado]
      );
      return rows[0] || null;
    } catch (error) {
      if (error.code === "23505") {
        throw Object.assign(
          new Error("Ya existe un área común con ese nombre en este edificio"),
          { statusCode: 400 }
        );
      }
      throw error;
    }
  }
}

module.exports = CommonAreaRepository;
