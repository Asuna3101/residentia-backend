// repositories/BaseRepository.js
// Clase base con CRUD genérico para evitar repetición (DRY + SRP)
class BaseRepository {
  constructor(model) {
    this.model = model;
  }

  async create(data) {
    return await this.model.create(data);
  }

  async findById(id) {
    return await this.model.findByPk(id);
  }

  async findAll(options = {}) {
    return await this.model.findAll(options);
  }

  async update(id, data) {
    const record = await this.findById(id);
    if (!record) return null;
    return await record.update(data);
  }

  async delete(id) {
    const record = await this.findById(id);
    if (!record) return false;
    await record.destroy();
    return true;
  }

  async findOne(where) {
    return await this.model.findOne({ where });
  }
}

module.exports = BaseRepository;
