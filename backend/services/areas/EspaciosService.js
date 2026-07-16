// services/areas/EspaciosService.js — Módulo 6: Gestión de espacios comunes (HU-01) y cocheras (HU-02)
function toDTO(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    tipo: row.tipo,
    aforo: row.aforo,
    franjaInicio: row.franja_inicio,
    franjaFin: row.franja_fin,
    estado: row.estado,
  };
}

function toCocheraDTO(row) {
  return {
    id: row.id,
    codigo: row.codigo,
    tipo: row.tipo,
    estado: row.estado,
    unidad: row.unidad_label || null,
  };
}

class EspaciosService {
  constructor(commonAreaRepository, cocheraRepository) {
    this.commonAreaRepository = commonAreaRepository;
    this.cocheraRepository = cocheraRepository;
  }

  async getAll(buildingId) {
    const rows = await this.commonAreaRepository.findAllByBuilding(buildingId);
    return rows.map(toDTO);
  }

  async create(buildingId, data) {
    if (!data.nombre || !data.tipo || !data.aforo || !data.franjaInicio || !data.franjaFin) {
      throw Object.assign(new Error("Faltan datos obligatorios del área común"), { statusCode: 400 });
    }
    if (data.franjaFin <= data.franjaInicio) {
      throw Object.assign(new Error("La franja horaria del área no es válida"), { statusCode: 400 });
    }
    const row = await this.commonAreaRepository.create(buildingId, data);
    return toDTO(row);
  }

  async update(buildingId, areaId, data) {
    const row = await this.commonAreaRepository.update(buildingId, areaId, data);
    if (!row) {
      throw Object.assign(new Error("Área común no encontrada"), { statusCode: 404 });
    }
    return toDTO(row);
  }

  async getCocheras(buildingId) {
    const rows = await this.cocheraRepository.findAllByBuilding(buildingId);
    return rows.map(toCocheraDTO);
  }

  async createCochera(buildingId, data) {
    if (!data.codigo || !data.tipo) {
      throw Object.assign(new Error("Faltan datos obligatorios de la cochera"), { statusCode: 400 });
    }
    const row = await this.cocheraRepository.create(buildingId, data);
    return toCocheraDTO(row);
  }

  async assignCochera(buildingId, id, unidadId) {
    const row = await this.cocheraRepository.assign(buildingId, id, unidadId || null);
    if (!row) {
      throw Object.assign(new Error("Cochera no encontrada"), { statusCode: 404 });
    }
    return toCocheraDTO(row);
  }
}

module.exports = EspaciosService;
