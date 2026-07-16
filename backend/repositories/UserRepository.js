// repositories/UserRepository.js — Módulo 1: Autenticación
// Acceso a datos con `pg` explícito, sin ORM (ADR-AUT-04 / 7.1)
const pool = require("../db/pool");

class UserRepository {
  async findByEmail(correo) {
    const { rows } = await pool.query(
      "SELECT * FROM users WHERE correo = $1",
      [correo]
    );
    return rows[0] || null;
  }

  async findById(id) {
    const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [id]);
    return rows[0] || null;
  }

  async create({ nombre, apellido, correo, password, rol = "admin" }) {
    const { rows } = await pool.query(
      `INSERT INTO users (nombre, apellido, correo, password, rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [nombre, apellido, correo, password, rol]
    );
    return rows[0];
  }

  async update(id, { nombre, apellido, correo }) {
    const { rows } = await pool.query(
      `UPDATE users
       SET nombre = COALESCE($2, nombre),
           apellido = COALESCE($3, apellido),
           correo = COALESCE($4, correo)
       WHERE id = $1
       RETURNING *`,
      [id, nombre, apellido, correo]
    );
    return rows[0] || null;
  }

  async updatePassword(id, hashedPassword) {
    const { rows } = await pool.query(
      `UPDATE users
       SET password = $2, reset_token = NULL, reset_token_expires = NULL
       WHERE id = $1
       RETURNING *`,
      [id, hashedPassword]
    );
    return rows[0] || null;
  }

  async incrementFailedAttempts(id) {
    const { rows } = await pool.query(
      `UPDATE users SET intentos_fallidos = intentos_fallidos + 1
       WHERE id = $1
       RETURNING intentos_fallidos`,
      [id]
    );
    return rows[0]?.intentos_fallidos ?? 0;
  }

  async lockAccount(id, until) {
    await pool.query(
      "UPDATE users SET bloqueado_hasta = $2 WHERE id = $1",
      [id, until]
    );
  }

  async resetFailedAttempts(id) {
    await pool.query(
      "UPDATE users SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = $1",
      [id]
    );
  }

  async setResetToken(id, token, expiresAt) {
    await pool.query(
      "UPDATE users SET reset_token = $2, reset_token_expires = $3 WHERE id = $1",
      [id, token, expiresAt]
    );
  }

  async findByResetToken(token) {
    const { rows } = await pool.query(
      "SELECT * FROM users WHERE reset_token = $1",
      [token]
    );
    return rows[0] || null;
  }
}

module.exports = UserRepository;
