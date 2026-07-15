// controllers/auth/AuthController.js
// Responsabilidad única: manejar requests HTTP (SRP)
// No contiene lógica de negocio, solo delegación (OCP)
const { isNotEmpty, isValidEmail, isValidPassword } = require("../../utils/validators");

class AuthController {
  constructor(authService) {
    this.authService = authService;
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

      const result = await this.authService.login(correo, password);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async register(req, res, next) {
    try {
      const { nombre, apellido, correo, password } = req.body;

      if (!isNotEmpty(nombre) || !isNotEmpty(apellido) || !isNotEmpty(correo) || !isNotEmpty(password)) {
        return res.status(400).json({
          error: "Todos los campos son requeridos",
        });
      }

      if (!isValidEmail(correo)) {
        return res.status(400).json({
          error: "El correo no tiene un formato válido",
        });
      }

      if (!isValidPassword(password)) {
        return res.status(400).json({
          error: "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número",
        });
      }

      const result = await this.authService.register({
        nombre,
        apellido,
        correo,
        password,
      });

      res.status(201).json(result);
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
