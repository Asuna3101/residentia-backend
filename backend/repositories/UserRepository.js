// repositories/UserRepository.js
// Específica para Usuario: hereda de Base, agrega métodos propios
const BaseRepository = require("./BaseRepository");

class UserRepository extends BaseRepository {
  async findByEmail(email) {
    return await this.findOne({ correo: email });
  }

  async updatePassword(userId, hashedPassword) {
    return await this.update(userId, { password: hashedPassword });
  }
}

module.exports = UserRepository;
