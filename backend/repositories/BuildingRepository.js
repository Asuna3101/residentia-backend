// repositories/BuildingRepository.js — Módulo 2: Mis Edificios
// Acceso a datos con `pg` explícito, sin ORM (ADR-AUT-04 / 7.1)
const pool = require("../db/pool");

class BuildingRepository {
  async findAllForSuperAdmin() {
    const { rows } = await pool.query(
      `SELECT b.*, COUNT(u.id)::int AS total_units
       FROM buildings b
       LEFT JOIN units u ON u.building_id = b.id AND u.is_active = true
       WHERE b.is_active = true
       GROUP BY b.id
       ORDER BY b.nombre`
    );
    return rows;
  }

  async findByAdmin(adminId) {
    const { rows } = await pool.query(
      `SELECT b.*, COUNT(u.id)::int AS total_units
       FROM buildings b
       LEFT JOIN units u ON u.building_id = b.id AND u.is_active = true
       WHERE b.is_active = true
         AND (
           b.admin_id = $1
           OR b.id IN (SELECT building_id FROM building_assignments WHERE user_id = $1)
         )
       GROUP BY b.id
       ORDER BY b.nombre`,
      [adminId]
    );
    return rows;
  }

  async findById(id) {
    const { rows } = await pool.query("SELECT * FROM buildings WHERE id = $1", [id]);
    return rows[0] || null;
  }

  async findByNameForAdmin(adminId, nombre, excludeId = null) {
    const { rows } = await pool.query(
      `SELECT * FROM buildings
       WHERE admin_id = $1 AND nombre = $2 AND ($3::uuid IS NULL OR id <> $3)`,
      [adminId, nombre, excludeId]
    );
    return rows[0] || null;
  }

  async create(data) {
    const { rows } = await pool.query(
      `INSERT INTO buildings (nombre, direccion, distrito, ciudad, ruc, contact_name, contact_phone, admin_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        data.nombre,
        data.direccion,
        data.distrito,
        data.ciudad || "Lima",
        data.ruc || null,
        data.contactName || null,
        data.contactPhone || null,
        data.adminId,
      ]
    );
    return rows[0];
  }

  async update(id, data) {
    const { rows } = await pool.query(
      `UPDATE buildings
       SET nombre = COALESCE($2, nombre),
           direccion = COALESCE($3, direccion),
           distrito = COALESCE($4, distrito),
           ciudad = COALESCE($5, ciudad),
           ruc = COALESCE($6, ruc),
           contact_name = COALESCE($7, contact_name),
           contact_phone = COALESCE($8, contact_phone)
       WHERE id = $1
       RETURNING *`,
      [
        id,
        data.nombre,
        data.direccion,
        data.distrito,
        data.ciudad,
        data.ruc,
        data.contactName,
        data.contactPhone,
      ]
    );
    return rows[0] || null;
  }

  async deactivate(id) {
    const { rows } = await pool.query(
      "UPDATE buildings SET is_active = false WHERE id = $1 RETURNING *",
      [id]
    );
    return rows[0] || null;
  }
}

module.exports = BuildingRepository;
