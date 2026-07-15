// repositories/ReservaRepository.js — Acceso a datos de reservas de áreas comunes (leído por el Chatbot RAG)
const BaseRepository = require("./BaseRepository");
const { normalize } = require("../utils/textNormalize");

class ReservaRepository extends BaseRepository {
  async findAllByBuilding(buildingId) {
    return this.model.findAll({
      where: { buildingId },
      order: [["fecha", "ASC"]],
    });
  }

  async findByArea(buildingId, area) {
    const all = await this.findAllByBuilding(buildingId);
    const needle = normalize(area);
    if (!needle) return all;
    return all.filter((r) => normalize(r.area).includes(needle));
  }
}

module.exports = ReservaRepository;
