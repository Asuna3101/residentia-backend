// routes/auth.routes.js
// Define rutas de autenticación de forma clara y reutilizable
const express = require("express");

function setupAuthRoutes(authController, authMiddleware, requireRole) {
  const router = express.Router();

  // Rutas públicas
  router.post("/login", (req, res, next) => authController.login(req, res, next));
  router.post("/logout", (req, res, next) => authController.logout(req, res, next));

  // Alta de cuenta solo por invitación (sin registro público — restricción del módulo)
  router.get("/invitation", (req, res, next) => authController.validateInvitation(req, res, next));
  router.post("/accept-invite", (req, res, next) => authController.acceptInvitation(req, res, next));

  // Recuperación de contraseña
  router.post("/forgot-password", (req, res, next) => authController.forgotPassword(req, res, next));
  router.post("/reset-password", (req, res, next) => authController.resetPassword(req, res, next));

  // Rutas protegidas
  router.get("/profile", authMiddleware, (req, res, next) => authController.getProfile(req, res, next));
  router.post("/update", authMiddleware, (req, res, next) => authController.updateProfile(req, res, next));
  router.post("/change-password", authMiddleware, (req, res, next) => authController.changePassword(req, res, next));

  // Solo super_admin puede invitar nuevas cuentas (HU-05)
  router.post("/invite", authMiddleware, requireRole("super_admin"), (req, res, next) => authController.invite(req, res, next));

  return router;
}

module.exports = setupAuthRoutes;
