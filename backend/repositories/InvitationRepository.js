// repositories/InvitationRepository.js — Módulo 1: Autenticación (alta por invitación)
const pool = require("../db/pool");

class InvitationRepository {
  async create({ correo, rol, token, expiraAt, createdBy }) {
    const { rows } = await pool.query(
      `INSERT INTO invitations (correo, rol, token, expira_at, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [correo, rol, token, expiraAt, createdBy || null]
    );
    return rows[0];
  }

  async findByToken(token) {
    const { rows } = await pool.query(
      "SELECT * FROM invitations WHERE token = $1",
      [token]
    );
    return rows[0] || null;
  }

  async markUsed(id) {
    await pool.query("UPDATE invitations SET usado = true WHERE id = $1", [id]);
  }

  async findPendingByEmail(correo) {
    const { rows } = await pool.query(
      `SELECT * FROM invitations
       WHERE correo = $1 AND usado = false AND expira_at > now()
       ORDER BY created_at DESC LIMIT 1`,
      [correo]
    );
    return rows[0] || null;
  }
}

module.exports = InvitationRepository;
