// services/areas/EspaciosService.js — Módulo 6: Gestión de espacios comunes
class EspaciosService {
  constructor(buildingRepository) {
    this.buildingRepository = buildingRepository;
  }

  async getAll(buildingId) {
    // Consultar tabla `common_areas` filtrada por buildingId
    return [];
  }

  async create(buildingId, data) {
    return { ...data, buildingId, id: null };
  }

  async update(areaId, data) {
    return { ...data, id: areaId };
  }
}

module.exports = EspaciosService;
