// routes/delinquency.routes.js — Módulo 5: Gestión de Morosidad
const express = require("express");

function setupDelinquencyRoutes(delinquencyController, authMiddleware) {
  const router = express.Router();

  router.get("/alerts", authMiddleware, (req, res, next) => delinquencyController.getAlerts(req, res, next));
  router.get("/report", authMiddleware, (req, res, next) => delinquencyController.getReport(req, res, next));
  router.get("/", authMiddleware, (req, res, next) => delinquencyController.getAll(req, res, next));
  router.get("/:unidad", authMiddleware, (req, res, next) => delinquencyController.getByUnit(req, res, next));
  router.post("/alert", authMiddleware, (req, res, next) => delinquencyController.sendAlert(req, res, next));
  router.patch("/:id/pay", authMiddleware, (req, res, next) => delinquencyController.registerPayment(req, res, next));

  return router;
}

module.exports = setupDelinquencyRoutes;
