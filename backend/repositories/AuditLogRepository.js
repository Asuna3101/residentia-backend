// repositories/AuditLogRepository.js — Auditoría transversal (login, CRUD de edificios, etc.)
const pool = require("../db/pool");

class AuditLogRepository {
  async record({ userId = null, buildingId = null, modulo, accion, detalle = null, ip = null }) {
    await pool.query(
      `INSERT INTO audit_log (user_id, building_id, modulo, accion, detalle, ip)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, buildingId, modulo, accion, detalle ? JSON.stringify(detalle) : null, ip]
    );
  }
}

module.exports = AuditLogRepository;
