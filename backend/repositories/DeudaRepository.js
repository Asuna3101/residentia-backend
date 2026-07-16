// repositories/DeudaRepository.js — Acceso a datos de morosidad
const BaseRepository = require("./BaseRepository");
const { normalize } = require("../utils/textNormalize");

class DeudaRepository extends BaseRepository {
  async findAllByBuilding(buildingId, { sortBy } = {}) {
    const order = sortBy === "monto" ? [["monto", "DESC"]] : [["diasAtraso", "DESC"]];
    return this.model.findAll({ where: { buildingId }, order });
  }

  async findByResidenteOrUnidad(buildingId, term) {
    const all = await this.findAllByBuilding(buildingId);
    const needle = normalize(term);
    if (!needle) return [];
    return all.filter(
      (d) => normalize(d.residente).includes(needle) || normalize(d.unidad).includes(needle)
    );
  }

  // Historial completo (pendientes y pagados) de una unidad — RF01/RF03.
  async findByUnidad(buildingId, unidad) {
    const needle = normalize(unidad);
    if (!needle) return [];
    const all = await this.model.findAll({
      where: { buildingId },
      order: [["periodo", "DESC"]],
    });
    return all.filter((d) => normalize(d.unidad) === needle);
  }

  async markAsPaid(id) {
    const record = await this.findById(id);
    if (!record) return null;
    return record.update({ estado: "pagado", fechaPago: new Date() });
  }
}

module.exports = DeudaRepository;
