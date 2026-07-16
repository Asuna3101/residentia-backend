// services/financial/FondoService.js — Módulo 4: Fondos de Reserva (Raúl)
// ADR-REC-03: movimientos inmutables; el saldo siempre se calcula, nunca se guarda.
const TIPOS = ["aporte", "retiro"];

class FondoService {
  constructor(fondoRepository) {
    this.fondoRepository = fondoRepository;
  }

  async getMovimientos(buildingId, tipo) {
    const rows = await this.fondoRepository.findAll(buildingId, tipo);
    let saldoAcumulado = 0;
    return rows.map((m) => {
      const monto = Number(m.monto);
      saldoAcumulado += m.tipo === "aporte" ? monto : -monto;
      return {
        id: m.id,
        buildingId: m.building_id,
        tipo: m.tipo,
        monto,
        descripcion: m.descripcion,
        fecha: m.fecha,
        urlRespaldo: m.url_respaldo || "",
        saldoAcumulado,
      };
    });
  }

  async getSaldo(buildingId) {
    return this.fondoRepository.getSaldo(buildingId);
  }

  async registrarMovimiento(buildingId, { tipo, monto, descripcion, fecha, urlRespaldo }) {
    if (!TIPOS.includes(tipo)) {
      throw Object.assign(new Error("Tipo de movimiento inválido"), { statusCode: 400 });
    }
    if (!(Number(monto) > 0)) {
      throw Object.assign(new Error("El monto debe ser mayor que cero"), { statusCode: 400 });
    }
    if (!descripcion || !descripcion.trim()) {
      throw Object.assign(new Error("El concepto es obligatorio"), { statusCode: 400 });
    }
    if (!fecha) {
      throw Object.assign(new Error("La fecha es obligatoria"), { statusCode: 400 });
    }
    if (tipo === "retiro" && !urlRespaldo) {
      throw Object.assign(new Error("El documento de respaldo es obligatorio para registrar un retiro"), { statusCode: 400 });
    }
    const created = await this.fondoRepository.registrarMovimiento(buildingId, {
      tipo,
      monto: Number(monto),
      descripcion: descripcion.trim(),
      fecha,
      urlRespaldo,
    });
    return {
      id: created.id,
      buildingId: created.building_id,
      tipo: created.tipo,
      monto: Number(created.monto),
      descripcion: created.descripcion,
      fecha: created.fecha,
      urlRespaldo: created.url_respaldo || "",
    };
  }
}

module.exports = FondoService;
