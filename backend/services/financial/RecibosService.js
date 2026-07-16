// services/financial/RecibosService.js — Módulo 4: Recibos e Ingresos (Raúl)
class RecibosService {
  constructor(recibosRepository) {
    this.recibosRepository = recibosRepository;
  }

  async getAll(buildingId, periodo) {
    const rows = await this.recibosRepository.findAll(buildingId, periodo);
    return rows.map((r) => this._toResponse(r));
  }

  async create(buildingId, { unitId, periodo, monto, fechaVencimiento }) {
    if (!unitId) {
      throw Object.assign(new Error("Selecciona el departamento"), { statusCode: 400 });
    }
    if (!periodo) {
      throw Object.assign(new Error("El periodo es obligatorio"), { statusCode: 400 });
    }
    if (!(Number(monto) > 0)) {
      throw Object.assign(new Error("El monto debe ser mayor que cero"), { statusCode: 400 });
    }
    if (!fechaVencimiento) {
      throw Object.assign(new Error("La fecha de vencimiento es obligatoria"), { statusCode: 400 });
    }
    const created = await this.recibosRepository.create(buildingId, {
      unitId,
      periodo,
      monto: Number(monto),
      fechaVencimiento,
    });
    return this.getById(buildingId, created.id);
  }

  async getById(buildingId, id) {
    const recibo = await this.recibosRepository.findById(buildingId, id);
    if (!recibo) throw Object.assign(new Error("Recibo no encontrado"), { statusCode: 404 });
    return this._toResponse(recibo);
  }

  async registrarPago(buildingId, id, monto) {
    if (!(Number(monto) > 0)) {
      throw Object.assign(new Error("El monto debe ser mayor que cero"), { statusCode: 400 });
    }
    const updated = await this.recibosRepository.registrarPago(buildingId, id, Number(monto));
    return this.getById(buildingId, updated.id);
  }

  _estado(recibo) {
    const monto = Number(recibo.monto);
    const abonado = Number(recibo.abonado);
    if (abonado >= monto) return "paid";
    if (abonado > 0) return "partial";
    const vencido = new Date(recibo.fecha_vencimiento) < new Date(new Date().toDateString());
    return vencido ? "overdue" : "pending";
  }

  _toResponse(recibo) {
    return {
      id: recibo.id,
      buildingId: recibo.building_id,
      buildingNombre: recibo.building_nombre,
      unitId: recibo.unit_id,
      depto: recibo.depto,
      propietario: recibo.propietario || "—",
      periodo: recibo.periodo,
      monto: Number(recibo.monto),
      abonado: Number(recibo.abonado),
      estado: this._estado(recibo),
      fechaVencimiento: recibo.fecha_vencimiento,
    };
  }
}

module.exports = RecibosService;
