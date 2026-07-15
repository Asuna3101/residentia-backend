// services/areas/ReservasService.js — Módulo 6: Reservas con lock distribuido Redis
// NOTA: solo `getAll`/`findByArea` están implementados con datos reales (tabla
// `reservas`), como lectura mínima que necesita el Chatbot RAG (Módulo 7,
// ADR-RAG-02). El resto del módulo de Áreas Comunes y Reservas queda fuera de
// alcance de esta iteración.
class ReservasService {
  constructor(reservaRepository, redisClient) {
    this.reservaRepository = reservaRepository;
    this.redis = redisClient;
  }

  async getAll(buildingId) {
    return this.reservaRepository.findAllByBuilding(buildingId);
  }

  async findByArea(buildingId, area) {
    return this.reservaRepository.findByArea(buildingId, area);
  }

  async create(data, userId) {
    const lockKey = `lock:reservation:${data.areaId}:${data.date}:${data.slot}`;
    const lockAcquired = await this.redis.set(lockKey, userId, "NX", "EX", 10);
    if (!lockAcquired) throw new Error("El horario ya está siendo reservado. Intente nuevamente.");

    try {
      // Verificar disponibilidad y crear la reserva en tabla `reservations`
      return { ...data, userId, id: null, status: "confirmed" };
    } finally {
      await this.redis.del(lockKey);
    }
  }

  async cancel(reservationId, userId) {
    // Verificar que la reserva pertenece al usuario y cancelarla
  }
}

module.exports = ReservasService;
