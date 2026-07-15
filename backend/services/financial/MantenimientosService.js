// services/financial/MantenimientosService.js — Módulo 4: Mantenimientos
class MantenimientosService {
  constructor(buildingRepository) {
    this.buildingRepository = buildingRepository;
  }

  async getAll(buildingId) {
    return [];
  }

  async create(buildingId, data) {
    return { ...data, buildingId, id: null, createdAt: new Date() };
  }
}

module.exports = MantenimientosService;
