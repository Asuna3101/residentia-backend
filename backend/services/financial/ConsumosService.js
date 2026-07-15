// services/financial/ConsumosService.js — Módulo 4: Consumos (agua, luz, gas)
class ConsumosService {
  constructor(buildingRepository) {
    this.buildingRepository = buildingRepository;
  }

  async getAll(buildingId) {
    return [];
  }

  async register(buildingId, data) {
    return { ...data, buildingId, id: null, createdAt: new Date() };
  }
}

module.exports = ConsumosService;
