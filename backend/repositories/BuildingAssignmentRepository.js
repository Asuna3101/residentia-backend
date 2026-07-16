// repositories/BuildingAssignmentRepository.js — Módulo 2: Mis Edificios
const pool = require("../db/pool");

class BuildingAssignmentRepository {
  async assign(userId, buildingId) {
    await pool.query(
      `INSERT INTO building_assignments (user_id, building_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, building_id) DO NOTHING`,
      [userId, buildingId]
    );
  }

  async findBuildingIdsForUser(userId) {
    const { rows } = await pool.query(
      "SELECT building_id FROM building_assignments WHERE user_id = $1",
      [userId]
    );
    return rows.map((r) => r.building_id);
  }
}

module.exports = BuildingAssignmentRepository;
