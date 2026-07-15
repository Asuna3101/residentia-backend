// routes/auth.routes.js
// Define rutas de autenticación de forma clara y reutilizable
const express = require("express");

function setupAuthRoutes(authController, authMiddleware) {
  const router = express.Router();

  router.post("/login", (req, res, next) => {
    authController.login(req, res, next);
  });

  router.post("/register", (req, res, next) => {
    authController.register(req, res, next);
  });

  router.get("/profile", authMiddleware, (req, res, next) => {
    authController.getProfile(req, res, next);
  });

  router.post("/update", authMiddleware, (req, res, next) => {
    authController.updateProfile(req, res, next);
  });

  router.post("/change-password", authMiddleware, (req, res, next) => {
    authController.changePassword(req, res, next);
  });

  return router;
}

module.exports = setupAuthRoutes;
