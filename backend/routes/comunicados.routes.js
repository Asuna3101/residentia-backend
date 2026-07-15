// routes/comunicados.routes.js — Módulo 8: Generador de Comunicados con IA
const express = require("express");

function setupComunicadosRoutes(comunicadosController, authMiddleware) {
  const router = express.Router();

  router.post("/generate", authMiddleware, (req, res, next) => comunicadosController.generate(req, res, next));
  router.post("/publish", authMiddleware, (req, res, next) => comunicadosController.publish(req, res, next));
  router.get("/", authMiddleware, (req, res, next) => comunicadosController.getAll(req, res, next));

  return router;
}

module.exports = setupComunicadosRoutes;
