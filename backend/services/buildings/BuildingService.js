// services/buildings/BuildingService.js — Módulo 2: Mis Edificios
class BuildingService {
  constructor(buildingRepository) {
    this.buildingRepository = buildingRepository;
  }

  async getAllByAdmin(adminId) {
    return this.buildingRepository.findByAdmin(adminId);
  }

  async create(adminId, data) {
    return this.buildingRepository.create({ ...data, adminId });
  }

  async getById(buildingId, adminId) {
    const building = await this.buildingRepository.findById(buildingId);
    if (!building) throw new Error("Edificio no encontrado");
    if (building.adminId !== adminId) throw new Error("Acceso denegado");
    return building;
  }

  async update(buildingId, adminId, data) {
    await this.getById(buildingId, adminId);
    return this.buildingRepository.update(buildingId, data);
  }

  async deactivate(buildingId, adminId) {
    await this.getById(buildingId, adminId);
    return this.buildingRepository.update(buildingId, { isActive: false });
  }

  async setActive(buildingId, adminId) {
    await this.getById(buildingId, adminId);
    // Persistir selección en sesión o tabla de estado
  }

  async importUnitsFromExcel(buildingId, file) {
    // Procesado por ImportService — delegado aquí para acceso directo desde controller
    throw new Error("Use ImportService directly");
  }
}

module.exports = BuildingService;
