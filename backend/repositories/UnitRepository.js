// repositories/UnitRepository.js — Módulo 2: Mis Edificios (unidades, importación Excel)
const pool = require("../db/pool");

class UnitRepository {
  async findByBuilding(buildingId) {
    const { rows } = await pool.query(
      `SELECT id, piso, numero, tipo, propietario_nombre
       FROM units
       WHERE building_id = $1 AND is_active = true
       ORDER BY piso, numero`,
      [buildingId]
    );
    return rows;
  }

  async countByBuilding(buildingId) {
    const { rows } = await pool.query(
      "SELECT COUNT(*)::int AS total FROM units WHERE building_id = $1",
      [buildingId]
    );
    return rows[0].total;
  }

  async bulkInsert(buildingId, units) {
    if (units.length === 0) return [];

    const values = [];
    const placeholders = units.map((u, i) => {
      const base = i * 7;
      values.push(
        buildingId,
        u.piso ?? null,
        u.numero,
        u.tipo ?? null,
        u.propietarioNombre ?? null,
        u.propietarioTelefono ?? null,
        u.propietarioCorreo ?? null
      );
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7})`;
    });

    const { rows } = await pool.query(
      `INSERT INTO units (building_id, piso, numero, tipo, propietario_nombre, propietario_telefono, propietario_correo)
       VALUES ${placeholders.join(", ")}
       ON CONFLICT (building_id, numero) DO NOTHING
       RETURNING *`,
      values
    );
    return rows;
  }
}

module.exports = UnitRepository;
