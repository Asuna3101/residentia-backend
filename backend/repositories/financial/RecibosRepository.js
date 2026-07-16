// repositories/financial/RecibosRepository.js — Módulo 4: Recibos e Ingresos (Raúl)
// Acceso a datos con `pg` explícito, sin ORM, consistente con el resto del backend
const pool = require("../../db/pool");

class RecibosRepository {
  async findAll(buildingId, periodo) {
    const params = [buildingId];
    const conditions = ["r.building_id = $1"];
    if (periodo) {
      params.push(periodo);
      conditions.push(`r.periodo = $${params.length}`);
    }

    const { rows } = await pool.query(
      `SELECT r.*, u.numero AS depto, u.propietario_nombre AS propietario
       FROM recibos r
       JOIN units u ON u.id = r.unit_id
       WHERE ${conditions.join(" AND ")}
       ORDER BY u.piso, u.numero`,
      params
    );
    return rows;
  }

  async findById(buildingId, id) {
    const { rows } = await pool.query(
      `SELECT r.*, u.numero AS depto, u.propietario_nombre AS propietario, b.nombre AS building_nombre
       FROM recibos r
       JOIN units u ON u.id = r.unit_id
       JOIN buildings b ON b.id = r.building_id
       WHERE r.building_id = $1 AND r.id = $2`,
      [buildingId, id]
    );
    return rows[0] || null;
  }

  async create(buildingId, { unitId, periodo, monto, fechaVencimiento }) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO recibos (building_id, unit_id, periodo, monto, fecha_vencimiento)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [buildingId, unitId, periodo, monto, fechaVencimiento]
      );
      return rows[0];
    } catch (error) {
      if (error.code === "23505") {
        throw Object.assign(
          new Error("Ya existe un recibo para ese departamento y periodo."),
          { statusCode: 400 }
        );
      }
      throw error;
    }
  }

  // ADR-REC-04: bloqueo a nivel de fila para evitar condiciones de carrera
  // cuando dos administradores registran pagos sobre el mismo recibo.
  async registrarPago(buildingId, id, monto) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query(
        `SELECT * FROM recibos WHERE building_id = $1 AND id = $2 FOR UPDATE`,
        [buildingId, id]
      );
      const recibo = rows[0];
      if (!recibo) {
        throw Object.assign(new Error("Recibo no encontrado"), { statusCode: 404 });
      }
      const saldoPendiente = Number(recibo.monto) - Number(recibo.abonado);
      if (monto > saldoPendiente) {
        throw Object.assign(
          new Error(`El monto supera el saldo pendiente (S/ ${saldoPendiente.toFixed(2)})`),
          { statusCode: 400 }
        );
      }
      const { rows: updatedRows } = await client.query(
        `UPDATE recibos SET abonado = abonado + $3 WHERE building_id = $1 AND id = $2 RETURNING *`,
        [buildingId, id, monto]
      );
      await client.query("COMMIT");
      return updatedRows[0];
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = RecibosRepository;
