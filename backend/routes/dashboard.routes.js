// routes/dashboard.routes.js — Módulo 3: Dashboard
const express = require("express");

function setupDashboardRoutes(dashboardController, authMiddleware) {
  const router = express.Router();

  // GET /dashboard/summary — indicadores del edificio activo (cacheado en Redis)
  router.get("/summary", authMiddleware, (req, res, next) => dashboardController.getSummary(req, res, next));

  return router;
}

module.exports = setupDashboardRoutes;
