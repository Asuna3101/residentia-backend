// services/delinquency/DelinquencyService.js — Módulo 5: Morosidad
// NOTA: solo `getAll` está implementado con datos reales (tabla `deudas`), como
// lectura mínima que necesita el Chatbot RAG (Módulo 7, ADR-RAG-02). El resto del
// módulo de Gestión de Morosidad (alertas, recordatorios, reportes, clasificación)
// queda fuera de alcance de esta iteración.
class DelinquencyService {
  constructor(deudaRepository) {
    this.deudaRepository = deudaRepository;
  }

  async getAll(buildingId) {
    return this.deudaRepository.findAllByBuilding(buildingId);
  }

  async findByResidenteOrUnidad(buildingId, term) {
    return this.deudaRepository.findByResidenteOrUnidad(buildingId, term);
  }

  async getByUnit(unitId) {
    return null;
  }

  async sendAlert(unitId) {
    // Enviar correo de alerta al propietario/inquilino de la unidad
  }
}

module.exports = DelinquencyService;
