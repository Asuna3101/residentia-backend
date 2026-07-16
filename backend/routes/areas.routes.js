// routes/areas.routes.js — Módulo 6: Áreas Comunes y Reservas
const express = require("express");

function setupAreasRoutes(areasController, authMiddleware) {
  const router = express.Router();

  // Rutas literales antes de las dinámicas /:id para que Express no las
  // confunda con un id (ej. "cocheras"/"reservas" no son un :id de área).
  router.get("/cocheras", authMiddleware, (req, res, next) => areasController.getCocheras(req, res, next));
  router.post("/cocheras", authMiddleware, (req, res, next) => areasController.createCochera(req, res, next));
  router.patch("/cocheras/:id/asignacion", authMiddleware, (req, res, next) => areasController.assignCochera(req, res, next));

  // Reservas (con lock distribuido Redis para prevenir solapamientos)
  router.get("/reservas", authMiddleware, (req, res, next) => areasController.getReservations(req, res, next));
  router.post("/reservas", authMiddleware, (req, res, next) => areasController.createReservation(req, res, next));
  router.put("/reservas/:id", authMiddleware, (req, res, next) => areasController.updateReservation(req, res, next));
  router.delete("/reservas/:id", authMiddleware, (req, res, next) => areasController.cancelReservation(req, res, next));

  // Espacios (HU-01)
  router.get("/", authMiddleware, (req, res, next) => areasController.getAreas(req, res, next));
  router.post("/", authMiddleware, (req, res, next) => areasController.createArea(req, res, next));
  router.put("/:id", authMiddleware, (req, res, next) => areasController.updateArea(req, res, next));

  // Disponibilidad (HU-03)
  router.get("/:id/disponibilidad", authMiddleware, (req, res, next) => areasController.getAvailability(req, res, next));

  return router;
}

module.exports = setupAreasRoutes;
