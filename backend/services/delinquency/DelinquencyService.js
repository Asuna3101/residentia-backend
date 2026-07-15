// services/delinquency/DelinquencyService.js — Módulo 5: Morosidad
class DelinquencyService {
  constructor(buildingRepository) {
    this.buildingRepository = buildingRepository;
  }

  async getAll(buildingId) {
    // Consultar unidades con pagos vencidos en tabla `delinquency_records`
    return [];
  }

  async getByUnit(unitId) {
    return null;
  }

  async sendAlert(unitId) {
    // Enviar correo de alerta al propietario/inquilino de la unidad
  }
}

module.exports = DelinquencyService;
