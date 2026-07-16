// services/auth/AuthService.js
// Responsabilidad única: lógica de autenticación (SRP)
// Depende de UserRepository e inyecciones (DIP)
const bcrypt = require("bcrypt");
const crypto = require("crypto");

const MAX_INTENTOS = 5;
const BLOQUEO_MINUTOS = 15;
const RESET_TOKEN_MINUTOS = 30;

class AuthService {
  constructor(userRepository, jwtService, auditLogRepository, emailClient) {
    this.userRepository = userRepository;
    this.jwtService = jwtService;
    this.auditLogRepository = auditLogRepository;
    this.emailClient = emailClient;
  }

  async _audit(userId, accion, detalle, ip) {
    await this.auditLogRepository.record({
      userId,
      modulo: "autenticacion",
      accion,
      detalle,
      ip,
    });
  }

  async login(email, password, ip) {
    const user = await this.userRepository.findByEmail(email);

    if (!user || !user.is_active) {
      await this._audit(user?.id ?? null, "login_fallido", { correo: email, razon: "no_existe_o_inactivo" }, ip);
      throw Object.assign(new Error("Correo o contraseña incorrectos"), { statusCode: 401 });
    }

    if (user.bloqueado_hasta && new Date(user.bloqueado_hasta) > new Date()) {
      const minutosRestantes = Math.ceil((new Date(user.bloqueado_hasta) - new Date()) / 60000);
      await this._audit(user.id, "login_bloqueado", { correo: email, minutosRestantes }, ip);
      throw Object.assign(
        new Error(`Cuenta bloqueada por intentos fallidos. Intenta de nuevo en ${minutosRestantes} min.`),
        { statusCode: 423 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      const intentos = await this.userRepository.incrementFailedAttempts(user.id);
      if (intentos >= MAX_INTENTOS) {
        const until = new Date(Date.now() + BLOQUEO_MINUTOS * 60 * 1000);
        await this.userRepository.lockAccount(user.id, until);
        await this._audit(user.id, "cuenta_bloqueada", { correo: email, intentos }, ip);
        throw Object.assign(
          new Error(`Cuenta bloqueada por 15 min tras 5 intentos fallidos. Revisa tu correo.`),
          { statusCode: 423 }
        );
      }
      await this._audit(user.id, "login_fallido", { correo: email, intentos }, ip);
      throw Object.assign(new Error("Correo o contraseña incorrectos"), { statusCode: 401 });
    }

    await this.userRepository.resetFailedAttempts(user.id);
    await this._audit(user.id, "login_exitoso", { correo: email }, ip);

    const token = this.jwtService.generateToken({
      id: user.id,
      correo: user.correo,
      rol: user.rol,
    });

    return { token, user: this.formatUser(user) };
  }

  async updateProfile(userId, profileData) {
    const currentUser = await this.userRepository.findById(userId);
    if (!currentUser) {
      throw Object.assign(new Error("Usuario no encontrado"), { statusCode: 404 });
    }

    if (profileData.correo && profileData.correo !== currentUser.correo) {
      const existingUser = await this.userRepository.findByEmail(profileData.correo);
      if (existingUser && existingUser.id !== currentUser.id) {
        throw Object.assign(new Error("El correo ya está registrado"), { statusCode: 400 });
      }
    }

    const updatedUser = await this.userRepository.update(userId, {
      nombre: profileData.nombre,
      apellido: profileData.apellido,
      correo: profileData.correo,
    });

    return { user: this.formatUser(updatedUser) };
  }

  async changePassword(userId, oldPassword, newPassword) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw Object.assign(new Error("Usuario no encontrado"), { statusCode: 404 });
    }

    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      throw Object.assign(new Error("La contraseña actual es incorrecta"), { statusCode: 400 });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updatedUser = await this.userRepository.updatePassword(userId, hashedPassword);

    return { user: this.formatUser(updatedUser) };
  }

  async requestPasswordReset(email) {
    const user = await this.userRepository.findByEmail(email);
    const genericMessage = { message: "Si el correo existe, enviamos un enlace de recuperación." };

    if (!user || !user.is_active) return genericMessage;

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + RESET_TOKEN_MINUTOS * 60 * 1000);
    await this.userRepository.setResetToken(user.id, token, expiresAt);

    const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/reset-password?token=${token}`;
    await this.emailClient.sendEmail({
      to: user.correo,
      subject: "Recupera tu acceso a ResidentIA",
      text: `Restablece tu contraseña (válido 30 min): ${resetUrl}`,
    });

    return genericMessage;
  }

  async resetPassword(token, newPassword) {
    const user = await this.userRepository.findByResetToken(token);
    if (!user || !user.reset_token_expires || new Date(user.reset_token_expires) < new Date()) {
      throw Object.assign(new Error("Este enlace ha expirado. Solicita uno nuevo"), { statusCode: 400 });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.userRepository.updatePassword(user.id, hashedPassword);

    return { message: "Contraseña actualizada correctamente" };
  }

  async validateToken(token) {
    const decoded = this.jwtService.verifyToken(token);
    const user = await this.userRepository.findById(decoded.id);
    if (!user) {
      throw Object.assign(new Error("Usuario no encontrado"), { statusCode: 401 });
    }
    return user;
  }

  formatUser(user) {
    const { password, reset_token, reset_token_expires, ...sanitized } = user;
    return sanitized;
  }
}

module.exports = AuthService;
