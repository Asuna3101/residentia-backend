// controllers/auth/AuthController.js
// Responsabilidad única: manejar requests HTTP (SRP)
// No contiene lógica de negocio, solo delegación (OCP)
const { isNotEmpty, isValidEmail, isValidPassword } = require("../../utils/validators");

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 20 * 60 * 60 * 1000, // 20h, igual al expiresIn de JWTService
};

class AuthController {
  constructor(authService, invitationService) {
    this.authService = authService;
    this.invitationService = invitationService;
  }

  async login(req, res, next) {
    try {
      const { correo, password } = req.body;

      if (!isNotEmpty(correo) || !isNotEmpty(password)) {
        return res.status(400).json({
          error: "Correo y contraseña son requeridos",
        });
      }

      if (!isValidEmail(correo)) {
        return res.status(400).json({
          error: "El correo no tiene un formato válido",
        });
      }

      const ip = req.ip;
      const { token, user } = await this.authService.login(correo, password, ip);
      res.cookie("token", token, COOKIE_OPTIONS);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res) {
    res.clearCookie("token", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" });
    res.status(200).json({ message: "Sesión cerrada" });
  }

  async invite(req, res, next) {
    try {
      const { correo, rol } = req.body;

      if (!isNotEmpty(correo) || !isNotEmpty(rol)) {
        return res.status(400).json({ error: "Correo y rol son requeridos" });
      }
      if (!isValidEmail(correo)) {
        return res.status(400).json({ error: "El correo no tiene un formato válido" });
      }
      if (!["super_admin", "admin"].includes(rol)) {
        return res.status(400).json({ error: "Rol inválido" });
      }

      const result = await this.invitationService.createInvitation(correo, rol, req.user.id);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  async validateInvitation(req, res, next) {
    try {
      const { token } = req.query;
      const result = await this.invitationService.validateInvitation(token);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async acceptInvitation(req, res, next) {
    try {
      const { token, nombre, apellido, password } = req.body;

      if (!isNotEmpty(token) || !isNotEmpty(nombre) || !isNotEmpty(apellido) || !isNotEmpty(password)) {
        return res.status(400).json({ error: "Todos los campos son requeridos" });
      }
      if (!isValidPassword(password)) {
        return res.status(400).json({
          error: "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número",
        });
      }

      const user = await this.invitationService.acceptInvitation(token, { nombre, apellido, password });
      const { token: jwt } = await this.authService.login(user.correo, password, req.ip);
      res.cookie("token", jwt, COOKIE_OPTIONS);
      res.status(201).json({ user: this.authService.formatUser(user) });
    } catch (error) {
      next(error);
    }
  }

  async forgotPassword(req, res, next) {
    try {
      const { correo } = req.body;
      if (!isNotEmpty(correo) || !isValidEmail(correo)) {
        return res.status(400).json({ error: "Ingresa un correo electrónico válido" });
      }
      const result = await this.authService.requestPasswordReset(correo);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req, res, next) {
    try {
      const { token, newPassword } = req.body;
      if (!isNotEmpty(token) || !isNotEmpty(newPassword)) {
        return res.status(400).json({ error: "Token y nueva contraseña son requeridos" });
      }
      if (!isValidPassword(newPassword)) {
        return res.status(400).json({
          error: "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número",
        });
      }
      const result = await this.authService.resetPassword(token, newPassword);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async getProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const user = await this.authService.userRepository.findById(userId);

      if (!user) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      res.status(200).json(this.authService.formatUser(user));
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const { correo } = req.body;

      if (correo && !isValidEmail(correo)) {
        return res.status(400).json({
          error: "El correo no tiene un formato válido",
        });
      }

      const result = await this.authService.updateProfile(userId, req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req, res, next) {
    try {
      const userId = req.user.id;
      const { oldPassword, newPassword } = req.body;

      if (!isNotEmpty(oldPassword) || !isNotEmpty(newPassword)) {
        return res.status(400).json({
          error: "La contraseña actual y la nueva son requeridas",
        });
      }

      if (!isValidPassword(newPassword)) {
        return res.status(400).json({
          error: "La nueva contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número",
        });
      }

      const result = await this.authService.changePassword(
        userId,
        oldPassword,
        newPassword
      );

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;
