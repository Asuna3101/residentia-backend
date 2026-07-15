// services/dashboard/DashboardService.js — Módulo 3: Dashboard
// Agrega indicadores del edificio y cachea en Redis (TTL 5 min)
class DashboardService {
  constructor(buildingRepository, redisClient) {
    this.buildingRepository = buildingRepository;
    this.redis = redisClient;
  }

  async getSummary(buildingId) {
    const cacheKey = `dashboard:${buildingId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const summary = await this._buildSummary(buildingId);
    await this.redis.setex(cacheKey, 300, JSON.stringify(summary)); // TTL 5 min
    return summary;
  }

  async _buildSummary(buildingId) {
    // Consultar PostgreSQL: unidades ocupadas, ingresos del mes, deudas activas, reservas pendientes
    return {
      totalUnits: 0,
      occupiedUnits: 0,
      monthlyIncome: 0,
      activeDebts: 0,
      pendingReservations: 0,
    };
  }
}

module.exports = DashboardService;
