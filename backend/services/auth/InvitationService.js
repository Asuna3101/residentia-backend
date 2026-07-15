// services/auth/InvitationService.js — Módulo 1: Autenticación
const crypto = require("crypto");

class InvitationService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async createInvitation(email, role, createdBy) {
    const existing = await this.userRepository.findByEmail(email);
    if (existing) throw new Error("El correo ya está registrado");

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 h

    // Persistir invitación en tabla `invitations`
    return { token, email, role, expiresAt };
  }

  async validateInvitation(token) {
    // Buscar invitación por token y verificar que no haya expirado
    // Si válida, devolver { email, role }
    throw new Error("Token inválido o expirado");
  }

  async consumeInvitation(token) {
    // Marcar invitación como usada después del registro
  }
}

module.exports = InvitationService;
