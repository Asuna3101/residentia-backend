// routes/buildings.routes.js — Módulo 2: Mis Edificios
const express = require("express");
const multer = require("multer");

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

function setupBuildingsRoutes(buildingController, authMiddleware, requireRole) {
  const router = express.Router();

  router.get("/", authMiddleware, (req, res, next) => buildingController.getAll(req, res, next));

  // Solo super_admin puede registrar edificios nuevos (HU-05)
  router.post("/", authMiddleware, requireRole("super_admin"), (req, res, next) => buildingController.create(req, res, next));

  router.get("/:id", authMiddleware, (req, res, next) => buildingController.getById(req, res, next));
  router.get("/:id/units", authMiddleware, (req, res, next) => buildingController.getUnits(req, res, next));
  router.put("/:id", authMiddleware, (req, res, next) => buildingController.update(req, res, next));
  router.patch("/:id/deactivate", authMiddleware, (req, res, next) => buildingController.deactivate(req, res, next));
  router.post("/:id/select", authMiddleware, (req, res, next) => buildingController.selectActive(req, res, next));
  router.post("/:id/import", authMiddleware, upload.single("file"), (req, res, next) => buildingController.importUnits(req, res, next));

  return router;
}

module.exports = setupBuildingsRoutes;
