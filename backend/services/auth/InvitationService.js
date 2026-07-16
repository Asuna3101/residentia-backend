// services/auth/InvitationService.js — Módulo 1: Autenticación (alta solo por invitación)
const crypto = require("crypto");
const bcrypt = require("bcrypt");

const EXPIRA_HORAS = 48;

class InvitationService {
  constructor(userRepository, invitationRepository, emailClient) {
    this.userRepository = userRepository;
    this.invitationRepository = invitationRepository;
    this.emailClient = emailClient;
  }

  async createInvitation(email, role, createdBy) {
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw Object.assign(new Error("El correo ya está registrado"), { statusCode: 400 });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiraAt = new Date(Date.now() + EXPIRA_HORAS * 60 * 60 * 1000);

    const invitation = await this.invitationRepository.create({
      correo: email,
      rol: role,
      token,
      expiraAt,
      createdBy,
    });

    const inviteUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/invitation?token=${token}`;
    await this.emailClient.sendEmail({
      to: email,
      subject: "Invitación a ResidentIA",
      text: `Fuiste invitado a ResidentIA como ${role}. Activa tu cuenta (válido 48 h): ${inviteUrl}`,
    });

    return { token: invitation.token, email, role, expiresAt: invitation.expira_at };
  }

  async validateInvitation(token) {
    const invitation = await this.invitationRepository.findByToken(token);
    if (!invitation) {
      throw Object.assign(new Error("Necesitas una invitación válida para crear una cuenta"), { statusCode: 400 });
    }
    if (invitation.usado) {
      throw Object.assign(new Error("Esta invitación ya fue utilizada"), { statusCode: 400 });
    }
    if (new Date(invitation.expira_at) < new Date()) {
      throw Object.assign(new Error("Esta invitación ha expirado. Solicita una nueva al administrador"), { statusCode: 400 });
    }
    return { email: invitation.correo, role: invitation.rol };
  }

  async acceptInvitation(token, { nombre, apellido, password }) {
    const invitation = await this.invitationRepository.findByToken(token);
    const { email, role } = await this.validateInvitation(token);

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await this.userRepository.create({
      nombre,
      apellido,
      correo: email,
      password: hashedPassword,
      rol: role,
    });

    await this.invitationRepository.markUsed(invitation.id);
    return user;
  }
}

module.exports = InvitationService;
