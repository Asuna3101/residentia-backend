// services/areas/DisponibilidadService.js — Módulo 6: Disponibilidad de espacios
class DisponibilidadService {
  constructor(buildingRepository) {
    this.buildingRepository = buildingRepository;
  }

  async getSlots(areaId, { date, month }) {
    // Consultar tabla `reservations` para obtener slots libres de un área en una fecha/mes
    return [];
  }
}

module.exports = DisponibilidadService;
