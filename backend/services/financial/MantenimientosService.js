// services/financial/MantenimientosService.js — Módulo 4: Gastos de mantenimiento
const CATEGORIAS = ["Reparaciones", "Limpieza", "Seguridad", "Otros"];

class MantenimientosService {
  constructor(mantenimientosRepository) {
    this.mantenimientosRepository = mantenimientosRepository;
  }

  async getAll(buildingId, filters = {}) {
    const normalized = this._normalizeFilters(filters);
    const { rows, total } = await this.mantenimientosRepository.findAll(buildingId, normalized);
    return this._paginate(rows.map((r) => this._toResponse(r)), normalized.page, normalized.limit, total);
  }

  async create(buildingId, data) {
    const normalized = this._normalizeInput(data);
    this._assertValid(normalized);
    const created = await this.mantenimientosRepository.create(buildingId, normalized);
    return this._toResponse(created);
  }

  async update(buildingId, id, data, adminId) {
    const normalized = this._normalizeInput(data);
    if (!normalized.motivoCorreccion) {
      throw Object.assign(new Error("El motivo de corrección es obligatorio"), { statusCode: 400 });
    }
    this._assertValid(normalized);
    const updated = await this.mantenimientosRepository.update(buildingId, id, normalized, adminId);
    if (!updated) throw Object.assign(new Error("Gasto no encontrado"), { statusCode: 404 });
    return this._toResponse(updated);
  }

  _normalizeFilters(filters) {
    const page = Math.max(parseInt(filters.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(filters.limit, 10) || 10, 1), 100);
    return { categoria: filters.categoria, page, limit, offset: (page - 1) * limit };
  }

  _normalizeInput(data) {
    return {
      fecha: data.fecha,
      categoria: data.categoria || "Otros",
      concepto: (data.concepto || "").trim(),
      monto: Number(data.monto),
      observacion: data.observacion || "",
      motivoCorreccion: data.motivoCorreccion || "",
    };
  }

  _assertValid(data) {
    if (!data.fecha || !data.concepto) {
      throw Object.assign(new Error("Fecha y concepto son obligatorios"), { statusCode: 400 });
    }
    if (!CATEGORIAS.includes(data.categoria)) {
      throw Object.assign(new Error("Categoría inválida"), { statusCode: 400 });
    }
    if (!(data.monto > 0)) {
      throw Object.assign(new Error("El monto debe ser mayor que cero"), { statusCode: 400 });
    }
  }

  _toResponse(record) {
    const monto = Number(record.monto || 0);
    return {
      id: record.id,
      buildingId: record.building_id,
      fecha: record.fecha,
      categoria: record.categoria,
      concepto: record.concepto,
      monto,
      montoLabel: `S/ ${monto.toFixed(2)}`,
      observacion: record.observacion || "",
      motivoCorreccion: record.motivo_correccion || "",
      updatedAt: record.updated_at,
    };
  }

  _paginate(records, page, limit, total) {
    return {
      records,
      pagination: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) },
    };
  }
}

module.exports = MantenimientosService;
