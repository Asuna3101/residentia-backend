// services/financial/RecibosService.js — Módulo 4: Recibos de pago
class RecibosService {
  constructor(buildingRepository) {
    this.buildingRepository = buildingRepository;
  }

  async getAll(buildingId) {
    // Consultar tabla `receipts` filtrada por buildingId
    return [];
  }

  async create(buildingId, data) {
    // Crear recibo y registrar en tabla `receipts`
    return { ...data, buildingId, id: null, createdAt: new Date() };
  }

  async getById(receiptId) {
    // Buscar recibo por ID
    return null;
  }
}

module.exports = RecibosService;
