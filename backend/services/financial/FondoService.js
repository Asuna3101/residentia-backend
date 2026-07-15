// services/financial/FondoService.js — Módulo 4: Fondo de mantenimiento
class FondoService {
  constructor(buildingRepository) {
    this.buildingRepository = buildingRepository;
  }

  async getBalance(buildingId) {
    // Sumar ingresos y restar egresos de tabla `fund_movements`
    return { balance: 0, movements: [] };
  }

  async registerMovement(buildingId, data) {
    // Registrar movimiento (ingreso o egreso) en tabla `fund_movements`
    return { ...data, buildingId, id: null, createdAt: new Date() };
  }
}

module.exports = FondoService;
