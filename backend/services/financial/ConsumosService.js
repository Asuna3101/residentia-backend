// services/financial/ConsumosService.js — Módulo 4: Consumos de agua y luz (individual/común)
const SERVICE_UNITS = { agua: "m3", luz: "kWh" };

class ConsumosService {
  constructor(consumosRepository) {
    this.consumosRepository = consumosRepository;
  }

  async getAll(buildingId, filters = {}) {
    const normalized = this._normalizeFilters(filters);
    const { rows, total } = await this.consumosRepository.findAll(buildingId, normalized);
    return this._paginate(rows.map((r) => this._toResponse(r)), normalized.page, normalized.limit, total);
  }

  async register(buildingId, data) {
    const normalized = this._normalizeInput(data);
    this._assertValid(normalized);
    const created = await this.consumosRepository.create(buildingId, normalized);
    return this._toResponse(created);
  }

  async update(buildingId, id, data, adminId) {
    const normalized = this._normalizeInput(data);
    if (!normalized.motivoCorreccion) {
      throw Object.assign(new Error("El motivo de corrección es obligatorio"), { statusCode: 400 });
    }
    this._assertValid(normalized);
    const updated = await this.consumosRepository.update(buildingId, id, normalized, adminId);
    if (!updated) throw Object.assign(new Error("Consumo no encontrado"), { statusCode: 404 });
    return this._toResponse(updated);
  }

  _normalizeFilters(filters) {
    const page = Math.max(parseInt(filters.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(filters.limit, 10) || 10, 1), 100);
    return {
      servicio: (filters.servicio || "agua").toLowerCase(),
      alcance: filters.alcance === "comun" ? "comun" : "individual",
      periodo: filters.periodo,
      page,
      limit,
      offset: (page - 1) * limit,
    };
  }

  _normalizeInput(data) {
    const servicio = (data.servicio || "agua").toLowerCase();
    const lecturaAnterior = Number(data.lecturaAnterior);
    const lecturaActual = Number(data.lecturaActual);
    const consumo = Math.max(0, lecturaActual - lecturaAnterior);
    const unidad = SERVICE_UNITS[servicio] || "und";
    return {
      alcance: data.alcance === "comun" ? "comun" : "individual",
      servicio,
      periodo: data.periodo,
      unitId: data.unitId || null,
      lecturaAnterior,
      lecturaActual,
      consumo,
      unidad,
      monto: Number(data.monto ?? consumo * (servicio === "agua" ? 4 : 0.5)),
      motivoCorreccion: data.motivoCorreccion || "",
    };
  }

  _assertValid(data) {
    if (!SERVICE_UNITS[data.servicio]) {
      throw Object.assign(new Error("El servicio debe ser Agua o Luz"), { statusCode: 400 });
    }
    if (!data.periodo) {
      throw Object.assign(new Error("El periodo es obligatorio"), { statusCode: 400 });
    }
    if (data.alcance === "individual" && !data.unitId) {
      throw Object.assign(new Error("Selecciona el departamento"), { statusCode: 400 });
    }
    if (Number.isNaN(data.lecturaAnterior) || Number.isNaN(data.lecturaActual)) {
      throw Object.assign(new Error("Las lecturas deben ser numéricas"), { statusCode: 400 });
    }
    if (data.lecturaActual < data.lecturaAnterior) {
      throw Object.assign(new Error("La lectura actual no puede ser menor que la lectura anterior"), { statusCode: 400 });
    }
  }

  _toResponse(record) {
    const monto = Number(record.monto || 0);
    return {
      id: record.id,
      buildingId: record.building_id,
      unitId: record.unit_id || null,
      alcance: record.unit_id ? "individual" : "comun",
      depto: record.depto || (record.unit_id ? "" : "Común"),
      piso: record.piso ?? "",
      servicio: record.servicio,
      periodo: record.periodo,
      lecturaAnterior: Number(record.lectura_anterior),
      lecturaActual: Number(record.lectura_actual),
      consumo: Number(record.consumo),
      unidad: record.unidad,
      monto,
      montoLabel: `S/ ${monto.toFixed(2)}`,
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

module.exports = ConsumosService;
