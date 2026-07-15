// routes/areas.routes.js — Módulo 6: Áreas Comunes y Reservas
const express = require("express");

function setupAreasRoutes(areasController, authMiddleware) {
  const router = express.Router();

  // Espacios
  router.get("/", authMiddleware, (req, res, next) => areasController.getAreas(req, res, next));
  router.post("/", authMiddleware, (req, res, next) => areasController.createArea(req, res, next));
  router.put("/:id", authMiddleware, (req, res, next) => areasController.updateArea(req, res, next));

  // Disponibilidad
  router.get("/:id/availability", authMiddleware, (req, res, next) => areasController.getAvailability(req, res, next));

  // Reservas (con lock distribuido Redis para prevenir solapamientos)
  router.get("/reservations", authMiddleware, (req, res, next) => areasController.getReservations(req, res, next));
  router.post("/reservations", authMiddleware, (req, res, next) => areasController.createReservation(req, res, next));
  router.delete("/reservations/:id", authMiddleware, (req, res, next) => areasController.cancelReservation(req, res, next));

  return router;
}

module.exports = setupAreasRoutes;
