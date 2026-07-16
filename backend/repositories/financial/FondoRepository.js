// repositories/financial/FondoRepository.js — Módulo 4: Fondos de Reserva (Raúl)
// ADR-REC-03: movimientos inmutables — sin UPDATE ni DELETE. El saldo siempre
// se calcula como SUM(aportes) - SUM(retiros), nunca como un campo propio.
const pool = require("../../db/pool");

class FondoRepository {
  async findAll(buildingId, tipo) {
    const params = [buildingId];
    const conditions = ["building_id = $1"];
    if (tipo) {
      params.push(tipo);
      conditions.push(`tipo = $${params.length}`);
    }

    const { rows } = await pool.query(
      `SELECT * FROM fondo_movimientos
       WHERE ${conditions.join(" AND ")}
       ORDER BY fecha ASC, created_at ASC`,
      params
    );
    return rows;
  }

  async getSaldo(buildingId) {
    const { rows } = await pool.query(
      `SELECT
         COALESCE(SUM(monto) FILTER (WHERE tipo = 'aporte'), 0)
         - COALESCE(SUM(monto) FILTER (WHERE tipo = 'retiro'), 0) AS saldo
       FROM fondo_movimientos
       WHERE building_id = $1`,
      [buildingId]
    );
    return Number(rows[0]?.saldo || 0);
  }

  // ADR-REC-04: bloqueo a nivel de fila (advisory lock por edificio) para que
  // dos retiros simultáneos no dejen el saldo en negativo por una condición de carrera.
  async registrarMovimiento(buildingId, { tipo, monto, descripcion, fecha, urlRespaldo }) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [buildingId]);

      if (tipo === "retiro") {
        const { rows } = await client.query(
          `SELECT
             COALESCE(SUM(monto) FILTER (WHERE tipo = 'aporte'), 0)
             - COALESCE(SUM(monto) FILTER (WHERE tipo = 'retiro'), 0) AS saldo
           FROM fondo_movimientos WHERE building_id = $1`,
          [buildingId]
        );
        const saldo = Number(rows[0]?.saldo || 0);
        if (monto > saldo) {
          throw Object.assign(
            new Error(`El monto supera el saldo disponible (S/ ${saldo.toFixed(2)})`),
            { statusCode: 400 }
          );
        }
      }

      const { rows: inserted } = await client.query(
        `INSERT INTO fondo_movimientos (building_id, tipo, monto, descripcion, fecha, url_respaldo)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [buildingId, tipo, monto, descripcion, fecha, urlRespaldo || null]
      );
      await client.query("COMMIT");
      return inserted[0];
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = FondoRepository;
