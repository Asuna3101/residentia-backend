// repositories/BuildingRepository.js — Acceso a datos de edificios y unidades
const BaseRepository = require("./BaseRepository");

class BuildingRepository extends BaseRepository {
  constructor(buildingModel) {
    super(buildingModel);
  }

  async findByAdmin(adminId) {
    return this.model.findAll({ where: { adminId } });
  }

  async findById(buildingId) {
    return this.model.findByPk(buildingId);
  }

  async create(data) {
    return this.model.create(data);
  }

  async update(buildingId, data) {
    await this.model.update(data, { where: { id: buildingId } });
    return this.findById(buildingId);
  }
}

module.exports = BuildingRepository;
