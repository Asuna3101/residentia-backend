// repositories/DeudaRepository.js — Acceso a datos de morosidad (leído por el Chatbot RAG)
const BaseRepository = require("./BaseRepository");
const { normalize } = require("../utils/textNormalize");

class DeudaRepository extends BaseRepository {
  async findAllByBuilding(buildingId) {
    return this.model.findAll({
      where: { buildingId },
      order: [["diasAtraso", "DESC"]],
    });
  }

  async findByResidenteOrUnidad(buildingId, term) {
    const all = await this.findAllByBuilding(buildingId);
    const needle = normalize(term);
    if (!needle) return [];
    return all.filter(
      (d) => normalize(d.residente).includes(needle) || normalize(d.unidad).includes(needle)
    );
  }
}

module.exports = DeudaRepository;
