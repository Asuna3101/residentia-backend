// routes/delinquency.routes.js — Módulo 5: Gestión de Morosidad
const express = require("express");

function setupDelinquencyRoutes(delinquencyController, authMiddleware) {
  const router = express.Router();

  router.get("/", authMiddleware, (req, res, next) => delinquencyController.getAll(req, res, next));
  router.get("/:unitId", authMiddleware, (req, res, next) => delinquencyController.getByUnit(req, res, next));
  router.post("/alert", authMiddleware, (req, res, next) => delinquencyController.sendAlert(req, res, next));

  return router;
}

module.exports = setupDelinquencyRoutes;
